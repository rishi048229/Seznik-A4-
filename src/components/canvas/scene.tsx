import { Canvas, ColorMatrix, Group, Paint, Path, Rect, Shadow, Skia, type SkTypefaceFontProvider } from '@shopify/react-native-skia';
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors } from '@/constants/theme';
import { fitView, handleWorld, hitHandle, hitTestPrefer, resizeBox, scaleBox, snapAngle, snapMove, type Box, type Geo } from '@/lib/canvas/geometry';
import { PRINT_PREVIEW_MATRIX } from '@/lib/canvas/image-matrix';
import { revealBox, sameView, type View as ViewState } from '@/lib/canvas/viewport';
import type { Doc, El } from '@/lib/canvas/types';

import { ElementBody, PageSurface } from './nodes';
import {
  boxOf,
  geoById,
  guidesPath,
  HIT_PX,
  KNOB_PX,
  knobsPath,
  livePenPath,
  MODE_DRAW,
  MODE_MOVE,
  MODE_NONE,
  MODE_RESIZE,
  MODE_ROTATE,
  MODE_VIEW,
  outlinePath,
  previewTransform,
  SLOP_PX,
  SNAP_PX,
  staticTransform,
  toGeo,
  viewTransform,
} from './scene-math';

export type SceneApi = {
  /** Fit the page in the view. */
  fit: () => void;
  /** A screen point (window coordinates) as mm on the page, or null when it is off the canvas. */
  locate: (absX: number, absY: number) => Promise<{ x: number; y: number } | null>;
};

export type CommitInfo = { id: string; box: Box; from: Box; how: 'move' | 'resize' | 'rotate' | 'pinch'; handle: string };

type Props = {
  doc: Doc;
  pageIndex: number;
  selectedId: string;
  /** select: one finger edits elements; hand: one finger moves the page; draw: pen. */
  tool: 'select' | 'draw' | 'hand';
  /** The page cannot be moved or zoomed at all. */
  viewLocked: boolean;
  brushColor: string;
  brushWidth: number;
  previewBW: boolean;
  provider: SkTypefaceFontProvider | null;
  onSelect: (id: string) => void;
  onCommit: (info: CommitInfo) => void;
  onEditText: (id: string) => void;
  onStroke: (points: number[]) => void;
  ref?: Ref<SceneApi>;
};

const PAD = 22;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 12;
const GUIDE = '#FF2E93';
const DOUBLE_TAP_MS = 320;

const NONE_GUIDES = { vx: [] as number[], hy: [] as number[] };

/**
 * The design surface: the page and its elements drawn by Skia (GPU), moved by gestures that run
 * on the UI thread. Positions are in mm; the whole page sits under one zoom/pan transform.
 */
/** Clock read for gesture handlers, kept out of the render body. */
function nowMs() {
  'worklet';
  return Date.now();
}

export function Scene({ doc, pageIndex, selectedId, tool, viewLocked, brushColor, brushWidth, previewBW, provider, onSelect, onCommit, onEditText, onStroke, ref }: Props) {
  const page = doc.pages[pageIndex] ?? doc.pages[0];
  const selected: El | undefined = page.elements.find((el) => el.id === selectedId);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const container = useRef<ComponentRef<typeof View>>(null);

  // View (zoom/pan) — px per mm and the page's top-left on screen.
  const vs = useSharedValue(1);
  const vx = useSharedValue(0);
  const vy = useSharedValue(0);
  // What the gestures read.
  const geos = useSharedValue<Geo[]>([]);
  const selId = useSharedValue('');
  const selLocked = useSharedValue(false);
  const toolSV = useSharedValue<'select' | 'draw' | 'hand'>('select');
  const lockSV = useSharedValue(false);
  // A QR code keeps its shape: it has corner handles only.
  const selFixed = useSharedValue(false);
  const pageSize = useSharedValue({ w: doc.w, h: doc.h });
  // The selected element's box while it is being edited.
  const live = useSharedValue<Box>({ x: 0, y: 0, w: 1, h: 1, rot: 0 });
  const guides = useSharedValue(NONE_GUIDES);
  const drawPts = useSharedValue<number[]>([]);
  // Gesture bookkeeping.
  const mode = useSharedValue(MODE_NONE);
  const handle = useSharedValue('');
  const startBox = useSharedValue<Box>({ x: 0, y: 0, w: 1, h: 1, rot: 0 });
  const startPt = useSharedValue({ x: 0, y: 0 });
  const grab = useSharedValue({ x: 0, y: 0 });
  const startView = useSharedValue({ x: 0, y: 0 });
  const pinchBase = useSharedValue<Box>({ x: 0, y: 0, w: 1, h: 1, rot: 0 });
  const pinchView = useSharedValue({ s: 1, x: 0, y: 0 });
  const rotBase = useSharedValue(0);
  const pinchTarget = useSharedValue(false);
  const pinchPending = useSharedValue(false);
  const lastTap = useSharedValue({ t: 0, x: 0, y: 0 });

  const sx = selected?.x ?? 0;
  const sy = selected?.y ?? 0;
  const sw = selected?.w ?? 1;
  const sh = selected?.h ?? 1;
  const sr = selected?.rot ?? 0;
  const locked = !!selected?.locked;
  // Corner handles only (they scale evenly): square QR codes and SVGs that keep their proportions.
  const fixedShape = (selected?.type === 'code' && selected.kind === 'qr') || (selected?.type === 'svg' && selected.lockAspect !== false);

  useEffect(() => {
    geos.set(page.elements.map(toGeo));
  }, [page.elements, geos]);
  useEffect(() => {
    selId.set(selected ? selected.id : '');
    selLocked.set(locked);
    selFixed.set(fixedShape);
    // Do not pull the box back under a gesture that is still running.
    if (selected && mode.get() === MODE_NONE) live.set({ x: sx, y: sy, w: sw, h: sh, rot: sr });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, sx, sy, sw, sh, sr, locked, fixedShape, selected === undefined]);
  useEffect(() => {
    toolSV.set(tool);
  }, [tool, toolSV]);
  useEffect(() => {
    lockSV.set(viewLocked);
  }, [viewLocked, lockSV]);
  useEffect(() => {
    pageSize.set({ w: doc.w, h: doc.h });
  }, [doc.w, doc.h, pageSize]);

  const fit = useCallback(
    (animated = true) => {
      if (size.w <= 0 || size.h <= 0) return;
      const f = fitView(size.w, size.h, doc.w, doc.h, PAD);
      if (animated) {
        vs.set(withTiming(f.s, { duration: 200 }));
        vx.set(withTiming(f.x, { duration: 200 }));
        vy.set(withTiming(f.y, { duration: 200 }));
      } else {
        vs.set(f.s);
        vx.set(f.x);
        vy.set(f.y);
      }
    },
    [size.w, size.h, doc.w, doc.h, vs, vx, vy]
  );

  // The page is fitted once when it first appears and when its size changes. When only the stage
  // changes (the tray swaps for the inspector, the keyboard or a sheet opens) the view stays put:
  // it moves just enough to keep the selected element visible and returns when the room comes back.
  const seen = useRef({ w: 0, h: 0, dw: 0, dh: 0 });
  const parked = useRef<ViewState | null>(null);
  const shown = useRef<ViewState | null>(null);
  useEffect(() => {
    if (size.w <= 0 || size.h <= 0) return;
    const was = seen.current;
    seen.current = { w: size.w, h: size.h, dw: doc.w, dh: doc.h };
    if (was.w === 0 || was.dw !== doc.w || was.dh !== doc.h) {
      parked.current = null;
      shown.current = null;
      fit(was.w !== 0);
      return;
    }
    if (was.w === size.w && was.h === size.h) return;
    const here: ViewState = { s: vs.get(), x: vx.get(), y: vy.get() };
    const shrank = size.h < was.h || size.w < was.w;
    if (shrank) {
      const box = live.get();
      const reveal = selId.get() !== '' ? revealBox(here, size, box, 16) : here;
      if (!sameView(reveal, here)) {
        parked.current ??= here;
        shown.current = reveal;
        vx.set(withTiming(reveal.x, { duration: 180 }));
        vy.set(withTiming(reveal.y, { duration: 180 }));
      }
    } else if (parked.current && shown.current && sameView(here, shown.current)) {
      const back = parked.current;
      parked.current = null;
      shown.current = null;
      vx.set(withTiming(back.x, { duration: 180 }));
      vy.set(withTiming(back.y, { duration: 180 }));
    } else {
      parked.current = null;
      shown.current = null;
    }
  }, [size, doc.w, doc.h, fit, vs, vx, vy, live, selId]);

  useImperativeHandle(
    ref,
    () => ({
      fit: () => fit(true),
      locate: (absX, absY) =>
        new Promise((resolve) => {
          const node = container.current;
          if (!node) return resolve(null);
          node.measureInWindow((ox, oy, w, h) => {
            const lx = absX - ox;
            const ly = absY - oy;
            if (lx < 0 || ly < 0 || lx > w || ly > h) return resolve(null);
            resolve({ x: (lx - vx.get()) / vs.get(), y: (ly - vy.get()) / vs.get() });
          });
        }),
    }),
    [fit, vs, vx, vy]
  );

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ w: Math.round(width), h: Math.round(height) });
  }

  // ---- gestures (UI thread) ---------------------------------------------------------------

  const tap = Gesture.Tap()
    .maxDistance(12)
    .onEnd((e, success) => {
      'worklet';
      if (!success || toolSV.get() !== 'select') return;
      const s = vs.get();
      const wx = (e.x - vx.get()) / s;
      const wy = (e.y - vy.get()) / s;
      const sel = selId.get();
      if (sel !== '' && !selLocked.get() && hitHandle(live.get(), wx, wy, HIT_PX / s, KNOB_PX / s, !selFixed.get()) !== '') return;
      const id = hitTestPrefer(geos.get(), sel, wx, wy, SLOP_PX / s);
      const now = nowMs();
      const last = lastTap.get();
      const double = now - last.t < DOUBLE_TAP_MS && Math.abs(e.x - last.x) < 24 && Math.abs(e.y - last.y) < 24;
      lastTap.set({ t: double ? 0 : now, x: e.x, y: e.y });
      if (double) {
        if (id !== '') scheduleOnRN(onEditText, id);
        else scheduleOnRN(fit, true);
        return;
      }
      selId.set(id);
      scheduleOnRN(onSelect, id);
    });

  const pan = Gesture.Pan()
    .minDistance(3)
    .maxPointers(1)
    .onStart((e) => {
      'worklet';
      const s = vs.get();
      const wx = (e.x - e.translationX - vx.get()) / s;
      const wy = (e.y - e.translationY - vy.get()) / s;
      startPt.set({ x: wx, y: wy });
      startView.set({ x: vx.get(), y: vy.get() });
      // One finger on empty space does nothing: the page only moves with the Hand tool or two fingers.
      mode.set(MODE_NONE);
      if (toolSV.get() === 'hand') {
        if (!lockSV.get()) mode.set(MODE_VIEW);
        return;
      }
      if (toolSV.get() === 'draw') {
        const ps = pageSize.get();
        if (wx >= 0 && wy >= 0 && wx <= ps.w && wy <= ps.h) {
          drawPts.set([wx, wy]);
          mode.set(MODE_DRAW);
        }
        return;
      }
      const sel = selId.get();
      if (sel !== '' && !selLocked.get()) {
        const b = live.get();
        const hk = hitHandle(b, wx, wy, HIT_PX / s, KNOB_PX / s, !selFixed.get());
        if (hk !== '') {
          handle.set(hk);
          startBox.set(b);
          // Keep the finger's offset from the handle's centre, so the box does not jump.
          const hp = handleWorld(b, hk, KNOB_PX / s);
          grab.set({ x: hp.x - wx, y: hp.y - wy });
          mode.set(hk === 'rot' ? MODE_ROTATE : MODE_RESIZE);
          return;
        }
      }
      const id = hitTestPrefer(geos.get(), sel, wx, wy, SLOP_PX / s);
      if (id !== '') {
        const g = geoById(geos.get(), id);
        if (g !== null) {
          if (id !== sel) {
            selId.set(id);
            selLocked.set(false);
            live.set({ x: g.x, y: g.y, w: g.w, h: g.h, rot: g.rot });
            scheduleOnRN(onSelect, id);
          }
          startBox.set(id === sel ? live.get() : { x: g.x, y: g.y, w: g.w, h: g.h, rot: g.rot });
          mode.set(MODE_MOVE);
        }
      }
    })
    .onUpdate((e) => {
      'worklet';
      const m = mode.get();
      if (m === MODE_NONE) return;
      if (m === MODE_VIEW) {
        vx.set(startView.get().x + e.translationX);
        vy.set(startView.get().y + e.translationY);
        return;
      }
      const s = vs.get();
      const sp = startPt.get();
      const wx = sp.x + e.translationX / s;
      const wy = sp.y + e.translationY / s;
      if (m === MODE_DRAW) {
        const pts = drawPts.get();
        const lx = pts[pts.length - 2];
        const ly = pts[pts.length - 1];
        const dx = wx - lx;
        const dy = wy - ly;
        if (dx * dx + dy * dy > (1.2 / s) * (1.2 / s)) drawPts.set([...pts, wx, wy]);
        return;
      }
      const sb = startBox.get();
      if (m === MODE_MOVE) {
        const ps = pageSize.get();
        const moved: Box = { x: sb.x + (wx - sp.x), y: sb.y + (wy - sp.y), w: sb.w, h: sb.h, rot: sb.rot };
        const r = snapMove(geos.get(), selId.get(), moved, ps.w, ps.h, SNAP_PX / s);
        live.set({ x: moved.x + r.dx, y: moved.y + r.dy, w: sb.w, h: sb.h, rot: sb.rot });
        guides.set({ vx: r.vx, hy: r.hy });
        return;
      }
      if (m === MODE_RESIZE) {
        live.set(resizeBox(sb, handle.get() as 'nw', wx + grab.get().x, wy + grab.get().y));
        return;
      }
      if (m === MODE_ROTATE) {
        const cx = sb.x + sb.w / 2;
        const cy = sb.y + sb.h / 2;
        const angle = (Math.atan2(wy - cy, wx - cx) * 180) / Math.PI + 90;
        live.set({ x: sb.x, y: sb.y, w: sb.w, h: sb.h, rot: snapAngle(angle) });
      }
    })
    .onFinalize(() => {
      'worklet';
      const m = mode.get();
      mode.set(MODE_NONE);
      guides.set(NONE_GUIDES);
      if (m === MODE_DRAW) {
        const pts = drawPts.get();
        drawPts.set([]);
        if (pts.length >= 2) scheduleOnRN(onStroke, pts);
        return;
      }
      if (m === MODE_MOVE || m === MODE_RESIZE || m === MODE_ROTATE) {
        const how = m === MODE_MOVE ? 'move' : m === MODE_RESIZE ? 'resize' : 'rotate';
        scheduleOnRN(onCommit, { id: selId.get(), box: live.get(), from: startBox.get(), how, handle: handle.get() });
      }
    });

  const twoPan = Gesture.Pan()
    .minPointers(2)
    .maxPointers(2)
    .onChange((e) => {
      'worklet';
      // Two fingers on a selected element pinch and twist it; they never drag the page under it.
      if (lockSV.get()) return;
      const editing = selId.get() !== '' && !selLocked.get() && toolSV.get() === 'select';
      if (editing) return;
      vx.set(vx.get() + e.changeX);
      vy.set(vy.get() + e.changeY);
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      'worklet';
      const onElement = selId.get() !== '' && !selLocked.get() && toolSV.get() === 'select';
      pinchTarget.set(onElement);
      pinchBase.set(live.get());
      pinchPending.set(onElement);
      pinchView.set({ s: vs.get(), x: vx.get(), y: vy.get() });
    })
    .onUpdate((e) => {
      'worklet';
      if (pinchTarget.get()) {
        const b = scaleBox(pinchBase.get(), e.scale);
        live.set({ x: b.x, y: b.y, w: b.w, h: b.h, rot: live.get().rot });
        return;
      }
      if (lockSV.get() || toolSV.get() === 'draw') return;
      const base = pinchView.get();
      const next = Math.min(MAX_ZOOM * 4, Math.max(MIN_ZOOM, base.s * e.scale));
      const wx = (e.focalX - base.x) / base.s;
      const wy = (e.focalY - base.y) / base.s;
      vs.set(next);
      vx.set(e.focalX - wx * next);
      vy.set(e.focalY - wy * next);
    })
    .onFinalize(() => {
      'worklet';
      if (pinchPending.get()) {
        pinchPending.set(false);
        scheduleOnRN(onCommit, { id: selId.get(), box: live.get(), from: pinchBase.get(), how: 'pinch', handle: '' });
      }
    });

  const rotation = Gesture.Rotation()
    .onStart(() => {
      'worklet';
      rotBase.set(live.get().rot);
    })
    .onUpdate((e) => {
      'worklet';
      if (!pinchTarget.get()) return;
      const b = live.get();
      live.set({ x: b.x, y: b.y, w: b.w, h: b.h, rot: snapAngle(rotBase.get() + (e.rotation * 180) / Math.PI) });
    })
    .onFinalize(() => {
      'worklet';
      if (pinchPending.get()) {
        pinchPending.set(false);
        scheduleOnRN(onCommit, { id: selId.get(), box: live.get(), from: pinchBase.get(), how: 'pinch', handle: '' });
      }
    });

  const gesture = Gesture.Race(tap, Gesture.Simultaneous(pan, twoPan, pinch, rotation));

  // ---- drawing ----------------------------------------------------------------------------

  const world = useDerivedValue(() => viewTransform(vx.get(), vy.get(), vs.get()));
  const outline = useDerivedValue(() => outlinePath(live.get(), vs.get(), selId.get() !== ''));
  const knobs = useDerivedValue(() => knobsPath(live.get(), vs.get(), selId.get() !== '', !selFixed.get()));
  const guideLines = useDerivedValue(() => guidesPath(guides.get().vx, guides.get().hy, pageSize.get().w, pageSize.get().h));
  const pen = useDerivedValue(() => livePenPath(drawPts.get()));
  const hairline = useDerivedValue(() => 1.2 / vs.get());
  const guideWidth = useDerivedValue(() => 1 / vs.get());
  const knobRing = useDerivedValue(() => 1.4 / vs.get());
  const penWidth = brushWidth;
  const accent = Colors.light.primary;

  const bw = previewBW ? (
    <Paint>
      <ColorMatrix matrix={PRINT_PREVIEW_MATRIX} />
    </Paint>
  ) : undefined;
  const paper = Skia.XYWHRect(0, 0, doc.w, doc.h);

  return (
    <View ref={container} style={styles.fill} onLayout={onLayout} collapsable={false}>
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <Canvas style={styles.fill} pointerEvents="none">
            <Group transform={world}>
              <Rect x={0} y={0} width={doc.w} height={doc.h} color="#FFFFFF">
                <Shadow dx={0} dy={1.2} blur={3} color="rgba(0,0,0,0.28)" />
              </Rect>
              <Group layer={bw}>
                <Group clip={paper}>
                  <PageSurface page={page} w={doc.w} h={doc.h} />
                  {page.elements.map((el) =>
                    el.id === selectedId && !el.locked ? (
                      <LiveElement key={el.id} el={el} live={live} provider={provider} />
                    ) : (
                      <Group key={el.id} transform={staticTransform(boxOf(el))} opacity={el.opacity}>
                        <ElementBody el={el} provider={provider} />
                      </Group>
                    )
                  )}
                </Group>
              </Group>
              {tool === 'draw' ? <Path path={pen} color={brushColor} style="stroke" strokeWidth={penWidth} strokeCap="round" strokeJoin="round" /> : null}
              <Path path={guideLines} color={GUIDE} style="stroke" strokeWidth={guideWidth} />
              {selected && tool !== 'draw' ? (
                <>
                  <Path path={outline} color={accent} style="stroke" strokeWidth={hairline} />
                  {locked || tool === 'hand' ? null : (
                    <>
                      <Path path={knobs} color="#FFFFFF" />
                      <Path path={knobs} color={accent} style="stroke" strokeWidth={knobRing} />
                    </>
                  )}
                </>
              ) : null}
            </Group>
          </Canvas>
        </View>
      </GestureDetector>
    </View>
  );
}

function LiveElement({ el, live, provider }: { el: El; live: SharedValue<Box>; provider: SkTypefaceFontProvider | null }) {
  const transform = useDerivedValue(() => previewTransform(el.w, el.h, live.get()), [el.w, el.h]);
  return (
    <Group transform={transform} opacity={el.opacity}>
      <ElementBody el={el} provider={provider} />
    </Group>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
