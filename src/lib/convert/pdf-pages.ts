import {
  beginText,
  concatTransformationMatrix,
  degrees,
  drawObject,
  endText,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  type PDFEmbeddedPage,
  type PDFFont,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFOptionList,
  type PDFPage,
  PDFPageTree,
  PDFRef,
  PDFStream,
  PDFTextField,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setFontAndSize,
  setTextMatrix,
  setTextRenderingMode,
  showText,
  StandardFonts,
  TextRenderingMode,
} from 'pdf-lib';

import { PageCopier } from './pdf-copy';
import { A4_PT, assemblePdf, canEncode, drawnWidth, drawViewText, loadPdf, MM_TO_PT, norm, PdfToolError, savePdf, shownBox, textWidth, viewTransform, type TextRaster } from './pdf-tools';

/**
 * More page tools on pdf-lib, shared by the phone and the website: rotate, delete, crop, resize to A4,
 * N-up, booklet, header & footer, details (metadata), flatten, repair and an invisible OCR text layer.
 * Pure JavaScript on bytes, like pdf-tools.ts.
 */

/* ------------------------------------------------------------------ page sizes */

const SIZES: { name: string; w: number; h: number }[] = [
  { name: 'A4', w: 210, h: 297 },
  { name: 'Letter', w: 215.9, h: 279.4 },
  { name: 'Legal', w: 215.9, h: 355.6 },
  { name: 'A3', w: 297, h: 420 },
  { name: 'A5', w: 148, h: 210 },
  { name: 'B5', w: 176, h: 250 },
  { name: 'Executive', w: 184.2, h: 266.7 },
  { name: 'Tabloid', w: 279.4, h: 431.8 },
];

/** "A4", "Letter (landscape)" or "182 × 257 mm" for a page size in points. */
export function pageSizeName(widthPt: number, heightPt: number) {
  const w = widthPt / MM_TO_PT;
  const h = heightPt / MM_TO_PT;
  const short = Math.min(w, h);
  const long = Math.max(w, h);
  const hit = SIZES.find((s) => Math.abs(s.w - short) < 3 && Math.abs(s.h - long) < 3);
  const turn = w > h + 1 ? ' (landscape)' : '';
  return hit ? `${hit.name}${turn}` : `${Math.round(w)} × ${Math.round(h)} mm`;
}

export const isA4Size = (widthPt: number, heightPt: number) => pageSizeName(widthPt, heightPt).startsWith('A4');

/* ------------------------------------------------------------------ rotate & delete */

export type RotateWhich = 'all' | 'portrait' | 'landscape' | number[];

/** Turns pages by `angle` (90 = clockwise). `which`: every page, only upright or sideways ones, or 0-based indexes. */
export async function rotatePdf(bytes: Uint8Array, angle: 90 | 180 | 270, which: RotateWhich = 'all'): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pick = Array.isArray(which) ? new Set(which) : null;
  let turned = 0;
  doc.getPages().forEach((page, i) => {
    const { view } = viewTransform(page);
    const landscape = view.width > view.height;
    const yes = pick ? pick.has(i) : which === 'all' || (which === 'landscape' ? landscape : !landscape);
    if (!yes) return;
    page.setRotation(degrees(norm(page.getRotation().angle + angle)));
    turned += 1;
  });
  if (!turned) throw new PdfToolError(which === 'landscape' ? 'This PDF has no sideways pages.' : which === 'portrait' ? 'This PDF has no upright pages.' : 'Choose the pages to turn.', 'empty');
  return savePdf(doc);
}

/** Removes the given 0-based pages. */
export async function deletePages(bytes: Uint8Array, remove: number[]): Promise<Uint8Array> {
  const count = (await loadPdf(bytes)).getPageCount();
  const gone = new Set(remove);
  const keep = Array.from({ length: count }, (_, i) => i).filter((i) => !gone.has(i));
  if (!keep.length) throw new PdfToolError('That would remove every page. Keep at least one.', 'empty');
  if (keep.length === count) throw new PdfToolError('Choose the pages to delete.', 'empty');
  return assemblePdf(
    [bytes],
    keep.map((index) => ({ src: 0, index }))
  );
}

/* ------------------------------------------------------------------ crop */

/** A rectangle in SHOWN page coordinates (rotation applied, origin bottom-left), in points. */
export type ViewRect = { x: number; y: number; width: number; height: number };
export type Margins = { top: number; right: number; bottom: number; left: number };

/** The rectangle left after cutting margins (mm) off a shown page. */
export function marginRect(view: { width: number; height: number }, marginsMm: Margins): ViewRect {
  const l = marginsMm.left * MM_TO_PT;
  const r = marginsMm.right * MM_TO_PT;
  const t = marginsMm.top * MM_TO_PT;
  const b = marginsMm.bottom * MM_TO_PT;
  const width = Math.max(36, view.width - l - r);
  const height = Math.max(36, view.height - t - b);
  return { x: Math.min(l, view.width - width), y: Math.min(b, view.height - height), width, height };
}

/**
 * Crops pages to `rect(index, view)` (null leaves a page as it is). Sets the media and crop boxes, so every
 * viewer and printer, including the phone's, shows only what is left.
 */
export async function cropPdf(bytes: Uint8Array, rect: (index: number, view: { width: number; height: number }) => ViewRect | null): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  let changed = 0;
  doc.getPages().forEach((page, i) => {
    const t = viewTransform(page);
    const r = rect(i, t.view);
    if (!r) return;
    const a = t.toUser(r.x, r.y);
    const b = t.toUser(r.x + r.width, r.y + r.height);
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const w = Math.abs(a.x - b.x);
    const h = Math.abs(a.y - b.y);
    if (w < 10 || h < 10) return;
    page.setMediaBox(x, y, w, h);
    page.setCropBox(x, y, w, h);
    page.setTrimBox(x, y, w, h);
    page.setBleedBox(x, y, w, h);
    page.setArtBox(x, y, w, h);
    changed += 1;
  });
  if (!changed) throw new PdfToolError('Nothing to crop: set a margin first.', 'empty');
  return savePdf(doc);
}

/* ------------------------------------------------------------------ placing whole pages (A4, N-up, booklet) */

/** Form fields and comments are not part of a page's drawing; flatten them so they come along when pages are placed. */
async function loadFlat(bytes: Uint8Array, raster?: TextRaster) {
  const doc = await loadPdf(bytes);
  await flattenDoc(doc, raster).catch(() => undefined);
  // Fonts used for the fields are written when the file is saved; the pages are copied before that.
  await doc.flush();
  return doc;
}

/** `embedded` is null for a page with nothing drawn on it. */
type Placed = { embedded: PDFEmbeddedPage | null; rotation: number; view: { width: number; height: number } };

async function embedAll(out: PDFDocument, src: PDFDocument): Promise<Placed[]> {
  const pages = src.getPages();
  const drawn = pages.filter((p) => !!p.node.Contents());
  const embedded = await out.embedPages(
    drawn,
    drawn.map((p) => {
      const b = shownBox(p);
      return { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height };
    })
  );
  const of = new Map(drawn.map((p, i) => [p, embedded[i]]));
  return pages.map((p) => ({ embedded: of.get(p) ?? null, rotation: norm(p.getRotation().angle), view: viewTransform(p).view }));
}

/** Draws a page upright inside a box (points), scaled to fit and centred. Returns the scale used. */
function drawFitted(target: PDFPage, placed: Placed, box: { x: number; y: number; w: number; h: number }, opts: { scaleUp?: boolean } = {}) {
  const { embedded, rotation, view } = placed;
  let s = Math.min(box.w / view.width, box.h / view.height);
  if (opts.scaleUp === false) s = Math.min(1, s);
  if (!embedded) return s;
  const w = view.width * s;
  const h = view.height * s;
  const X = box.x + (box.w - w) / 2;
  const Y = box.y + (box.h - h) / 2;
  // The embedded drawing is the unrotated page; turn it clockwise by the page's own rotation.
  const ew = embedded.width * s;
  const eh = embedded.height * s;
  let origin = { x: X, y: Y };
  if (rotation === 90) origin = { x: X, y: Y + ew };
  else if (rotation === 180) origin = { x: X + ew, y: Y + eh };
  else if (rotation === 270) origin = { x: X + eh, y: Y };
  target.drawPage(embedded, { x: origin.x, y: origin.y, xScale: s, yScale: s, rotate: degrees(-rotation) });
  return s;
}

export type FitA4Options = {
  /** 'auto' turns each sheet to suit its page. */
  orientation?: 'auto' | 'portrait' | 'landscape';
  marginMm?: number;
  /** Enlarge pages smaller than A4 (A5, receipts). */
  scaleUp?: boolean;
};

/** Every page fitted onto an A4 sheet: Letter, Legal, A3 and odd sizes print without cut-off edges. */
export async function fitToA4(bytes: Uint8Array, options: FitA4Options = {}, raster?: TextRaster): Promise<Uint8Array> {
  const src = await loadFlat(bytes, raster);
  const out = await PDFDocument.create();
  out.setTitle(src.getTitle() ?? '');
  const margin = (options.marginMm ?? 0) * MM_TO_PT;
  for (const placed of await embedAll(out, src)) {
    const landscape = options.orientation === 'landscape' || ((options.orientation ?? 'auto') === 'auto' && placed.view.width > placed.view.height * 1.02);
    const W = landscape ? A4_PT.height : A4_PT.width;
    const H = landscape ? A4_PT.width : A4_PT.height;
    const page = out.addPage([W, H]);
    drawFitted(page, placed, { x: margin, y: margin, w: W - 2 * margin, h: H - 2 * margin }, { scaleUp: options.scaleUp !== false });
  }
  return savePdf(out);
}

export type NUpOptions = {
  perSheet: 2 | 4 | 6 | 8 | 9 | 16;
  /** Fill rows first (left to right) or columns first. */
  order?: 'rows' | 'columns';
  border?: boolean;
  marginMm?: number;
  gapMm?: number;
};

/** The sheet orientation and grid that make `n` pages of this shape as big as possible. */
export function nUpLayout(n: number, page: { width: number; height: number }, marginMm = 6, gapMm = 4) {
  const margin = marginMm * MM_TO_PT;
  const gap = gapMm * MM_TO_PT;
  let best: { landscape: boolean; cols: number; rows: number; scale: number } | null = null;
  for (const landscape of [false, true]) {
    const W = landscape ? A4_PT.height : A4_PT.width;
    const H = landscape ? A4_PT.width : A4_PT.height;
    for (let cols = 1; cols <= n; cols += 1) {
      if (n % cols) continue;
      const rows = n / cols;
      const cw = (W - 2 * margin - gap * (cols - 1)) / cols;
      const ch = (H - 2 * margin - gap * (rows - 1)) / rows;
      const scale = Math.min(cw / page.width, ch / page.height);
      if (!best || scale > best.scale + 1e-6) best = { landscape, cols, rows, scale };
    }
  }
  return best!;
}

/** Several pages on each A4 sheet (handouts, notes, saving paper). */
export async function nUpPdf(bytes: Uint8Array, options: NUpOptions, raster?: TextRaster): Promise<Uint8Array> {
  const src = await loadFlat(bytes, raster);
  const out = await PDFDocument.create();
  out.setTitle(src.getTitle() ?? '');
  const placed = await embedAll(out, src);
  const n = options.perSheet;
  // Lay out for the most common page shape in the file.
  const portrait = placed.filter((p) => p.view.height >= p.view.width).length >= placed.length / 2;
  const typical = portrait ? { width: A4_PT.width, height: A4_PT.height } : { width: A4_PT.height, height: A4_PT.width };
  const marginMm = options.marginMm ?? 6;
  const gapMm = options.gapMm ?? 4;
  const layout = nUpLayout(n, typical, marginMm, gapMm);
  const W = layout.landscape ? A4_PT.height : A4_PT.width;
  const H = layout.landscape ? A4_PT.width : A4_PT.height;
  const margin = marginMm * MM_TO_PT;
  const gap = gapMm * MM_TO_PT;
  const cw = (W - 2 * margin - gap * (layout.cols - 1)) / layout.cols;
  const ch = (H - 2 * margin - gap * (layout.rows - 1)) / layout.rows;
  for (let i = 0; i < placed.length; i += n) {
    const sheet = out.addPage([W, H]);
    for (let k = 0; k < n && i + k < placed.length; k += 1) {
      const col = options.order === 'columns' ? Math.floor(k / layout.rows) : k % layout.cols;
      const row = options.order === 'columns' ? k % layout.rows : Math.floor(k / layout.cols);
      const box = { x: margin + col * (cw + gap), y: H - margin - (row + 1) * ch - row * gap, w: cw, h: ch };
      drawFitted(sheet, placed[i + k], box);
      if (options.border) sheet.drawRectangle({ x: box.x, y: box.y, width: box.w, height: box.h, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    }
  }
  return savePdf(out);
}

/**
 * Booklet order: for `n` pages (padded to a multiple of 4 with blanks, null), the [left, right] pairs of
 * each printed side, front then back of every sheet. Fold the stack in half and the pages run 1, 2, 3…
 */
export function bookletOrder(n: number): [number | null, number | null][] {
  const total = Math.max(4, Math.ceil(n / 4) * 4);
  const at = (i: number) => (i < n ? i : null);
  const sides: [number | null, number | null][] = [];
  for (let s = 0; s < total / 4; s += 1) {
    sides.push([at(total - 1 - 2 * s), at(2 * s)]);
    sides.push([at(2 * s + 1), at(total - 2 - 2 * s)]);
  }
  return sides;
}

/** A5 booklet on A4 landscape sheets: print both sides (flip on the short edge), fold, staple. */
export async function bookletPdf(bytes: Uint8Array, options: { gutterMm?: number; marginMm?: number } = {}, raster?: TextRaster): Promise<Uint8Array> {
  const src = await loadFlat(bytes, raster);
  const out = await PDFDocument.create();
  out.setTitle(src.getTitle() ?? '');
  const placed = await embedAll(out, src);
  const W = A4_PT.height;
  const H = A4_PT.width;
  const margin = (options.marginMm ?? 5) * MM_TO_PT;
  const gutter = (options.gutterMm ?? 6) * MM_TO_PT;
  const half = W / 2;
  for (const [left, right] of bookletOrder(placed.length)) {
    const sheet = out.addPage([W, H]);
    if (left !== null) drawFitted(sheet, placed[left], { x: margin, y: margin, w: half - margin - gutter / 2, h: H - 2 * margin });
    if (right !== null) drawFitted(sheet, placed[right], { x: half + gutter / 2, y: margin, w: half - margin - gutter / 2, h: H - 2 * margin });
  }
  return savePdf(out);
}

/* ------------------------------------------------------------------ header & footer */

export type HeaderFooterSlots = { left?: string; center?: string; right?: string };

export type HeaderFooterOptions = {
  header?: HeaderFooterSlots;
  footer?: HeaderFooterSlots;
  sizePt?: number;
  marginMm?: number;
  color?: string;
  skipFirst?: boolean;
  /** For {title} and {file}. */
  fileName?: string;
  /** For {date}; today when missing. */
  date?: Date;
};

/** Fills {page}, {pages}, {date}, {title} and {file}. */
export function fillTokens(text: string, values: { page: number; pages: number; date: string; title: string; file: string }) {
  return text
    .replace(/\{page\}/gi, String(values.page))
    .replace(/\{pages\}/gi, String(values.pages))
    .replace(/\{date\}/gi, values.date)
    .replace(/\{title\}/gi, values.title)
    .replace(/\{file\}/gi, values.file);
}

export function formatDateIndia(d: Date) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** Shortens text with "…" so it is at most `room` points wide. */
function fitText(font: PDFFont, text: string, size: number, room: number): string {
  if (textWidth(font, text, size) <= room) return text;
  const chars = Array.from(text);
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (textWidth(font, chars.slice(0, mid).join('').trimEnd() + '…', size) <= room) lo = mid;
    else hi = mid - 1;
  }
  return lo ? chars.slice(0, lo).join('').trimEnd() + '…' : '…';
}

export async function addHeaderFooter(bytes: Uint8Array, options: HeaderFooterOptions, raster?: TextRaster): Promise<Uint8Array> {
  const slots = [options.header, options.footer].flatMap((s) => [s?.left, s?.center, s?.right]).filter((t) => t && t.trim());
  if (!slots.length) throw new PdfToolError('Type a header or a footer first.', 'empty');
  const doc = await loadPdf(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const size = options.sizePt ?? 9;
  const margin = (options.marginMm ?? 8) * MM_TO_PT;
  const pages = doc.getPages();
  const title = doc.getTitle() || (options.fileName ?? '').replace(/\.[^.]+$/, '');
  const values = { pages: pages.length, date: formatDateIndia(options.date ?? new Date()), title, file: options.fileName ?? title };
  for (const [i, page] of pages.entries()) {
    if (options.skipFirst && i === 0) continue;
    const { view } = viewTransform(page);
    const rows: [HeaderFooterSlots | undefined, number][] = [
      [options.header, view.height - margin - size * 0.75],
      [options.footer, margin],
    ];
    for (const [slot, y] of rows) {
      if (!slot) continue;
      // One slot may use the whole line; with two or three, each keeps to its third so they never overlap.
      const used = (['left', 'center', 'right'] as const).filter((k) => slot[k]?.trim()).length;
      const room = used > 1 ? (view.width - 2 * margin) / 3 - 6 : view.width - 2 * margin;
      for (const where of ['left', 'center', 'right'] as const) {
        const raw = slot[where]?.trim();
        if (!raw) continue;
        const text = fitText(font, fillTokens(raw, { ...values, page: i + 1 }), size, room);
        const w = await drawnWidth(doc, text, { font, sizePt: size, color: options.color ?? '#333333' }, raster);
        const x = where === 'left' ? margin : where === 'right' ? view.width - margin - w : (view.width - w) / 2;
        await drawViewText(doc, page, text, { x, y }, { font, sizePt: size, color: options.color ?? '#333333' }, raster);
      }
    }
  }
  return savePdf(doc);
}

/* ------------------------------------------------------------------ details (metadata) */

export type PdfDetails = { title: string; author: string; subject: string; keywords: string; creator: string; producer: string; created?: string; modified?: string };

export async function readDetails(bytes: Uint8Array): Promise<PdfDetails> {
  const doc = await loadPdf(bytes);
  const iso = (d: Date | undefined) => (d && !Number.isNaN(d.getTime()) ? d.toISOString() : undefined);
  const safe = <T>(fn: () => T, fallback: T) => {
    try {
      return fn() ?? fallback;
    } catch {
      return fallback;
    }
  };
  return {
    title: safe(() => doc.getTitle(), '') ?? '',
    author: safe(() => doc.getAuthor(), '') ?? '',
    subject: safe(() => doc.getSubject(), '') ?? '',
    keywords: safe(() => doc.getKeywords(), '') ?? '',
    creator: safe(() => doc.getCreator(), '') ?? '',
    producer: safe(() => doc.getProducer(), '') ?? '',
    created: iso(safe(() => doc.getCreationDate(), undefined)),
    modified: iso(safe(() => doc.getModificationDate(), undefined)),
  };
}

/** Writes the details as given (empty clears a field). `clean` also removes any other entries (custom fields). */
export async function writeDetails(bytes: Uint8Array, details: Partial<PdfDetails>, options: { clean?: boolean } = {}): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const info = doc.context.lookup(doc.context.trailerInfo.Info);
  if (info instanceof PDFDict && options.clean) {
    for (const key of info.keys()) info.delete(key);
  }
  doc.setTitle(details.title ?? '', { showInWindowTitleBar: !!details.title });
  doc.setAuthor(details.author ?? '');
  doc.setSubject(details.subject ?? '');
  doc.setKeywords((details.keywords ?? '').split(/[,;]+/).map((k) => k.trim()).filter(Boolean));
  doc.setCreator(details.creator ?? '');
  doc.setProducer(details.producer ?? '');
  doc.setModificationDate(new Date());
  // A stale XMP copy would show the old title in some viewers.
  doc.catalog.delete(PDFName.of('Metadata'));
  return doc.save({ useObjectStreams: true });
}

/* ------------------------------------------------------------------ flatten */

const num = (v: unknown) => (v instanceof PDFNumber ? v.asNumber() : 0);

/** Normal appearance stream of an annotation (the right state for checkboxes), or null. */
function appearanceOf(doc: PDFDocument, annot: PDFDict): PDFRef | PDFStream | null {
  const ap = annot.lookup(PDFName.of('AP'));
  if (!(ap instanceof PDFDict)) return null;
  const normal = ap.get(PDFName.of('N'));
  const resolved = normal instanceof PDFRef ? doc.context.lookup(normal) : normal;
  if (resolved instanceof PDFStream) return normal instanceof PDFRef ? normal : resolved;
  if (resolved instanceof PDFDict) {
    const state = annot.lookup(PDFName.of('AS'));
    if (!(state instanceof PDFName)) return null;
    const pick = resolved.get(state);
    const stream = pick instanceof PDFRef ? doc.context.lookup(pick) : pick;
    if (stream instanceof PDFStream) return pick instanceof PDFRef ? pick : stream;
  }
  return null;
}

/** Matrix that maps an appearance's (transformed) BBox onto the annotation's Rect (PDF 32000 §12.5.5). */
function appearanceMatrix(stream: PDFStream, rect: number[]): number[] | null {
  const bboxArr = stream.dict.lookup(PDFName.of('BBox'));
  if (!(bboxArr instanceof PDFArray) || bboxArr.size() < 4) return null;
  const bb = [0, 1, 2, 3].map((i) => num(bboxArr.lookup(i)));
  const mArr = stream.dict.lookup(PDFName.of('Matrix'));
  const m = mArr instanceof PDFArray && mArr.size() === 6 ? [0, 1, 2, 3, 4, 5].map((i) => num(mArr.lookup(i))) : [1, 0, 0, 1, 0, 0];
  const pts = [
    [bb[0], bb[1]],
    [bb[2], bb[1]],
    [bb[0], bb[3]],
    [bb[2], bb[3]],
  ].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  const minX = Math.min(...pts.map((p) => p[0]));
  const maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  const maxY = Math.max(...pts.map((p) => p[1]));
  const [rx1, ry1, rx2, ry2] = [Math.min(rect[0], rect[2]), Math.min(rect[1], rect[3]), Math.max(rect[0], rect[2]), Math.max(rect[1], rect[3])];
  const sx = maxX - minX ? (rx2 - rx1) / (maxX - minX) : 1;
  const sy = maxY - minY ? (ry2 - ry1) / (maxY - minY) : 1;
  // A = translate(rect) · scale · translate(-bbox'); the full matrix is A · Matrix.
  const a = [sx, 0, 0, sy, rx1 - minX * sx, ry1 - minY * sy];
  return [a[0] * m[0] + a[2] * m[1], a[1] * m[0] + a[3] * m[1], a[0] * m[2] + a[2] * m[3], a[1] * m[2] + a[3] * m[3], a[0] * m[4] + a[2] * m[5] + a[4], a[1] * m[4] + a[3] * m[5] + a[5]];
}

/** Typed answers the built-in font cannot write (Hindi): drawn as a picture of the words in the field's box. */
async function drawAnswer(doc: PDFDocument, field: PDFTextField | PDFDropdown | PDFOptionList, raster: TextRaster): Promise<boolean> {
  const value = field instanceof PDFTextField ? (field.getText() ?? '') : field.getSelected().join(', ');
  const lines = value.split(/\r\n?|\n/);
  const boxes = field.acroField.getWidgets().map((w) => {
    const box = w.getRectangle();
    const page = doc.getPages().find((p) => (p.node.Annots()?.asArray() ?? []).some((a) => (a instanceof PDFRef ? doc.context.lookup(a) : a) === w.dict));
    return { box, page, dict: w.dict };
  });
  if (!boxes.length || boxes.some((b) => !b.page)) return false;
  const typed = Number(/([\d.]+)\s+Tf/.exec(field.acroField.getDefaultAppearance() ?? '')?.[1] ?? 0);
  for (const { box, page, dict } of boxes) {
    const size = typed || Math.max(6, Math.min(12, (box.height / lines.length) * 0.7));
    const step = size * 1.3;
    let top = lines.length > 1 ? box.y + box.height - 1 : box.y + (box.height + step) / 2;
    for (const line of lines) {
      const image = line.trim() ? await raster(line, { sizePt: size, color: '#000000' }) : null;
      if (image) {
        const k = Math.min(1, (box.width - 4) / image.widthPt);
        page!.drawImage(await doc.embedPng(image.png), { x: box.x + 2, y: top - image.heightPt, width: image.widthPt * k, height: image.heightPt * k });
      }
      top -= step;
    }
    dict.set(PDFName.of('F'), PDFNumber.of(2));
  }
  return true;
}

/** Gives every field the look of its answer. Files filled by other programs often leave that to the viewer. */
async function drawFields(doc: PDFDocument, raster?: TextRaster): Promise<number> {
  const acro = doc.catalog.lookup(PDFName.of('AcroForm'));
  if (!(acro instanceof PDFDict)) return 0;
  const stale = acro.lookup(PDFName.of('NeedAppearances'))?.toString() === 'true';
  const form = doc.getForm();
  // Not every answer can be typed again in the built-in font, so one field never stops the others.
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fields = form.getFields();
  for (const field of fields) {
    try {
      const words = field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList;
      if (!field.needsAppearancesUpdate() && !(stale && words)) continue;
      try {
        if (words) field.updateAppearances(font);
        else field.defaultUpdateAppearances(font);
      } catch (error) {
        if (!words || !raster || !(await drawAnswer(doc, field, raster))) throw error;
      }
    } catch {
      // Keeps the look it had.
    }
  }
  return fields.length;
}

/** Draws every field and comment into its page and takes the form away. Links stay. */
async function flattenDoc(doc: PDFDocument, raster?: TextRaster): Promise<{ fields: number; annotations: number }> {
  const fields = await drawFields(doc, raster).catch(() => 0);
  let answers = 0;
  let annotations = 0;
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const keep: (PDFRef | PDFDict)[] = [];
    for (let i = 0; i < annots.size(); i += 1) {
      const raw = annots.get(i);
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) continue;
      const subtype = annot.lookup(PDFName.of('Subtype'));
      const name = subtype instanceof PDFName ? subtype.decodeText() : '';
      if (name === 'Link' || name === 'Popup') {
        if (name === 'Link') keep.push(raw as PDFRef | PDFDict);
        continue;
      }
      const flags = num(annot.lookup(PDFName.of('F')));
      const hidden = (flags & 2) !== 0 || (flags & 32) !== 0;
      const rectArr = annot.lookup(PDFName.of('Rect'));
      const appearance = hidden ? null : appearanceOf(doc, annot);
      if (appearance && rectArr instanceof PDFArray && rectArr.size() >= 4) {
        const stream = appearance instanceof PDFRef ? (doc.context.lookup(appearance) as PDFStream) : appearance;
        const matrix = appearanceMatrix(stream, [0, 1, 2, 3].map((k) => num(rectArr.lookup(k))));
        if (matrix) {
          if (!stream.dict.has(PDFName.of('Subtype'))) stream.dict.set(PDFName.of('Subtype'), PDFName.of('Form'));
          if (!stream.dict.has(PDFName.of('Type'))) stream.dict.set(PDFName.of('Type'), PDFName.of('XObject'));
          const ref = appearance instanceof PDFRef ? appearance : doc.context.register(appearance);
          const xName = page.node.newXObject('Flat', ref);
          page.pushOperators(pushGraphicsState(), concatTransformationMatrix(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]), drawObject(xName), popGraphicsState());
          if (name === 'Widget') answers += 1;
          else annotations += 1;
          continue;
        }
      }
      if (hidden) continue;
      // No appearance to draw: leave it as it was.
      keep.push(raw as PDFRef | PDFDict);
    }
    if (keep.length) page.node.set(PDFName.of('Annots'), doc.context.obj(keep));
    else page.node.delete(PDFName.of('Annots'));
  }
  // The form is gone from the pages; drop it from the catalog too.
  doc.catalog.delete(PDFName.of('AcroForm'));
  return { fields: Math.max(fields, answers), annotations };
}

/**
 * Makes forms and comments part of the page: filled fields, ticks, stamps, drawings and typed notes print
 * exactly as shown and can no longer be changed. Links stay clickable. `raster` writes answers in Hindi and
 * other scripts that were never drawn by the program that filled them.
 */
export async function flattenPdf(bytes: Uint8Array, raster?: TextRaster): Promise<{ bytes: Uint8Array; fields: number; annotations: number }> {
  const doc = await loadPdf(bytes);
  const { fields, annotations } = await flattenDoc(doc, raster);
  if (!fields && !annotations) throw new PdfToolError('This PDF has no form fields or comments to flatten. It already prints as it looks.', 'empty');
  return { bytes: await savePdf(doc, { drawFields: false }), fields, annotations };
}

/* ------------------------------------------------------------------ repair */

/** Cuts anything before %PDF (e-mail headers, download junk) so the file starts like a PDF. */
export function trimToPdfHeader(bytes: Uint8Array) {
  const limit = Math.min(bytes.length - 4, 4096);
  for (let i = 0; i < limit; i += 1) {
    if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) return i ? bytes.subarray(i) : bytes;
  }
  return bytes;
}

/**
 * A file cut short (a half-finished download): everything up to the last complete object, with a new
 * trailer pointing at the document catalog, so a reader can find what survived. Null when there is no
 * catalog to point at.
 */
function closeTruncated(bytes: Uint8Array): Uint8Array | null {
  const text = new TextDecoder('latin1').decode(bytes);
  const end = text.lastIndexOf('endobj');
  if (end < 0) return null;
  let catalog: string | null = null;
  let size = 0;
  for (const m of text.slice(0, end).matchAll(/(\d+)\s+(\d+)\s+obj\b/g)) {
    size = Math.max(size, Number(m[1]) + 1);
    if (!catalog && /\/Type\s*\/Catalog\b/.test(text.slice(m.index ?? 0, (m.index ?? 0) + 600).split('endobj')[0])) catalog = `${m[1]} ${m[2]}`;
  }
  if (!catalog) return null;
  const tail = new TextEncoder().encode(`\ntrailer\n<< /Root ${catalog} R /Size ${size} >>\n%%EOF\n`);
  const head = bytes.subarray(0, end + 'endobj'.length);
  const out = new Uint8Array(head.length + tail.length);
  out.set(head);
  out.set(tail, head.length);
  return out;
}

const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'] as const;

/**
 * Walks the page tree as far as it can be read and hangs every page that survived on a fresh, flat page
 * tree (with the attributes they inherited from their old parents), so missing pages are left out
 * instead of breaking the whole document. Returns the number of pages found and missing.
 */
function rebuildPageTree(doc: PDFDocument): { found: number; missing: number } {
  const context = doc.context;
  const leaves: PDFRef[] = [];
  let missing = 0;
  const seen = new Set<PDFRef>();
  const walk = (ref: unknown, inherited: Map<string, unknown>, depth: number) => {
    if (!(ref instanceof PDFRef) || seen.has(ref) || depth > 64) {
      missing += 1;
      return;
    }
    seen.add(ref);
    const node = context.lookup(ref);
    if (!(node instanceof PDFDict)) {
      missing += 1;
      return;
    }
    const type = node.lookup(PDFName.of('Type'));
    const kids = node.lookup(PDFName.of('Kids'));
    const here = new Map(inherited);
    for (const key of INHERITED) {
      const v = node.get(PDFName.of(key));
      if (v) here.set(key, v);
    }
    if (kids instanceof PDFArray && !(type instanceof PDFName && type.asString() === '/Page')) {
      for (const kid of kids.asArray()) walk(kid, here, depth + 1);
      return;
    }
    for (const [key, v] of here) if (!node.get(PDFName.of(key))) node.set(PDFName.of(key), v as PDFDict);
    leaves.push(ref);
  };
  const catalog = doc.catalog;
  walk(catalog.get(PDFName.of('Pages')), new Map(), 0);
  if (!leaves.length) {
    // No usable tree at all: every object that says it is a page, in file order.
    for (const [ref, obj] of context.enumerateIndirectObjects()) {
      if (obj instanceof PDFDict && obj.lookup(PDFName.of('Type')) === PDFName.of('Page')) leaves.push(ref);
    }
  }
  const tree = PDFPageTree.withContext(context);
  const treeRef = context.register(tree);
  for (const leaf of leaves) {
    (context.lookup(leaf) as PDFDict).set(PDFName.of('Parent'), treeRef);
    tree.pushLeafNode(leaf);
  }
  catalog.set(PDFName.of('Pages'), treeRef);
  return { found: leaves.length, missing };
}

async function loadDamaged(input: Uint8Array): Promise<PDFDocument | null> {
  try {
    return await PDFDocument.load(input, { ignoreEncryption: false, throwOnInvalidObject: false, updateMetadata: false, capNumbers: true });
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (/encrypt/i.test(text)) throw new PdfToolError('This PDF is password-protected. Unlock it first, then repair it.', 'encrypted');
    return null;
  }
}

/**
 * Rebuilds a damaged PDF: reads every object it can find (ignoring a broken cross-reference table), copies
 * the pages into a fresh file and writes a clean one. A file cut short (half-downloaded) is closed after its
 * last complete object first. Pages that cannot be read are skipped and counted.
 */
export async function repairPdf(bytes: Uint8Array): Promise<{ bytes: Uint8Array; pages: number; skipped: number }> {
  const input = trimToPdfHeader(bytes);
  let src = await loadDamaged(input);
  const pageCount = (doc: PDFDocument | null) => {
    try {
      return doc ? doc.getPageCount() : 0;
    } catch {
      return 0;
    }
  };
  let tree = { found: 0, missing: 0 };
  if (!src || !pageCount(src)) {
    const closed = closeTruncated(input);
    const again = closed ? await loadDamaged(closed) : null;
    if (again) {
      try {
        tree = rebuildPageTree(again);
      } catch {
        tree = { found: 0, missing: 0 };
      }
      if (tree.found) src = again;
    }
  }
  if (!src) throw new PdfToolError('This file is too damaged to rebuild here.', 'invalid');
  const count = pageCount(src);
  if (!count) throw new PdfToolError('No pages could be found in this file.', 'empty');
  const out = await PDFDocument.create();
  try {
    out.setTitle(src.getTitle() ?? '');
  } catch {
    // Unreadable title.
  }
  let skipped = tree.missing;
  const copier = new PageCopier(out);
  const from = copier.open(
    src,
    Array.from({ length: count }, (_, i) => i)
  );
  for (let i = 0; i < count; i += 1) {
    try {
      out.addPage(from.page(i));
    } catch {
      skipped += 1;
    }
  }
  from.done();
  copier.finish();
  if (!out.getPageCount()) throw new PdfToolError('None of the pages could be read.', 'invalid');
  return { bytes: await savePdf(out), pages: out.getPageCount(), skipped };
}

/* ------------------------------------------------------------------ invisible text layer (OCR) */

/**
 * Invisible words in any script: Type 3 fonts whose shapes are empty and whose ToUnicode table says which
 * letter each code stands for. Nothing is embedded from a real font, so it works the same on the phone.
 */
function unicodeLayer(doc: PDFDocument) {
  const { context } = doc;
  const fonts: { ref: PDFRef; codes: Map<string, number> }[] = [];
  return {
    /** The word as codes of one of the fonts (each letter is as wide as the font size). */
    encode(text: string) {
      const letters = Array.from(text);
      const fits = (codes: Map<string, number>) => new Set(letters.filter((c) => !codes.has(c))).size + codes.size <= 255;
      if (new Set(letters).size > 255) return null;
      let font = fonts.find((f) => fits(f.codes));
      if (!font) {
        font = { ref: context.nextRef(), codes: new Map() };
        fonts.push(font);
      }
      const { codes } = font;
      for (const c of letters) if (!codes.has(c)) codes.set(c, codes.size + 1);
      return { ref: font.ref, hex: PDFHexString.of(letters.map((c) => codes.get(c)!.toString(16).padStart(2, '0')).join('')), length: letters.length };
    },
    /** Writes the fonts once every word is known. */
    finish() {
      const utf16 = (c: string) => Array.from({ length: c.length }, (_, i) => c.charCodeAt(i).toString(16).padStart(4, '0')).join('');
      for (const { ref, codes } of fonts) {
        const empty = context.register(context.stream('1000 0 d0'));
        const names = [...codes.values()].map((n) => `g${n}`);
        const lines = [...codes].map(([c, n]) => `<${n.toString(16).padStart(2, '0')}> <${utf16(c)}>`);
        const blocks: string[] = [];
        for (let i = 0; i < lines.length; i += 100) blocks.push(`${Math.min(100, lines.length - i)} beginbfchar\n${lines.slice(i, i + 100).join('\n')}\nendbfchar`);
        const cmap = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName /Seznik-OCR def\n/CMapType 2 def\n1 begincodespacerange\n<00> <ff>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
        context.assign(
          ref,
          context.obj({
            Type: 'Font',
            Subtype: 'Type3',
            FontBBox: [0, 0, 1000, 1000],
            FontMatrix: [0.001, 0, 0, 0.001, 0, 0],
            CharProcs: Object.fromEntries(names.map((n) => [n, empty])),
            Encoding: { Type: 'Encoding', Differences: [1, ...names] },
            FirstChar: 1,
            LastChar: names.length,
            Widths: names.map(() => 1000),
            Resources: {},
            ToUnicode: context.register(context.flateStream(cmap)),
          })
        );
      }
    },
  };
}

/** One recognised word, its box as fractions (0–1) of the SHOWN page, top-left origin. */
export type LayerWord = { text: string; x: number; y: number; w: number; h: number };

/**
 * Adds recognised words as invisible text over each page (like a scanner's "searchable PDF"): the page looks
 * the same, but the words can be searched, selected and copied. Words the built-in font cannot write (Hindi)
 * use a font of empty shapes that only carries their Unicode text.
 */
export async function addTextLayer(bytes: Uint8Array, pages: (LayerWord[] | null)[]): Promise<{ bytes: Uint8Array; words: number; skipped: number }> {
  const doc = await loadPdf(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const other = unicodeLayer(doc);
  let words = 0;
  let skipped = 0;
  for (const [i, page] of doc.getPages().entries()) {
    const list = pages[i];
    if (!list?.length) continue;
    const t = viewTransform(page);
    const fontName = page.node.newFontDictionary('OcrF', font.ref);
    const otherNames = new Map<PDFRef, PDFName>();
    const ops = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)];
    for (const word of list) {
      const text = word.text.trim();
      if (!text) continue;
      // The space after each word is written too: readers do not always see the gap as one.
      const coded = canEncode(font, text) ? null : other.encode(`${text} `);
      if (!coded && !canEncode(font, text)) {
        skipped += 1;
        continue;
      }
      const h = word.h * t.view.height;
      const size = Math.max(1, h * 0.85);
      const natural = coded ? (coded.length - 1) * size : font.widthOfTextAtSize(text, size);
      const k = natural > 0 ? (word.w * t.view.width) / natural : 1;
      // Baseline-left of the word, shown coordinates (origin bottom-left).
      const vx = word.x * t.view.width;
      const vy = t.view.height - (word.y + word.h) * t.view.height + h * 0.18;
      const p = t.toUser(vx, vy);
      const rad = (t.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      let name = fontName;
      if (coded) {
        name = otherNames.get(coded.ref) ?? page.node.newFontDictionary('OcrU', coded.ref);
        otherNames.set(coded.ref, name);
      }
      ops.push(setFontAndSize(name, size), setTextMatrix(k * cos, k * sin, -sin, cos, p.x, p.y), showText(coded ? coded.hex : font.encodeText(`${text} `)));
      words += 1;
    }
    ops.push(endText(), popGraphicsState());
    page.pushOperators(...ops);
  }
  other.finish();
  return { bytes: await savePdf(doc), words, skipped };
}
