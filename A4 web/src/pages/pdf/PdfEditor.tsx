import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Circle,
  Copy,
  Eraser,
  FilePen,
  FilePlus2,
  FileText,
  Hash,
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
  Stamp,
  Trash2,
  Type,
  Undo2,
  Redact,
} from '~/components/icons/glyph';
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
  previewEdits,
  readFormFields,
  resizeAnnotation,
  rotateMarksClockwise,
  textKey,
  type Annotation,
  type EditPage,
  type EditState,
  type FontFamily,
  type FormFieldInfo,
  type FormValue,
} from '@/lib/convert/pdf-edit';
import { addPageNumbers, copyToEveryPage, dragHandle, handlesOf, isPlain, keepsShape, landingSpot, layoutText, markLines, noteBox, paintOrder, restack, STAMPS, stampWidth, symbolPath, turnBox, type Handle } from '@/lib/convert/pdf-marks';
import { addTextLayer } from '@/lib/convert/pdf-pages';
import { readPdfText, type PdfTextLine, type TextEdit } from '@/lib/convert/pdf-text';
import { loadPdf } from '@/lib/convert/pdf-tools';
import { expectKind, friendlyError } from '@/lib/convert/sniff';
import { SIGNATURE_BOX } from '@/lib/signature-svg';
import { SignaturePad } from '~/components/SignaturePad';
import { Toggle } from '~/components/ui';
import { canvasTextRaster, fileBytes, openPdfjs, rasterizeForRedaction, renderPdfPage, sizeLabel } from '~/lib/pdf/render';
import { useToolUsage } from '~/lib/tools-usage';

import { AccessGate, DropArea, Honest, LimitPanel, PdfResult, Progress, ToolFrame, UsageChip, outName, useCharge, useToastLine, type ResultFile } from './parts';

/* ------------------------------------------------------------------ model */

/** What the pointer does. Everything else in the toolbar lands on the page at once, already selected. */
type Tool = 'select' | 'edit' | 'highlight' | 'underline' | 'strikeout' | 'draw' | 'redact';
type Insert = 'text' | 'signature' | 'image' | 'stamp' | 'symbol' | 'date' | 'note' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'whiteout' | 'numbers';
type Box = { x: number; y: number; w: number; h: number };
type Style = { color: string; width: number; sizePt: number; font: FontFamily; bold: boolean; fill: string | null; highlight: string };
type Picture = { src: string; width: number; height: number };

type OpenDoc = { key: string; name: string; bytes: Uint8Array; pages: EditPage[]; fields: FormFieldInfo[]; hasText: boolean };
/** A line of the PDF's own text that is open for changing. */
type OpenLine = { pageId: string; index: number; id: string };

let seq = 0;
const newId = () => `m${Date.now().toString(36)}${(seq += 1).toString(36)}`;

const TOOLS: { id: Tool; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'select', label: 'Select', icon: <MousePointer2 size={19} />, hint: 'Click anything on the page to change it. Click a line of the PDF to retype it. Double-click an empty place to type there.' },
  { id: 'edit', label: 'Edit text', icon: <FilePen size={19} />, hint: 'Every line you can change is outlined. Click one and type. One line at a time: a paragraph does not re-flow.' },
  { id: 'highlight', label: 'Highlight', icon: <Highlighter size={19} />, hint: 'Drag across the words. The highlighter stays on until you pick Select.' },
  { id: 'underline', label: 'Underline', icon: <span className="pe-letter"><u>U</u></span>, hint: 'Drag across the words to underline them.' },
  { id: 'strikeout', label: 'Strike out', icon: <span className="pe-letter"><s>S</s></span>, hint: 'Drag across the words to strike them out.' },
  { id: 'draw', label: 'Pen', icon: <PenLine size={19} />, hint: 'Draw freehand: circles, notes, initials.' },
  { id: 'redact', label: 'Redact', icon: <Redact size={19} />, hint: 'Drag over private details to black them out. The page is saved as an image so the hidden text is really gone.' },
];
const INSERTS: { id: Insert; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'text', label: 'Text', icon: <Type size={19} />, hint: 'Add text: start typing straight away, then drag it into place' },
  { id: 'signature', label: 'Sign', icon: <Signature size={19} />, hint: 'Add your signature' },
  { id: 'image', label: 'Image', icon: <ImagePlus size={19} />, hint: 'Add a photo or logo' },
  { id: 'stamp', label: 'Stamp', icon: <Stamp size={19} />, hint: 'Add a stamp, then pick its words' },
  { id: 'symbol', label: 'Tick', icon: <Check size={19} />, hint: 'Add a tick, cross or dot' },
  { id: 'date', label: 'Date', icon: <Calendar size={19} />, hint: 'Add today’s date' },
  { id: 'note', label: 'Note', icon: <FileText size={19} />, hint: 'Add a note on a yellow background' },
  { id: 'rect', label: 'Box', icon: <Square size={19} />, hint: 'Add a box' },
  { id: 'ellipse', label: 'Circle', icon: <Circle size={19} />, hint: 'Add a circle' },
  { id: 'line', label: 'Line', icon: <Minus size={19} />, hint: 'Add a line' },
  { id: 'arrow', label: 'Arrow', icon: <ArrowUpRight size={19} />, hint: 'Add an arrow' },
  { id: 'whiteout', label: 'White-out', icon: <Eraser size={19} />, hint: 'Add a white box to cover something' },
  { id: 'numbers', label: 'Page no.', icon: <Hash size={19} />, hint: 'Number every page' },
];
const pickTool = (id: Tool) => TOOLS.find((t) => t.id === id)!;
/** Kept while the site is open, so signing again is one click. Never saved. */
let lastSignature: Picture | null = null;

const COLORS = ['#111111', '#1a56db', '#d32f2f', '#00a14b', '#f59e0b', '#7c3aed'];
const HIGHLIGHTS = ['#ffe94d', '#9cf09a', '#9fd8ff', '#ffb3d6'];
const NO_EDITS: Record<string, TextEdit> = {};
const FONT_CSS: Record<FontFamily, string> = { sans: 'Helvetica, Arial, "Noto Sans", sans-serif', serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace' };

const patch = (a: Annotation, p: Record<string, unknown>) => ({ ...a, ...p }) as Annotation;
const NAMES: Record<Annotation['type'], string> = { text: 'Text', highlight: 'Highlight', underline: 'Underline', strikeout: 'Strike-out', symbol: 'Tick or cross', ink: 'Drawing', rect: 'Box', ellipse: 'Circle', line: 'Line', arrow: 'Arrow', image: 'Image', stamp: 'Stamp', whiteout: 'White-out', redact: 'Redaction' };

/** The line as it reads now: the PDF's own, with the changes made here. */
function lineNow(line: PdfTextLine, edit: TextEdit | undefined) {
  return { text: edit?.text ?? line.text, sizePt: edit?.sizePt ?? line.sizePt, color: edit?.color ?? line.color, bold: edit?.bold ?? line.bold };
}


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

/** A typed name in handwriting letters, as a transparent PNG. */
function typedSignature(name: string, color: string): Picture | null {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = `italic 120px ${SIGN_FONT}`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(name).width) + 60;
  canvas.height = 190;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(name, 30, 128);
  return { src: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
}
const SIGN_FONT = '"Segoe Script", "Snell Roundhand", "Brush Script MT", "Dancing Script", cursive';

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
    case 'text': {
      const b = a.bg ? noteBox(a) : null;
      return (
        <g opacity={a.opacity}>
          {b ? <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={a.bg!} /> : null}
          {editing
            ? null
            : layoutText(a).lines.map((l, i) => (
                <g key={i}>
                  <text x={l.x} y={l.baseline} fontSize={a.sizePt} fill={a.color} fontFamily={FONT_CSS[a.font]} fontWeight={a.bold ? 700 : 400} fontStyle={a.italic ? 'italic' : undefined} style={{ whiteSpace: 'pre' }} textLength={l.text.trim() && isPlain(l.text) ? l.w : undefined}>
                    {l.text}
                  </text>
                  {a.underline && l.text ? <line x1={l.x} x2={l.x + l.w} y1={l.baseline + a.sizePt * 0.13} y2={l.baseline + a.sizePt * 0.13} stroke={a.color} strokeWidth={Math.max(0.6, a.sizePt * 0.06)} /> : null}
                  {a.strike && l.text ? <line x1={l.x} x2={l.x + l.w} y1={l.baseline - a.sizePt * 0.27} y2={l.baseline - a.sizePt * 0.27} stroke={a.color} strokeWidth={Math.max(0.6, a.sizePt * 0.06)} /> : null}
                </g>
              ))}
        </g>
      );
    }
    case 'underline':
    case 'strikeout': {
      const y = a.y + a.h * (a.type === 'underline' ? 0.98 : 0.56);
      return <line x1={a.x} x2={a.x + a.w} y1={y} y2={y} stroke={a.color} strokeWidth={Math.max(0.8, a.h * 0.07)} strokeLinecap="round" />;
    }
    case 'symbol':
      return a.kind === 'dot' ? <ellipse cx={a.x + a.w / 2} cy={a.y + a.h / 2} rx={a.w * 0.36} ry={a.h * 0.36} fill={a.color} /> : <path d={symbolPath(a.kind, a).map((q) => `M${q.map((c) => c.join(' ')).join('L')}`).join('')} fill="none" stroke={a.color} strokeWidth={Math.max(1, a.w * 0.13)} strokeLinecap="round" strokeLinejoin="round" />;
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
      return <image href={a.src} x={a.x} y={a.y} width={a.w} height={a.h} opacity={a.opacity} preserveAspectRatio="none" />;
    case 'stamp': {
      const border = Math.max(1.5, Math.min(a.w, a.h) * 0.06);
      return (
        <g opacity={0.9 * (a.opacity ?? 1)}>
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

type Hit = { pageId: string; id?: string; handle?: Handle };
type PageEvents = {
  down: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], hit: Hit) => void;
  move: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], pageId: string) => void;
  up: (e: ReactPointerEvent<SVGSVGElement>, at: [number, number], pageId: string) => void;
  dbl: (pageId: string, id: string | undefined, at: [number, number]) => void;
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
  lines,
  textEdits,
  openLine,
  onLine,
  onLineText,
  onLineDone,
  guides,
  floating,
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
  /** The PDF's own lines, while the Edit text tool is on. */
  lines: PdfTextLine[] | undefined;
  textEdits: Record<string, TextEdit>;
  openLine: string | null;
  onLine: (line: PdfTextLine) => void;
  onLineText: (line: PdfTextLine, text: string) => void;
  onLineDone: () => void;
  /** Lines shown while a dragged item is exactly in the middle of the page. */
  guides: { x: boolean; y: boolean } | null;
  /** Quick actions beside the selected item. */
  floating: ReactNode;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * page.width, ((e.clientY - r.top) / r.height) * page.height];
  };
  const selected = marks.find((m) => m.id === selectedId) ?? null;
  const box = selected ? boxOf(selected) : null;
  const cls = tool === 'edit' ? 'tool-edit' : tool === 'select' ? 'tool-select' : tool === 'draw' ? 'tool-draw' : 'tool-shape';
  const hitPad = 5 / zoom;
  const direct = tool === 'select' || tool === 'edit';
  const handles = selected && box && direct && editing?.id !== selected.id ? handlesOf(selected, box) : [];
  const turned = page.rotate % 180 !== 0;
  const [viewW, viewH] = turned ? [page.height, page.width] : [page.width, page.height];
  const open = lines?.find((l) => l.id === openLine) ?? null;
  const openNow = open ? lineNow(open, textEdits[textKey({ page: open.page, line: open.id })]) : null;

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
          const handle = (target.getAttribute('data-handle') as Handle | null) ?? undefined;
          // Lines of the PDF's own text take a plain click.
          if (target.hasAttribute('data-line')) {
            events.down(e, at(e), { pageId: page.id });
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          events.down(e, at(e), { pageId: page.id, id, handle });
        }}
        onPointerMove={(e) => events.move(e, at(e), page.id)}
        onPointerUp={(e) => events.up(e, at(e), page.id)}
        onPointerCancel={(e) => events.up(e, at(e), page.id)}
        onDoubleClick={(e) => {
          const target = e.target as Element;
          if (!target.hasAttribute('data-line')) events.dbl(page.id, target.getAttribute('data-id') ?? undefined, at(e));
        }}>
        {paintOrder(marks).map((a) => (
          <MarkView key={a.id} a={a} editing={editing?.id === a.id} />
        ))}
        {draft ? <MarkView a={draft} /> : null}
        {lines?.map((l) => {
          const b = turnBox(l, viewW, viewH, page.rotate);
          const changed = textKey({ page: l.page, line: l.id }) in textEdits;
          return (
            <rect
              key={l.id}
              className={`pe-line${tool === 'select' ? ' quiet' : ''}${changed ? ' changed' : ''}${l.id === openLine ? ' on' : ''}`}
              data-line={l.id}
              x={b.x - 1.5}
              y={b.y - 1}
              width={b.w + 3}
              height={b.h + 2}
              role="button"
              aria-label={`Edit: ${l.text}`}
              onClick={() => onLine(l)}
            />
          );
        })}
        {direct
          ? paintOrder(marks).map((a) => {
              const b = a.type === 'text' && a.bg ? noteBox(a) : boxOf(a);
              return <rect key={a.id} data-id={a.id} x={b.x - hitPad} y={b.y - hitPad} width={b.w + hitPad * 2} height={b.h + hitPad * 2} fill="transparent" style={{ cursor: 'move' }} />;
            })
          : null}
        {guides?.x ? <line className="pe-guide" x1={page.width / 2} x2={page.width / 2} y1={0} y2={page.height} /> : null}
        {guides?.y ? <line className="pe-guide" x1={0} x2={page.width} y1={page.height / 2} y2={page.height / 2} /> : null}
        {box && direct && selected?.type !== 'line' && selected?.type !== 'arrow' ? <rect className="pe-sel" x={box.x} y={box.y} width={box.w} height={box.h} /> : null}
        {handles.map((h) => (
          <g key={h.id}>
            <circle className="pe-handle" cx={h.x} cy={h.y} r={5.5 / zoom} />
            <circle data-handle={h.id} cx={h.x} cy={h.y} r={13 / zoom} fill="transparent" style={{ cursor: HANDLE_CURSOR[h.id] }} />
          </g>
        ))}
      </svg>
      {open && openNow && page.rotate % 360 === 0 ? (
        <input
          key={open.id}
          className="pe-lineedit"
          autoFocus
          aria-label="Change this line"
          value={openNow.text}
          placeholder="Empty: this line is removed"
          onChange={(e) => onLineText(open, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'Enter') {
              e.preventDefault();
              onLineDone();
            }
          }}
          style={{
            left: open.x * zoom - 4,
            top: open.y * zoom - 3,
            width: Math.min(Math.max(open.w + openNow.sizePt * 3, 120), page.width - open.x) * zoom,
            height: open.h * zoom + 6,
            fontSize: openNow.sizePt * zoom,
            fontFamily: FONT_CSS[open.family],
            fontWeight: openNow.bold ? 700 : 400,
            fontStyle: open.italic ? 'italic' : 'normal',
          }}
        />
      ) : null}
      {editing && editing.type === 'text' ? (
        <textarea
          className="pe-textedit"
          autoFocus
          spellCheck
          value={editing.text}
          placeholder="Type here"
          onChange={(e) => onText(e.target.value)}
          onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
          onBlur={(e) => {
            // Changing the size or colour while typing keeps the text open.
            if (e.relatedTarget instanceof Element && e.relatedTarget.closest('.pe-props, .pe-float')) return;
            onTextDone();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          style={{
            left: editing.x * zoom - 2,
            top: editing.y * zoom - 2,
            width: (editing.text ? boxOf(editing).w + (editing.align && editing.align !== 'left' ? 0 : editing.sizePt * 1.5) : editing.sizePt * 6) * zoom + 4,
            height: (editing.text.split('\n').length * LINE_HEIGHT * editing.sizePt + 4) * zoom,
            fontSize: editing.sizePt * zoom,
            fontFamily: FONT_CSS[editing.font],
            fontWeight: editing.bold ? 700 : 400,
            fontStyle: editing.italic ? 'italic' : 'normal',
            textDecoration: `${editing.underline ? 'underline ' : ''}${editing.strike ? 'line-through' : ''}` || 'none',
            textAlign: editing.align ?? 'left',
            color: editing.color,
            background: editing.bg ?? undefined,
          }}
        />
      ) : null}
      {floating && box && direct ? (
        <div className="pe-float" role="toolbar" aria-label="Selected item" style={{ left: Math.max(4, Math.min(page.width * zoom - 4, (box.x + box.w / 2) * zoom)), top: box.y * zoom > 62 ? box.y * zoom - 56 : (box.y + box.h) * zoom + 16 }}>
          {floating}
        </div>
      ) : null}
    </div>
  );
}

const HANDLE_CURSOR: Record<Handle, string> = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', p1: 'grab', p2: 'grab' };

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

/** Whether the first pages have real text (a scan has only pictures). */
async function anyText(bytes: Uint8Array) {
  const pdf = await loadPdf(bytes);
  for (let i = 0; i < Math.min(3, pdf.getPageCount()); i += 1) if ((await readPdfText(pdf, i)).length) return true;
  return false;
}

/** Reads a picked file for editing: checked by its first bytes, not its name. */
async function openForEdit(file: File): Promise<OpenDoc> {
  const bytes = await fileBytes(file);
  expectKind(bytes, ['pdf'], 'a PDF', file.name);
  const pages = await initialPages(bytes, newId);
  const fields = await readFormFields(bytes).catch(() => []);
  const hasText = await anyText(bytes).catch(() => false);
  return { key: newId(), name: file.name, bytes, pages, fields, hasText };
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
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14 }}>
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
          ['Change the words', 'Click a line of the PDF and retype it', <FilePen key="e" size={20} />],
          ['Type on it', 'Text, dates, ticks, notes and stamps', <Type key="t" size={20} />],
          ['Sign it', 'Draw or upload a signature', <Signature key="s" size={20} />],
          ['Fill the form', 'Real PDF form fields too', <Square key="f" size={20} />],
          ['Hide details', 'White-out and true redaction', <Redact key="r" size={20} />],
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
  | { kind: 'create'; tool: Tool; pageId: string; x0: number; y0: number }
  | { kind: 'ink'; pageId: string; points: [number, number][] }
  | { kind: 'move'; pageId: string; id: string; x0: number; y0: number; orig: Annotation; recorded: boolean }
  | { kind: 'resize'; pageId: string; id: string; orig: Annotation; box: Box; handle: Handle; recorded: boolean };

function Editor({ doc, tool: usageTool, onClose, start }: { doc: OpenDoc; tool: ReturnType<typeof useToolUsage>; onClose: () => void; start?: Tool | 'signature' }) {
  const [toast, say] = useToastLine();
  const [hist, setHist] = useState<History>(() => ({ past: [], present: { pages: doc.pages, marks: {}, form: {}, text: {} }, future: [], version: 0 }));
  const state = hist.present;
  const [tool, setTool] = useState<Tool>(start === 'redact' ? 'redact' : 'select');
  const [guides, setGuides] = useState<{ pageId: string; x: boolean; y: boolean } | null>(null);
  // The Sign PDF tool opens with the signature pad ready.
  const [signing, setSigning] = useState(start === 'signature');
  const [typedSign, setTypedSign] = useState('');
  const clipboard = useRef<Annotation | null>(null);
  const [style, setStyle] = useState<Style>({ color: '#111111', width: 2, sizePt: 12, font: 'sans', bold: false, fill: null, highlight: HIGHLIGHTS[0] });
  const [selected, setSelected] = useState<{ pageId: string; id: string } | null>(null);
  const [editing, setEditing] = useState<{ pageId: string; id: string } | null>(null);
  const [draft, setDraft] = useState<{ pageId: string; mark: Annotation } | null>(null);
  const [current, setCurrent] = useState<string>(doc.pages[0]?.id ?? '');
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<'tools' | 'form'>(doc.fields.length ? 'form' : 'tools');
  const [sig, setSig] = useState<string[]>([]);
  const [sigColor, setSigColor] = useState('#1a2a8c');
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
  // The PDF being edited: the opened file, or the same file with the words read off its scanned pages.
  const [source, setSource] = useState(doc.bytes);
  const { form: formValues, text: textEdits = NO_EDITS } = state;
  const rewritten = Object.keys(formValues).length > 0 || Object.keys(textEdits).length > 0;
  const renderBytes = rewritten && filled && filled.src === source ? filled.bytes : source;
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  useEffect(() => {
    if (!rewritten) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void previewEdits(source, { form: formValues, text: textEdits }, canvasTextRaster)
        .then((b) => !cancelled && setFilled({ src: source, bytes: b }))
        .catch((e: unknown) => !cancelled && say(friendlyError(e, 'This change could not be drawn. Undo it and try again.'), 'error'));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [source, formValues, textEdits, rewritten, say]);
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

  /* ---------- the PDF's own text, read page by page while Edit text is on */
  const [read, setRead] = useState<{ src: Uint8Array; pages: Record<number, PdfTextLine[]> }>({ src: source, pages: {} });
  const pageLinesOf = (index: number | null) => (index !== null && read.src === source ? read.pages[index] : undefined);
  const [openLine, setOpenLine] = useState<OpenLine | null>(null);
  const [scanLang, setScanLang] = useState<'eng' | 'eng+hin'>('eng');
  const [scanning, setScanning] = useState<{ label: string; done: number; total: number } | null>(null);
  const wantLines = tool !== 'draw';
  useEffect(() => {
    if (!wantLines) return;
    let cancelled = false;
    void (async () => {
      const pdfDoc = await loadPdf(source);
      for (let i = 0; i < pdfDoc.getPageCount(); i += 1) {
        const found = await readPdfText(pdfDoc, i).catch((): PdfTextLine[] => []);
        if (cancelled) return;
        setRead((r) => ({ src: source, pages: { ...(r.src === source ? r.pages : {}), [i]: found } }));
        // Let the page stay smooth while a long PDF is read.
        await new Promise((done) => setTimeout(done, 0));
      }
    })().catch(() => !cancelled && say('The text of this PDF could not be read. You can still add text on top.', 'error'));
    return () => {
      cancelled = true;
    };
  }, [source, wantLines, say]);

  /** Reads the words of scanned pages, so they can be changed like typed ones. */
  async function readScan() {
    if (scanning) return;
    setScanning({ label: 'Getting ready…', done: 0, total: doc.pages.length });
    const next = await (async () => {
      const { ocrPdfWords } = await import('~/lib/pdf/text');
      const got = await ocrPdfWords(source, { langs: scanLang === 'eng' ? ['eng'] : ['eng', 'hin'], onProgress: (label, done, total) => setScanning({ label, done, total }) });
      return addTextLayer(source, got.words);
    })().catch((e: unknown) => {
      say(friendlyError(e, 'The scan could not be read. Try a clearer scan, or cover the words with White-out and use Add text.'), 'error');
      return null;
    });
    setScanning(null);
    if (!next) return;
    if (!next.words) return say('No words could be read on this scan. Use White-out and Add text instead.', 'error');
    setSource(next.bytes);
  }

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
    setOpenLine(null);
    typed.current = null;
    setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], version: h.version + 1 } : h));
  }, []);
  const redo = useCallback(() => {
    setEditing(null);
    setOpenLine(null);
    typed.current = null;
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

  /** Changes a line of the PDF. Putting everything back as it was drops the change. */
  function editLine(line: PdfTextLine, p: Partial<Pick<TextEdit, 'text' | 'sizePt' | 'color' | 'bold'>>, record = true) {
    const key = textKey({ page: line.page, line: line.id });
    change((s) => {
      const all = { ...(s.text ?? {}) };
      const next: TextEdit = { ...(all[key] ?? { text: line.text }), ...p, page: line.page, line: line.id };
      const same = next.text === line.text && (next.sizePt ?? line.sizePt) === line.sizePt && (next.color ?? line.color) === line.color && (next.bold ?? line.bold) === line.bold;
      if (same) delete all[key];
      else all[key] = next;
      return { ...s, text: all };
    }, record);
  }
  // Typing in one line is one undo step.
  const typed = useRef<string | null>(null);
  function typeLine(line: PdfTextLine, text: string) {
    const key = textKey({ page: line.page, line: line.id });
    editLine(line, { text }, typed.current !== key);
    typed.current = key;
  }
  function closeLine() {
    typed.current = null;
    setOpenLine(null);
  }

  const selectedMark = selected ? (state.marks[selected.pageId] ?? []).find((a) => a.id === selected.id) ?? null : null;
  const editingMark = editing ? (state.marks[editing.pageId] ?? []).find((a) => a.id === editing.id) ?? null : null;

  /* ---------- putting things on the page: they land where you are looking, selected and ready to change */
  const currentPage = state.pages.find((p) => p.id === current) ?? state.pages[0];
  /** The page that fills most of the view, and the middle of the part you can see (in points). */
  function lookingAt(): { page: EditPage; x: number; y: number } {
    const view = stage.current?.getBoundingClientRect();
    let best = { page: currentPage, x: currentPage.width / 2, y: currentPage.height / 2, area: 0 };
    if (view)
      for (const page of state.pages) {
        const el = pageEls.current.get(page.id)?.getBoundingClientRect();
        if (!el) continue;
        const top = Math.max(view.top, el.top, 0);
        const bottom = Math.min(view.bottom, el.bottom, window.innerHeight);
        const left = Math.max(view.left, el.left);
        const right = Math.min(view.right, el.right);
        const area = Math.max(0, bottom - top) * Math.max(0, right - left);
        if (area > best.area) best = { page, area, x: (((left + right) / 2 - el.left) / el.width) * page.width, y: (((top + bottom) / 2 - el.top) / el.height) * page.height };
      }
    return best;
  }
  function finishText() {
    if (editing && editingMark?.type === 'text' && !editingMark.text.trim()) removeMark(editing.pageId, editing.id, false);
    setEditing(null);
  }
  function land(make: (page: EditPage) => Annotation, exact?: ReturnType<typeof lookingAt>) {
    const spot = exact ?? lookingAt();
    finishText();
    closeLine();
    const a = make(spot.page);
    const b = boxOf(a);
    const others = (state.marks[spot.page.id] ?? []).map(boxOf);
    const to = exact ? { x: exact.x, y: exact.y - b.h / 2 } : landingSpot(b.w, b.h, spot, spot.page, others, shownLines(spot.page));
    const mark = moveAnnotation(a, to.x - b.x, to.y - b.y);
    addMark(spot.page.id, mark);
    setCurrent(spot.page.id);
    setTool('select');
    setTab('tools');
    return { pageId: spot.page.id, id: mark.id };
  }
  /** The PDF's own lines where they show on the page, after it was turned in the editor. */
  function shownLines(page: EditPage) {
    const [vw, vh] = page.rotate % 180 !== 0 ? [page.height, page.width] : [page.width, page.height];
    return (pageLinesOf(page.index) ?? []).map((l) => ({ text: l.text, ...turnBox(l, vw, vh, page.rotate) }));
  }
  const words = (text: string, more: Record<string, unknown> = {}) => (): Annotation => ({ id: newId(), type: 'text', text, x: 0, y: 0, sizePt: style.sizePt, color: style.color, font: style.font, bold: style.bold, ...more }) as Annotation;
  function placeImage(img: Picture, widthPt: number, sign = false) {
    land((page) => {
      const w = Math.min(widthPt, page.width * 0.8, (page.height * 0.7 * img.width) / img.height);
      return { id: newId(), type: 'image', src: img.src, x: 0, y: 0, w, h: (w * img.height) / img.width, ...(sign ? { sign } : {}) };
    });
  }
  function takeSignature(img: Picture) {
    lastSignature = img;
    setSigning(false);
    placeImage(img, 150, true);
  }
  function insert(id: Insert) {
    const box = (type: 'rect' | 'ellipse', w: number, h: number) => land(() => ({ id: newId(), type, x: 0, y: 0, w, h, stroke: style.color, fill: style.fill, width: style.width }));
    if (id === 'text') setEditing(land(words('')));
    else if (id === 'note') setEditing(land(words('', { bg: '#fff3a3', color: '#111111' })));
    else if (id === 'date') land(words(today()));
    else if (id === 'signature') {
      if (lastSignature) placeImage(lastSignature, 150, true);
      else setSigning(true);
    } else if (id === 'image') imageInput.current?.click();
    else if (id === 'stamp') land(() => ({ id: newId(), type: 'stamp', text: STAMPS[0].text, color: STAMPS[0].color, x: 0, y: 0, w: stampWidth(STAMPS[0].text), h: 34 }));
    else if (id === 'symbol') land(() => ({ id: newId(), type: 'symbol', kind: 'tick', color: style.color, x: 0, y: 0, w: 18, h: 18 }));
    else if (id === 'rect') box('rect', 150, 80);
    else if (id === 'ellipse') box('ellipse', 130, 70);
    else if (id === 'line' || id === 'arrow') land(() => ({ id: newId(), type: id, x1: 0, y1: 0, x2: 150, y2: 0, color: style.color, width: style.width }));
    else if (id === 'whiteout') land(() => ({ id: newId(), type: 'whiteout', x: 0, y: 0, w: 150, h: 20 }));
    else {
      finishText();
      change((s) => addPageNumbers(s, newId));
      say(`Page numbers added to ${state.pages.length} ${state.pages.length === 1 ? 'page' : 'pages'}. Click one to change it; Undo takes them all back.`, 'ok');
    }
  }
  function duplicate() {
    if (selected && selectedMark) addMark(selected.pageId, { ...moveAnnotation(selectedMark, 12, 12), id: newId() });
  }
  function onEveryPage() {
    if (!selected || !selectedMark) return;
    change((s) => copyToEveryPage(s, selected.pageId, selectedMark, boxOf(selectedMark), moveAnnotation, newId));
    say(`Copied to all ${state.pages.length} pages.`, 'ok');
  }
  function pointer(next: Tool) {
    finishText();
    closeLine();
    setTool(next);
    setSelected(null);
    setTab('tools');
  }

  /* ---------- pointer */
  const events: PageEvents = {
    down(_e, [x, y], hit) {
      setCurrent(hit.pageId);
      if (editing && hit.id !== editing.id) finishText();
      if (openLine) closeLine();
      if (tool === 'select' || tool === 'edit') {
        if (hit.handle && selected && selectedMark && selected.pageId === hit.pageId) {
          drag.current = { kind: 'resize', pageId: hit.pageId, id: selected.id, orig: selectedMark, box: boxOf(selectedMark), handle: hit.handle, recorded: false };
          return;
        }
        const a = hit.id ? (state.marks[hit.pageId] ?? []).find((m) => m.id === hit.id) : undefined;
        if (!a) return setSelected(null);
        setSelected({ pageId: hit.pageId, id: a.id });
        setTab('tools');
        drag.current = { kind: 'move', pageId: hit.pageId, id: a.id, x0: x, y0: y, orig: a, recorded: false };
        return;
      }
      setSelected(null);
      if (tool === 'draw') {
        drag.current = { kind: 'ink', pageId: hit.pageId, points: [[x, y]] };
        setDraft({ pageId: hit.pageId, mark: { id: 'draft', type: 'ink', strokes: [[[x, y]]], color: style.color, width: style.width } });
        return;
      }
      drag.current = { kind: 'create', tool, pageId: hit.pageId, x0: x, y0: y };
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
        const mark: Annotation = d.tool === 'redact' ? { id: 'draft', type: 'redact', ...b } : { id: 'draft', type: 'highlight', color: d.tool === 'highlight' ? style.highlight : '#cfd8d3', ...b };
        setDraft({ pageId, mark });
        return;
      }
      if (d.kind === 'move') {
        if (!d.recorded) {
          if (Math.hypot(x - d.x0, y - d.y0) < 1) return;
          snapshot();
          d.recorded = true;
        }
        const page = state.pages.find((p) => p.id === pageId);
        const b = boxOf(d.orig);
        let dx = x - d.x0;
        let dy = y - d.y0;
        const offX = page ? page.width / 2 - (b.x + b.w / 2 + dx) : 99;
        const offY = page ? page.height / 2 - (b.y + b.h / 2 + dy) : 99;
        const on = { x: Math.abs(offX) < 4 / zoom, y: Math.abs(offY) < 4 / zoom };
        if (on.x) dx += offX;
        if (on.y) dy += offY;
        setGuides(on.x || on.y ? { pageId, ...on } : null);
        updateMark(pageId, d.id, () => moveAnnotation(d.orig, dx, dy), false);
        return;
      }
      if (d.kind === 'resize') {
        if (!d.recorded) {
          snapshot();
          d.recorded = true;
        }
        const { orig, handle } = d;
        const page = state.pages.find((q) => q.id === pageId);
        if (orig.type === 'line' || orig.type === 'arrow') updateMark(pageId, d.id, () => (handle === 'p1' ? { ...orig, x1: x, y1: y } : { ...orig, x2: x, y2: y }), false);
        else if (page) updateMark(pageId, d.id, () => resizeAnnotation(orig, dragHandle(d.box, handle, x, y, keepsShape(orig), page)), false);
      }
    },
    up(_e, [x, y], pageId) {
      const d = drag.current;
      drag.current = null;
      setGuides(null);
      if (!d || d.pageId !== pageId) return;
      if (d.kind === 'ink') {
        setDraft(null);
        if (d.points.length) addMark(pageId, { id: newId(), type: 'ink', strokes: [d.points], color: style.color, width: style.width });
        setSelected(null);
        return;
      }
      if (d.kind === 'create' && draft && draft.pageId === pageId) {
        const b = { x: Math.min(d.x0, x), y: Math.min(d.y0, y), w: Math.abs(x - d.x0), h: Math.abs(y - d.y0) };
        setDraft(null);
        if (Math.max(b.w, b.h) < 3) return;
        const page = state.pages.find((p) => p.id === pageId);
        if (d.tool === 'redact' || !page) return setMarks(pageId, (m) => [...m, { id: newId(), type: 'redact', ...b }]);
        // Over words: one neat mark per line of text.
        const type = d.tool as 'highlight' | 'underline' | 'strikeout';
        const color = type === 'highlight' ? style.highlight : style.color;
        setMarks(pageId, (m) => [...m, ...markLines(b, shownLines(page)).map((q): Annotation => ({ id: newId(), type, color, ...q }))]);
      }
    },
    dbl(pageId, id, [x, y]) {
      if (tool !== 'select' && tool !== 'edit') return;
      if (id) {
        const a = (state.marks[pageId] ?? []).find((m) => m.id === id);
        if (a?.type === 'text') setEditing({ pageId, id });
        return;
      }
      const page = state.pages.find((p) => p.id === pageId);
      if (page) setEditing(land(words(''), { page, x, y }));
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
      } else if (mod && e.key.toLowerCase() === 'c' && selectedMark) {
        clipboard.current = selectedMark;
      } else if (mod && e.key.toLowerCase() === 'v' && clipboard.current) {
        e.preventDefault();
        const copied = clipboard.current;
        land(() => ({ ...copied, id: newId() }));
      } else if (mod && e.key.toLowerCase() === 'd' && selectedMark) {
        e.preventDefault();
        duplicate();
      } else if (mod && selected && selectedMark?.type === 'text' && 'biu'.includes(e.key.toLowerCase())) {
        e.preventDefault();
        const key = ({ b: 'bold', i: 'italic', u: 'underline' } as const)[e.key.toLowerCase() as 'b' | 'i' | 'u'];
        const on = !selectedMark[key];
        updateMark(selected.pageId, selected.id, (m) => patch(m, { [key]: on }));
      } else if (e.key === 'Enter' && selected && selectedMark?.type === 'text') {
        e.preventDefault();
        setEditing(selected);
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
    if (openLine?.pageId === id) closeLine();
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
    finishText();
    setSaving({ done: 0, total: state.pages.length });
    const version = hist.version;
    const bytes = await flattenEdits(source, { ...state, marks: Object.fromEntries(Object.entries(state.marks).map(([id, m]) => [id, m.filter((a) => a.type !== 'text' || a.text.trim())])) }, { rasterize: rasterizeForRedaction, textRaster: canvasTextRaster, onProgress: (done, total) => setSaving({ done, total }) }).catch((e: unknown) => {
      say(friendlyError(e, 'Could not save the PDF. Try again, or remove the last change.', 'this PDF'), 'error');
      return null;
    });
    setSaving(null);
    if (bytes) setOut({ file: { bytes, name: outName(doc.name, ' edited'), pageCount: state.pages.length }, version });
  }

  const markCount = useMemo(() => Object.values(state.marks).reduce((s, m) => s + m.length, 0) + Object.keys(textEdits).length, [state.marks, textEdits]);
  const toolInfo = pickTool(tool);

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

  /** Changes the selected item. */
  function change1(p: Record<string, unknown>) {
    if (selected) updateMark(selected.pageId, selected.id, (m) => patch(m, p));
  }
  const kind = selectedMark?.type;
  const showColor = selectedMark ? !['highlight', 'image', 'whiteout', 'redact'].includes(kind!) : ['draw', 'underline', 'strikeout'].includes(tool);
  const showHighlight = selectedMark ? kind === 'highlight' : tool === 'highlight';
  const showWidth = selectedMark ? ['ink', 'rect', 'ellipse', 'line', 'arrow'].includes(kind!) : tool === 'draw';
  const showText = kind === 'text';
  const showFill = kind === 'rect' || kind === 'ellipse';
  const shown = selectedMark && selectedMark.type === 'text' ? selectedMark : null;

  const line = openLine ? (pageLinesOf(openLine.index)?.find((l) => l.id === openLine.id) ?? null) : null;
  const now = line ? lineNow(line, textEdits[textKey({ page: line.page, line: line.id })]) : null;
  const currentLines = pageLinesOf(currentPage?.index ?? null);
  const editPanel = (
    <>
      <h4>Edit text</h4>
      {line && now ? (
        <>
          <label className="pdf-field">
            Words of this line
            <textarea rows={3} value={now.text} onChange={(e) => typeLine(line, e.target.value.replace(/\n/g, ' '))} />
          </label>
          <Range label="Text size" value={now.sizePt} min={4} max={Math.max(48, Math.ceil(line.sizePt))} step={0.5} unit=" pt" onChange={(sizePt) => editLine(line, { sizePt })} />
          <div className="pdf-field">
            Colour
            <Swatches colors={COLORS} value={now.color} onChange={(color) => editLine(line, { color })} />
          </div>
          <Toggle label="Bold" checked={now.bold} onChange={(bold) => editLine(line, { bold })} />
          <div className="pdf-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={closeLine}>
              Done
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                editLine(line, { text: '' });
                closeLine();
              }}>
              <Trash2 size={15} /> Remove line
            </button>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!(textKey({ page: line.page, line: line.id }) in textEdits)} onClick={() => editLine(line, { text: line.text, sizePt: line.sizePt, color: line.color, bold: line.bold })}>
            <Undo2 size={15} /> Put the original back
          </button>
        </>
      ) : currentPage?.index === null ? (
        <p className="hint">This is a blank page. Use Add text to write on it.</p>
      ) : !currentLines ? (
        <p className="hint">Reading the text of this page…</p>
      ) : currentLines.length ? (
        <p className="hint">{pickTool('edit').hint} The new words use the PDF’s own font when it has the letters.</p>
      ) : scanning ? (
        <Progress label={scanning.label} done={scanning.done} total={scanning.total} />
      ) : (
        <>
          <p className="hint">This page is a picture (a scan or photo), so it has no text to click yet. Read its words first, then click a line to change it. The new words cover the old ones in white.</p>
          <div className="pe-tabs" role="group" aria-label="Language of the scan">
            <button type="button" className={scanLang === 'eng' ? 'on' : ''} onClick={() => setScanLang('eng')}>
              English
            </button>
            <button type="button" className={scanLang === 'eng+hin' ? 'on' : ''} onClick={() => setScanLang('eng+hin')}>
              Hindi + English
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void readScan()}>
            <Type size={17} /> Read the words on this scan
          </button>
        </>
      )}
    </>
  );

  const props = !selectedMark && (tool === 'edit' || line) ? editPanel : (
    <>
      {selectedMark ? (
        <div className="pdf-row">
          <h4 className="grow">{NAMES[selectedMark.type]}</h4>
          <button type="button" className="icon-btn" aria-label="Duplicate" title="Duplicate" onClick={duplicate}>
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
      {showText && shown ? (
        <>
          <Range label="Text size" value={shown?.sizePt ?? style.sizePt} min={6} max={48} step={0.5} unit=" pt" onChange={(sizePt) => stylePatch({ sizePt })} />
          <div className="pe-tabs" role="group" aria-label="Font">
            {(['sans', 'serif', 'mono'] as const).map((f) => (
              <button key={f} type="button" className={(shown?.font ?? style.font) === f ? 'on' : ''} style={{ fontFamily: FONT_CSS[f] }} onClick={() => stylePatch({ font: f })}>
                {f === 'sans' ? 'Sans' : f === 'serif' ? 'Serif' : 'Mono'}
              </button>
            ))}
          </div>
          <div className="pe-tabs" role="group" aria-label="Letters">
            {(
              [
                ['bold', <b key="b">B</b>, 'Bold'],
                ['italic', <i key="i">I</i>, 'Italic'],
                ['underline', <u key="u">U</u>, 'Underline'],
                ['strike', <s key="s">S</s>, 'Strike through'],
              ] as const
            ).map(([key, face, label]) => (
              <button key={key} type="button" aria-label={label} title={label} aria-pressed={!!shown[key]} className={shown[key] ? 'on' : ''} onClick={() => (key === 'bold' ? stylePatch({ bold: !shown.bold }) : change1({ [key]: !shown[key] }))}>
                {face}
              </button>
            ))}
          </div>
          {shown.text.includes('\n') ? (
            <div className="pe-tabs" role="group" aria-label="Line up">
              {(['left', 'center', 'right'] as const).map((align) => (
                <button key={align} type="button" className={(shown.align ?? 'left') === align ? 'on' : ''} onClick={() => change1({ align })}>
                  {align === 'left' ? 'Left' : align === 'center' ? 'Centre' : 'Right'}
                </button>
              ))}
            </div>
          ) : null}
          <div className="pdf-field">
            Background
            <div className="pdf-swatches">
              <button type="button" aria-label="No background" className={`pdf-swatch pe-none${shown.bg ? '' : ' on'}`} onClick={() => change1({ bg: null })} />
              {['#fff3a3', '#d6f5e1', '#dbeafe', '#ffffff'].map((c) => (
                <button key={c} type="button" aria-label={`Background ${c}`} className={`pdf-swatch${shown.bg === c ? ' on' : ''}`} style={{ background: c }} onClick={() => change1({ bg: c })} />
              ))}
            </div>
          </div>
          {editing ? null : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => selected && setEditing(selected)}>
              <Type size={15} /> Change the words
            </button>
          )}
        </>
      ) : null}
      {selectedMark?.type === 'symbol' ? (
        <div className="pe-tabs" role="group" aria-label="Sign">
          {(['tick', 'cross', 'dot'] as const).map((k) => (
            <button key={k} type="button" className={selectedMark.kind === k ? 'on' : ''} onClick={() => change1({ kind: k })}>
              {k === 'tick' ? '✓ Tick' : k === 'cross' ? '✕ Cross' : '● Dot'}
            </button>
          ))}
        </div>
      ) : null}
      {selectedMark && ['image', 'stamp', 'text'].includes(selectedMark.type) ? <Range label="Strength" value={Math.round(((selectedMark as { opacity?: number }).opacity ?? 1) * 100)} min={10} max={100} step={5} unit="%" onChange={(v) => change1({ opacity: v / 100 })} /> : null}
      {selectedMark?.type === 'image' && selectedMark.sign ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSigning(true)}>
          <Signature size={15} /> Use a different signature
        </button>
      ) : null}
      {selectedMark?.type === 'stamp' ? (
        <label className="pdf-field">
          Stamp words
          <input type="text" value={selectedMark.text} maxLength={30} onChange={(e) => selected && updateMark(selected.pageId, selected.id, (m) => patch(m, { text: e.target.value }), false)} onFocus={snapshot} />
        </label>
      ) : null}
      {selectedMark?.type === 'stamp' ? (
        <div className="pe-stamps">
          {STAMPS.map((q) => (
            <button key={q.text} type="button" style={{ color: q.color }} onClick={() => change1({ text: q.text, color: q.color, w: Math.max(selectedMark.w, stampWidth(q.text) * (selectedMark.h / 34)) })}>
              {q.text}
            </button>
          ))}
        </div>
      ) : null}
      {selectedMark ? (
        <div className="pdf-row">
          <button type="button" className="pdf-pick" onClick={() => selected && setMarks(selected.pageId, (m) => restack(m, selected.id, 'front'))}>
            To front
          </button>
          <button type="button" className="pdf-pick" onClick={() => selected && setMarks(selected.pageId, (m) => restack(m, selected.id, 'back'))}>
            To back
          </button>
          {state.pages.length > 1 ? (
            <button type="button" className="pdf-pick" onClick={onEveryPage}>
              Every page
            </button>
          ) : null}
        </div>
      ) : null}
      {!selectedMark && tool === 'redact' ? <Honest>Pages with a redaction are saved as a picture, so nobody can copy the hidden words out of the PDF.</Honest> : null}
    </>
  );

  const floating = selectedMark ? (
    <>
      {selectedMark.type === 'text' ? (
        <>
          <button type="button" title="Smaller" aria-label="Smaller" onClick={() => stylePatch({ sizePt: Math.max(5, Math.round(selectedMark.sizePt) - 1) })}>
            A−
          </button>
          <button type="button" title="Larger" aria-label="Larger" onClick={() => stylePatch({ sizePt: Math.min(120, Math.round(selectedMark.sizePt) + 1) })}>
            A+
          </button>
          <button type="button" title="Bold" aria-label="Bold" aria-pressed={!!selectedMark.bold} onClick={() => stylePatch({ bold: !selectedMark.bold })}>
            <b>B</b>
          </button>
        </>
      ) : null}
      <button type="button" title="Duplicate (Ctrl+D)" aria-label="Duplicate this" onClick={duplicate}>
        <Copy size={17} />
      </button>
      <button type="button" title="Delete (Del)" aria-label="Delete this" onClick={() => selected && removeMark(selected.pageId, selected.id)}>
        <Trash2 size={17} />
      </button>
    </>
  ) : null;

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
        <div className="pe-file">
          <div className="name" title={doc.name}>
            {doc.name}
          </div>
          <div className="caption">
            {state.pages.length} {state.pages.length === 1 ? 'page' : 'pages'} · {markCount} {markCount === 1 ? 'change' : 'changes'} · {sizeLabel(doc.bytes.length)}
          </div>
        </div>
        <span className="spacer" />
        <span className="pe-wide">
          <UsageChip usage={usageTool.usage} kind="pdf_save" />
        </span>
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
        <button type="button" className="btn btn-ghost btn-sm pe-other" onClick={() => (!dirty || window.confirm('Open another PDF? Changes not saved will be lost.')) && onClose()}>
          Open another
        </button>
        <button type="button" className="btn btn-primary pe-save" disabled={!!saving} onClick={() => void save()}>
          <Save size={18} />{' '}
          {saving ? 'Saving…' : (
            <span>
              Save<span className="pe-more"> &amp; print</span>
            </span>
          )}
        </button>
      </div>

      <div className="pe-bar" role="toolbar" aria-label="Editing tools">
        {TOOLS.slice(0, 2).map((t) => (
          <button key={t.id} type="button" className={`pe-tool${tool === t.id ? ' on' : ''}`} aria-pressed={tool === t.id} title={t.hint} onClick={() => pointer(t.id)}>
            {t.icon}
            {t.label}
          </button>
        ))}
        <span className="sep" />
        {INSERTS.map((t) => (
          <button key={t.id} type="button" className="pe-tool" title={t.hint} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(t.id)}>
            {t.icon}
            {t.label}
          </button>
        ))}
        <span className="sep" />
        {TOOLS.slice(2).map((t) => (
          <button key={t.id} type="button" className={`pe-tool${tool === t.id ? ' on' : ''}`} aria-pressed={tool === t.id} title={t.hint} onClick={() => pointer(tool === t.id ? 'select' : t.id)}>
            {t.icon}
            {t.label}
          </button>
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
              lines={tool === 'edit' || tool === 'select' ? pageLinesOf(p.index) : undefined}
              guides={guides?.pageId === p.id ? guides : null}
              floating={selected?.pageId === p.id && selectedMark ? floating : null}
              textEdits={textEdits}
              openLine={openLine?.pageId === p.id ? openLine.id : null}
              onLine={(l) => {
                typed.current = null;
                setSelected(null);
                setCurrent(p.id);
                setTab('tools');
                setOpenLine({ pageId: p.id, index: l.page, id: l.id });
              }}
              onLineText={typeLine}
              onLineDone={closeLine}
              onText={(text) => editing && updateMark(editing.pageId, editing.id, (a) => patch(a, { text }), false)}
              onTextDone={finishText}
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
            .then((img) => (signing ? takeSignature(img) : placeImage(img, 220)))
            .catch((err: unknown) => say(friendlyError(err, 'Could not add the image. Try a JPG or PNG.'), 'error'));
        }}
      />

      {signing ? (
        <div className="pdf-overlay" role="dialog" aria-modal="true" aria-label="Your signature" onClick={(e) => e.target === e.currentTarget && setSigning(false)}>
          <div className="pe-signbox">
            <h3>Your signature</h3>
            <div className="pe-sig" style={{ color: sigColor }}>
              <SignaturePad strokes={sig} onChange={setSig} />
            </div>
            <div className="pdf-row">
              <Swatches colors={['#1a2a8c', '#111111', '#1a56db']} value={sigColor} onChange={setSigColor} />
              <span className="grow" />
              <button type="button" className="btn btn-ghost btn-sm" disabled={!sig.length} onClick={() => setSig([])}>
                Clear
              </button>
            </div>
            <label className="pdf-field">
              Or type your name
              <input type="text" value={typedSign} maxLength={40} placeholder="Your name" onChange={(e) => setTypedSign(e.target.value)} />
            </label>
            {typedSign.trim() ? (
              <div className="pe-typed" style={{ color: sigColor }}>
                {typedSign}
              </div>
            ) : null}
            <div className="pdf-row">
              <button type="button" className="btn btn-ghost" onClick={() => imageInput.current?.click()}>
                <ImagePlus size={16} /> Use a photo
              </button>
              <span className="grow" />
              <button type="button" className="btn btn-ghost" onClick={() => setSigning(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!sig.length && !typedSign.trim()}
                onClick={() => {
                  const png = sig.length ? signaturePng(sig, sigColor) : typedSignature(typedSign.trim(), sigColor);
                  if (png) takeSignature(png);
                }}>
                Add to page
              </button>
            </div>
          </div>
        </div>
      ) : null}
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
  const start: 'signature' | 'redact' | undefined = asked === 'signature' || asked === 'redact' ? asked : undefined;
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
