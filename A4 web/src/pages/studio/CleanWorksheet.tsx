import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import { wrapPrintHtml } from '@/lib/documents/html';
import { BRUSH, INK_HINT, NO_EDIT, PAGES_CSS, clearPages, inksOn, isEdited, pagesBody, toggleInk, waitingPages, type Brush, type HandEdit, type Stroke } from '@/lib/handwriting/edit';
import { Camera, Check, Crop, Eraser, Eye, ImagePlus, Pencil, Redo2, Trash2, Undo2, X, ZoomIn, ZoomOut } from '~/components/icons/glyph';
import { PhotoEditor } from '~/components/photo-editor/PhotoEditor';
import { PageHead, PrintBar, useToast } from '~/components/ui';
import { showError } from '~/lib/dialog';
import { finished, openWorksheet, paint, rubbedOut, type Worksheet } from '~/lib/worksheet';
import './clean-worksheet.css';

type Page = { id: string; src: string; name: string; hist: History<HandEdit>; /** The finished picture, once the page has been cleaned. */ output: string | null };
/** One page's pixels are kept at a time: a page is over 20 MB of them. */
type Open = { key: string; sheet: Worksheet };

const MAX_PAGES = 30;
const ZOOMS = [1, 1.5, 2, 3];
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const keyOf = (page: Page) => `${page.id} ${page.src}`;
const toPage = (src: string, name: string): Page => ({ id: newId(), src, name, hist: makeHistory(NO_EDIT), output: null });

/**
 * Remove handwriting: a photo of a filled worksheet becomes a clean one to print again. Everything happens in this
 * browser; the pixel work is the shared src/lib/handwriting/clean-page.ts in a worker.
 */
export function CleanWorksheet() {
  const [pages, setPages] = useState<Page[]>(() => waitingPages().map((src, i) => toPage(src, `Scan ${i + 1}`)));
  const [chosen, setChosen] = useState('');
  const [open, setOpen] = useState<Open | null>(null);
  const [live, setLive] = useState<Stroke | null>(null);
  const [brush, setBrush] = useState<Brush | null>(null);
  const [width, setWidth] = useState(BRUSH.start);
  const [comparing, setComparing] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [toast, showToast] = useToast();
  const files = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ pointer: number; now: Stroke } | null>(null);

  const page = pages.find((p) => p.id === chosen) ?? pages[0];
  const sheet = page && open?.key === keyOf(page) ? open.sheet : null;
  const edit = page?.hist.present ?? NO_EDIT;
  const cleaned = pages.filter((p) => p.output).length;

  // The page on screen first, then the others one by one.
  const next = page && !sheet ? page : pages.find((p) => !p.output && p.id !== page?.id);
  const nextKey = next ? keyOf(next) : '';
  const onScreen = next === page;
  const doing = useRef({ next, onScreen });
  useEffect(() => {
    doing.current = { next, onScreen };
  });

  useEffect(() => clearPages(), []);

  useEffect(() => {
    const { next: job, onScreen: first } = doing.current;
    if (!nextKey || !job) return;
    let here = true;
    openWorksheet(job.src).then(
      (made) => {
        if (!here) return;
        if (first) setOpen({ key: nextKey, sheet: made });
        const output = finished(made, job.hist.present);
        setPages((all) => all.map((p) => (keyOf(p) === nextKey ? { ...p, output } : p)));
      },
      (error: unknown) => {
        if (!here) return;
        showError('Could not open the page', error, 'Try a JPG or PNG photo.');
        setPages((all) => all.filter((p) => keyOf(p) !== nextKey));
      },
    );
    return () => {
      here = false;
    };
  }, [nextKey]);

  // The print follows the edits once the hand rests.
  const pageId = page?.id;
  useEffect(() => {
    if (!sheet || !pageId) return;
    const timer = setTimeout(() => {
      const output = finished(sheet, edit);
      setPages((all) => all.map((p) => (p.id === pageId ? { ...p, output } : p)));
    }, 350);
    return () => clearTimeout(timer);
  }, [sheet, edit, pageId]);

  const base = useMemo(() => (sheet ? rubbedOut(sheet, { strength: edit.strength, off: edit.off }) : null), [sheet, edit.strength, edit.off]);
  useLayoutEffect(() => {
    if (!sheet || !base || !canvas.current) return;
    paint(canvas.current, sheet, comparing ? sheet.before : base, comparing ? [] : live ? [...edit.strokes, live] : edit.strokes);
  }, [sheet, base, edit.strokes, live, comparing]);

  const any = pages.length > 0;
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, [any]);

  const fit = sheet ? Math.min((room.w - 24) / sheet.width, (room.h - 24) / sheet.height) : 0;
  const k = fit * ZOOMS[zoom];
  /** Page dots in a millimetre of A4. */
  const mm = sheet ? Math.max(sheet.width, sheet.height) / 297 : 1;

  const setHist = (make: (h: History<HandEdit>) => History<HandEdit>) => setPages((all) => all.map((p) => (p.id === page?.id ? { ...p, hist: make(p.hist) } : p)));
  const change = (make: (e: HandEdit) => HandEdit, key = '') => setHist((h) => commit(h, make(h.present), key));

  async function add(list: File[]) {
    const photos = list.filter((f) => f.type.startsWith('image/')).slice(0, MAX_PAGES - pages.length);
    if (!photos.length) {
      showToast(pages.length >= MAX_PAGES ? `That’s ${MAX_PAGES} pages. Print these first.` : 'Pick photos (JPG or PNG).');
      return;
    }
    const added = photos.map((f) => toPage(URL.createObjectURL(f), f.name.replace(/\.\w+$/, '')));
    setPages((all) => [...all, ...added]);
    setChosen(added[0].id);
  }

  function at(e: ReactPointerEvent): [number, number] {
    const box = canvas.current!.getBoundingClientRect();
    return [Math.round((e.clientX - box.left) / k), Math.round((e.clientY - box.top) / k)];
  }
  function down(e: ReactPointerEvent<HTMLElement>) {
    if (!sheet || !brush || e.button !== 0 || stroke.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const now: Stroke = { id: newId(), kind: brush, width: width * mm, points: at(e) };
    stroke.current = { pointer: e.pointerId, now };
    setLive(now);
  }
  function move(e: ReactPointerEvent) {
    const s = stroke.current;
    if (!s || s.pointer !== e.pointerId) return;
    s.now = { ...s.now, points: [...s.now.points, ...at(e)] };
    setLive(s.now);
  }
  function up(e: ReactPointerEvent, ok: boolean) {
    const s = stroke.current;
    if (!s || s.pointer !== e.pointerId) return;
    stroke.current = null;
    setLive(null);
    if (ok) change((now) => ({ ...now, strokes: [...now.strokes, s.now] }));
  }

  const pickers = (
    <>
      <input
        ref={files}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          e.target.value = '';
          void add(list);
        }}
      />
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          e.target.value = '';
          void add(list);
        }}
      />
    </>
  );

  if (!page) {
    return (
      <>
        <PageHead eyebrow="Study" title="Remove handwriting" back="/study" />
        {pickers}
        <div className="pick-hero hw-start fade-in">
          <Eraser size={64} />
          <h2>A filled worksheet, clean again</h2>
          <p className="small muted">Take a photo of the page. The answers go, the printed questions and lines stay, and you print it again.</p>
          <div className="pick-actions">
            <button type="button" className="btn btn-primary" onClick={() => files.current?.click()}>
              <ImagePlus size={18} /> Pick photos
            </button>
            <button type="button" className="btn btn-ghost hw-camera" onClick={() => camera.current?.click()}>
              <Camera size={18} /> Take a photo
            </button>
          </div>
          <p className="caption">{INK_HINT}</p>
          <p className="caption">Your photo stays on this device.</p>
        </div>
        {toast}
      </>
    );
  }

  const found = sheet ? inksOn(sheet.clean.found, sheet.width) : [];
  const ready = cleaned === pages.length;
  const html = wrapPrintHtml(pagesBody(pages.flatMap((p) => p.output ?? [])), PAGES_CSS);
  const dot = brush && sheet ? Math.max(4, width * mm * k) : 0;

  return (
    <>
      <PageHead eyebrow="Study" title="Remove handwriting" back="/study" />
      {pickers}
      <div className="hw fade-in">
        <section className="hw-work" aria-label={`Page ${pages.indexOf(page) + 1}`}>
          <div className="hw-bar">
            <button type="button" className="hw-tool" aria-label="Undo" disabled={!canUndo(page.hist)} onClick={() => setHist(undo)}>
              <Undo2 size={20} />
            </button>
            <button type="button" className="hw-tool" aria-label="Redo" disabled={!canRedo(page.hist)} onClick={() => setHist(redo)}>
              <Redo2 size={20} />
            </button>
            <button type="button" className="hw-tool" aria-label="Smaller" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
              <ZoomOut size={20} />
            </button>
            <button type="button" className="hw-tool" aria-label="Larger" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
              <ZoomIn size={20} />
            </button>
            <button
              type="button"
              className="hw-tool hw-hold"
              aria-pressed={comparing}
              disabled={!sheet}
              onPointerDown={() => setComparing(true)}
              onPointerUp={() => setComparing(false)}
              onPointerLeave={() => setComparing(false)}
              onPointerCancel={() => setComparing(false)}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setComparing(true)}
              onKeyUp={() => setComparing(false)}>
              <Eye size={18} /> Hold to see before
            </button>
          </div>
          <div ref={stage} className={`hw-stage${brush ? ' is-brush' : ''}`}>
            {sheet ? (
              <canvas
                ref={canvas}
                style={{ width: sheet.width * k, height: sheet.height * k, cursor: brush ? circle(dot) : undefined }}
                role="img"
                aria-label={comparing ? 'The page before' : 'The page without handwriting'}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={(e) => up(e, true)}
                onPointerCancel={(e) => up(e, false)}
              />
            ) : (
              <p role="status">Finding the handwriting…</p>
            )}
          </div>
          {pages.length > 1 ? (
            <div className="scan-thumbs">
              {pages.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className="scan-thumb"
                  aria-pressed={p.id === page.id}
                  onClick={() => {
                    setChosen(p.id);
                    setZoom(0);
                  }}>
                  <img src={p.output ?? p.src} alt={`Page ${i + 1}`} />
                  <span className="caption">{i + 1}</span>
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="hw-side" aria-label="Tools">
          <div className="hw-brushes" role="group" aria-label="Brush">
            <button type="button" aria-pressed={brush === 'rub'} disabled={!sheet} onClick={() => setBrush(brush === 'rub' ? null : 'rub')}>
              <Eraser size={20} /> Rub out
            </button>
            <button type="button" aria-pressed={brush === 'bring'} disabled={!sheet} onClick={() => setBrush(brush === 'bring' ? null : 'bring')}>
              <Pencil size={20} /> Bring back
            </button>
          </div>
          {brush ? (
            <Slider label="Brush size" value={width} min={BRUSH.min} max={BRUSH.max} text={`${width} mm`} onChange={setWidth} />
          ) : null}
          <Slider label="Strength" value={edit.strength} min={0} max={100} text={`${edit.strength}`} onChange={(strength) => change((e) => ({ ...e, strength }), 'strength')} />
          {found.length ? (
            <div className="hw-inks" role="group" aria-label="Remove">
              <span>Remove</span>
              {found.map((ink) => (
                <button key={ink.kind} type="button" aria-pressed={!edit.off.includes(ink.kind)} onClick={() => change((e) => toggleInk(e, ink.kind))}>
                  {edit.off.includes(ink.kind) ? <X size={15} /> : <Check size={15} />}
                  <i style={{ background: ink.color }} />
                  {ink.label}
                </button>
              ))}
            </div>
          ) : null}
          <p className="caption">{INK_HINT}</p>
          <div className="hw-more">
            <button type="button" className="chip-btn" onClick={() => setCropping(true)}>
              <Crop size={15} /> Crop & turn
            </button>
            <button type="button" className="chip-btn" onClick={() => files.current?.click()}>
              <ImagePlus size={15} /> Add pages
            </button>
            <button type="button" className="chip-btn" disabled={!isEdited(edit)} onClick={() => change(() => NO_EDIT)}>
              Reset
            </button>
            <button type="button" className="chip-btn" onClick={() => setPages((all) => all.filter((p) => p.id !== page.id))}>
              <Trash2 size={15} /> Remove page
            </button>
          </div>
          <PrintBar html={html} name="Clean worksheet" kind="document" disabled={!ready} />
          {ready ? null : (
            <p className="small muted" role="status">
              Cleaning page {cleaned + 1} of {pages.length}…
            </p>
          )}
        </section>
      </div>
      {cropping ? (
        <PhotoEditor
          uri={page.src}
          name={page.name}
          onClose={() => setCropping(false)}
          onDone={(photo) => {
            setCropping(false);
            // Brush strokes belong to the old shape of the page.
            if (photo) setPages((all) => all.map((p) => (p.id === page.id ? { ...p, src: photo.uri, hist: makeHistory({ ...p.hist.present, strokes: [] }), output: null } : p)));
          }}
        />
      ) : null}
      {toast}
    </>
  );
}

function Slider({ label, value, min, max, text, onChange }: { label: string; value: number; min: number; max: number; text: string; onChange: (value: number) => void }) {
  return (
    <label className="pe-slider">
      <span>{label}</span>
      <output>{text}</output>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** A mouse pointer as big as the brush. Browsers refuse pointers over 128 px. */
function circle(size: number) {
  const d = Math.min(120, Math.round(size));
  const r = d / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${d + 4}" height="${d + 4}"><circle cx="${r + 2}" cy="${r + 2}" r="${r}" fill="none" stroke="#fff" stroke-width="3"/><circle cx="${r + 2}" cy="${r + 2}" r="${r}" fill="none" stroke="#00B451" stroke-width="1.6"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(r + 2)} ${Math.round(r + 2)}, crosshair`;
}
