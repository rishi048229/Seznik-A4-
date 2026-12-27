import type Konva from 'konva';
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent, type Ref } from 'react';
import { Circle, Group, Layer, Line, Rect, Stage } from 'react-konva';

import {
  fitView,
  geoOf,
  handleWorld,
  hitHandle,
  hitTestPrefer,
  resizeBox,
  snapAngle,
  snapMove,
  type Box,
  type Geo,
  type HandleKind,
} from '@/lib/canvas/geometry';
import { revealBox, sameView } from '@/lib/canvas/viewport';
import { furnitureEls } from '@/lib/canvas/furniture';
import type { Doc, El, Page } from '@/lib/canvas/types';

import { ElementNode, PageSurface } from './render';

/** What a drag, resize, turn or pinch changed, handed to the editor to commit as one undo step. */
export type CommitInfo = { id: string; box: Box; from: Box; how: 'move' | 'resize' | 'rotate' | 'pinch'; handle: string };

export type SceneApi = {
  /** The page point (mm) under a screen point, or null when it is outside the stage. */
  locate: (clientX: number, clientY: number) => { x: number; y: number } | null;
  fit: () => void;
  zoomBy: (factor: number) => void;
  zoomPercent: () => number;
  /** The page point in the middle of what is on screen (new elements go there). */
  visibleCentre: () => { x: number; y: number } | null;
  /** The current page as a PNG data URL, at about 200 dpi (the printer's own resolution). */
  exportPng: () => string | null;
};

export const TILE_MIME = 'application/x-a4-canvas-tile';

type Props = {
  doc: Doc;
  page: Page;
  selectedId: string;
  /** select: dragging edits elements; hand: dragging moves the page; draw: pen. */
  tool: 'select' | 'draw' | 'hand';
  /** The page cannot be moved or zoomed. */
  viewLocked: boolean;
  brush: { color: string; width: number };
  previewBW: boolean;
  epoch: number;
  apiRef: Ref<SceneApi>;
  onSelect: (id: string) => void;
  onCommit: (info: CommitInfo) => void;
  onStroke: (points: number[]) => void;
  onEditElement: (id: string) => void;
  /** A double-click on empty paper: returns true when it was used (typing into a table cell). */
  onDoubleEmpty?: (at: { x: number; y: number }) => boolean;
  /** mm: the dashed "keep inside" line, 0 for none. */
  safeInset: number;
  /** Photos in the design: the printer dithers the page, so the preview does too. */
  ditherPreview: boolean;
  onDropTile: (tileId: string, at: { x: number; y: number }) => void;
  onDropFiles: (files: File[], at: { x: number; y: number }) => void;
  onZoom: (percent: number) => void;
};

type View = { s: number; x: number; y: number };
type Guides = { vx: number[]; hy: number[] };
type Mode = 'none' | 'move' | 'resize' | 'rotate' | 'view' | 'draw' | 'pinch' | 'empty';

const ACCENT = '#00b451';
const GUIDE = '#e8590c';
const NO_GUIDES: Guides = { vx: [], hy: [] };
/** CSS px per mm at 96 dpi: 100 % zoom shows the page at its real size on a normal screen. */
const PX_PER_MM = 96 / 25.4;
const MAX_ZOOM = 40;

const COARSE = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
/** Screen px: they are divided by the zoom to get mm. */
const HIT_PX = COARSE ? 22 : 11;
const KNOB_PX = 28;
const HANDLE_PX = COARSE ? 7 : 5;
/** A finger is ~40 px wide: touches this close to an element still count as on it. */
const SLOP_PX = COARSE ? 14 : 6;
const SNAP_PX = 7;
const DOUBLE_MS = 340;

function boxOf(el: { x: number; y: number; w: number; h: number; rot: number }): Box {
  return { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot };
}
function toGeo(el: El): Geo {
  return geoOf(el);
}

const CURSOR: Record<string, string> = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', rot: 'grab' };

/** Which side/corner handles exist: thin boxes (a line of text) have no side handles, as in hitHandle. */
function visibleKnobs(box: Box, radius: number, sides = true): HandleKind[] {
  const out: HandleKind[] = ['nw', 'ne', 'se', 'sw'];
  if (!sides) return out;
  if (box.h >= radius * 3) out.push('n', 's');
  if (box.w >= radius * 3) out.push('e', 'w');
  return out;
}

/** A QR code, and an SVG that keeps its proportions, keep their shape: corner handles only. */
function fixedShape(el: El | undefined) {
  return !!el && ((el.type === 'code' && el.kind === 'qr') || (el.type === 'svg' && el.lockAspect !== false));
}

export function Scene(props: Props) {
  const { doc, page, selectedId, tool, brush, previewBW, epoch, apiRef } = props;
  const wrap = useRef<HTMLDivElement>(null);
  const pageLayer = useRef<Konva.Layer>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setViewState] = useState<View>({ s: 1, x: 0, y: 0 });
  const [live, setLive] = useState<Box | null>(null);
  const [guides, setGuides] = useState<Guides>(NO_GUIDES);
  const [pen, setPen] = useState<number[]>([]);

  // Everything a gesture needs is read from refs, so handlers never see stale props.
  const propsRef = useRef(props);
  const viewRef = useRef<View>(view);
  const liveRef = useRef<Box | null>(null);
  const sizeRef = useRef(size);
  const fitted = useRef(true);
  useLayoutEffect(() => {
    propsRef.current = props;
    sizeRef.current = size;
  });

  const g = useRef({
    mode: 'none' as Mode,
    pointers: new Map<number, { x: number; y: number }>(),
    startPx: { x: 0, y: 0 },
    startWorld: { x: 0, y: 0 },
    startView: { s: 1, x: 0, y: 0 } as View,
    startBox: { x: 0, y: 0, w: 0, h: 0, rot: 0 } as Box,
    handle: '' as HandleKind,
    grab: { x: 0, y: 0 },
    moved: false,
    downId: '',
    lastTap: { t: 0, x: 0, y: 0 },
    pinch: { d: 1, a: 0, cx: 0, cy: 0, target: false, base: { x: 0, y: 0, w: 0, h: 0, rot: 0 } as Box, view: { s: 1, x: 0, y: 0 } as View },
    pts: [] as number[],
    space: false,
    panPointer: -1,
  });

  // ---- coalesce view / overlay updates to one per frame ------------------------------------
  const frame = useRef(0);
  const dirty = useRef({ view: false, live: false, guides: false, pen: false });
  const guidesRef = useRef<Guides>(NO_GUIDES);
  const penRef = useRef<number[]>([]);
  const flush = useCallback(() => {
    frame.current = 0;
    const d = dirty.current;
    if (d.view) setViewState({ ...viewRef.current });
    if (d.live) setLive(liveRef.current);
    if (d.guides) setGuides(guidesRef.current);
    if (d.pen) setPen(penRef.current);
    dirty.current = { view: false, live: false, guides: false, pen: false };
  }, []);
  const schedule = useCallback(
    (what: Partial<typeof dirty.current>) => {
      dirty.current = { ...dirty.current, ...what };
      if (!frame.current) frame.current = requestAnimationFrame(flush);
    },
    [flush]
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const setView = useCallback(
    (next: View, userMoved = true) => {
      viewRef.current = next;
      if (userMoved) fitted.current = false;
      schedule({ view: true });
    },
    [schedule]
  );
  const setLiveBox = useCallback(
    (box: Box | null) => {
      liveRef.current = box;
      schedule({ live: true });
    },
    [schedule]
  );
  const setGuideLines = useCallback(
    (next: Guides) => {
      guidesRef.current = next;
      schedule({ guides: true });
    },
    [schedule]
  );

  // ---- size and fit -------------------------------------------------------------------------
  const pad = () => (sizeRef.current.w < 600 ? 14 : 36);
  const fit = useCallback(() => {
    const { w, h } = sizeRef.current;
    if (w < 10 || h < 10) return;
    const f = fitView(w, h, propsRef.current.doc.w, propsRef.current.doc.h, pad());
    fitted.current = true;
    viewRef.current = f;
    schedule({ view: true });
  }, [schedule]);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const read = () => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The page is fitted when it first appears and when its size changes. When only the stage
  // changes (the inspector opens beside it, the window is resized) the zoom is kept: the same
  // point stays in the middle, and the view moves only enough to keep the selected element in sight.
  const lastSize = useRef({ w: 0, h: 0, dw: 0, dh: 0 });
  useEffect(() => {
    if (size.w < 10 || size.h < 10) return;
    const was = lastSize.current;
    lastSize.current = { w: size.w, h: size.h, dw: doc.w, dh: doc.h };
    sizeRef.current = size;
    if (was.w === 0 || was.dw !== doc.w || was.dh !== doc.h) {
      fit();
      return;
    }
    if (was.w === size.w && was.h === size.h) return;
    const v = viewRef.current;
    let next = { s: v.s, x: v.x + (size.w - was.w) / 2, y: v.y + (size.h - was.h) / 2 };
    const p = propsRef.current;
    const sel = p.page.elements.find((e) => e.id === p.selectedId);
    if (sel) next = revealBox(next, size, boxOf(sel), 16);
    if (!sameView(next, v)) {
      viewRef.current = next;
      schedule({ view: true });
    }
  }, [size, doc.w, doc.h, fit, schedule]);

  useEffect(() => {
    props.onZoom(Math.round((view.s / PX_PER_MM) * 100));
    // Only the zoom level is reported.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.s]);

  // ---- helpers ------------------------------------------------------------------------------
  const localPoint = (clientX: number, clientY: number) => {
    const rect = wrap.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };
  const toWorld = (px: number, py: number, v = viewRef.current) => ({ x: (px - v.x) / v.s, y: (py - v.y) / v.s });

  const zoomAt = useCallback(
    (px: number, py: number, factor: number) => {
      const v = viewRef.current;
      const minZoom = Math.max(0.2, fitView(sizeRef.current.w, sizeRef.current.h, propsRef.current.doc.w, propsRef.current.doc.h, 0).s * 0.2);
      const s = Math.min(MAX_ZOOM, Math.max(minZoom, v.s * factor));
      const wx = (px - v.x) / v.s;
      const wy = (py - v.y) / v.s;
      setView({ s, x: px - wx * s, y: py - wy * s });
    },
    [setView]
  );

  useImperativeHandle(
    apiRef,
    () => ({
      locate(clientX, clientY) {
        const el = wrap.current;
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
        return toWorld(clientX - rect.left, clientY - rect.top);
      },
      fit,
      zoomBy(factor) {
        zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, factor);
      },
      zoomPercent: () => Math.round((viewRef.current.s / PX_PER_MM) * 100),
      visibleCentre() {
        const { w, h } = sizeRef.current;
        if (w < 10 || h < 10) return null;
        const d = propsRef.current.doc;
        const c = toWorld(w / 2, h / 2);
        return { x: Math.min(d.w, Math.max(0, c.x)), y: Math.min(d.h, Math.max(0, c.y)) };
      },
      exportPng() {
        const layer = pageLayer.current;
        if (!layer) return null;
        const v = viewRef.current;
        const d = propsRef.current.doc;
        const dpi = 200;
        const ratio = Math.min(6, (d.w / 25.4) * dpi / Math.max(1, d.w * v.s));
        try {
          return layer.toDataURL({ x: v.x, y: v.y, width: d.w * v.s, height: d.h * v.s, pixelRatio: ratio, mimeType: 'image/png' });
        } catch {
          return null;
        }
      },
    }),
    [fit, zoomAt]
  );

  // ---- wheel / trackpad ---------------------------------------------------------------------
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (propsRef.current.viewLocked) return;
      const rect = el.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const lineMode = event.deltaMode === 1;
      const dy = lineMode ? event.deltaY * 16 : event.deltaY;
      // Ctrl/⌘ + wheel is the trackpad pinch (and the usual zoom shortcut). A plain mouse wheel zooms too;
      // a trackpad's two-finger swipe (small, fractional or sideways deltas) pans.
      const mouseWheel = lineMode || (Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 100 && event.deltaX === 0);
      if (event.ctrlKey || event.metaKey || (mouseWheel && !event.shiftKey)) {
        zoomAt(px, py, Math.exp(-dy * (event.ctrlKey ? 0.01 : 0.0016)));
      } else {
        const v = viewRef.current;
        const dx = event.shiftKey && event.deltaX === 0 ? dy : event.deltaX;
        const ddy = event.shiftKey && event.deltaX === 0 ? 0 : dy;
        setView({ ...v, x: v.x - dx, y: v.y - ddy });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setView, zoomAt]);

  // Space held = pan with the mouse.
  useEffect(() => {
    const typing = (target: EventTarget | null) => target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
    const down = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !typing(event.target)) {
        g.current.space = true;
        if (wrap.current) wrap.current.style.cursor = 'grab';
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        g.current.space = false;
        if (wrap.current) wrap.current.style.cursor = '';
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // ---- pointer gestures ---------------------------------------------------------------------
  // Two fingers always zoom and move the page, even with something selected: resizing and
  // turning are done with the handles, so reading small print never changes the design.
  function startPinch() {
    const st = g.current;
    const [a, b] = [...st.pointers.values()];
    st.pinch = {
      d: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      a: Math.atan2(b.y - a.y, b.x - a.x),
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      target: false,
      base: st.startBox,
      view: { ...viewRef.current },
    };
    st.mode = 'pinch';
    setGuideLines(NO_GUIDES);
  }

  function endPointer(event: ReactPointerEvent<HTMLDivElement>, cancelled = false) {
    const st = g.current;
    if (!st.pointers.has(event.pointerId)) return;
    st.pointers.delete(event.pointerId);
    const p = propsRef.current;
    const mode = st.mode;

    if (mode === 'pinch') {
      setLiveBox(null);
      st.mode = 'none';
      st.moved = true;
      return;
    }
    if (st.pointers.size > 0) return;

    st.mode = 'none';
    const wasPan = st.panPointer !== -1;
    st.panPointer = -1;
    if (wasPan && wrap.current) wrap.current.style.cursor = g.current.space ? 'grab' : '';
    setGuideLines(NO_GUIDES);
    if (mode === 'draw') {
      const pts = penRef.current;
      penRef.current = [];
      schedule({ pen: true });
      if (!cancelled && pts.length >= 4) p.onStroke(pts);
      return;
    }
    if ((mode === 'move' || mode === 'resize' || mode === 'rotate') && liveRef.current) {
      const box = liveRef.current;
      setLiveBox(null);
      if (!cancelled && st.moved) p.onCommit({ id: p.selectedId, box, from: st.startBox, how: mode, handle: st.handle });
    } else if (liveRef.current) {
      setLiveBox(null);
    }
    if (cancelled || st.moved || wasPan) return;

    // A tap: select what is under it, or clear; two quick taps edit text or fit the page to the view.
    const now = performance.now();
    const last = st.lastTap;
    const double = now - last.t < DOUBLE_MS && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 24;
    st.lastTap = { t: double ? 0 : now, x: event.clientX, y: event.clientY };
    if (double) {
      if (st.downId) p.onEditElement(st.downId);
      else if (!(p.tool === 'select' && p.onDoubleEmpty?.(toWorld(st.startPx.x, st.startPx.y)))) fit();
      return;
    }
    if ((mode === 'empty' || mode === 'view') && !st.downId && p.tool === 'select') p.onSelect('');
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 1) return;
    const el = wrap.current!;
    el.setPointerCapture(event.pointerId);
    const st = g.current;
    const pt = localPoint(event.clientX, event.clientY);
    st.pointers.set(event.pointerId, pt);

    if (st.pointers.size === 2) {
      // A second finger: pinch (the selected element, or the view) instead of whatever one finger began.
      if (liveRef.current && st.mode !== 'pinch') setLiveBox(null);
      startPinch();
      return;
    }
    if (st.pointers.size > 2) return;

    const p = propsRef.current;
    const v = viewRef.current;
    const w = toWorld(pt.x, pt.y);
    st.startPx = pt;
    st.startWorld = w;
    st.startView = { ...v };
    st.moved = false;
    st.downId = '';
    st.handle = '';

    if (event.button === 1 || ((st.space || p.tool === 'hand') && !p.viewLocked)) {
      st.mode = 'view';
      st.panPointer = event.pointerId;
      el.style.cursor = 'grabbing';
      return;
    }
    // One finger or the mouse on empty space moves nothing: the page only moves with the Hand tool,
    // two fingers, the wheel, or Space + drag.
    st.mode = 'empty';
    if (p.tool === 'hand') return;
    if (p.tool === 'draw') {
      if (w.x >= 0 && w.y >= 0 && w.x <= p.doc.w && w.y <= p.doc.h) {
        st.mode = 'draw';
        penRef.current = [w.x, w.y];
        schedule({ pen: true });
      }
      return;
    }
    const sel = p.page.elements.find((e) => e.id === p.selectedId);
    if (sel && !sel.locked) {
      const b = boxOf(sel);
      const hk = hitHandle(b, w.x, w.y, HIT_PX / v.s, KNOB_PX / v.s, !fixedShape(sel));
      if (hk !== '') {
        st.handle = hk;
        st.startBox = b;
        const hp = handleWorld(b, hk, KNOB_PX / v.s);
        st.grab = { x: hp.x - w.x, y: hp.y - w.y };
        st.mode = hk === 'rot' ? 'rotate' : 'resize';
        st.downId = sel.id;
        setLiveBox(b);
        return;
      }
    }
    const id = hitTestPrefer(p.page.elements.map(toGeo), p.selectedId, w.x, w.y, SLOP_PX / v.s);
    if (id !== '') {
      const target = p.page.elements.find((e) => e.id === id);
      if (target) {
        if (id !== p.selectedId) p.onSelect(id);
        st.startBox = boxOf(target);
        st.mode = 'move';
        st.downId = id;
        setLiveBox(boxOf(target));
      }
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const st = g.current;
    const pt = localPoint(event.clientX, event.clientY);
    if (!st.pointers.has(event.pointerId)) {
      if (event.pointerType === 'mouse' && event.buttons === 0) hover(pt);
      return;
    }
    st.pointers.set(event.pointerId, pt);
    const p = propsRef.current;
    const v = viewRef.current;

    if (st.mode === 'pinch' && st.pointers.size >= 2) {
      const [a, b] = [...st.pointers.values()];
      const d = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const ratio = d / st.pinch.d;
      if (!p.viewLocked) {
        const base = st.pinch.view;
        const s = Math.min(MAX_ZOOM, Math.max(0.2, base.s * ratio));
        const cx = (a.x + b.x) / 2;
        const cy = (a.y + b.y) / 2;
        const wx = (st.pinch.cx - base.x) / base.s;
        const wy = (st.pinch.cy - base.y) / base.s;
        setView({ s, x: cx - wx * s, y: cy - wy * s });
      }
      return;
    }
    if (st.mode === 'none' || st.mode === 'empty') return;

    const dx = pt.x - st.startPx.x;
    const dy = pt.y - st.startPx.y;
    if (!st.moved && Math.hypot(dx, dy) < (event.pointerType === 'mouse' ? 3 : 6)) return;
    st.moved = true;

    if (st.mode === 'view') {
      setView({ s: st.startView.s, x: st.startView.x + dx, y: st.startView.y + dy });
      return;
    }
    const w = toWorld(pt.x, pt.y);
    if (st.mode === 'draw') {
      const pts = penRef.current;
      const lx = pts[pts.length - 2];
      const ly = pts[pts.length - 1];
      if ((w.x - lx) ** 2 + (w.y - ly) ** 2 > (1.2 / v.s) ** 2) {
        penRef.current = [...pts, w.x, w.y];
        schedule({ pen: true });
      }
      return;
    }
    const sb = st.startBox;
    if (st.mode === 'move') {
      const moved: Box = { x: sb.x + (w.x - st.startWorld.x), y: sb.y + (w.y - st.startWorld.y), w: sb.w, h: sb.h, rot: sb.rot };
      const r = event.altKey
        ? { dx: 0, dy: 0, vx: [], hy: [] }
        : snapMove(p.page.elements.map(toGeo), p.selectedId, moved, p.doc.w, p.doc.h, SNAP_PX / v.s, p.safeInset);
      setLiveBox({ x: moved.x + r.dx, y: moved.y + r.dy, w: sb.w, h: sb.h, rot: sb.rot });
      setGuideLines({ vx: r.vx, hy: r.hy });
    } else if (st.mode === 'resize') {
      setLiveBox(resizeBox(sb, st.handle, w.x + st.grab.x, w.y + st.grab.y));
    } else if (st.mode === 'rotate') {
      const cx = sb.x + sb.w / 2;
      const cy = sb.y + sb.h / 2;
      const angle = (Math.atan2(w.y - cy, w.x - cx) * 180) / Math.PI + 90;
      setLiveBox({ x: sb.x, y: sb.y, w: sb.w, h: sb.h, rot: event.altKey ? ((angle % 360) + 360) % 360 : snapAngle(angle) });
    }
  }

  function hover(pt: { x: number; y: number }) {
    const el = wrap.current;
    if (!el || g.current.space) return;
    const p = propsRef.current;
    const v = viewRef.current;
    const w = toWorld(pt.x, pt.y);
    let cursor = p.tool === 'draw' ? 'crosshair' : '';
    if (p.tool === 'select') {
      const sel = p.page.elements.find((e) => e.id === p.selectedId);
      const hk = sel && !sel.locked ? hitHandle(boxOf(sel), w.x, w.y, HIT_PX / v.s, KNOB_PX / v.s, !fixedShape(sel)) : '';
      if (hk !== '') cursor = CURSOR[hk] ?? '';
      else if (hitTestPrefer(p.page.elements.map(toGeo), p.selectedId, w.x, w.y, SLOP_PX / v.s) !== '') cursor = 'move';
    } else if (p.tool === 'hand') {
      cursor = p.viewLocked ? 'not-allowed' : 'grab';
    }
    if (el.style.cursor !== cursor) el.style.cursor = cursor;
  }

  // ---- drops from the tray / desktop --------------------------------------------------------
  function onDragOver(event: DragEvent<HTMLDivElement>) {
    const types = event.dataTransfer.types;
    if (types.includes(TILE_MIME) || types.includes('Files')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const pt = localPoint(event.clientX, event.clientY);
    const at = toWorld(pt.x, pt.y);
    const tile = event.dataTransfer.getData(TILE_MIME);
    if (tile) props.onDropTile(tile, at);
    else if (event.dataTransfer.files.length > 0) props.onDropFiles([...event.dataTransfer.files], at);
  }

  // ---- B&W print preview: what the 1-bit printer will make of it ----------------------------
  // After every draw of the page layer its pixels are turned to pure black and white the way the
  // printer does it: a hard cut at mid-grey, or (designs with photos) Floyd–Steinberg dithering.
  useEffect(() => {
    const layer = pageLayer.current;
    if (!layer || !previewBW) return;
    const onDraw = () => {
      const canvas = layer.getNativeCanvasElement?.() as HTMLCanvasElement | undefined;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true } as CanvasRenderingContext2DSettings);
      if (!canvas || !ctx) return;
      const ratio = canvas.width / Math.max(1, sizeRef.current.w);
      const v = viewRef.current;
      const d = propsRef.current.doc;
      const x0 = Math.max(0, Math.floor(v.x * ratio));
      const y0 = Math.max(0, Math.floor(v.y * ratio));
      const x1 = Math.min(canvas.width, Math.ceil((v.x + d.w * v.s) * ratio));
      const y1 = Math.min(canvas.height, Math.ceil((v.y + d.h * v.s) * ratio));
      if (x1 - x0 < 2 || y1 - y0 < 2) return;
      const image = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
      toOneBit(image, propsRef.current.ditherPreview);
      ctx.putImageData(image, x0, y0);
    };
    layer.on('draw.bw', onDraw);
    layer.batchDraw();
    return () => {
      layer.off('draw.bw');
      layer.batchDraw();
    };
  }, [previewBW, size]);

  // ---- drawing ------------------------------------------------------------------------------
  const selected = page.elements.find((el) => el.id === selectedId);
  const box = selected && tool !== 'draw' ? (live ?? boxOf(selected)) : null;
  const { s } = view;
  const layerProps = { x: view.x, y: view.y, scaleX: s, scaleY: s, listening: false } as const;
  const inset = props.safeInset;

  return (
    <div
      ref={wrap}
      className="cv-stage"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => endPointer(event)}
      onPointerCancel={(event) => endPointer(event, true)}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onContextMenu={(event) => event.preventDefault()}>
      {size.w > 0 ? (
        <Stage width={size.w} height={size.h} listening={false}>
          <Layer {...layerProps}>
            {/* Under the paper: only the part of the selected element that runs off the page shows, in red. */}
            {box ? <Rect x={box.x + box.w / 2} y={box.y + box.h / 2} offsetX={box.w / 2} offsetY={box.h / 2} width={box.w} height={box.h} rotation={box.rot} fill="rgba(217, 48, 37, 0.35)" /> : null}
            <Rect width={doc.w} height={doc.h} fill="#ffffff" shadowColor="rgba(0,0,0,0.3)" shadowBlur={10} shadowOffsetY={2} />
          </Layer>
          <Layer {...layerProps} ref={pageLayer}>
            <PageGroup doc={doc} page={page} selectedId={selectedId} live={live} epoch={epoch} />
          </Layer>
          <Layer {...layerProps}>
            {guides.vx.map((x) => (
              <Line key={`v${x}`} points={[x, -4, x, doc.h + 4]} stroke={GUIDE} strokeWidth={1 / s} />
            ))}
            {guides.hy.map((y) => (
              <Line key={`h${y}`} points={[-4, y, doc.w + 4, y]} stroke={GUIDE} strokeWidth={1 / s} />
            ))}
            {tool === 'draw' && pen.length >= 4 ? <Line points={pen} stroke={brush.color} strokeWidth={brush.width} lineCap="round" lineJoin="round" tension={0.4} /> : null}
            {inset > 0 ? <Rect x={inset} y={inset} width={doc.w - inset * 2} height={doc.h - inset * 2} stroke="#1f6feb" opacity={0.55} strokeWidth={1 / s} dash={[5 / s, 4 / s]} /> : null}
            {box ? <Selection box={box} s={s} locked={!!selected?.locked || tool === 'hand'} sides={!fixedShape(selected)} /> : null}
          </Layer>
        </Stage>
      ) : null}
    </div>
  );
}

function PageGroup({ doc, page, selectedId, live, epoch }: { doc: Doc; page: Page; selectedId: string; live: Box | null; epoch: number }) {
  return (
    <Group clipX={0} clipY={0} clipWidth={doc.w} clipHeight={doc.h}>
      <PageSurface page={page} w={doc.w} h={doc.h} />
      {page.elements.map((el) => (
        <ElementNode key={el.id} el={el} live={el.id === selectedId && !el.locked ? live : null} epoch={epoch} />
      ))}
      {furnitureEls(doc, doc.pages.indexOf(page)).map((el) => (
        <ElementNode key={el.id} el={el} epoch={epoch} />
      ))}
    </Group>
  );
}

function Selection({ box, s, locked, sides }: { box: Box; s: number; locked: boolean; sides: boolean }) {
  const corners = (['nw', 'ne', 'se', 'sw'] as const).map((k) => handleWorld(box, k, 0));
  const line = corners.flatMap((c) => [c.x, c.y]);
  const hit = HIT_PX / s;
  const knobs = locked ? [] : visibleKnobs(box, hit, sides);
  const top = handleWorld(box, 'n', 0);
  const rot = handleWorld(box, 'rot', KNOB_PX / s);
  const r = HANDLE_PX / s;
  return (
    <>
      <Line points={line} closed stroke={ACCENT} strokeWidth={1.4 / s} dash={locked ? [4 / s, 3 / s] : undefined} />
      {locked ? null : (
        <>
          <Line points={[top.x, top.y, rot.x, rot.y]} stroke={ACCENT} strokeWidth={1.4 / s} />
          {knobs.map((k) => {
            const p = handleWorld(box, k, 0);
            return <Circle key={k} x={p.x} y={p.y} radius={r} fill="#ffffff" stroke={ACCENT} strokeWidth={1.4 / s} />;
          })}
          <Circle x={rot.x} y={rot.y} radius={r * 1.25} fill="#ffffff" stroke={ACCENT} strokeWidth={1.4 / s} />
        </>
      )}
    </>
  );
}

/** Pure black and white, as the printer makes it: a cut at mid-grey, or Floyd–Steinberg dithering. */
function toOneBit(image: ImageData, dither: boolean) {
  const { data, width, height } = image;
  const grey = new Float32Array(width * height);
  for (let i = 0, p = 0; p < grey.length; i += 4, p += 1) {
    const a = data[i + 3] / 255;
    // Transparent pixels are paper.
    grey[p] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * a + 255 * (1 - a);
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      const old = grey[p];
      const bit = old < 128 ? 0 : 255;
      if (dither) {
        const err = old - bit;
        if (x + 1 < width) grey[p + 1] += (err * 7) / 16;
        if (y + 1 < height) {
          if (x > 0) grey[p + width - 1] += (err * 3) / 16;
          grey[p + width] += (err * 5) / 16;
          if (x + 1 < width) grey[p + width + 1] += err / 16;
        }
      }
      const i = p * 4;
      data[i] = bit;
      data[i + 1] = bit;
      data[i + 2] = bit;
      data[i + 3] = 255;
    }
  }
}
