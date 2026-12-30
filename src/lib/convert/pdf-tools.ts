import {
  clip,
  degrees,
  endPath,
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  StandardFonts,
  type RGB,
} from 'pdf-lib';

import { PageCopier } from './pdf-copy';

/**
 * PDF page tools on pdf-lib (MIT, pure JavaScript: runs in Hermes on the phone and in every browser).
 * Everything here takes and returns bytes, so the phone and the website share it unchanged.
 */

export const A4_PT = { width: 595.28, height: 841.89 } as const;
export const MM_TO_PT = 72 / 25.4;

export class PdfToolError extends Error {
  constructor(
    message: string,
    readonly code: 'encrypted' | 'invalid' | 'empty' | 'range'
  ) {
    super(message);
    this.name = 'PdfToolError';
  }
}

/** Opens a PDF with a readable error for password-protected and broken files. */
export async function loadPdf(bytes: Uint8Array, name = 'This PDF'): Promise<PDFDocument> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
    if (/encrypt/i.test(text)) throw new PdfToolError(`${name} is password-protected or locked against changes. Use Unlock PDF first (with its password; if it opens without one, leave the password empty), then try again.`, 'encrypted');
    throw new PdfToolError(`${name} could not be read. It may be damaged or not a PDF.`, 'invalid');
  }
  if (doc.getPageCount() === 0) throw new PdfToolError(`${name} has no pages.`, 'empty');
  return doc;
}

export type PageInfo = { width: number; height: number; rotation: number };

/** Page sizes as they are shown (rotation applied), in points. */
export async function pdfInfo(bytes: Uint8Array): Promise<{ pageCount: number; pages: PageInfo[]; title?: string }> {
  const doc = await loadPdf(bytes);
  const pages = doc.getPages().map((page) => {
    const { rotation, view } = viewTransform(page);
    return { ...view, rotation };
  });
  return { pageCount: pages.length, pages, title: doc.getTitle() || undefined };
}

export const norm = (angle: number) => (((Math.round(angle / 90) * 90) % 360) + 360) % 360;

/** Saves with the Seznik producer line and object streams (smaller files). `drawFields: false` when the form is already drawn. */
export async function savePdf(doc: PDFDocument, options: { drawFields?: boolean } = {}) {
  return save(doc, options.drawFields !== false);
}

async function save(doc: PDFDocument, updateFieldAppearances = true) {
  doc.setProducer('Seznik A4');
  doc.setCreator('Seznik A4');
  return doc.save({ useObjectStreams: true, updateFieldAppearances });
}

/* ------------------------------------------------------------------ page ranges */

/**
 * "1-3, 5, 8-" → [0,1,2,4,7,8,…] (0-based, in the order written, repeats allowed).
 * Throws PdfToolError('range') with a readable message.
 */
export function parsePageRanges(text: string, pageCount: number): number[] {
  const out: number[] = [];
  const parts = text.split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new PdfToolError('Type the pages, for example 1-3, 5.', 'range');
  for (const part of parts) {
    const m = /^(\d*)\s*[-–]\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!m) throw new PdfToolError(`“${part}” is not a page or range. Use numbers like 1-3, 5.`, 'range');
    const from = m[1] ? Number(m[1]) : 1;
    const to = m.length > 2 ? (m[2] ? Number(m[2]) : pageCount) : from;
    if (from < 1 || to < 1 || from > pageCount || to > pageCount) throw new PdfToolError(`This PDF has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}; “${part}” is outside it.`, 'range');
    const step = from <= to ? 1 : -1;
    for (let p = from; p !== to + step; p += step) out.push(p - 1);
  }
  return out;
}

/* ------------------------------------------------------------------ assemble (merge, reorder, rotate, delete, insert, extract) */

/** One page of the output: page `index` of `sources[src]`, or a blank page (index null). `rotate` adds to the page's own rotation. */
export type PagePick = { src: number; index: number | null; rotate?: number; blankSize?: { width: number; height: number } };

export async function assemblePdf(sources: Uint8Array[], picks: PagePick[], title?: string): Promise<Uint8Array> {
  if (!picks.length) throw new PdfToolError('Keep at least one page.', 'empty');
  const docs = await Promise.all(sources.map((bytes, i) => loadPdf(bytes, sources.length > 1 ? `PDF ${i + 1}` : 'This PDF')));
  const out = await PDFDocument.create();
  // One file in: its own title and author stay with it.
  const own = title ?? (docs.length === 1 ? docs[0].getTitle() : undefined);
  const one = docs.length === 1 ? docs[0] : null;
  const author = one?.getAuthor();
  if (own) out.setTitle(own);
  if (author) out.setAuthor(author);
  if (one?.getSubject()) out.setSubject(one.getSubject()!);
  if (one?.getKeywords()) out.setKeywords([one.getKeywords()!]);
  const copier = new PageCopier(out);
  const from = docs.map((doc, src) => copier.open(doc, picks.flatMap((p) => (p.src === src && p.index !== null ? [p.index] : []))));
  for (const pick of picks) {
    if (pick.index === null) {
      const size = pick.blankSize ?? A4_PT;
      out.addPage([size.width, size.height]);
      continue;
    }
    const page = from[pick.src].page(pick.index);
    if (pick.rotate) page.setRotation(degrees(norm(page.getRotation().angle + pick.rotate)));
    out.addPage(page);
  }
  for (const f of from) f.done();
  copier.finish();
  return save(out);
}

/** Every page of every file, in order. */
export async function mergePdfs(files: Uint8Array[], title?: string) {
  const counts = await Promise.all(files.map(async (bytes, i) => (await loadPdf(bytes, `PDF ${i + 1}`)).getPageCount()));
  const picks = counts.flatMap((count, src) => Array.from({ length: count }, (_, index) => ({ src, index })));
  return assemblePdf(files, picks, title);
}

/** One output file per group of 0-based page numbers. */
export async function splitPdf(bytes: Uint8Array, groups: number[][]): Promise<Uint8Array[]> {
  const out: Uint8Array[] = [];
  for (const group of groups) out.push(await assemblePdf([bytes], group.map((index) => ({ src: 0, index }))));
  return out;
}

/** [[0..n-1], [n..2n-1], …] */
export function groupsOf(pageCount: number, size: number) {
  const groups: number[][] = [];
  for (let i = 0; i < pageCount; i += size) groups.push(Array.from({ length: Math.min(size, pageCount - i) }, (_, k) => i + k));
  return groups;
}

/* ------------------------------------------------------------------ drawing in "what you see" coordinates */

type Rect = { x: number; y: number; width: number; height: number };

/** Boxes may be written from any corner. */
const upright = (b: Rect): Rect => ({ x: Math.min(b.x, b.x + b.width), y: Math.min(b.y, b.y + b.height), width: Math.abs(b.width), height: Math.abs(b.height) });

/** The part of the page a viewer shows, before turning: the crop box, kept inside the page itself. */
export function shownBox(page: PDFPage): Rect {
  let media: Rect;
  try {
    media = upright(page.getMediaBox());
  } catch {
    // Damaged files without a page size: viewers take US Letter.
    media = { x: 0, y: 0, width: 612, height: 792 };
  }
  let crop: Rect;
  try {
    crop = upright(page.getCropBox());
  } catch {
    return media;
  }
  const x = Math.max(media.x, crop.x);
  const y = Math.max(media.y, crop.y);
  const width = Math.min(media.x + media.width, crop.x + crop.width) - x;
  const height = Math.min(media.y + media.height, crop.y + crop.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : media;
}

/**
 * Maps a point given in the page as it is SHOWN (rotation applied, origin bottom-left, points) to the page's
 * own user space, and gives the rotation text must have to look upright.
 */
export function viewTransform(page: PDFPage) {
  const r = norm(page.getRotation().angle);
  const box = shownBox(page);
  const W = box.width;
  const H = box.height;
  const view = r % 180 ? { width: H, height: W } : { width: W, height: H };
  const toUser = (vx: number, vy: number) => {
    let x = vx;
    let y = vy;
    if (r === 90) [x, y] = [W - vy, vx];
    else if (r === 180) [x, y] = [W - vx, H - vy];
    else if (r === 270) [x, y] = [vy, H - vx];
    return { x: x + box.x, y: y + box.y };
  };
  return { rotation: r, view, toUser };
}

/** Rendered text, for words the built-in PDF fonts cannot write (Hindi, Tamil, emoji…). Web: canvas; phone: none. */
export type TextRaster = (text: string, style: { sizePt: number; color: string; bold?: boolean }) => Promise<{ png: Uint8Array; widthPt: number; heightPt: number } | null>;

/** Whether a standard (WinAnsi) font can write this text. */
export function canEncode(font: PDFFont, text: string) {
  try {
    font.widthOfTextAtSize(text, 10);
    return true;
  } catch {
    return false;
  }
}

/** Replaces what a standard font cannot write with "?". */
export function encodable(font: PDFFont, text: string) {
  return Array.from(text)
    .map((ch) => (canEncode(font, ch) ? ch : '?'))
    .join('');
}

export function hexColor(hex: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

type EmbeddedText = { embedded: PDFImage; widthPt: number; heightPt: number };
const rasterised = new WeakMap<PDFDocument, Map<string, EmbeddedText | null>>();

/** The same words on every page (a watermark, a header) are drawn and stored in the file once. */
async function rasterOnce(doc: PDFDocument, text: string, style: Parameters<TextRaster>[1], raster: TextRaster): Promise<EmbeddedText | null> {
  const made = rasterised.get(doc) ?? new Map<string, EmbeddedText | null>();
  rasterised.set(doc, made);
  const key = `${style.sizePt}|${style.color}|${style.bold ? 1 : 0}|${text}`;
  const hit = made.get(key);
  if (hit !== undefined) return hit;
  const image = await raster(text, style);
  const out = image ? { embedded: await doc.embedPng(image.png), widthPt: image.widthPt, heightPt: image.heightPt } : null;
  made.set(key, out);
  return out;
}

/**
 * Draws one line of text with its baseline-left corner at a SHOWN position, turned `angle` degrees
 * (counter-clockwise, as seen). Falls back to a rendered image (raster) when the font cannot write it.
 */
export async function drawViewText(
  doc: PDFDocument,
  page: PDFPage,
  text: string,
  at: { x: number; y: number },
  style: { font: PDFFont; sizePt: number; color: string; opacity?: number; angle?: number; bold?: boolean },
  raster?: TextRaster
) {
  const t = viewTransform(page);
  const angle = (style.angle ?? 0) + t.rotation;
  const p = t.toUser(at.x, at.y);
  if (canEncode(style.font, text)) {
    page.drawText(text, { x: p.x, y: p.y, size: style.sizePt, font: style.font, color: hexColor(style.color), opacity: style.opacity ?? 1, rotate: degrees(angle) });
    return;
  }
  const image = raster ? await rasterOnce(doc, text, { sizePt: style.sizePt, color: style.color, bold: style.bold }, raster) : null;
  if (!image) {
    page.drawText(encodable(style.font, text), { x: p.x, y: p.y, size: style.sizePt, font: style.font, color: hexColor(style.color), opacity: style.opacity ?? 1, rotate: degrees(angle) });
    return;
  }
  const png = image.embedded;
  // The image's bottom sits a little below the baseline (descenders).
  const drop = image.heightPt * 0.22;
  const rad = ((style.angle ?? 0) * Math.PI) / 180;
  const q = t.toUser(at.x + drop * Math.sin(rad), at.y - drop * Math.cos(rad));
  page.drawImage(png, { x: q.x, y: q.y, width: image.widthPt, height: image.heightPt, opacity: style.opacity ?? 1, rotate: degrees(angle) });
}

/** Width of a line as it will be drawn (font width, or an estimate for rendered text). */
export function textWidth(font: PDFFont, text: string, sizePt: number) {
  return canEncode(font, text) ? font.widthOfTextAtSize(text, sizePt) : Array.from(text).length * sizePt * 0.62;
}

/** The width the line really takes, drawing it first when the built-in fonts cannot write it. */
export async function drawnWidth(doc: PDFDocument, text: string, style: { font: PDFFont; sizePt: number; color: string; bold?: boolean }, raster?: TextRaster) {
  if (!raster || canEncode(style.font, text)) return textWidth(style.font, text, style.sizePt);
  return (await rasterOnce(doc, text, { sizePt: style.sizePt, color: style.color, bold: style.bold }, raster))?.widthPt ?? textWidth(style.font, text, style.sizePt);
}

/* ------------------------------------------------------------------ page numbers */

export type NumberPosition = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left';
export type NumberFormat = 'n' | 'n-of-N' | 'page-n' | 'page-n-of-N';

export type PageNumberOptions = {
  position?: NumberPosition;
  format?: NumberFormat;
  /** The number on the first numbered page. */
  start?: number;
  sizePt?: number;
  marginMm?: number;
  /** Leave the first page (a cover) without a number. */
  skipFirst?: boolean;
};

export function pageNumberText(format: NumberFormat, n: number, total: number) {
  if (format === 'n-of-N') return `${n} / ${total}`;
  if (format === 'page-n') return `Page ${n}`;
  if (format === 'page-n-of-N') return `Page ${n} of ${total}`;
  return String(n);
}

export async function addPageNumbers(bytes: Uint8Array, options: PageNumberOptions = {}): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const size = options.sizePt ?? 10;
  const margin = (options.marginMm ?? 10) * MM_TO_PT;
  const position = options.position ?? 'bottom-center';
  const pages = doc.getPages();
  const numbered = options.skipFirst ? pages.length - 1 : pages.length;
  const start = options.start ?? 1;
  const total = start + numbered - 1;
  for (const [i, page] of pages.entries()) {
    if (options.skipFirst && i === 0) continue;
    const n = start + i - (options.skipFirst ? 1 : 0);
    const text = pageNumberText(options.format ?? 'n', n, total);
    const { view } = viewTransform(page);
    const w = font.widthOfTextAtSize(text, size);
    const x = position.endsWith('left') ? margin : position.endsWith('right') ? view.width - margin - w : (view.width - w) / 2;
    const y = position.startsWith('top') ? view.height - margin - size * 0.75 : margin;
    await drawViewText(doc, page, text, { x, y }, { font, sizePt: size, color: '#222222' });
  }
  return save(doc);
}

/* ------------------------------------------------------------------ watermark */

export type WatermarkOptions = {
  text: string;
  /** 0–1 */
  opacity?: number;
  sizePt?: number;
  /** As seen, counter-clockwise. 45 is the usual diagonal. */
  angle?: number;
  color?: string;
  layout?: 'center' | 'tiled';
  bold?: boolean;
};

export async function addWatermark(bytes: Uint8Array, options: WatermarkOptions, raster?: TextRaster): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text) throw new PdfToolError('Type the watermark text.', 'empty');
  const doc = await loadPdf(bytes);
  const font = await doc.embedFont(options.bold === false ? StandardFonts.Helvetica : StandardFonts.HelveticaBold);
  const angle = options.angle ?? 45;
  const rad = (angle * Math.PI) / 180;
  const style = { font, color: options.color ?? '#888888', opacity: options.opacity ?? 0.18, angle, bold: options.bold !== false };
  for (const page of doc.getPages()) {
    const { view } = viewTransform(page);
    const per = (await drawnWidth(doc, text, { ...style, sizePt: 48 }, raster)) / 48;
    // As big as fits: the turned words keep inside the page on both sides.
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const room = Math.min((view.width * 0.94) / (per * cos + 0.7 * sin), (view.height * 0.94) / (per * sin + 0.7 * cos));
    const size = Math.round((options.sizePt ?? Math.max(6, Math.min(96, room, (Math.hypot(view.width, view.height) * 0.7) / Math.max(2, per)))) * 2) / 2;
    let w = per * size;
    let h = size * 0.7;
    // Start point that puts the middle of the text at (cx, cy).
    const at = (cx: number, cy: number) => ({ x: cx - (w / 2) * Math.cos(rad) + (h / 2) * Math.sin(rad), y: cy - (w / 2) * Math.sin(rad) - (h / 2) * Math.cos(rad) });
    if (options.layout === 'tiled') {
      const small = Math.max(6, Math.round(size * 0.9) / 2);
      w = per * small;
      h = small * 0.7;
      // Every other row starts half a step in; steps keep the turned words apart.
      const stepX = w * cos + small * 3;
      const stepY = Math.max(w * sin * 0.7, small * 1.5) + small * 2;
      for (let row = 0; row * stepY < view.height + stepY; row += 1) {
        for (let cx = row % 2 ? 0 : stepX / 2; cx < view.width + stepX / 2; cx += stepX) {
          await drawViewText(doc, page, text, at(cx, view.height - (row + 0.5) * stepY), { ...style, sizePt: small }, raster);
        }
      }
    } else {
      await drawViewText(doc, page, text, at(view.width / 2, view.height / 2), { ...style, sizePt: size }, raster);
    }
  }
  return save(doc);
}

/* ------------------------------------------------------------------ images → PDF */

export type PdfImage = { bytes: Uint8Array; format: 'jpg' | 'png'; width: number; height: number };

export type ImagesToPdfOptions = {
  /** 'fit' shows the whole image; 'fill' fills the box and crops the edges. */
  fit?: 'fit' | 'fill';
  marginMm?: number;
  /** Images on each A4 page. */
  perPage?: 1 | 2 | 4 | 6 | 9;
  /** 'auto' turns the page to suit each image (one per page only). */
  orientation?: 'auto' | 'portrait' | 'landscape';
  gapMm?: number;
  title?: string;
};

export const GRID: Record<1 | 2 | 4 | 6 | 9, { cols: number; rows: number }> = {
  1: { cols: 1, rows: 1 },
  2: { cols: 1, rows: 2 },
  4: { cols: 2, rows: 2 },
  6: { cols: 2, rows: 3 },
  9: { cols: 3, rows: 3 },
};

/** Where each image goes on its page, in points from the bottom-left. Shared by the PDF and the on-screen preview. */
export function imageLayout(images: { width: number; height: number }[], options: ImagesToPdfOptions = {}) {
  const per = options.perPage ?? 1;
  const margin = (options.marginMm ?? 10) * MM_TO_PT;
  const gap = (options.gapMm ?? 5) * MM_TO_PT;
  const pages: { width: number; height: number; boxes: { image: number; box: { x: number; y: number; w: number; h: number }; draw: { x: number; y: number; w: number; h: number } }[] }[] = [];
  for (let i = 0; i < images.length; i += per) {
    const group = images.slice(i, i + per);
    let landscape = options.orientation === 'landscape';
    if (options.orientation === 'auto' || options.orientation === undefined) landscape = per === 1 ? group[0].width > group[0].height * 1.05 : false;
    let { cols, rows } = GRID[per];
    if (landscape) [cols, rows] = [rows, cols];
    const width = landscape ? A4_PT.height : A4_PT.width;
    const height = landscape ? A4_PT.width : A4_PT.height;
    const cellW = (width - 2 * margin - gap * (cols - 1)) / cols;
    const cellH = (height - 2 * margin - gap * (rows - 1)) / rows;
    const boxes = group.map((img, k) => {
      const col = k % cols;
      const row = Math.floor(k / cols);
      const box = { x: margin + col * (cellW + gap), y: height - margin - (row + 1) * cellH - row * gap, w: cellW, h: cellH };
      const scale = options.fit === 'fill' ? Math.max(cellW / img.width, cellH / img.height) : Math.min(cellW / img.width, cellH / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      return { image: i + k, box, draw: { x: box.x + (cellW - w) / 2, y: box.y + (cellH - h) / 2, w, h } };
    });
    pages.push({ width, height, boxes });
  }
  return pages;
}

export async function imagesToPdf(images: PdfImage[], options: ImagesToPdfOptions = {}): Promise<Uint8Array> {
  if (!images.length) throw new PdfToolError('Add at least one image.', 'empty');
  const doc = await PDFDocument.create();
  if (options.title) doc.setTitle(options.title);
  const embedded = [];
  for (const image of images) embedded.push(image.format === 'png' ? await doc.embedPng(image.bytes) : await doc.embedJpg(image.bytes));
  for (const layout of imageLayout(images, options)) {
    const page = doc.addPage([layout.width, layout.height]);
    for (const { image, box, draw } of layout.boxes) {
      if (options.fit === 'fill') {
        page.pushOperators(pushGraphicsState(), rectangle(box.x, box.y, box.w, box.h), clip(), endPath());
        page.drawImage(embedded[image], { x: draw.x, y: draw.y, width: draw.w, height: draw.h });
        page.pushOperators(popGraphicsState());
      } else {
        page.drawImage(embedded[image], { x: draw.x, y: draw.y, width: draw.w, height: draw.h });
      }
    }
  }
  return save(doc);
}

/** Pages already rendered as JPEG (compress, flatten for redaction): one image per page at the page's own size. */
export async function rasterPagesToPdf(pages: { jpeg: Uint8Array; widthPt: number; heightPt: number }[], title?: string) {
  const doc = await PDFDocument.create();
  if (title) doc.setTitle(title);
  for (const p of pages) {
    const image = await doc.embedJpg(p.jpeg);
    doc.addPage([p.widthPt, p.heightPt]).drawImage(image, { x: 0, y: 0, width: p.widthPt, height: p.heightPt });
  }
  return save(doc);
}
