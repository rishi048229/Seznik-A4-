import { Morph, ArrowLeft, Check, Cloud, Contrast, Download, FileSpreadsheet, Hand, Lock, LockOpen, Maximize, Minus, MoreHorizontal, Plus, Printer, Redo2, Ruler, Undo2, UserRound } from '~/components/icons/glyph';
import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { getTattooById } from '@/constants/tattoos/catalog';
import { cellAt, cellTextSize, textForCell, textInCell } from '@/lib/canvas/cells';
import { fixDocCodes, normalizeCode } from '@/lib/canvas/code';
import { estimateTextHeight, makeCode, makeDraw, makeImage, makeSvg, makeText, placeNew } from '@/lib/canvas/factory';
import type { PageFurniture } from '@/lib/canvas/furniture';
import { safeInset } from '@/lib/canvas/html';
import { fillMyDetails, hasDetails, type MyDetails } from '@/lib/canvas/my-details';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import {
  addElement,
  addPage,
  alignToPage,
  deletePage,
  duplicateElement,
  duplicatePage,
  findEl,
  insertElement,
  movePage,
  patchElement,
  removeElement,
  reorder,
  resizeDoc,
  setPage,
  tooSmallAfterResize,
  type AlignTo,
  type Order,
} from '@/lib/canvas/ops';
import { presetById } from '@/lib/canvas/pages';
import { canUsePremium } from '@/lib/canvas/plan';
import { importSvg, startSize } from '@/lib/canvas/svg';
import { TEMPLATES, blankDoc, templateById } from '@/lib/canvas/templates';
import { tileElement } from '@/lib/canvas/tile';
import type { Doc, El, ImageEl, Page, TextEl } from '@/lib/canvas/types';
import { clamp, uid } from '@/lib/canvas/types';
import { sanitizeDoc } from '@/lib/canvas/validate';

import { isImageFile, readPhoto } from '~/lib/canvas-export';
import { loadDoc, onRemoteDoc, saveConflictCopy, saveDoc } from '~/lib/canvas-store';
import { startSync, useSync } from '~/lib/sync/manager';
import { storedMode } from '~/lib/sync/status';

import { Inspector } from './Inspector';
import { MyDetailsDialog, loadMyDetails, PrintDialog, SizeDialog } from './Dialogs';
import { PageStrip } from './Sketch';
import { Scene, type CommitInfo, type SceneApi } from './Scene';
import { Tray, type Brush, type TouchDrag } from './Tray';
import { getTile, type TrayTab } from './tiles';
import { measureTextHeightMm, useFontEpoch } from './render';
import './canvas.css';

/** Opened now and then, and it brings the PDF writer with it. */
const BulkFill = lazy(() => import('./BulkFill').then((m) => ({ default: m.BulkFill })));

const LAYOUT_KEYS = ['text', 'font', 'size', 'bold', 'italic', 'lineHeight', 'letterSpacing', 'w'] as const;

function measure(el: TextEl) {
  const h = measureTextHeightMm(el);
  return h > 0 ? h : estimateTextHeight(el);
}

/** `null`: a design link whose design is not in this browser. */
async function startDoc(id: string, search: URLSearchParams): Promise<Doc | null> {
  if (id !== 'new') {
    const raw = await loadDoc(id);
    // A design synced from another device or an older version may be damaged: repair what can be, or fail clearly.
    const saved = raw ? sanitizeDoc(raw) : null;
    if (saved) {
      // Flash designs live in the site's bundle; their file name changes between builds, so look it up again.
      for (const page of saved.pages) {
        for (const el of page.elements) {
          if (el.type === 'image' && el.tattooId) {
            const design = getTattooById(el.tattooId);
            if (design) el.uri = String(design.image);
          }
        }
      }
      return saved;
    }
    return null;
  }
  const template = TEMPLATES.find((t) => t.id === search.get('template'));
  if (template) return template.build();
  const preset = presetById(search.get('preset') ?? 'a4');
  if (preset) return blankDoc(preset.id);
  return blankDoc('custom', { w: Number(search.get('w')) || 210, h: Number(search.get('h')) || 297 });
}

/** An .svg file goes in as a vector drawing, not as a photo. */
export const isSvgFile = (file: File) => file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);

const hasContent = (doc: Doc) => doc.pages.some((page) => page.elements.length > 0) || doc.name !== 'Untitled design';

/** How long a premium link waits for the account to load before treating the visitor as Free. */
const ACCOUNT_WAIT_MS = 6000;

export function CanvasEditor() {
  const { id = 'new' } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const sync = useSync();
  const [hist, setHist] = useState<History<Doc> | null>(null);
  const [failed, setFailed] = useState(false);
  const [missing, setMissing] = useState(false);
  const [waitedOut, setWaitedOut] = useState(false);
  const loadedFor = useRef('');
  const premium = id === 'new' ? templateById(search.get('template')) : undefined;
  // Without cloud mode there is no signed-in account, so a premium link never waits for one.
  const cloud = storedMode().mode === 'cloud';
  const needsAccount = !!premium?.premium && cloud && !sync.ready && !waitedOut;

  useEffect(() => {
    if (!needsAccount) return;
    void startSync().catch(() => undefined);
    const timer = window.setTimeout(() => setWaitedOut(true), ACCOUNT_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [needsAccount]);

  useEffect(() => {
    // A premium template opened by link on a Free (or signed-out) account goes to its preview and the upgrade offer.
    if (premium?.premium) {
      if (needsAccount) return;
      if (!cloud || !canUsePremium(sync.user?.plan)) {
        navigate(`/canvas?preview=${premium.id}`, { replace: true });
        return;
      }
    }
    // The route changes from /canvas/new to /canvas/<id> on the first save: that is not a new design.
    if (hist && (loadedFor.current === id || hist.present.id === id)) {
      loadedFor.current = id;
      return;
    }
    let alive = true;
    loadedFor.current = id;
    startDoc(id, search)
      .then((doc) => {
        if (!alive) return;
        setMissing(!doc);
        if (doc) setHist(makeHistory(fixDocCodes(doc)));
      })
      .catch(() => alive && setFailed(true));
    // A design made on another device can still be on its way: open it as soon as sync brings it.
    const stop = onRemoteDoc((remote) => {
      if (!alive || remote.id !== id) return;
      try {
        const doc = fixDocCodes(sanitizeDoc(remote));
        setHist((current) => current ?? makeHistory(doc));
      } catch {
        setFailed(true);
      }
    });
    return () => {
      alive = false;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, needsAccount]);

  useLayoutEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  if (!hist) {
    return createPortal(
      <div className="cv-editor cv-loading">
        {failed ? (
          <p>
            This design could not be opened: it may be damaged. <Link to="/canvas">Back to Canvas</Link>
          </p>
        ) : missing ? (
          <div className="cv-missing">
            <b>Design not found</b>
            <p>It is not in this browser. It may have been deleted, or it was made on another device and has not synced here yet.</p>
            <div>
              <Link to="/canvas" className="btn btn-primary">
                My designs
              </Link>
              <a href="/canvas/new" className="btn btn-ghost">
                New design
              </a>
            </div>
          </div>
        ) : (
          <p>Opening…</p>
        )}
      </div>,
      document.body,
    );
  }
  return <Editor hist={hist} setHist={setHist as (next: (h: History<Doc>) => History<Doc>) => void} />;
}

type Notice = { text: string; action?: { label: string; run: () => void } };

function Editor({ hist, setHist }: { hist: History<Doc>; setHist: (next: (h: History<Doc>) => History<Doc>) => void }) {
  const doc = hist.present;
  const epoch = useFontEpoch();
  const sync = useSync();

  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [tab, setTab] = useState<TrayTab>('text');
  const [brush, setBrush] = useState<Brush>({ color: '#000000', width: 0.8 });
  const [previewBW, setPreviewBW] = useState(false);
  const [hand, setHand] = useState(false);
  const [viewLocked, setViewLocked] = useState(false);
  const [safeGuide, setSafeGuide] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [printOpen, setPrintOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusText, setFocusText] = useState(0);
  const [ghost, setGhost] = useState<TouchDrag>(null);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [clash, setClash] = useState('');
  const sceneRef = useRef<SceneApi>(null);
  const clipboard = useRef<El | null>(null);

  const pi = clamp(pageIndex, 0, doc.pages.length - 1);
  const page: Page = doc.pages[pi];
  const selected = selectedId ? findEl(doc, pi, selectedId) : undefined;
  const tool: 'select' | 'draw' = tab === 'draw' ? 'draw' : 'select';
  const sceneTool: 'select' | 'draw' | 'hand' = tool === 'draw' ? 'draw' : hand ? 'hand' : 'select';
  const modalOpen = printOpen || sizeOpen || detailsOpen || listOpen;
  // The page strip and the tray follow the design a beat behind, so typing stays quick in big designs.
  const lazyDoc = useDeferredValue(doc);
  const lazyPage = lazyDoc.pages[clamp(pi, 0, lazyDoc.pages.length - 1)] ?? page;
  const hasPhotos = useMemo(() => doc.pages.some((p) => p.elements.some((el) => el.type === 'image')), [doc.pages]);

  const apply = useCallback((fn: (d: Doc) => Doc, key = '') => setHist((h) => commit(h, fn(h.present), key)), [setHist]);

  const flash = useCallback((text: string, action?: Notice['action']) => {
    setNotice({ text, action });
    window.setTimeout(() => setNotice((current) => (current?.text === text ? null : current)), action ? 6000 : 2600);
  }, []);

  /* ---------- saving, and changes from other devices ---------- */
  const latest = useRef(doc);
  useLayoutEffect(() => {
    latest.current = doc;
  }, [doc]);
  const dirty = useRef(false);
  const first = useRef(true);
  /** updatedAt of the version this editor started from (or last saved): newer ones came from elsewhere. */
  const base = useRef(doc.updatedAt);
  /** Already in storage: from then on every change is saved, emptying the page too. */
  const kept = useRef(useParams().id === doc.id);
  /** The next change is a newer copy loaded from another device: it is already saved. */
  const skipSave = useRef(false);

  const persist = useCallback(async (next: Doc) => {
    // Another device may have saved a newer version since this one was opened: keep it as a copy, never overwrite it.
    const stored = await loadDoc(next.id).catch(() => null);
    if (stored && stored.updatedAt > base.current + 1) {
      await saveConflictCopy(sanitizeDoc(stored));
      setClash(stored.name);
    }
    const out = await saveDoc(next);
    base.current = out.updatedAt;
    kept.current = true;
    return out;
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    dirty.current = true;
    if (!hasContent(doc) && !kept.current) return;
    setSaved('saving');
    const timer = window.setTimeout(() => {
      persist(doc)
        .then(() => {
          // Edited again while this was being written: that change still has to be saved.
          if (latest.current === doc) dirty.current = false;
          setSaved('saved');
          // Show the design's own address without a router navigation: the shell remounts a page whenever the path changes.
          const path = `/canvas/${doc.id}`;
          if (window.location.pathname !== path) window.history.replaceState(window.history.state, '', path);
        })
        .catch(() => setSaved('failed'));
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);
  useEffect(() => {
    const flushNow = () => {
      if (dirty.current && (hasContent(latest.current) || kept.current)) {
        dirty.current = false;
        persist(latest.current).catch(() => {
          dirty.current = true;
        });
      }
    };
    window.addEventListener('pagehide', flushNow);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      flushNow();
    };
  }, [persist]);

  // A newer copy synced in from the phone (or another tab): load it when nothing here is unsaved,
  // otherwise keep both (theirs as a copy) so neither side's work is lost.
  useEffect(
    () =>
      onRemoteDoc((remote) => {
        if (remote.id !== latest.current.id || remote.updatedAt <= base.current) return;
        let fresh: Doc;
        try {
          fresh = fixDocCodes(sanitizeDoc(remote));
        } catch {
          return;
        }
        base.current = remote.updatedAt;
        if (!dirty.current) {
          skipSave.current = true;
          setHist(() => makeHistory(fresh));
          setSelectedId('');
          flash('Updated with the changes made on your other device');
        } else {
          void saveConflictCopy(fresh)
            .then(() => setClash(fresh.name))
            .catch(() => setSaved('failed'));
        }
      }),
    [flash, setHist],
  );

  /* ---------- editing ---------- */
  const patchById = useCallback(
    (id: string, patch: Partial<El>, key = '') => {
      apply((d) => {
        const index = clamp(pageIndex, 0, d.pages.length - 1);
        const el = findEl(d, index, id);
        if (!el) return d;
        let next = patch;
        if (el.type === 'text' && LAYOUT_KEYS.some((k) => k in patch)) {
          const merged = { ...el, ...patch } as TextEl;
          next = { ...patch, h: Math.max(2, measure(merged)) } as Partial<El>;
        }
        if (el.type === 'code') {
          // A QR code stays square and no code goes below what the printer can draw.
          next = { ...patch, ...normalizeCode({ ...el, ...patch } as typeof el) } as Partial<El>;
        }
        return patchElement(d, index, id, next);
      }, key ? `${id}:${key}` : '');
    },
    [apply, pageIndex],
  );

  const insert = useCallback(
    (el: El, at?: { x: number; y: number }) => {
      const sized: El = el.type === 'text' ? ({ ...el, h: Math.max(2, measure(el)) } as El) : el;
      // Frames go to the back where they were made; the rest lands where it is visible and not on top of other things.
      const around = at ?? sceneRef.current?.visibleCentre() ?? undefined;
      const { el: placed, index } = at && sized.w < doc.w * 0.8 ? { el: { ...sized, x: clamp(at.x - sized.w / 2, 0, Math.max(0, doc.w - sized.w)), y: clamp(at.y - sized.h / 2, 0, Math.max(0, doc.h - sized.h)) }, index: -1 } : placeNew(sized, doc.w, doc.h, page.elements, around);
      apply((d) => insertElement(d, clamp(pageIndex, 0, d.pages.length - 1), placed, index));
      setSelectedId(placed.id);
      if (placed.type === 'text' || placed.type === 'code') setFocusText((n) => n + 1);
    },
    [apply, doc.w, doc.h, page.elements, pageIndex],
  );

  const addTile = useCallback(
    (tileId: string, at?: { x: number; y: number }) => {
      const el = getTile(tileId)?.make(doc.w, doc.h);
      if (el) insert(el, at);
    },
    [doc.w, doc.h, insert],
  );

  const addQr = useCallback(
    (value: string, caption: string) => {
      const side = Math.min(44, doc.w * 0.5, doc.h * 0.5);
      const code = makeCode({ kind: 'qr', value, w: side, h: side });
      const fixed = { ...code, ...normalizeCode(code) };
      if (!caption) {
        insert(fixed);
        return;
      }
      const { el: placed } = placeNew(fixed, doc.w, doc.h, page.elements, sceneRef.current?.visibleCentre() ?? undefined);
      const size = Math.max(7, Math.min(12, placed.w / 4));
      const text = makeText({ text: caption, x: placed.x - 10, y: placed.y + placed.h + 1.5, w: placed.w + 20, size, align: 'center' });
      const label = { ...text, h: Math.max(2, measure(text)) };
      apply((d) => {
        const index = clamp(pageIndex, 0, d.pages.length - 1);
        return addElement(addElement(d, index, placed), index, label);
      });
      setSelectedId(placed.id);
    },
    [apply, doc.w, doc.h, insert, page.elements, pageIndex],
  );

  const addPhotos = useCallback(
    async (files: File[], at?: { x: number; y: number }) => {
      // SVG files become vector drawings: sanitised, sized from the file, editable and sharp in print.
      const svgs = files.filter(isSvgFile);
      for (const [n, file] of svgs.entries()) {
        try {
          const imported = importSvg(await file.text());
          const size = startSize(imported, doc.w, doc.h);
          const name = file.name.replace(/\.svg$/i, '') || 'SVG';
          insert(makeSvg({ imported, name, w: size.w, h: size.h }), at ? { x: at.x + n * 4, y: at.y + n * 4 } : undefined);
        } catch (error) {
          flash(error instanceof Error ? error.message : 'Could not read that SVG');
        }
      }
      const images = files.filter((file) => isImageFile(file) && !isSvgFile(file));
      if (svgs.length > 0 && images.length === 0) return;
      if (images.length === 0) {
        flash('Pick a photo (JPG, PNG or WebP) or an SVG');
        return;
      }
      for (const [n, file] of images.entries()) {
        try {
          const photo = await readPhoto(file);
          const aspect = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
          let w = Math.min(doc.w * 0.7, 90);
          let h = w / aspect;
          if (h > doc.h * 0.7) {
            h = doc.h * 0.7;
            w = h * aspect;
          }
          insert(makeImage({ uri: photo.uri, w, h, aspect }), at ? { x: at.x + n * 4, y: at.y + n * 4 } : undefined);
        } catch {
          flash('Could not read that photo');
        }
      }
    },
    [doc.w, doc.h, insert, flash],
  );

  /** Double-click on an empty table cell or a blank "Name: ____" line: a text box that fits it. */
  const typeAt = useCallback(
    (at: { x: number; y: number }) => {
      const cell = cellAt(page, at.x, at.y);
      if (!cell) return false;
      const existing = textInCell(page, cell);
      if (existing) {
        setSelectedId(existing.id);
        setFocusText((n) => n + 1);
        return true;
      }
      const el = textForCell(cell, cellTextSize(page, cell));
      apply((d) => addElement(d, clamp(pageIndex, 0, d.pages.length - 1), el));
      setSelectedId(el.id);
      setFocusText((n) => n + 1);
      return true;
    },
    [apply, page, pageIndex],
  );

  const onCommit = useCallback(
    ({ id, box, from, how }: CommitInfo) => {
      if (!id) return;
      apply((d) => {
        const index = clamp(pageIndex, 0, d.pages.length - 1);
        const el = findEl(d, index, id);
        if (!el) return d;
        if (how === 'move' || how === 'rotate') return patchElement(d, index, id, { x: box.x, y: box.y, rot: box.rot });
        const sx = from.w > 0 ? box.w / from.w : 1;
        const sy = from.h > 0 ? box.h / from.h : 1;
        const base: Partial<El> = { x: box.x, y: box.y, w: box.w, h: box.h, rot: box.rot };
        if (el.type === 'text') {
          if (Math.abs(sx - sy) < 0.002) return patchElement(d, index, id, { ...base, size: Math.max(4, el.size * sx) });
          return patchElement(d, index, id, { ...base, h: Math.max(2, measure({ ...el, w: box.w })) });
        }
        if (el.type === 'draw') {
          const strokes = el.strokes.map((s) => s.map((v, i) => v * (i % 2 === 0 ? sx : sy)));
          return patchElement(d, index, id, { ...base, strokes, width: el.width * ((sx + sy) / 2) });
        }
        if (el.type === 'code') {
          const side = Math.max(box.w, box.h);
          const sized = el.kind === 'qr' ? { ...base, w: side, h: side } : base;
          return patchElement(d, index, id, { ...sized, ...normalizeCode({ ...el, ...sized } as typeof el) } as Partial<El>);
        }
        return patchElement(d, index, id, base);
      });
    },
    [apply, pageIndex],
  );

  const onStroke = useCallback(
    (points: number[]) => {
      if (points.length < 4) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < points.length; i += 2) {
        minX = Math.min(minX, points[i]);
        maxX = Math.max(maxX, points[i]);
        minY = Math.min(minY, points[i + 1]);
        maxY = Math.max(maxY, points[i + 1]);
      }
      const pad = brush.width;
      const local = points.map((v, i) => (i % 2 === 0 ? v - minX + pad : v - minY + pad));
      const el = makeDraw({ x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2, strokes: [local], color: brush.color, width: brush.width });
      apply((d) => addElement(d, clamp(pageIndex, 0, d.pages.length - 1), el));
    },
    [apply, brush.color, brush.width, pageIndex],
  );

  const remove = useCallback(
    (id: string) => {
      apply((d) => removeElement(d, clamp(pageIndex, 0, d.pages.length - 1), id));
      setSelectedId((current) => (current === id ? '' : current));
    },
    [apply, pageIndex],
  );

  const duplicate = useCallback(() => {
    if (!selectedId) return;
    const nid = uid();
    apply((d) => duplicateElement(d, clamp(pageIndex, 0, d.pages.length - 1), selectedId, nid).doc);
    setSelectedId(nid);
  }, [apply, pageIndex, selectedId]);

  const toggleLock = useCallback(
    (id: string) => {
      const el = findEl(doc, pi, id);
      if (el) patchById(id, { locked: !el.locked });
    },
    [doc, pi, patchById],
  );

  const order = useCallback((how: Order) => selectedId && apply((d) => reorder(d, clamp(pageIndex, 0, d.pages.length - 1), selectedId, how)), [apply, pageIndex, selectedId]);
  const align = useCallback((to: AlignTo) => selectedId && apply((d) => alignToPage(d, clamp(pageIndex, 0, d.pages.length - 1), selectedId, to)), [apply, pageIndex, selectedId]);

  const replaceImage = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !selectedId) return;
      try {
        const photo = await readPhoto(file);
        const aspect = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
        patchById(selectedId, { uri: photo.uri, tattooId: undefined, aspect } as Partial<ImageEl>);
      } catch {
        flash('Could not read that photo');
      }
    };
    input.click();
  }, [patchById, selectedId, flash]);

  const exportPng = useCallback(() => {
    setMenuOpen(false);
    const url = sceneRef.current?.exportPng();
    if (!url) {
      flash('Could not make the picture. Try again.');
      return;
    }
    const link = document.createElement('a');
    const base = (doc.name || 'design').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'design';
    link.download = doc.pages.length > 1 ? `${base} - page ${pi + 1}.png` : `${base}.png`;
    link.href = url;
    link.click();
    flash('Saved a PNG of this page: share it on WhatsApp or anywhere');
  }, [doc.name, doc.pages.length, flash, pi]);

  const fillDetails = useCallback(
    (details: MyDetails) => {
      setDetailsOpen(false);
      if (!hasDetails(details)) return;
      const result = fillMyDetails(doc, details);
      if (result.filled === 0) {
        flash('No blanks for your details here (Name: ____, Designation: ____ …)');
        return;
      }
      apply(() => result.doc);
      flash(`Filled ${result.filled} blank${result.filled > 1 ? 's' : ''} with your details`);
    },
    [apply, doc, flash],
  );

  /* ---------- pages ---------- */
  const goPage = (index: number) => {
    setPageIndex(index);
    setSelectedId('');
  };

  /* ---------- keyboard and clipboard ---------- */
  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  const onKeys = (event: KeyboardEvent) => {
    if (modalOpen) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 'z') {
      event.preventDefault();
      setHist((h) => (event.shiftKey ? redo(h) : undo(h)));
    } else if (mod && key === 'y') {
      event.preventDefault();
      setHist((h) => redo(h));
    } else if (mod && key === 'd') {
      event.preventDefault();
      duplicate();
    } else if (mod && key === 'c' && selected) {
      clipboard.current = selected;
    } else if ((key === 'delete' || key === 'backspace') && selected) {
      event.preventDefault();
      if (!selected.locked) remove(selected.id);
    } else if (key === 'escape') {
      setSelectedId('');
    } else if (key === 'enter' && selected && (selected.type === 'text' || selected.type === 'code')) {
      event.preventDefault();
      setFocusText((n) => n + 1);
    } else if (key === '[' && selected) {
      order('backward');
    } else if (key === ']' && selected) {
      order('forward');
    } else if (selected && !selected.locked && key.startsWith('arrow')) {
      event.preventDefault();
      const step = event.shiftKey ? 5 : 0.5;
      const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
      const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
      patchById(selected.id, { x: selected.x + dx, y: selected.y + dy }, 'nudge');
    }
  };
  // Ctrl+V: a picture on the clipboard (a screenshot, a copied logo) goes in as a photo; otherwise the copied element.
  const paste = useRef<(event: ClipboardEvent) => void>(() => {});
  const onPasteNow = (event: ClipboardEvent) => {
    if (modalOpen) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
    const files = [...(event.clipboardData?.files ?? [])].filter((file) => isImageFile(file) || isSvgFile(file));
    if (files.length > 0) {
      event.preventDefault();
      void addPhotos(files);
      return;
    }
    if (clipboard.current) {
      event.preventDefault();
      const copy = { ...clipboard.current, id: uid(), x: clipboard.current.x + 4, y: clipboard.current.y + 4, locked: false } as El;
      clipboard.current = copy;
      apply((d) => addElement(d, clamp(pageIndex, 0, d.pages.length - 1), copy));
      setSelectedId(copy.id);
    }
  };
  useLayoutEffect(() => {
    keys.current = onKeys;
    paste.current = onPasteNow;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    const onPaste = (event: ClipboardEvent) => paste.current(event);
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('paste', onPaste);
    };
  }, []);

  const inspectorActions = useMemo(
    () => ({
      patch: (patch: Partial<El>, key?: string) => selectedId && patchById(selectedId, patch, key),
      onOrder: order,
      onAlign: align,
      onDuplicate: duplicate,
      onDelete: () => selectedId && remove(selectedId),
      onToggleLock: () => selectedId && toggleLock(selectedId),
      onReplaceImage: replaceImage,
      onDone: () => setSelectedId(''),
      onTile: (count: number, gap: number) => {
        if (!selectedId) return;
        const result = tileElement(doc, pi, selectedId, count, gap);
        if (result.placed === 0) {
          flash('Too big to tile: make it smaller so more than one fits');
          return;
        }
        apply(() => result.doc);
        setSelectedId('');
        flash(count > result.fits ? `Only ${result.fits} fit on the page: placed ${result.placed}` : `${result.placed} on the page`);
      },
    }),
    [selectedId, patchById, order, align, duplicate, remove, toggleLock, replaceImage, doc, pi, apply, flash],
  );

  const preset = presetById(doc.presetId);
  const cloudOn = sync.mode === 'cloud';
  const syncTrouble = cloudOn && (sync.sync.status === 'error' || sync.sync.status === 'signed-out' || sync.sync.status === 'plan-required');
  const savedLabel =
    saved === 'saving'
      ? 'Saving…'
      : saved === 'failed'
        ? 'Not saved: browser storage is full'
        : saved === 'saved'
          ? !cloudOn
            ? 'Saved in this browser'
            : syncTrouble
              ? 'Saved in this browser · sync paused'
              : sync.sync.pending > 0 || sync.sync.status === 'syncing' || sync.sync.status === 'waiting'
                ? 'Saved · syncing to cloud…'
                : 'Saved to cloud'
          : 'Not saved yet';

  const toggles = (
    <>
      <button type="button" className={`cv-icon-btn cv-wide-only${hand ? ' on' : ''}`} aria-label="Hand tool: drag to move the page" aria-pressed={hand} title="Hand tool: drag to move the page (or hold Space)" onClick={() => setHand((v) => !v)}>
        <Hand size={17} />
      </button>
      <button type="button" className={`cv-icon-btn cv-wide-only${viewLocked ? ' on' : ''}`} aria-label="Lock the view" aria-pressed={viewLocked} title={viewLocked ? 'View locked: the page cannot move' : 'Lock the view so the page cannot move'} onClick={() => setViewLocked((v) => !v)}>
        <Morph when={viewLocked} on={Lock} off={LockOpen} size={17} />
      </button>
    </>
  );

  return createPortal(
    <div className={`cv-editor${selected ? ' has-sel' : ''}`} data-bw={previewBW || undefined}>
      <header className="cv-top">
        <Link to="/canvas" className="icon-btn" aria-label="Back to Canvas">
          <ArrowLeft size={20} />
        </Link>
        <div className="cv-name-box">
          <input className="cv-name" value={doc.name} onChange={(event) => apply((d) => ({ ...d, name: event.target.value }), 'name')} onBlur={() => !doc.name.trim() && apply((d) => ({ ...d, name: 'Untitled design' }))} aria-label="Design name" />
          <span className={`cv-sub${saved === 'saved' && cloudOn && !syncTrouble ? ' cloud' : ''}${saved === 'failed' || syncTrouble ? ' warn' : ''}`} title={savedLabel}>
            {saved === 'saved' ? cloudOn && !syncTrouble ? <Cloud size={12} /> : <Check size={12} /> : null} {savedLabel}
          </span>
        </div>
        <button type="button" className="cv-size-btn" onClick={() => setSizeOpen(true)} title="Change page size">
          <Ruler size={15} />
          <span>
            {preset ? preset.label : 'Custom'} · {Math.round(doc.w)}×{Math.round(doc.h)} mm
          </span>
        </button>
        <span className="cv-spacer" />
        <button type="button" className="cv-icon-btn" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo(hist)} onClick={() => setHist((h) => undo(h))}>
          <Undo2 size={17} />
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo(hist)} onClick={() => setHist((h) => redo(h))}>
          <Redo2 size={17} />
        </button>
        {toggles}
        <div className="cv-zoom">
          <button type="button" className="cv-icon-btn" aria-label="Zoom out" onClick={() => sceneRef.current?.zoomBy(1 / 1.25)}>
            <Minus size={16} />
          </button>
          <button type="button" className="cv-zoom-pct" onClick={() => sceneRef.current?.fit()} title="Fit the page (100% = real size on screen)">
            {zoom}%
          </button>
          <button type="button" className="cv-icon-btn" aria-label="Zoom in" onClick={() => sceneRef.current?.zoomBy(1.25)}>
            <Plus size={16} />
          </button>
          <button type="button" className="cv-icon-btn" aria-label="Fit the page" title="Fit the page" onClick={() => sceneRef.current?.fit()}>
            <Maximize size={16} />
          </button>
        </div>
        <button type="button" className={`cv-icon-btn cv-wide-only${previewBW ? ' on' : ''}`} aria-label="Black and white preview" aria-pressed={previewBW} title="Preview how it prints (black & white)" onClick={() => setPreviewBW((v) => !v)}>
          <Contrast size={17} />
        </button>
        <button type="button" className="cv-icon-btn cv-wide-only" aria-label="Fill my details" title="Fill my details into the blanks (Name, Designation, Office…)" onClick={() => setDetailsOpen(true)}>
          <UserRound size={17} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm cv-wide-only cv-list-btn" title="One design and an Excel list: a page for every name" onClick={() => setListOpen(true)}>
          <FileSpreadsheet size={16} /> <span>Fill from a list</span>
        </button>
        <button type="button" className="cv-icon-btn cv-wide-only" aria-label="Save as PNG" title="Save this page as a PNG picture" onClick={exportPng}>
          <Download size={17} />
        </button>
        <div className="cv-more">
          <button type="button" className={`cv-icon-btn${menuOpen ? ' on' : ''}`} aria-label="More" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
            <MoreHorizontal size={18} />
          </button>
          {menuOpen ? (
            <div className="cv-menu" role="menu">
              <button type="button" role="menuitemcheckbox" aria-checked={previewBW} className={previewBW ? 'on' : ''} onClick={() => setPreviewBW((v) => !v)}>
                <Contrast size={17} /> Printer view (black &amp; white)
              </button>
              <button type="button" role="menuitemcheckbox" aria-checked={hand} className={hand ? 'on' : ''} onClick={() => setHand((v) => !v)}>
                <Hand size={17} /> Hand: drag to move the page
              </button>
              <button type="button" role="menuitemcheckbox" aria-checked={viewLocked} className={viewLocked ? 'on' : ''} onClick={() => setViewLocked((v) => !v)}>
                <Morph when={viewLocked} on={Lock} off={LockOpen} size={17} /> Lock the view
              </button>
              <button type="button" role="menuitem" onClick={() => sceneRef.current?.fit()}>
                <Maximize size={17} /> Fit the page
              </button>
              <hr />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setDetailsOpen(true);
                }}>
                <UserRound size={17} /> Fill my details
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setListOpen(true);
                }}>
                <FileSpreadsheet size={17} /> Fill from a list (Excel)
              </button>
              <button type="button" role="menuitem" onClick={exportPng}>
                <Download size={17} /> Save page as PNG
              </button>
            </div>
          ) : null}
        </div>
        <button type="button" className="btn btn-primary btn-sm cv-print-btn" aria-label="Print" onClick={() => setPrintOpen(true)}>
          <Printer size={16} /> <span>Print</span>
        </button>
      </header>

      <div className="cv-body">
        <aside className="cv-left">
          <Tray
            doc={lazyDoc}
            page={lazyPage}
            selectedId={selectedId}
            tab={tab}
            onTab={(next) => {
              setTab(next);
              if (next === 'draw') setSelectedId('');
            }}
            brush={brush}
            onBrush={setBrush}
            onAdd={(tileId) => addTile(tileId)}
            onUpload={(files) => void addPhotos(files)}
            onPage={(patch) => apply((d) => setPage(d, clamp(pageIndex, 0, d.pages.length - 1), patch), 'page')}
            onSize={() => setSizeOpen(true)}
            onSelect={setSelectedId}
            onToggleLock={toggleLock}
            onDelete={remove}
            onTouchDrag={setGhost}
            onDropAt={(tileId, x, y) => {
              const at = sceneRef.current?.locate(x, y);
              if (at) addTile(tileId, at);
            }}
            onAddQr={addQr}
            onFurniture={(patch: Partial<PageFurniture>) => apply((d) => ({ ...d, furniture: { ...d.furniture, ...patch } }), 'furniture')}
            safeGuide={safeGuide}
            onSafeGuide={setSafeGuide}
            onMyDetails={() => setDetailsOpen(true)}
            onFillList={() => setListOpen(true)}
          />
        </aside>

        <main className="cv-main" onPointerDown={() => menuOpen && setMenuOpen(false)}>
          <div className="cv-stage-wrap">
            <Scene
              doc={doc}
              page={page}
              selectedId={selected ? selectedId : ''}
              tool={sceneTool}
              viewLocked={viewLocked}
              brush={brush}
              previewBW={previewBW}
              ditherPreview={hasPhotos}
              safeInset={safeGuide ? safeInset(doc) : 0}
              epoch={epoch}
              apiRef={sceneRef}
              onSelect={setSelectedId}
              onCommit={onCommit}
              onStroke={onStroke}
              onEditElement={(elId) => {
                setSelectedId(elId);
                setFocusText((n) => n + 1);
              }}
              onDoubleEmpty={typeAt}
              onDropTile={(tileId, at) => addTile(tileId, at)}
              onDropFiles={(files, at) => void addPhotos(files, at)}
              onZoom={setZoom}
            />
            {tool === 'draw' ? <p className="cv-hint">Draw on the page with your finger or mouse.</p> : null}
            {clash ? (
              <div className="cv-banner" role="alert">
                <p>
                  “{clash}” was also changed on another device. Their version is kept as a separate design in Canvas, so nothing is lost.
                </p>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setClash('')}>
                  OK
                </button>
              </div>
            ) : null}
          </div>
          <PageStrip
            doc={lazyDoc}
            index={pi}
            onSelect={goPage}
            onAdd={() => {
              apply((d) => addPage(d, pi));
              goPage(pi + 1);
            }}
            onDuplicate={() => {
              apply((d) => duplicatePage(d, pi));
              goPage(pi + 1);
            }}
            onDelete={() => {
              apply((d) => deletePage(d, pi));
              goPage(Math.max(0, pi - 1));
              flash(`Page ${pi + 1} deleted`, { label: 'Undo', run: () => setHist((h) => undo(h)) });
            }}
            onMove={(to) => {
              apply((d) => movePage(d, pi, to));
              setPageIndex(to);
            }}
          />
        </main>
        <aside className="cv-right">
          {selected ? (
            <Inspector el={selected} actions={inspectorActions} focusText={focusText} />
          ) : (
            <div className="cv-empty">
              <b>Nothing selected</b>
              <p>Click something on the page to change it. Double-click an empty table cell or a blank line (Name: ____) to type into it.</p>
              <p>Drag with two fingers (or hold Space) to move around; pinch or Ctrl + scroll to zoom. Paste a screenshot or logo with Ctrl + V.</p>
              <p className="cv-keys">Delete removes · Ctrl+Z undoes · Ctrl+D copies · arrows nudge</p>
            </div>
          )}
        </aside>
      </div>

      {ghost ? (
        <div className="cv-ghost" style={{ left: ghost.x, top: ghost.y }}>
          {ghost.label}
        </div>
      ) : null}
      {notice ? (
        <div className="toast cv-toast" role="status">
          {notice.text}
          {notice.action ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                notice.action?.run();
                setNotice(null);
              }}>
              {notice.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
      {printOpen ? (
        <PrintDialog
          doc={doc}
          pageIndex={pi}
          onClose={() => setPrintOpen(false)}
          onShow={(pageNo, elId) => {
            setPrintOpen(false);
            goPage(pageNo - 1);
            setSelectedId(elId);
          }}
          onPng={exportPng}
        />
      ) : null}
      {detailsOpen ? <MyDetailsDialog initial={loadMyDetails()} onClose={() => setDetailsOpen(false)} onFill={fillDetails} /> : null}
      {listOpen ? (
        <Suspense fallback={null}>
          <BulkFill doc={doc} onClose={() => setListOpen(false)} />
        </Suspense>
      ) : null}
      {sizeOpen ? (
        <SizeDialog
          doc={doc}
          onClose={() => setSizeOpen(false)}
          onPick={(w, h, presetId, keepSizes) => {
            const next = resizeDoc(doc, w, h, presetId, keepSizes);
            apply(() => next);
            setSizeOpen(false);
            const small = tooSmallAfterResize(next);
            if (small.length > 0) flash(`Some text is now too small to read in print (${small[0].what}). Make it bigger, or undo.`);
            window.setTimeout(() => sceneRef.current?.fit(), 60);
          }}
        />
      ) : null}
    </div>,
    document.body,
  );
}
