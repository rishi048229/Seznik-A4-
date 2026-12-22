import { ArrowLeft, Check, Hand, Lock, LockOpen, Maximize, Minus, Plus, Printer, Redo2, Ruler, Undo2, Contrast } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { getTattooById } from '@/constants/tattoos/catalog';
import { codeProblems, fixDocCodes, normalizeCode } from '@/lib/canvas/code';
import { centred, estimateTextHeight, makeDraw, makeImage, makeSvg } from '@/lib/canvas/factory';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import {
  addElement,
  addPage,
  alignToPage,
  deletePage,
  duplicateElement,
  duplicatePage,
  findEl,
  movePage,
  patchElement,
  removeElement,
  reorder,
  resizeDoc,
  setPage,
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

import { isImageFile, readPhoto } from '~/lib/canvas-export';
import { loadDoc, saveDoc } from '~/lib/canvas-store';
import { useSync } from '~/lib/sync/manager';

import { Inspector } from './Inspector';
import { PrintDialog, SizeDialog } from './Dialogs';
import { PageStrip } from './Sketch';
import { Scene, type CommitInfo, type SceneApi } from './Scene';
import { Tray, summary, type Brush, type TouchDrag } from './Tray';
import { getTile, type TrayTab } from './tiles';
import { measureTextHeightMm, useFontEpoch } from './render';
import './canvas.css';

const LAYOUT_KEYS = ['text', 'font', 'size', 'bold', 'italic', 'lineHeight', 'letterSpacing', 'w'] as const;

function measure(el: TextEl) {
  const h = measureTextHeightMm(el);
  return h > 0 ? h : estimateTextHeight(el);
}

async function startDoc(id: string, search: URLSearchParams): Promise<Doc> {
  if (id !== 'new') {
    const saved = await loadDoc(id);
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

export function CanvasEditor() {
  const { id = 'new' } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const sync = useSync();
  const [hist, setHist] = useState<History<Doc> | null>(null);
  const [failed, setFailed] = useState(false);
  const loadedFor = useRef('');

  useEffect(() => {
    // A premium template opened by link on a Free (or signed-out) account goes to its preview and the upgrade offer.
    const premium = id === 'new' ? templateById(search.get('template')) : undefined;
    if (premium?.premium) {
      if (!sync.ready) return;
      if (!canUsePremium(sync.user?.plan)) {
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
      .then((doc) => alive && setHist(makeHistory(fixDocCodes(doc))))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sync.ready]);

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
            Could not open this design. <Link to="/canvas">Back to Canvas</Link>
          </p>
        ) : (
          <p>Opening…</p>
        )}
      </div>,
      document.body,
    );
  }
  return <Editor hist={hist} setHist={setHist as (next: (h: History<Doc>) => History<Doc>) => void} />;
}

function Editor({ hist, setHist }: { hist: History<Doc>; setHist: (next: (h: History<Doc>) => History<Doc>) => void }) {
  const doc = hist.present;
  const epoch = useFontEpoch();

  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [tab, setTab] = useState<TrayTab>('text');
  const [brush, setBrush] = useState<Brush>({ color: '#000000', width: 0.8 });
  const [previewBW, setPreviewBW] = useState(false);
  const [hand, setHand] = useState(false);
  const [viewLocked, setViewLocked] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [printOpen, setPrintOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [focusText, setFocusText] = useState(0);
  const [ghost, setGhost] = useState<TouchDrag>(null);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [message, setMessage] = useState('');
  const sceneRef = useRef<SceneApi>(null);
  const clipboard = useRef<El | null>(null);

  const pi = clamp(pageIndex, 0, doc.pages.length - 1);
  const page: Page = doc.pages[pi];
  const selected = selectedId ? findEl(doc, pi, selectedId) : undefined;
  const tool: 'select' | 'draw' = tab === 'draw' ? 'draw' : 'select';
  const sceneTool: 'select' | 'draw' | 'hand' = tool === 'draw' ? 'draw' : hand ? 'hand' : 'select';
  const modalOpen = printOpen || sizeOpen;

  const apply = useCallback((fn: (d: Doc) => Doc, key = '') => setHist((h) => commit(h, fn(h.present), key)), [setHist]);

  const flash = useCallback((text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage((current) => (current === text ? '' : current)), 2200);
  }, []);

  /* ---------- saving ---------- */
  const latest = useRef(doc);
  latest.current = doc;
  const dirty = useRef(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    dirty.current = true;
    if (!hasContent(doc)) return;
    setSaved('saving');
    const timer = window.setTimeout(() => {
      void saveDoc(doc).then(() => {
        dirty.current = false;
        setSaved('saved');
        // Show the design's own address without a router navigation: the shell remounts a page whenever the path changes.
        const path = `/canvas/${doc.id}`;
        if (window.location.pathname !== path) window.history.replaceState(window.history.state, '', path);
      });
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);
  useEffect(() => {
    const flushNow = () => {
      if (dirty.current && hasContent(latest.current)) {
        dirty.current = false;
        void saveDoc(latest.current);
      }
    };
    window.addEventListener('pagehide', flushNow);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      flushNow();
    };
  }, []);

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
      let placed: El = el.type === 'text' ? ({ ...el, h: Math.max(2, measure(el)) } as El) : el;
      placed = centred(placed, doc.w, doc.h, page.elements.length);
      if (at) {
        placed = { ...placed, x: clamp(at.x - placed.w / 2, 0, Math.max(0, doc.w - placed.w)), y: clamp(at.y - placed.h / 2, 0, Math.max(0, doc.h - placed.h)) };
      }
      apply((d) => addElement(d, clamp(pageIndex, 0, d.pages.length - 1), placed));
      setSelectedId(placed.id);
      if (placed.type === 'text' || placed.type === 'code') setFocusText((n) => n + 1);
    },
    [apply, doc.w, doc.h, page.elements.length, pageIndex],
  );

  const addTile = useCallback(
    (tileId: string, at?: { x: number; y: number }) => {
      const el = getTile(tileId)?.make(doc.w, doc.h);
      if (el) insert(el, at);
    },
    [doc.w, doc.h, insert],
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

  /* ---------- pages ---------- */
  const goPage = (index: number) => {
    setPageIndex(index);
    setSelectedId('');
  };

  /* ---------- keyboard ---------- */
  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  keys.current = (event) => {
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
    } else if (mod && key === 'v' && clipboard.current) {
      event.preventDefault();
      const copy = { ...clipboard.current, id: uid(), x: clipboard.current.x + 4, y: clipboard.current.y + 4 } as El;
      clipboard.current = copy;
      apply((d) => addElement(d, clamp(pageIndex, 0, d.pages.length - 1), copy));
      setSelectedId(copy.id);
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
  useEffect(() => {
    const handler = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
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

  return createPortal(
    <div className={`cv-editor${selected ? ' has-sel' : ''}`} data-bw={previewBW || undefined}>
      <header className="cv-top">
        <Link to="/canvas" className="icon-btn" aria-label="Back to Canvas">
          <ArrowLeft size={20} />
        </Link>
        <div className="cv-name-box">
          <input className="cv-name" value={doc.name} onChange={(event) => apply((d) => ({ ...d, name: event.target.value }), 'name')} onBlur={() => !doc.name.trim() && apply((d) => ({ ...d, name: 'Untitled design' }))} aria-label="Design name" />
          <span className="cv-sub">
            {saved === 'saving' ? 'Saving…' : saved === 'saved' ? (
              <>
                <Check size={12} /> Saved in this browser
              </>
            ) : (
              'Not saved yet'
            )}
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
        <button type="button" className={`cv-icon-btn${hand ? ' on' : ''}`} aria-label="Hand tool: drag to move the page" aria-pressed={hand} title="Hand tool: drag to move the page (or hold Space)" onClick={() => setHand((v) => !v)}>
          <Hand size={17} />
        </button>
        <button type="button" className={`cv-icon-btn${viewLocked ? ' on' : ''}`} aria-label="Lock the view" aria-pressed={viewLocked} title={viewLocked ? 'View locked: the page cannot move' : 'Lock the view so the page cannot move'} onClick={() => setViewLocked((v) => !v)}>
          {viewLocked ? <Lock size={17} /> : <LockOpen size={17} />}
        </button>
        <div className="cv-zoom">
          <button type="button" className="cv-icon-btn" aria-label="Zoom out" onClick={() => sceneRef.current?.zoomBy(1 / 1.25)}>
            <Minus size={16} />
          </button>
          <button type="button" className="cv-zoom-pct" onClick={() => sceneRef.current?.fit()} title="Fit the page">
            {zoom}%
          </button>
          <button type="button" className="cv-icon-btn" aria-label="Zoom in" onClick={() => sceneRef.current?.zoomBy(1.25)}>
            <Plus size={16} />
          </button>
          <button type="button" className="cv-icon-btn" aria-label="Fit the page" title="Fit the page" onClick={() => sceneRef.current?.fit()}>
            <Maximize size={16} />
          </button>
        </div>
        <button type="button" className={`cv-icon-btn${previewBW ? ' on' : ''}`} aria-label="Black and white preview" aria-pressed={previewBW} title="Preview how it prints (black & white)" onClick={() => setPreviewBW((v) => !v)}>
          <Contrast size={17} />
        </button>
        <button type="button" className="btn btn-primary btn-sm cv-print-btn" onClick={() => setPrintOpen(true)}>
          <Printer size={16} /> <span>Print</span>
        </button>
      </header>

      <div className="cv-body">
        <aside className="cv-left">
          <Tray
              doc={doc}
              page={page}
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
            />
        </aside>

        <main className="cv-main">
          <div className="cv-stage-wrap">
            <Scene
              doc={doc}
              page={page}
              selectedId={selected ? selectedId : ''}
              tool={sceneTool}
              viewLocked={viewLocked}
              brush={brush}
              previewBW={previewBW}
              epoch={epoch}
              apiRef={sceneRef}
              onSelect={setSelectedId}
              onCommit={onCommit}
              onStroke={onStroke}
              onEditElement={(elId) => {
                setSelectedId(elId);
                setFocusText((n) => n + 1);
              }}
              onDropTile={(tileId, at) => addTile(tileId, at)}
              onDropFiles={(files, at) => void addPhotos(files, at)}
              onZoom={setZoom}
            />
            {tool === 'draw' ? <p className="cv-hint">Draw on the page with your finger or mouse.</p> : null}
            {selected ? (
              <p className="cv-hint subtle" aria-live="polite">
                {summary(selected)}
              </p>
            ) : null}
          </div>
          <PageStrip
            doc={doc}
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
              <p>Tap or click something on the page to change it. Drag with two fingers (or hold Space) to move around; pinch or Ctrl + scroll to zoom.</p>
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
      {message ? <div className="toast cv-toast">{message}</div> : null}
      {printOpen ? <PrintDialog doc={doc} pageIndex={pi} onClose={() => setPrintOpen(false)} /> : null}
      {sizeOpen ? (
        <SizeDialog
          doc={doc}
          onClose={() => setSizeOpen(false)}
          onPick={(w, h, presetId) => {
            apply((d) => resizeDoc(d, w, h, presetId));
            setSizeOpen(false);
            window.setTimeout(() => sceneRef.current?.fit(), 60);
          }}
        />
      ) : null}
    </div>,
    document.body,
  );
}
