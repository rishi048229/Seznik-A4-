import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';

import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import { EDIT_MAX_PX, FULL, INKS, LOOKS, MAX_TILT, NO_EDIT, RATIOS, cropPx, cropTo, dragCrop, flip, frameOf, isEdited, nearPen, turnRight, type Grip, type PhotoEdit, type PhotoMark, type Rect, type TextMark } from '@/lib/photo-edit';
import { Crop, Eraser, FlipHorizontal2, PenLine, Plus, Redo2, RotateCw, SlidersHorizontal, Trash2, Type, Undo2, WandSparkles, X } from '~/components/icons/glyph';
import { confirm, showError } from '~/lib/dialog';

import { drawPhoto, openPhoto, savePhoto, textSize } from './draw';
import './photo-editor.css';

type Tab = 'crop' | 'adjust' | 'look' | 'text' | 'draw';
const TABS = [
  { id: 'crop', label: 'Crop & turn', Icon: Crop },
  { id: 'adjust', label: 'Adjust', Icon: SlidersHorizontal },
  { id: 'look', label: 'Look', Icon: WandSparkles },
  { id: 'text', label: 'Text', Icon: Type },
  { id: 'draw', label: 'Draw', Icon: PenLine },
] as const;
const GRIPS: Grip[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const INK_NAMES = ['Black', 'White', 'Grey', 'Red', 'Blue'];

export type EditedPhoto = { uri: string; width: number; height: number; edit: PhotoEdit };
type Opened = Awaited<ReturnType<typeof openPhoto>>;
type Drag = { grip?: Grip; mark?: TextMark; pen?: number[]; rub?: boolean; from: PhotoEdit; x: number; y: number; last: PhotoEdit | null };

/** Edit a photo before it prints. `uri` is the untouched picture and `edit` what was done to it before. */
export function PhotoEditor({ uri, name, edit: before = NO_EDIT, onDone, onClose }: { uri: string; name: string; edit?: PhotoEdit; onDone: (photo: EditedPhoto | null) => void; onClose: () => void }) {
  const [photo, setPhoto] = useState<Opened | null>(null);
  const [hist, setHist] = useState<History<PhotoEdit>>(() => makeHistory(before));
  const [live, setLive] = useState<PhotoEdit | null>(null);
  const [tab, setTab] = useState<Tab>('crop');
  const [ratio, setRatio] = useState(0);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ink, setInk] = useState(INKS[0]);
  const [pen, setPen] = useState(8);
  const [rubbing, setRubbing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const edit = live ?? hist.present;
  const source = photo ?? { w: 1, h: 1 };
  const frame = frameOf(source, edit.turn);
  const selected = edit.marks.find((m): m is TextMark => m.id === selectedId && m.kind === 'text');

  const latest = useRef({ onClose, onDone });
  useEffect(() => {
    latest.current = { onClose, onDone };
  });
  useEffect(() => {
    let here = true;
    openPhoto(uri, EDIT_MAX_PX).then(
      (opened) => here && setPhoto(opened),
      (error: unknown) => {
        if (!here) return;
        showError('Could not open the photo', error, 'Try another photo.');
        latest.current.onClose();
      },
    );
    return () => {
      here = false;
    };
  }, [uri]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    const focused = document.activeElement as HTMLElement | null;
    root.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      watch.disconnect();
      document.body.style.overflow = '';
      focused?.focus?.();
    };
  }, []);

  // Cropping shows the whole picture; everything else shows what will print.
  const seen: Rect = tab === 'crop' ? { x: 0, y: 0, w: frame.w, h: frame.h } : cropPx(edit, source);
  const k = Math.max(0.01, Math.min((room.w - 48) / seen.w, (room.h - 48) / seen.h));

  useLayoutEffect(() => {
    if (!photo || !canvas.current || !room.w) return;
    const shown = comparing ? { ...NO_EDIT, turn: edit.turn, flipX: edit.flipX, flipY: edit.flipY, tilt: edit.tilt, crop: edit.crop } : edit;
    drawPhoto(canvas.current, photo.image, photo, shown, tab === 'crop' ? { x: 0, y: 0, ...frameOf(photo, shown.turn) } : cropPx(shown, photo), k * Math.min(2, window.devicePixelRatio || 1));
  }, [photo, edit, comparing, k, tab, room.w]);

  const change = (make: (e: PhotoEdit) => PhotoEdit, key = '') => setHist((h) => commit(h, make(h.present), key));
  const set = (values: Partial<PhotoEdit>, key = '') => change((e) => ({ ...e, ...values }), key);
  const setMark = (id: string, values: Partial<TextMark>, key = '') => change((e) => ({ ...e, marks: e.marks.map((m) => (m.id === id && m.kind === 'text' ? { ...m, ...values } : m)) }), key);
  const removeMark = (id: string) => {
    change((e) => ({ ...e, marks: e.marks.filter((m) => m.id !== id) }));
    setSelectedId(null);
  };
  const step = (to: History<PhotoEdit>) => {
    setSelectedId(null);
    setHist(to);
  };
  const pickTab = (next: Tab) => {
    setSelectedId(null);
    setRubbing(false);
    setTab(next);
  };

  async function close() {
    if (canUndo(hist) && !(await confirm({ title: 'Leave without saving?', message: 'Your changes to this photo are lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', tone: 'danger' }))) return;
    onClose();
  }

  function done() {
    if (!photo) return;
    const final = { ...edit, marks: edit.marks.filter((m) => m.kind === 'pen' || m.text.trim()) };
    if (!isEdited(final)) return onDone(null);
    try {
      onDone({ ...savePhoto(photo.image, photo, final), edit: final });
    } catch (error) {
      showError('Could not save the photo', error, 'Try again.');
    }
  }

  function addText() {
    const c = cropPx(edit, source);
    const id = newId();
    change((e) => ({ ...e, marks: [...e.marks, { kind: 'text', id, text: 'Your text', size: Math.round(Math.min(c.w, c.h) / 11), color: ink, bold: true, x: c.x + c.w * 0.12, y: c.y + c.h * 0.42 }] }), `type:${id}`);
    setSelectedId(id);
    setTimeout(() => words.current?.select(), 0);
  }

  /* ---------------------------------------------------------------- pointer */

  function at(e: ReactPointerEvent): [number, number] {
    const box = canvas.current!.getBoundingClientRect();
    return [(e.clientX - box.left) / k + seen.x, (e.clientY - box.top) / k + seen.y];
  }
  const show = (next: PhotoEdit) => {
    if (drag.current) drag.current.last = next;
    setLive(next);
  };
  const rub = (x: number, y: number) => {
    const now = drag.current?.last ?? edit;
    const marks = now.marks.filter((m) => m.kind !== 'pen' || nearPen(m, x, y) > 12 / k);
    if (marks.length !== now.marks.length) show({ ...now, marks });
  };

  function down(e: ReactPointerEvent<HTMLElement>, grip?: Grip) {
    if (!photo || e.button !== 0 || drag.current) return;
    const [x, y] = at(e);
    const base = { from: hist.present, x, y, last: null };
    if (tab === 'crop') {
      if (!grip) return;
      drag.current = { ...base, grip };
    } else if (tab === 'draw') {
      drag.current = rubbing ? { ...base, rub: true } : { ...base, pen: [x, y] };
      if (rubbing) rub(x, y);
      else show({ ...base.from, marks: [...base.from.marks, { kind: 'pen', id: 'live', points: [x, y], width: pen / k, color: ink }] });
    } else if (tab === 'text') {
      const reach = 10 / k;
      const mark = [...edit.marks].reverse().find((m: PhotoMark): m is TextMark => {
        if (m.kind !== 'text') return false;
        const s = textSize(m);
        return x > m.x - reach && y > m.y - reach && x < m.x + s.w + reach && y < m.y + s.h + reach;
      });
      setSelectedId(mark?.id ?? null);
      if (!mark) return;
      drag.current = { ...base, mark };
    } else return;
    e.preventDefault();
    e.stopPropagation();
    stage.current?.setPointerCapture(e.pointerId);
  }

  function move(e: ReactPointerEvent) {
    const d = drag.current;
    if (!d) return;
    const [x, y] = at(e);
    if (d.grip) show({ ...d.from, crop: dragCrop(d.from.crop, d.grip, (x - d.x) / frame.w, (y - d.y) / frame.h, frame, ratio) });
    else if (d.rub) rub(x, y);
    else if (d.pen) {
      d.pen.push(x, y);
      show({ ...d.from, marks: [...d.from.marks, { kind: 'pen', id: 'live', points: [...d.pen], width: pen / k, color: ink }] });
    } else if (d.mark) {
      const mark = d.mark;
      if (Math.hypot(x - d.x, y - d.y) * k < 3 && !d.last) return;
      show({ ...d.from, marks: d.from.marks.map((m) => (m.id === mark.id ? { ...mark, x: mark.x + x - d.x, y: mark.y + y - d.y } : m)) });
    }
  }

  function up(ok: boolean) {
    const last = drag.current?.last;
    drag.current = null;
    setLive(null);
    if (!ok || !last) return;
    const id = newId();
    change(() => ({ ...last, marks: last.marks.map((m) => (m.id === 'live' ? { ...m, id } : m)) }));
  }

  function onKey(e: React.KeyboardEvent) {
    const typing = e.target instanceof HTMLTextAreaElement;
    if (e.key === 'Escape') {
      e.stopPropagation();
      void close();
    } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      step(e.shiftKey ? redo(hist) : undo(hist));
    } else if (!typing && e.key === 'Delete' && selected) removeMark(selected.id);
    else if (e.key === 'Tab') {
      const stops = [...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea') ?? [])];
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || document.activeElement === root.current) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
    }
  }

  const slider = (label: string, value: number, min: number, max: number, by: number, onChange: (v: number) => void, text = `${Math.round(value * 100)}`) => (
    <label className="pe-slider">
      <span>{label}</span>
      <output>{text}</output>
      <input type="range" min={min} max={max} step={by} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
  const inks = (value: string, pick: (c: string) => void) => (
    <div className="pe-inks" role="group" aria-label="Colour">
      {INKS.map((c, i) => (
        <button key={c} type="button" aria-label={INK_NAMES[i]} aria-pressed={c === value} style={{ background: c }} onClick={() => pick(c)} />
      ))}
    </div>
  );
  const size = selected ? textSize(selected) : null;
  const pct = (v: number) => `${v * 100}%`;

  return createPortal(
    <div ref={root} className="pe" role="dialog" aria-modal="true" aria-label={`Edit ${name}`} tabIndex={-1} onKeyDown={onKey}>
      <header className="pe-top">
        <button type="button" className="pe-round" aria-label="Close without saving" onClick={() => void close()}>
          <X size={20} />
        </button>
        <b>Edit photo</b>
        <button type="button" className="pe-round" aria-label="Undo" disabled={!canUndo(hist)} onClick={() => step(undo(hist))}>
          <Undo2 size={20} />
        </button>
        <button type="button" className="pe-round" aria-label="Redo" disabled={!canRedo(hist)} onClick={() => step(redo(hist))}>
          <Redo2 size={20} />
        </button>
        <button type="button" className="btn btn-primary" disabled={!photo} onClick={done}>
          Done
        </button>
      </header>
      <div ref={stage} className={`pe-stage is-${tab}`} onPointerDown={(e) => down(e)} onPointerMove={move} onPointerUp={() => up(true)} onPointerCancel={() => up(false)}>
        {photo ? null : <p role="status">Opening the photo…</p>}
        <div className="pe-photo" style={{ width: seen.w * k, height: seen.h * k, visibility: photo ? undefined : 'hidden' }}>
          <canvas ref={canvas} />
          {photo && tab === 'crop' ? (
            <div className="pe-crop" style={{ left: pct(edit.crop.x), top: pct(edit.crop.y), width: pct(edit.crop.w), height: pct(edit.crop.h) }} onPointerDown={(e) => down(e, 'move')}>
              {GRIPS.map((g) => (
                <i key={g} className={`is-${g}`} onPointerDown={(e) => down(e, g)} />
              ))}
            </div>
          ) : null}
          {selected && size ? <span className="pe-picked" style={{ left: (selected.x - seen.x) * k - 6, top: (selected.y - seen.y) * k - 4, width: size.w * k + 12, height: size.h * k + 8 }} /> : null}
        </div>
      </div>
      <aside className="pe-side">
        <nav className="pe-tabs" role="tablist" aria-label="Tools">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => pickTab(id)}>
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>
        <div className="pe-panel" role="tabpanel">
          {tab === 'crop' ? (
            <>
              <div className="pe-row">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => change((e) => turnRight(e, source))}>
                  <RotateCw size={17} /> Turn
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => change((e) => flip(e, source, 'x'))}>
                  <FlipHorizontal2 size={17} /> Mirror
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => change((e) => flip(e, source, 'y'))}>
                  <span className="pe-flip"><FlipHorizontal2 size={17} /></span> Flip
                </button>
              </div>
              <div className="pe-pills" role="group" aria-label="Shape">
                {RATIOS.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    aria-pressed={ratio === r.ratio}
                    onClick={() => {
                      setRatio(r.ratio);
                      if (r.ratio !== 0) set({ crop: cropTo(r.ratio, frame) });
                    }}>
                    {r.label}
                  </button>
                ))}
              </div>
              {slider('Straighten', edit.tilt, -MAX_TILT, MAX_TILT, 0.5, (tilt) => set({ tilt }, 'tilt'), `${edit.tilt}°`)}
            </>
          ) : tab === 'adjust' ? (
            <>
              {slider('Brightness', edit.brightness, -1, 1, 0.02, (brightness) => set({ brightness }, 'brightness'))}
              {slider('Contrast', edit.contrast, -1, 1, 0.02, (contrast) => set({ contrast }, 'contrast'))}
              {slider('Whiter paper', edit.whiten, 0, 1, 0.02, (whiten) => set({ whiten }, 'whiten'))}
              {slider('Sharpness', edit.sharpen, 0, 1, 0.02, (sharpen) => set({ sharpen }, 'sharpen'))}
            </>
          ) : tab === 'look' ? (
            <>
              <div className="pe-pills" role="group" aria-label="Look">
                {LOOKS.map((l) => (
                  <button key={l.value} type="button" aria-pressed={edit.look === l.value} onClick={() => set({ look: l.value })}>
                    {l.label}
                  </button>
                ))}
              </div>
              <p>{edit.look === 'document' ? 'Grey paper turns white and the writing dark. Good for photos of pages.' : edit.look === 'bw' ? 'Only black and white. Move Brightness in Adjust to change how much is black.' : 'The printer prints in black. Colours become greys on paper.'}</p>
            </>
          ) : tab === 'text' ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={addText}>
                <Plus size={17} /> Add text
              </button>
              {selected ? (
                <>
                  <textarea ref={words} rows={2} value={selected.text} aria-label="Words on the photo" onChange={(e) => setMark(selected.id, { text: e.target.value }, `type:${selected.id}`)} />
                  {slider('Size', selected.size, Math.round(frame.w / 80), Math.round(frame.w / 4), 1, (s) => setMark(selected.id, { size: s }, `size:${selected.id}`), `${Math.round((selected.size / frame.w) * 400)}`)}
                  {inks(selected.color, (color) => {
                    setInk(color);
                    setMark(selected.id, { color });
                  })}
                  <div className="pe-pills">
                    <button type="button" aria-pressed={selected.bold} onClick={() => setMark(selected.id, { bold: !selected.bold })}>
                      Bold
                    </button>
                    <button type="button" onClick={() => removeMark(selected.id)}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </>
              ) : (
                <p>Click words on the photo to change them. Drag to move them.</p>
              )}
            </>
          ) : (
            <>
              <div className="pe-pills" role="group" aria-label="Pen">
                <button type="button" aria-pressed={!rubbing} onClick={() => setRubbing(false)}>
                  <PenLine size={15} /> Pen
                </button>
                <button type="button" aria-pressed={rubbing} onClick={() => setRubbing(true)}>
                  <Eraser size={15} /> Rub out
                </button>
                {edit.marks.some((m) => m.kind === 'pen') ? (
                  <button type="button" onClick={() => change((e) => ({ ...e, marks: e.marks.filter((m) => m.kind !== 'pen') }))}>
                    Clear drawing
                  </button>
                ) : null}
              </div>
              {rubbing ? (
                <p>Drag over a pen line to take it away. To cover something in the photo, draw over it in white.</p>
              ) : (
                <>
                  {slider('Pen size', pen, 2, 48, 1, setPen, `${pen}`)}
                  {inks(ink, setInk)}
                </>
              )}
            </>
          )}
        </div>
        <footer className="pe-foot">
          <button type="button" className="btn btn-ghost btn-sm" onPointerDown={() => setComparing(true)} onPointerUp={() => setComparing(false)} onPointerLeave={() => setComparing(false)}>
            Hold to compare
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!isEdited(edit)}
            onClick={() => {
              setRatio(0);
              setSelectedId(null);
              set({ ...NO_EDIT, crop: FULL });
            }}>
            Reset all
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
