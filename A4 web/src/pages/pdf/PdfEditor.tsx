import {
  ArrowLeft,
  ArrowUpRight,
  Circle,
  Copy,
  Eraser,
  FilePen,
  FilePlus2,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer2,
  PenLine,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Signature,
  Square,
  SquareDashed,
  Stamp,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Link, useBlocker, useSearchParams } from 'react-router';

import { confirm } from '~/lib/dialog';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import {
  boxOf,
  flattenEdits,
  initialPages,
  inkPath,
  LINE_HEIGHT,
  moveAnnotation,
  previewFilledForm,
  readFormFields,
  resizeAnnotation,
  rotateMarksClockwise,
  type Annotation,
  type EditPage,
  type EditState,
  type FontFamily,
  type FormFieldInfo,
  type FormValue,
} from '@/lib/convert/pdf-edit';
import { expectKind, friendlyError } from '@/lib/convert/sniff';
import { SIGNATURE_BOX } from '@/lib/signature-svg';
import { SignaturePad } from '~/components/SignaturePad';
import { Toggle } from '~/components/ui';
import { canvasTextRaster, fileBytes, openPdfjs, rasterizeForRedaction, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { useToolUsage } from '~/lib/tools-usage';

import { AccessGate, DropArea, Honest, LimitPanel, PdfResult, Progress, ToolFrame, UsageChip, outName, useCharge, useToastLine, type ResultFile } from './parts';

/* ------------------------------------------------------------------ model */

type Tool = 'select' | 'text' | 'highlight' | 'draw' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'whiteout' | 'redact' | 'image' | 'signature' | 'stamp';
type Box = { x: number; y: number; w: number; h: number };
type Style = { color: string; width: number; sizePt: number; font: FontFamily; bold: boolean; fill: string | null; highlight: string };

type OpenDoc = { key: string; name: string; bytes: Uint8Array; pages: EditPage[]; fields: FormFieldInfo[] };

let seq = 0;
const newId = () => `m${Date.now().toString(36)}${(seq += 1).toString(36)}`;

const TOOLS: { id: Tool; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'select', label: 'Select', icon: <MousePointer2 size={19} />, hint: 'Click a mark to move it, drag the corner to resize. Double-click text to change it. Delete removes it.' },
  { id: 'text', label: 'Text', icon: <Type size={19} />, hint: 'Click where the words should go and type. Any language works.' },
  { id: 'signature', label: 'Sign', icon: <Signature size={19} />, hint: 'Sign below, then place it. Drag it into position on the page.' },
  { id: 'highlight', label: 'Highlight', icon: <Highlighter size={19} />, hint: 'Drag across the lines to highlight.' },
  { id: 'draw', label: 'Draw', icon: <PenLine size={19} />, hint: 'Draw freehand: ticks, circles, notes.' },
  { id: 'rect', label: 'Box', icon: <Square size={19} />, hint: 'Drag to draw a box.' },
  { id: 'ellipse', label: 'Circle', icon: <Circle size={19} />, hint: 'Drag to draw a circle around something.' },
  { id: 'line', label: 'Line', icon: <Minus size={19} />, hint: 'Drag to draw a straight line, for example to strike out.' },
  { id: 'arrow', label: 'Arrow', icon: <ArrowUpRight size={19} />, hint: 'Drag from the tail to the point.' },
  { id: 'image', label: 'Image', icon: <ImagePlus size={19} />, hint: 'Add a photo, logo or a scanned signature.' },
  { id: 'stamp', label: 'Stamp', icon: <Stamp size={19} />, hint: 'Pick a stamp; it lands on the page you are on.' },
  { id: 'whiteout', label: 'White-out', icon: <Eraser size={19} />, hint: 'Drag over words to cover them with white, then type the correction with Text.' },
  { id: 'redact', label: 'Redact', icon: <SquareDashed size={19} />, hint: 'Black out private details. The page is saved as an image so the hidden text is really gone.' },
];

const COLORS = ['#111111', '#1a56db', '#d32f2f', '#00a14b', '#f59e0b', '#7c3aed'];
const HIGHLIGHTS = ['#ffe94d', '#9cf09a', '#9fd8ff', '#ffb3d6'];
const STAMPS: { text: string; color: string }[] = [
  { text: 'APPROVED', color: '#00a14b' },
  { text: 'PAID', color: '#00a14b' },
  { text: 'RECEIVED', color: '#1a56db' },
  { text: 'VERIFIED', color: '#1a56db' },
  { text: 'ORIGINAL', color: '#1a56db' },
  { text: 'COPY', color: '#666666' },
  { text: 'REJECTED', color: '#d32f2f' },
  { text: 'CONFIDENTIAL', color: '#d32f2f' },
];
const FONT_CSS: Record<FontFamily, string> = { sans: 'Helvetica, Arial, "Noto Sans", sans-serif', serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace' };

const patch = (a: Annotation, p: Record<string, unknown>) => ({ ...a, ...p }) as Annotation;
const isBoxTool = (t: Tool): t is 'highlight' | 'rect' | 'ellipse' | 'whiteout' | 'redact' => t === 'highlight' || t === 'rect' || t === 'ellipse' || t === 'whiteout' || t === 'redact';
const NAMES: Record<Annotation['type'], string> = { text: 'Text', highlight: 'Highlight', ink: 'Drawing', rect: 'Box', ellipse: 'Circle', line: 'Line', arrow: 'Arrow', image: 'Image', stamp: 'Stamp', whiteout: 'White-out', redact: 'Redaction' };

function today() {
  return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/* ------------------------------------------------------------------ images for marks */

function readDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the image.'));
    r.readAsDataURL(file);
  });
}

/** A PNG or JPEG data URI no bigger than 1800 px, plus its size. */
async function imageForMark(file: File): Promise<{ src: string; width: number; height: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} is not an image this browser can open.`);
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, 1800 / Math.max(width, height));
  if (scale === 1 && /^image\/(png|jpeg)$/.test(file.type)) {
    bitmap.close();
    return { src: await readDataUrl(file), width, height };
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const png = file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif';
  return { src: canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9), width: canvas.width, height: canvas.height };
}

/** The signature pad's strokes as a tightly cropped transparent PNG. */
function signaturePng(strokes: string[], color: string): { src: string; width: number; height: number } | null {
  const k = 4;
  const canvas = document.createElement('canvas');
  canvas.width = SIGNATURE_BOX.width * k;
  canvas.height = SIGNATURE_BOX.height * k;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(k, k);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of strokes) ctx.stroke(new Path2D(d));
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const pad = 6 * k;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad);
  y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { src: out.toDataURL('image/png'), width: out.width, height: out.height };
}

/* ------------------------------------------------------------------ page picture */

/** One page drawn by pdf.js, only while it is near the screen. */
function PageCanvas({ pdf, index, rotate, widthPx }: { pdf: PDFDocumentProxy | null; index: number; rotate: number; widthPx: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '800px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const target = canvas.current;
    if (!pdf || !visible || !target) {
      if (target && !visible) {
        target.width = target.height = 0;
        setDrawn(false);
      }
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        const dpr = Math.min(2.5, window.devicePixelRatio || 1);
        const { canvas: drawnCanvas } = await renderPdfPage(pdf, index, { maxWidth: Math.round(widthPx * dpr), rotate }).catch(() => ({ canvas: null }));
        if (cancelled || !drawnCanvas) return;
        target.width = drawnCanvas.width;
        target.height = drawnCanvas.height;
        target.getContext('2d')!.drawImage(drawnCanvas, 0, 0);
        drawnCanvas.width = drawnCanvas.height = 0;
        setDrawn(true);
      })();
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pdf, index, rotate, widthPx, visible]);

  return (
    <div ref={wrap} style={{ position: 'absolute', inset: 0 }}>
      <canvas ref={canvas} />
      {!drawn ? <div className="loading">…</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ marks in SVG */

function MarkView({ a, editing }: { a: Annotation; editing?: boolean }) {
  switch (a.type) {
    case 'text':
      if (editing) return null;
      return (
        <text x={a.x} y={a.y} fontSize={a.sizePt} fill={a.color} fontFamily={FONT_CSS[a.font]} fontWeight={a.bold ? 700 : 400} style={{ whiteSpace: 'pre' }}>
          {a.text.split('\n').map((line, i) => (
            <tspan key={i} x={a.x} y={a.y + a.sizePt * (0.95 + i * LINE_HEIGHT)}>
              {line || ' '}
            </tspan>
          ))}
        </text>
      );
    case 'highlight':
      return <rect x={a.x} y={a.y} width={a.w} height={a.h} fill={a.color} opacity={0.45} style={{ mixBlendMode: 'multiply' }} />;
    case 'whiteout':
      return <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#fff" stroke="#c9d1cc" strokeWidth={0.6} strokeDasharray="3 2" />;
    case 'redact':
      return <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#000" />;
    case 'rect':
      return <rect x={a.x} y={a.y} width={a.w} height={a.h} fill={a.fill ?? 'none'} stroke={a.stroke} strokeWidth={a.width} />;
    case 'ellipse':
      return <ellipse cx={a.x + a.w / 2} cy={a.y + a.h / 2} rx={a.w / 2} ry={a.h / 2} fill={a.fill ?? 'none'} stroke={a.stroke} strokeWidth={a.width} />;
    case 'line':
    case 'arrow': {
      const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
      const len = Math.max(8, a.width * 4);
      const head = [-1, 1].map((s) => `M${a.x2} ${a.y2} L${a.x2 - len * Math.cos(ang + (s * Math.PI) / 7)} ${a.y2 - len * Math.sin(ang + (s * Math.PI) / 7)}`).join(' ');
      return (
        <g stroke={a.color} strokeWidth={a.width} strokeLinecap="round" fill="none">
          <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />
          {a.type === 'arrow' ? <path d={head} /> : null}
        </g>
      );
    }
    case 'ink':
      return <path d={inkPath(a.strokes)} stroke={a.color} strokeWidth={a.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    case 'image':
      return <image href={a.src} x={a.x} y={a.y} width={a.w} height={a.h} preserveAspectRatio="none" />;
    case 'stamp': {
      const border = Math.max(1.5, Math.min(a.w, a.h) * 0.06);
      return (
        <g opacity={0.9}>
          <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke={a.color} strokeWidth={border} rx={2} />
          <text x={a.x + a.w / 2} y={a.y + a.h / 2} fill={a.color} fontSize={a.h * 0.46} fontWeight={800} fontFamily={FONT_CSS.sans} textAnchor="middle" dominantBaseline="central" textLength={a.text.length > 4 ? a.w - border * 5 : undefined} lengthAdjust="spacingAndGlyphs">
            {a.text.toUpperCase()}
          </text>
        </g>
      );
    }
  }
}

/* ------------------------------------------------------------------ one editable page */

type Hit = { pageId: string; id?: string; handle?: boolean };
type PageEvents = {
  down: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], hit: Hit) => void;
  move: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], pageId: string) => void;
  up: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], pageId: string) => void;
  dbl: (pageId: string, id: string) => void;
};

function EditablePage({
  page,
  marks,
  pdf,
  zoom,
  tool,
  selectedId,
  draft,
  editing,
  events,
  onText,
  onTextDone,
  number,
  pageRef,
}: {
  page: EditPage;
  marks: Annotation[];
  pdf: PDFDocumentProxy | null;
  zoom: number;
  tool: Tool;
  selectedId: string | null;
  draft: Annotation | null;
  editing: Annotation | null;
  events: PageEvents;
  onText: (text: string) => void;
  onTextDone: () => void;
  number: number;
  pageRef: (el: HTMLDivElement | null) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const at = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * page.width, ((e.clientY - r.top) / r.height) * page.height];
  };
  const selected = marks.find((m) => m.id === selectedId) ?? null;
  const box = selected ? boxOf(selected) : null;
  const cls = tool === 'select' ? 'tool-select' : tool === 'text' ? 'tool-text' : tool === 'draw' ? 'tool-draw' : 'tool-shape';
  const hitPad = 4 / zoom;

  return (
    <div ref={pageRef} className={`pe-page ${cls}`} style={{ width: page.width * zoom, height: page.height * zoom }} data-page={page.id}>
      <span className="pe-page-num">
        Page {number}
        {page.index === null ? ' · blank' : ''}
      </span>
      {page.index !== null ? <PageCanvas pdf={pdf} index={page.index} rotate={page.rotate} widthPx={page.width * zoom} /> : null}
      <svg
        ref={svg}
        className="layer"
        viewBox={`0 0 ${page.width} ${page.height}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const target = e.target as Element;
          const id = target.getAttribute('data-id') ?? undefined;
          const handle = target.getAttribute('data-handle') === '1';
          e.currentTarget.setPointerCapture(e.pointerId);
          events.down(e, at(e), { pageId: page.id, id, handle });
        }}
        onPointerMove={(e) => events.move(e, at(e), page.id)}
        onPointerUp={(e) => events.up(e, at(e), page.id)}
        onPointerCancel={(e) => events.up(e, at(e), page.id)}
        onDoubleClick={(e) => {
          const id = (e.target as Element).getAttribute('data-id');
          if (id) events.dbl(page.id, id);
        }}>
        {marks.map((a) => (
          <MarkView key={a.id} a={a} editing={editing?.id === a.id} />
        ))}
        {draft ? <MarkView a={draft} /> : null}
        {tool === 'select' || tool === 'text'
          ? marks.map((a) => {
              if (tool === 'text' && a.type !== 'text') return null;
              const b = boxOf(a);
              return <rect key={a.id} data-id={a.id} x={b.x - hitPad} y={b.y - hitPad} width={b.w + hitPad * 2} height={b.h + hitPad * 2} fill="transparent" style={{ cursor: tool === 'text' ? 'text' : 'move' }} />;
            })
          : null}
        {box && tool === 'select' ? (
          <>
            <rect className="pe-sel" x={box.x - 2} y={box.y - 2} width={box.w + 4} height={box.h + 4} />
            <rect className="pe-handle" data-handle="1" x={box.x + box.w + 2 - 6 / zoom} y={box.y + box.h + 2 - 6 / zoom} width={12 / zoom} height={12 / zoom} rx={2 / zoom} />
          </>
        ) : null}
      </svg>
      {editing && editing.type === 'text' ? (
        <textarea
          className="pe-textedit"
          autoFocus
          spellCheck
          value={editing.text}
          placeholder="Type here"
          onChange={(e) => onText(e.target.value)}
          onBlur={onTextDone}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          style={{
            left: editing.x * zoom - 2,
            top: editing.y * zoom - 2,
            width: Math.max(boxOf(editing).w + editing.sizePt * 2, 80) * zoom,
            height: (editing.text.split('\n').length * LINE_HEIGHT * editing.sizePt + 4) * zoom,
            fontSize: editing.sizePt * zoom,
            fontFamily: FONT_CSS[editing.font],
            fontWeight: editing.bold ? 700 : 400,
            color: editing.color,
          }}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ small controls */

function Swatches({ colors, value, onChange }: { colors: string[]; value: string | null; onChange: (c: string) => void }) {
  return (
    <div className="pdf-swatches">
      {colors.map((c) => (
        <button key={c} type="button" aria-label={`Colour ${c}`} className={`pdf-swatch${value?.toLowerCase() === c.toLowerCase() ? ' on' : ''}`} style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

function Range({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="pdf-field">
      {label} · {Math.round(value * 10) / 10}
      {unit}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/* ------------------------------------------------------------------ opener */

/** Reads a picked file for editing: checked by its first bytes, not its name. */
async function openForEdit(file: File): Promise<OpenDoc> {
  const bytes = await fileBytes(file);
  expectKind(bytes, ['pdf'], 'a PDF', file.name);
  const pages = await initialPages(bytes, newId);
  const fields = await readFormFields(bytes).catch(() => []);
  return { key: newId(), name: file.name, bytes, pages, fields };
}

function Opener({ onOpen }: { onOpen: (doc: OpenDoc) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function open(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    const doc = await openForEdit(file).catch((e: unknown) => {
      setError(friendlyError(e, `${file.name} could not be opened. It may be damaged; try Repair PDF.`, file.name).replace(/^This PDF/, file.name));
      return null;
    });
    setBusy(false);
    if (doc) onOpen(doc);
  }
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 14 }}>
      <DropArea accept=".pdf,application/pdf" title={busy ? 'Opening…' : 'Drop a PDF to edit'} hint="Forms, letters, certificates, scanned pages: anything in PDF" types={['PDF']} icon={<FilePen size={28} />} onFiles={(f) => void open(f[0])} />
      {busy ? <Progress label="Opening the PDF…" /> : null}
      {error ? (
        <div className="notice" role="alert">
          {error}
          {/password-protected/i.test(error) ? (
            <>
              {' '}
              <Link to="/pdf/unlock">Open Unlock PDF</Link>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="pdf-tools" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
        {[
          ['Type on it', 'Fill gaps, add dates and names', <Type key="t" size={20} />],
          ['Sign it', 'Draw or upload a signature', <Signature key="s" size={20} />],
          ['Fill the form', 'Real PDF form fields too', <FilePen key="f" size={20} />],
          ['Hide details', 'White-out and true redaction', <SquareDashed key="r" size={20} />],
        ].map(([title, text, icon]) => (
          <div key={String(title)} className="card" style={{ padding: 14, display: 'grid', gap: 6 }}>
            <span style={{ color: 'var(--green-ink)' }}>{icon}</span>
            <b style={{ fontSize: 14 }}>{title}</b>
            <span className="caption">{text}</span>
          </div>
        ))}
      </div>
      <Honest>Your PDF stays in this browser. Saving keeps the original text selectable; only redacted pages become images.</Honest>
    </div>
  );
}

/* ------------------------------------------------------------------ the editor */

type History = { past: EditState[]; present: EditState; future: EditState[]; version: number };
type Drag =
  | { kind: 'create'; pageId: string; x0: number; y0: number }
  | { kind: 'ink'; pageId: string; points: [number, number][] }
  | { kind: 'move'; pageId: string; id: string; x0: number; y0: number; orig: Annotation; recorded: boolean }
  | { kind: 'resize'; pageId: string; id: string; orig: Annotation; box: Box; recorded: boolean };

function Editor({ doc, tool: usageTool, onClose, start }: { doc: OpenDoc; tool: ReturnType<typeof useToolUsage>; onClose: () => void; start?: Tool }) {
  const [toast, say] = useToastLine();
  const [hist, setHist] = useState<History>(() => ({ past: [], present: { pages: doc.pages, marks: {}, form: {} }, future: [], version: 0 }));
  const state = hist.present;
  const [tool, setTool] = useState<Tool>(start ?? (doc.fields.length ? 'select' : 'text'));
  const [style, setStyle] = useState<Style>({ color: '#111111', width: 2, sizePt: 12, font: 'sans', bold: false, fill: null, highlight: HIGHLIGHTS[0] });
  const [selected, setSelected] = useState<{ pageId: string; id: string } | null>(null);
  const [editing, setEditing] = useState<{ pageId: string; id: string } | null>(null);
  const [draft, setDraft] = useState<{ pageId: string; mark: Annotation } | null>(null);
  const [current, setCurrent] = useState<string>(doc.pages[0]?.id ?? '');
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<'tools' | 'form'>(doc.fields.length ? 'form' : 'tools');
  const [sig, setSig] = useState<string[]>([]);
  const [sigColor, setSigColor] = useState('#1a2a8c');
  const [customStamp, setCustomStamp] = useState('');
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
  const [out, setOut] = useState<{ file: ResultFile; version: number } | null>(null);
  const [dragPage, setDragPage] = useState<{ from: number; over: number } | null>(null);
  const charge = useCharge(usageTool, 'pdf_save', `${doc.key}:${out?.version ?? -1}`, say);

  const drag = useRef<Drag | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pageEls = useRef(new Map<string, HTMLDivElement>());
  const imageInput = useRef<HTMLInputElement>(null);

  /* ---------- pdf.js document (the form-filled one while the form has values) */
  // The filled-in copy is kept with the document it was made from; an empty form draws the original.
  const [filled, setFilled] = useState<{ src: Uint8Array; bytes: Uint8Array } | null>(null);
  const hasForm = Object.keys(state.form).length > 0;
  const renderBytes = hasForm && filled && filled.src === doc.bytes ? filled.bytes : doc.bytes;
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  useEffect(() => {
    if (!Object.keys(state.form).length) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void previewFilledForm(doc.bytes, state.form)
        .then((b) => !cancelled && setFilled({ src: doc.bytes, bytes: b }))
        .catch(() => undefined);
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [doc.bytes, state.form]);
  useEffect(() => {
    let cancelled = false;
    let opened: PDFDocumentProxy | null = null;
    void openPdfjs(renderBytes)
      .then((p) => {
        if (cancelled) return void p.loadingTask.destroy();
        opened = p;
        setPdf(p);
      })
      .catch(() => say('This PDF could not be drawn. It may be damaged: try Repair PDF.', 'error'));
    return () => {
      cancelled = true;
      if (opened) {
        const old = opened;
        // Keep the old pages on screen until the new document is drawn.
        setTimeout(() => void old.loadingTask.destroy(), 1500);
      }
    };
  }, [renderBytes, say]);

  /* ---------- fit to width at the start */
  const fit = useCallback(() => {
    const w = stage.current?.clientWidth ?? 800;
    const widest = Math.max(...state.pages.map((p) => p.width));
    setZoom(Math.max(0.3, Math.min(2, (w - 56) / widest)));
  }, [state.pages]);
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current) return;
    fitted.current = true;
    fit();
  }, [fit]);

  /* ---------- history */
  const change = useCallback((fn: (s: EditState) => EditState, record = true) => {
    setHist((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      return record ? { past: [...h.past.slice(-80), h.present], present: next, future: [], version: h.version + 1 } : { ...h, present: next, version: h.version + 1 };
    });
  }, []);
  const snapshot = useCallback(() => setHist((h) => ({ ...h, past: [...h.past.slice(-80), h.present], future: [] })), []);
  const undo = useCallback(() => {
    setEditing(null);
    setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], version: h.version + 1 } : h));
  }, []);
  const redo = useCallback(() => {
    setEditing(null);
    setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), version: h.version + 1 } : h));
  }, []);

  const setMarks = (pageId: string, fn: (m: Annotation[]) => Annotation[], record = true) => change((s) => ({ ...s, marks: { ...s.marks, [pageId]: fn(s.marks[pageId] ?? []) } }), record);
  const addMark = (pageId: string, a: Annotation) => {
    setMarks(pageId, (m) => [...m, a]);
    setSelected({ pageId, id: a.id });
  };
  const updateMark = (pageId: string, id: string, fn: (a: Annotation) => Annotation, record = true) => setMarks(pageId, (m) => m.map((a) => (a.id === id ? fn(a) : a)), record);
  const removeMark = (pageId: string, id: string, record = true) => {
    setMarks(pageId, (m) => m.filter((a) => a.id !== id), record);
    setSelected((s) => (s?.id === id ? null : s));
  };

  const selectedMark = selected ? (state.marks[selected.pageId] ?? []).find((a) => a.id === selected.id) ?? null : null;
  const editingMark = editing ? (state.marks[editing.pageId] ?? []).find((a) => a.id === editing.id) ?? null : null;

  /* ---------- placing things in the middle of the current page */
  const currentPage = state.pages.find((p) => p.id === current) ?? state.pages[0];
  function place(make: (page: EditPage) => Annotation) {
    if (!currentPage) return;
    const a = make(currentPage);
    addMark(currentPage.id, a);
    setTool('select');
    pageEls.current.get(currentPage.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function placeImage(img: { src: string; width: number; height: number }, widthPt: number) {
    place((page) => {
      const w = Math.min(widthPt, page.width * 0.8);
      const h = (w * img.height) / img.width;
      return { id: newId(), type: 'image', src: img.src, x: (page.width - w) / 2, y: Math.max(20, page.height / 2 - h / 2), w, h };
    });
  }
  function placeStamp(text: string, color: string) {
    place((page) => {
      const h = 34;
      const w = Math.max(90, text.length * 13 + 26);
      return { id: newId(), type: 'stamp', text, color, x: page.width - w - 50, y: 70, w, h };
    });
  }

  /* ---------- pointer */
  const events: PageEvents = {
    down(e, [x, y], hit) {
      setCurrent(hit.pageId);
      if (editing) return;
      if (tool === 'select') {
        if (hit.handle && selected && selectedMark && selected.pageId === hit.pageId) {
          drag.current = { kind: 'resize', pageId: hit.pageId, id: selected.id, orig: selectedMark, box: boxOf(selectedMark), recorded: false };
          return;
        }
        if (hit.id) {
          const a = (state.marks[hit.pageId] ?? []).find((m) => m.id === hit.id);
          if (!a) return;
          setSelected({ pageId: hit.pageId, id: a.id });
          drag.current = { kind: 'move', pageId: hit.pageId, id: a.id, x0: x, y0: y, orig: a, recorded: false };
          return;
        }
        setSelected(null);
        return;
      }
      if (tool === 'text') {
        if (hit.id) {
          setSelected({ pageId: hit.pageId, id: hit.id });
          setEditing({ pageId: hit.pageId, id: hit.id });
          return;
        }
        const a: Annotation = { id: newId(), type: 'text', text: '', x, y: y - style.sizePt * 0.6, sizePt: style.sizePt, color: style.color, font: style.font, bold: style.bold };
        addMark(hit.pageId, a);
        setEditing({ pageId: hit.pageId, id: a.id });
        e.preventDefault();
        return;
      }
      if (tool === 'draw') {
        drag.current = { kind: 'ink', pageId: hit.pageId, points: [[x, y]] };
        setDraft({ pageId: hit.pageId, mark: { id: 'draft', type: 'ink', strokes: [[[x, y]]], color: style.color, width: style.width } });
        return;
      }
      if (isBoxTool(tool) || tool === 'line' || tool === 'arrow') {
        drag.current = { kind: 'create', pageId: hit.pageId, x0: x, y0: y };
        setSelected(null);
      }
    },
    move(_e, [x, y], pageId) {
      const d = drag.current;
      if (!d || d.pageId !== pageId) return;
      if (d.kind === 'ink') {
        const last = d.points[d.points.length - 1];
        if (Math.hypot(x - last[0], y - last[1]) < 0.8) return;
        d.points.push([x, y]);
        setDraft({ pageId, mark: { id: 'draft', type: 'ink', strokes: [d.points.slice()], color: style.color, width: style.width } });
        return;
      }
      if (d.kind === 'create') {
        const b = { x: Math.min(d.x0, x), y: Math.min(d.y0, y), w: Math.abs(x - d.x0), h: Math.abs(y - d.y0) };
        let mark: Annotation;
        if (tool === 'line' || tool === 'arrow') mark = { id: 'draft', type: tool, x1: d.x0, y1: d.y0, x2: x, y2: y, color: style.color, width: style.width };
        else if (tool === 'highlight') mark = { id: 'draft', type: 'highlight', color: style.highlight, ...b };
        else if (tool === 'rect' || tool === 'ellipse') mark = { id: 'draft', type: tool, stroke: style.color, fill: style.fill, width: style.width, ...b };
        else mark = { id: 'draft', type: tool === 'redact' ? 'redact' : 'whiteout', ...b };
        setDraft({ pageId, mark });
        return;
      }
      if (d.kind === 'move') {
        if (!d.recorded) {
          if (Math.hypot(x - d.x0, y - d.y0) < 1) return;
          snapshot();
          d.recorded = true;
        }
        updateMark(pageId, d.id, () => moveAnnotation(d.orig, x - d.x0, y - d.y0), false);
        return;
      }
      if (d.kind === 'resize') {
        if (!d.recorded) {
          snapshot();
          d.recorded = true;
        }
        let w = Math.max(6, x - d.box.x);
        let h = Math.max(6, y - d.box.y);
        if (d.orig.type === 'image' || d.orig.type === 'text' || d.orig.type === 'stamp') {
          const k = Math.max(w / Math.max(1, d.box.w), h / Math.max(1, d.box.h));
          w = d.box.w * k;
          h = d.box.h * k;
        }
        updateMark(pageId, d.id, () => resizeAnnotation(d.orig, { x: d.box.x, y: d.box.y, w, h }), false);
      }
    },
    up(_e, _at, pageId) {
      const d = drag.current;
      drag.current = null;
      if (!d || d.pageId !== pageId) return;
      if (d.kind === 'ink') {
        setDraft(null);
        if (d.points.length) addMark(pageId, { id: newId(), type: 'ink', strokes: [d.points], color: style.color, width: style.width });
        setSelected(null);
        return;
      }
      if (d.kind === 'create' && draft && draft.pageId === pageId) {
        const b = boxOf(draft.mark);
        setDraft(null);
        if (Math.max(b.w, b.h) < 3) return;
        addMark(pageId, { ...draft.mark, id: newId() });
      }
    },
    dbl(pageId, id) {
      const a = (state.marks[pageId] ?? []).find((m) => m.id === id);
      if (a?.type === 'text') setEditing({ pageId, id });
    },
  };

  /* ---------- keys */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (typing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        e.preventDefault();
        removeMark(selected.pageId, selected.id);
      } else if (e.key === 'Escape') {
        setSelected(null);
        setTool('select');
      } else if (selected && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateMark(selected.pageId, selected.id, (a) => moveAnnotation(a, dx, dy));
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ---------- leaving with changes */
  const dirty = hist.version > 0 && out?.version !== hist.version;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  // The same for moving around inside the site (tab bar, sidebar, browser Back): the edits live only on this page.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    void confirm({ title: 'Leave without saving?', message: 'Your changes to this PDF will be lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', tone: 'danger' }).then((leave) =>
      leave ? blocker.proceed() : blocker.reset(),
    );
  }, [blocker]);

  /* ---------- pages */
  function rotatePage(id: string) {
    change((s) => {
      const p = s.pages.find((q) => q.id === id)!;
      return {
        ...s,
        pages: s.pages.map((q) => (q.id === id ? { ...q, rotate: (q.rotate + 90) % 360, width: q.height, height: q.width } : q)),
        marks: { ...s.marks, [id]: rotateMarksClockwise(s.marks[id] ?? [], p.width, p.height) },
      };
    });
  }
  function deletePage(id: string) {
    if (state.pages.length < 2) return;
    change((s) => ({ ...s, pages: s.pages.filter((q) => q.id !== id) }));
    if (selected?.pageId === id) setSelected(null);
  }
  function addBlank(afterId: string) {
    change((s) => {
      const i = s.pages.findIndex((q) => q.id === afterId);
      const near = s.pages[i];
      const blank: EditPage = { id: newId(), index: null, rotate: 0, width: near?.width ?? 595.28, height: near?.height ?? 841.89 };
      const pages = [...s.pages];
      pages.splice(i + 1, 0, blank);
      return { ...s, pages };
    });
  }
  function movePage(from: number, to: number) {
    change((s) => {
      const pages = [...s.pages];
      const [x] = pages.splice(from, 1);
      pages.splice(to > from ? to - 1 : to, 0, x);
      return { ...s, pages };
    });
  }

  /* ---------- save */
  async function save() {
    if (saving) return;
    setEditing(null);
    setSaving({ done: 0, total: state.pages.length });
    const version = hist.version;
    const bytes = await flattenEdits(doc.bytes, state, { rasterize: rasterizeForRedaction, textRaster: canvasTextRaster, onProgress: (done, total) => setSaving({ done, total }) }).catch((e: unknown) => {
      say(friendlyError(e, 'Could not save the PDF. Try again, or remove the last change.', 'this PDF'), 'error');
      return null;
    });
    setSaving(null);
    if (bytes) setOut({ file: { bytes, name: outName(doc.name, ' edited'), pageCount: state.pages.length }, version });
  }

  const markCount = useMemo(() => Object.values(state.marks).reduce((s, m) => s + m.length, 0), [state.marks]);
  const toolInfo = TOOLS.find((t) => t.id === tool)!;

  /* ---------- the properties panel */
  function stylePatch(p: Partial<Style>) {
    setStyle((s) => ({ ...s, ...p }));
    if (!selected || !selectedMark) return;
    const a = selectedMark;
    const q: Record<string, unknown> = {};
    if (p.color !== undefined) {
      if (a.type === 'rect' || a.type === 'ellipse') q.stroke = p.color;
      else if (a.type !== 'highlight' && a.type !== 'image' && a.type !== 'whiteout' && a.type !== 'redact') q.color = p.color;
    }
    if (p.highlight !== undefined && a.type === 'highlight') q.color = p.highlight;
    if (p.width !== undefined && 'width' in a) q.width = p.width;
    if (a.type === 'text') {
      if (p.sizePt !== undefined) q.sizePt = p.sizePt;
      if (p.font !== undefined) q.font = p.font;
      if (p.bold !== undefined) q.bold = p.bold;
    }
    if (p.fill !== undefined && (a.type === 'rect' || a.type === 'ellipse')) q.fill = p.fill;
    if (Object.keys(q).length) updateMark(selected.pageId, selected.id, (m) => patch(m, q));
  }

  const kind = selectedMark?.type;
  const showColor = selectedMark ? !['highlight', 'image', 'whiteout', 'redact'].includes(kind!) : ['text', 'draw', 'rect', 'ellipse', 'line', 'arrow'].includes(tool);
  const showHighlight = selectedMark ? kind === 'highlight' : tool === 'highlight';
  const showWidth = selectedMark ? ['ink', 'rect', 'ellipse', 'line', 'arrow'].includes(kind!) : ['draw', 'rect', 'ellipse', 'line', 'arrow'].includes(tool);
  const showText = selectedMark ? kind === 'text' : tool === 'text';
  const showFill = selectedMark ? kind === 'rect' || kind === 'ellipse' : tool === 'rect' || tool === 'ellipse';
  const shown = selectedMark && selectedMark.type === 'text' ? selectedMark : null;

  const props = (
    <>
      {selectedMark ? (
        <div className="pdf-row">
          <h4 className="grow">{NAMES[selectedMark.type]}</h4>
          <button type="button" className="icon-btn" aria-label="Duplicate" title="Duplicate" onClick={() => selected && addMark(selected.pageId, { ...moveAnnotation(selectedMark, 12, 12), id: newId() })}>
            <Copy size={16} />
          </button>
          <button type="button" className="icon-btn" aria-label="Delete" title="Delete (Del)" onClick={() => selected && removeMark(selected.pageId, selected.id)}>
            <Trash2 size={16} />
          </button>
        </div>
      ) : (
        <>
          <h4>{toolInfo.label}</h4>
          <p className="hint">{toolInfo.hint}</p>
        </>
      )}
      {showColor ? (
        <div className="pdf-field">
          Colour
          <Swatches colors={COLORS} value={selectedMark && 'color' in selectedMark ? selectedMark.color : selectedMark && 'stroke' in selectedMark ? selectedMark.stroke : style.color} onChange={(color) => stylePatch({ color })} />
        </div>
      ) : null}
      {showHighlight ? (
        <div className="pdf-field">
          Highlighter
          <Swatches colors={HIGHLIGHTS} value={selectedMark?.type === 'highlight' ? selectedMark.color : style.highlight} onChange={(highlight) => stylePatch({ highlight })} />
        </div>
      ) : null}
      {showWidth ? <Range label="Thickness" value={selectedMark && 'width' in selectedMark && kind !== 'image' && kind !== 'stamp' ? (selectedMark as { width: number }).width : style.width} min={0.5} max={10} step={0.5} unit=" pt" onChange={(width) => stylePatch({ width })} /> : null}
      {showFill ? <Toggle label="Filled" checked={!!(selectedMark && 'fill' in selectedMark ? selectedMark.fill : style.fill)} onChange={(on) => stylePatch({ fill: on ? (selectedMark && 'stroke' in selectedMark ? selectedMark.stroke : style.color) : null })} /> : null}
      {showText ? (
        <>
          <Range label="Text size" value={shown?.sizePt ?? style.sizePt} min={6} max={48} step={0.5} unit=" pt" onChange={(sizePt) => stylePatch({ sizePt })} />
          <div className="pe-tabs" role="group" aria-label="Font">
            {(['sans', 'serif', 'mono'] as const).map((f) => (
              <button key={f} type="button" className={(shown?.font ?? style.font) === f ? 'on' : ''} style={{ fontFamily: FONT_CSS[f] }} onClick={() => stylePatch({ font: f })}>
                {f === 'sans' ? 'Sans' : f === 'serif' ? 'Serif' : 'Mono'}
              </button>
            ))}
          </div>
          <Toggle label="Bold" checked={shown?.bold ?? style.bold} onChange={(bold) => stylePatch({ bold })} />
          {shown ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => selected && setEditing(selected)}>
              <Type size={15} /> Change the words
            </button>
          ) : (
            <div className="pdf-row">
              <button type="button" className="pdf-pick" onClick={() => place((p) => ({ id: newId(), type: 'text', text: today(), x: p.width - 150, y: 60, sizePt: style.sizePt, color: style.color, font: style.font, bold: style.bold }))}>
                Today’s date
              </button>
              <button type="button" className="pdf-pick" onClick={() => place((p) => ({ id: newId(), type: 'text', text: '✓', x: p.width / 2, y: p.height / 2, sizePt: 18, color: style.color, font: 'sans', bold: true }))}>
                ✓ Tick
              </button>
            </div>
          )}
        </>
      ) : null}
      {selectedMark?.type === 'stamp' ? (
        <label className="pdf-field">
          Stamp words
          <input type="text" value={selectedMark.text} maxLength={30} onChange={(e) => selected && updateMark(selected.pageId, selected.id, (m) => patch(m, { text: e.target.value }), false)} onFocus={snapshot} />
        </label>
      ) : null}
      {!selectedMark && tool === 'signature' ? (
        <>
          <div className="pe-sig" style={{ color: sigColor }}>
            <SignaturePad strokes={sig} onChange={setSig} />
          </div>
          <div className="pdf-field">
            Ink
            <Swatches colors={['#1a2a8c', '#111111', '#1a56db']} value={sigColor} onChange={setSigColor} />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!sig.length}
            onClick={() => {
              const png = signaturePng(sig, sigColor);
              if (png) placeImage(png, 150);
            }}>
            <Signature size={17} /> Place signature
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => imageInput.current?.click()}>
            <ImagePlus size={15} /> Upload a signature photo
          </button>
          <p className="hint">For a photo of a signature on white paper, a PNG with a clear background looks best.</p>
        </>
      ) : null}
      {!selectedMark && tool === 'image' ? (
        <button type="button" className="btn btn-primary" onClick={() => imageInput.current?.click()}>
          <ImagePlus size={17} /> Choose an image
        </button>
      ) : null}
      {!selectedMark && tool === 'stamp' ? (
        <>
          <div className="pe-stamps">
            {STAMPS.map((s) => (
              <button key={s.text} type="button" style={{ color: s.color }} onClick={() => placeStamp(s.text, s.color)}>
                {s.text}
              </button>
            ))}
          </div>
          <label className="pdf-field">
            Your own words
            <input type="text" value={customStamp} maxLength={30} placeholder="e.g. RECEIVED 12/05" onChange={(e) => setCustomStamp(e.target.value)} />
          </label>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!customStamp.trim()} onClick={() => placeStamp(customStamp.trim(), style.color)}>
            <Stamp size={15} /> Place it
          </button>
        </>
      ) : null}
      {!selectedMark && tool === 'redact' ? <Honest>Pages with a redaction are saved as a picture, so nobody can copy the hidden words out of the PDF.</Honest> : null}
    </>
  );

  const formPanel = (
    <div style={{ display: 'grid', gap: 12 }}>
      <p className="hint">This PDF has {doc.fields.length} fillable {doc.fields.length === 1 ? 'field' : 'fields'}. What you type shows on the page and is fixed in when you save.</p>
      {doc.fields.map((f) => {
        const value: FormValue = f.name in state.form ? state.form[f.name] : f.value;
        const set = (v: FormValue) => change((s) => ({ ...s, form: { ...s.form, [f.name]: v } }), false);
        const label = f.name.replace(/[._]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
        if (f.kind === 'checkbox') return <Toggle key={f.name} label={label} checked={!!value} onChange={(v) => !f.readOnly && set(v)} />;
        if (f.kind === 'dropdown' || f.kind === 'radio' || f.kind === 'list') {
          return (
            <label key={f.name} className="pdf-field">
              {label}
              <select disabled={f.readOnly} value={Array.isArray(value) ? (value[0] ?? '') : String(value)} onChange={(e) => set(f.kind === 'list' ? [e.target.value] : e.target.value)}>
                <option value="">—</option>
                {(f.options ?? []).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label key={f.name} className="pdf-field">
            {label}
            {f.multiline ? <textarea readOnly={f.readOnly} value={String(value)} onChange={(e) => set(e.target.value)} /> : <input type="text" readOnly={f.readOnly} value={String(value)} onChange={(e) => set(e.target.value)} />}
          </label>
        );
      })}
    </div>
  );

  return (
    <div className="pe">
      <div className="pe-top">
        <Link to="/pdf" className="icon-btn" aria-label="Back to PDF & Convert">
          <ArrowLeft size={20} />
        </Link>
        <div style={{ minWidth: 0 }}>
          <div className="name" title={doc.name}>
            {doc.name}
          </div>
          <div className="caption">
            {state.pages.length} {state.pages.length === 1 ? 'page' : 'pages'} · {markCount} {markCount === 1 ? 'change' : 'changes'} · {sizeLabel(doc.bytes.length)}
          </div>
        </div>
        <span className="spacer" />
        <UsageChip usage={usageTool.usage} kind="pdf_save" />
        <span className="pe-group">
          <button type="button" className="icon-btn" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!hist.past.length} onClick={undo}>
            <Undo2 size={19} />
          </button>
          <button type="button" className="icon-btn" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!hist.future.length} onClick={redo}>
            <Redo2 size={19} />
          </button>
        </span>
        <span className="pe-zoom">
          <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.3, z / 1.2))}>
            <Minus size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={fit} title="Fit to width">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(4, z * 1.2))}>
            <Plus size={16} />
          </button>
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => (!dirty || window.confirm('Open another PDF? Changes not saved will be lost.')) && onClose()}>
          Open another
        </button>
        <button type="button" className="btn btn-primary" disabled={!!saving} onClick={() => void save()}>
          <Save size={18} /> {saving ? 'Saving…' : 'Save & print'}
        </button>
      </div>

      <div className="pe-bar" role="toolbar" aria-label="Editing tools">
        {TOOLS.map((t, i) => (
          <span key={t.id} style={{ display: 'contents' }}>
            {i === 1 || i === 4 || i === 9 || i === 11 ? <span className="sep" /> : null}
            <button
              type="button"
              className={`pe-tool${tool === t.id ? ' on' : ''}`}
              aria-pressed={tool === t.id}
              title={t.hint}
              onClick={() => {
                setTool(t.id);
                setEditing(null);
                if (t.id !== 'select') setSelected(null);
                setTab('tools');
                if (t.id === 'image') imageInput.current?.click();
              }}>
              {t.icon}
              {t.label}
            </button>
          </span>
        ))}
      </div>

      <div className="pe-body">
        <div className="pe-thumbs" aria-label="Pages" onDragEnd={() => setDragPage(null)}>
          {state.pages.map((p, i) => (
            <div
              key={p.id}
              className={`pdf-thumb${p.id === current ? ' sel' : ''}${dragPage && dragPage.over === i && dragPage.from !== i ? ' drop-before' : ''}`}
              draggable
              onDragStart={() => setDragPage({ from: i, over: i })}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragPage && dragPage.over !== i) setDragPage({ ...dragPage, over: i });
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragPage) movePage(dragPage.from, dragPage.over > dragPage.from ? i + 1 : i);
                setDragPage(null);
              }}>
              <div
                className={`paper${p.index === null ? ' blank' : ''}`}
                style={{ aspectRatio: `${p.width} / ${p.height}`, display: 'block' }}
                role="button"
                tabIndex={0}
                aria-label={`Go to page ${i + 1}`}
                onClick={() => {
                  setCurrent(p.id);
                  pageEls.current.get(p.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                }}>
                {p.index !== null ? <PageCanvas pdf={pdf} index={p.index} rotate={p.rotate} widthPx={132} /> : null}
                {(state.marks[p.id] ?? []).length ? (
                  <svg viewBox={`0 0 ${p.width} ${p.height}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                    {(state.marks[p.id] ?? []).map((a) => (
                      <MarkView key={a.id} a={a} />
                    ))}
                  </svg>
                ) : null}
              </div>
              <span className="num">{i + 1}</span>
              <span className="tools">
                <button type="button" className="icon-btn" aria-label={`Turn page ${i + 1}`} title="Turn" onClick={() => rotatePage(p.id)}>
                  <RotateCw size={14} />
                </button>
                <button type="button" className="icon-btn" aria-label={`Blank page after ${i + 1}`} title="Add a blank page after" onClick={() => addBlank(p.id)}>
                  <FilePlus2 size={14} />
                </button>
                <button type="button" className="icon-btn" aria-label={`Delete page ${i + 1}`} title="Delete page" disabled={state.pages.length < 2} onClick={() => deletePage(p.id)}>
                  <Trash2 size={14} />
                </button>
              </span>
            </div>
          ))}
        </div>

        <div className="pe-stage" ref={stage}>
          {state.pages.map((p, i) => (
            <EditablePage
              key={p.id}
              page={p}
              number={i + 1}
              marks={state.marks[p.id] ?? []}
              pdf={pdf}
              zoom={zoom}
              tool={tool}
              selectedId={selected?.pageId === p.id ? selected.id : null}
              draft={draft?.pageId === p.id ? draft.mark : null}
              editing={editing?.pageId === p.id ? editingMark : null}
              events={events}
              pageRef={(el) => {
                if (el) pageEls.current.set(p.id, el);
                else pageEls.current.delete(p.id);
              }}
              onText={(text) => editing && updateMark(editing.pageId, editing.id, (a) => patch(a, { text }), false)}
              onTextDone={() => {
                if (editing && editingMark?.type === 'text' && !editingMark.text.trim()) removeMark(editing.pageId, editing.id, false);
                setEditing(null);
              }}
            />
          ))}
        </div>

        <div className="pe-props">
          {doc.fields.length ? (
            <div className="pe-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'tools'} className={tab === 'tools' ? 'on' : ''} onClick={() => setTab('tools')}>
                Edit
              </button>
              <button type="button" role="tab" aria-selected={tab === 'form'} className={tab === 'form' ? 'on' : ''} onClick={() => setTab('form')}>
                Form · {doc.fields.length}
              </button>
            </div>
          ) : null}
          {tab === 'form' && doc.fields.length ? formPanel : props}
        </div>
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          void imageForMark(file)
            .then((img) => placeImage(img, tool === 'signature' ? 150 : 220))
            .catch((err: unknown) => say(friendlyError(err, 'Could not add the image. Try a JPG or PNG.'), 'error'));
        }}
      />

      {saving ? (
        <div className="pdf-overlay">
          <div style={{ width: 'min(420px, 100%)' }}>
            <Progress label="Saving your PDF…" done={saving.done} total={saving.total} />
          </div>
        </div>
      ) : null}
      {out ? (
        <div className="pdf-overlay" role="dialog" aria-modal="true" aria-label="Your edited PDF" onClick={(e) => e.target === e.currentTarget && setOut(null)}>
          <div style={{ width: 'min(880px, 100%)', maxHeight: '92vh', overflow: 'auto', borderRadius: 'var(--radius-xl)' }}>
            <PdfResult
              file={out.file}
              charge={charge}
              title="Your edited PDF is ready"
              extra={
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOut(null)}>
                  Keep editing
                </button>
              }
              note={<span className="caption">Saving, printing or sending counts as one edited-PDF save today. Looking is free.</span>}
            />
          </div>
        </div>
      ) : null}
      {toast}
    </div>
  );
}

/** /pdf/edit */
export function PdfEditor() {
  const tool = useToolUsage();
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  // /pdf/sign and /pdf/redact open the editor with that tool picked (?tool=signature | redact).
  const [params] = useSearchParams();
  const asked = params.get('tool');
  const start: Tool | undefined = asked === 'signature' || asked === 'redact' ? asked : undefined;
  const intro = start === 'signature' ? { title: 'Sign PDF', caption: 'Draw or type your signature and place it on any page, then print or share.' } : start === 'redact' ? { title: 'Redact PDF', caption: 'Black out Aadhaar numbers, account details and addresses. The text under the box is removed for good.' } : { title: 'Edit PDF', caption: 'Type, sign, highlight, white-out and fill forms, then print on Seznik.' };
  if (!doc) {
    return (
      <ToolFrame title={intro.title} caption={intro.caption} kind="pdf_save" tool={tool}>
        <Opener onOpen={setDoc} />
      </ToolFrame>
    );
  }
  return (
    <div className="pdf-page wide">
      <AccessGate access={tool.access}>
        <Editor key={doc.key} doc={doc} tool={tool} start={start} onClose={() => setDoc(null)} />
      </AccessGate>
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </div>
  );
}
