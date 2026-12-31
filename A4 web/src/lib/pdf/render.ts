import { freePrintFiles } from '~/lib/print-files';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import { type TextRaster } from '@/lib/convert/pdf-tools';
import { MODELS } from '~/lib/printer/protocol';

/**
 * Browser helpers for the PDF tools: pdf.js (Apache-2.0, already used by the site; loaded only here) to draw
 * pages, canvas for text the PDF fonts cannot write, and HTML → PDF through the same A4 layout as
 * "Print on Seznik". Everything stays in the browser.
 */

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

export function loadPdfjs() {
  pdfjsPromise ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  });
  return pdfjsPromise;
}

/** Opens a PDF for drawing. pdf.js takes ownership of the buffer it is given, so it gets a copy. */
export async function openPdfjs(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  return pdfjs.getDocument({ data: bytes.slice() }).promise;
}

/**
 * Draws page `index` (0-based) with its own rotation plus `rotate`, `scale` pixels per point.
 * Form fields and other annotations are drawn with their appearance, like a printed page.
 */
export async function renderPdfPage(pdf: PDFDocumentProxy, index: number, opts: { scale?: number; maxWidth?: number; rotate?: number; canvas?: HTMLCanvasElement } = {}) {
  const page = await pdf.getPage(index + 1);
  const rotation = (((page.rotate + (opts.rotate ?? 0)) % 360) + 360) % 360;
  const base = page.getViewport({ scale: 1, rotation });
  const scale = opts.maxWidth ? opts.maxWidth / base.width : (opts.scale ?? 1.5);
  const viewport = page.getViewport({ scale, rotation });
  const canvas = opts.canvas ?? document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: context, viewport, ...(document.hidden ? { intent: 'print' } : {}) }).promise;
  page.cleanup();
  return { canvas, widthPt: base.width, heightPt: base.height };
}

export function canvasBlob(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg' = 'image/jpeg', quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the page.'))), type, quality));
}

export async function canvasBytes(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg' = 'image/jpeg', quality = 0.88) {
  return new Uint8Array(await (await canvasBlob(canvas, type, quality)).arrayBuffer());
}

/** The redaction hook of flattenEdits: the page as a 200 dpi JPEG, so covered text is really gone. */
export async function rasterizeForRedaction(bytes: Uint8Array, index: number, rotate: number) {
  const pdf = await openPdfjs(bytes);
  try {
    const { canvas } = await renderPdfPage(pdf, index, { scale: 200 / 72, rotate });
    const jpeg = await canvasBytes(canvas, 'image/jpeg', 0.9);
    canvas.width = canvas.height = 0;
    return { jpeg };
  } finally {
    void pdf.loadingTask.destroy();
  }
}

const FONT = `"Noto Sans", "Noto Sans Devanagari", "Nirmala UI", "Mangal", "Segoe UI", system-ui, sans-serif`;

/** TextRaster for pdf-lib: words in any script, drawn by the browser at 4× and embedded as a PNG. */
export const canvasTextRaster: TextRaster = async (text, style) => {
  const k = 4;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = `${style.bold ? '700 ' : ''}${style.sizePt * k}px ${FONT}`;
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width) + 2;
  const height = Math.ceil(style.sizePt * k * 1.3);
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  ctx.font = font;
  ctx.fillStyle = style.color;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 1, Math.round(height * 0.78));
  const png = await canvasBytes(canvas, 'image/png');
  return { png, widthPt: width / k, heightPt: height / k };
};

/** Pictures in a converted PDF: 12 dots per mm (300 dpi, the finest Seznik print head), 8 (203 dpi) for long documents, to keep the file small enough to send. */
const sheetDotsPerMm = (pages: number) => (pages > 24 ? 8 : 12);
const PT_PER_MM = 72 / 25.4;

/** Whether a page picture has any ink at all (a page of only text needs no picture). */
function hasInk(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;
  // A band at a time keeps memory flat; any non-white dot means the page needs its picture.
  const band = 256;
  for (let y = 0; y < canvas.height; y += band) {
    const { data } = ctx.getImageData(0, y, canvas.width, Math.min(band, canvas.height - y));
    for (let i = 0; i < data.length; i += 4) if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) return true;
  }
  return false;
}

/**
 * A page of text and lines in greys only, packed at 4 bits a dot: a third of the size of the browser's colour PNG,
 * and sixteen greys are plenty for the soft edge of a letter. null for colour, photos, or a browser without
 * CompressionStream.
 */
async function greyPage(canvas: HTMLCanvasElement): Promise<Uint8Array | null> {
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof CompressionStream === 'undefined') return null;
  const { width, height } = canvas;
  const row = Math.ceil(width / 2);
  const packed = new Uint8Array(row * height);
  const band = 256;
  let middle = 0;
  for (let y0 = 0; y0 < height; y0 += band) {
    const rows = Math.min(band, height - y0);
    const { data } = ctx.getImageData(0, y0, width, rows);
    for (let y = 0, i = 0; y < rows; y += 1) {
      const at = (y0 + y) * row;
      for (let x = 0; x < width; x += 1, i += 4) {
        const g = data[i + 1];
        if (Math.abs(data[i] - g) > 6 || Math.abs(data[i + 2] - g) > 6) return null;
        const v = Math.round(g / 17);
        if (v > 1 && v < 14) middle += 1;
        packed[at + (x >> 1)] |= x & 1 ? v : v << 4;
      }
    }
  }
  // Many in-between greys: a photo, which needs all of its shades.
  if (middle > width * height * 0.06) return null;
  const stream = new Blob([packed]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * The image data of an 8-bit, non-interlaced RGB or grey PNG (what the browser writes for an opaque canvas).
 * Its compressed rows can go into a PDF unchanged (Flate with PNG predictors), skipping pdf-lib's slow
 * decode and re-compress. null for any other PNG.
 */
export function pngParts(png: Uint8Array): { width: number; height: number; colors: 1 | 3; data: Uint8Array } | null {
  const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.length < 33 || SIG.some((b, i) => png[i] !== b)) return null;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let width = 0;
  let height = 0;
  let colors: 1 | 3 | 0 = 0;
  const idat: Uint8Array[] = [];
  for (let at = 8; at + 8 <= png.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(png[at + 4], png[at + 5], png[at + 6], png[at + 7]);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      const depth = body[8];
      const colorType = body[9];
      const interlace = body[12];
      if (depth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 0)) return null;
      colors = colorType === 2 ? 3 : 1;
    } else if (type === 'PLTE' || type === 'tRNS') {
      return null;
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    at += 12 + length;
  }
  if (!width || !height || !colors || !idat.length) return null;
  const data = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  let off = 0;
  for (const d of idat) {
    data.set(d, off);
    off += d.length;
  }
  return { width, height, colors, data };
}

/**
 * HTML → a PDF file, laid out exactly like Print on Seznik (same page breaks, sideways pages for documents
 * that ask for them, wide content scaled to fit). The words are real PDF text (selectable, searchable, sharp
 * at any zoom) set in the standard PDF fonts where the document uses them; words in other fonts keep their own
 * look in the picture, with invisible text over them. What cannot be written at all
 * (Hindi and other scripts), lines, shading and pictures are a 300 dpi picture behind the text, left out
 * where a page has none.
 */
export async function htmlToPdfBytes(html: string, onPage?: (done: number, total: number) => void, title?: string) {
  const [{ htmlPages }, lib] = await Promise.all([import('~/lib/printer/render'), import('pdf-lib')]);
  const { PDFDocument, StandardFonts, pushGraphicsState, popGraphicsState, beginText, endText, setFontAndSize, setTextMatrix, setFillingRgbColor, setTextRenderingMode, TextRenderingMode, showText, concatTransformationMatrix, drawObject } = lib;
  const doc = await PDFDocument.create();
  doc.setProducer('Seznik A4');
  doc.setCreator('Seznik A4');
  if (title) doc.setTitle(title);
  const FONTS = {
    sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
    serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
    mono: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
  } as const;
  const fonts = new Map<string, Awaited<ReturnType<typeof doc.embedFont>>>();
  const font = async (family: keyof typeof FONTS, bold: boolean, italic: boolean) => {
    const key = `${family}${bold ? 'b' : ''}${italic ? 'i' : ''}`;
    let f = fonts.get(key);
    if (!f) fonts.set(key, (f = await doc.embedFont(FONTS[family][(bold ? 1 : 0) + (italic ? 2 : 0)])));
    return f;
  };
  // Every standard font writes the same characters (WinAnsi): what Helvetica can encode, they all can.
  const probe = await font('sans', false, false);
  const writable = (text: string) => {
    try {
      probe.encodeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const pages = await htmlPages(html, MODELS.A80, { vector: writable });
  try {
    const widthPt = pages.paper.width * PT_PER_MM;
    const heightPt = pages.paper.height * PT_PER_MM;
    for (let i = 0; i < pages.count; i += 1) {
      const page = doc.addPage([widthPt, heightPt]);
      const canvas = await pages.renderSheet(i, sheetDotsPerMm(pages.count));
      if (hasInk(canvas)) {
        // Lines and flat shading are smaller as PNG; a page with photos is tried as JPEG too, keeping the smaller.
        const grey = await greyPage(canvas);
        if (grey) {
          const ref = doc.context.register(doc.context.stream(grey, { Type: 'XObject', Subtype: 'Image', Width: canvas.width, Height: canvas.height, ColorSpace: 'DeviceGray', BitsPerComponent: 4, Filter: 'FlateDecode' }));
          const name = page.node.newXObject('Im', ref);
          page.pushOperators(pushGraphicsState(), concatTransformationMatrix(widthPt, 0, 0, heightPt, 0, 0), drawObject(name), popGraphicsState());
        }
        const png = grey ? new Uint8Array() : await canvasBytes(canvas, 'image/png');
        const jpeg = png.length > 160_000 ? await canvasBytes(canvas, 'image/jpeg', 0.92) : null;
        const parts = !jpeg || png.length <= jpeg.length * 1.5 ? pngParts(png) : null;
        if (grey) {
          // Already on the page.
        } else if (parts) {
          const ref = doc.context.register(
            doc.context.stream(parts.data, {
              Type: 'XObject',
              Subtype: 'Image',
              Width: parts.width,
              Height: parts.height,
              ColorSpace: parts.colors === 3 ? 'DeviceRGB' : 'DeviceGray',
              BitsPerComponent: 8,
              Filter: 'FlateDecode',
              DecodeParms: { Predictor: 15, Colors: parts.colors, BitsPerComponent: 8, Columns: parts.width },
            })
          );
          const name = page.node.newXObject('Im', ref);
          page.pushOperators(pushGraphicsState(), concatTransformationMatrix(widthPt, 0, 0, heightPt, 0, 0), drawObject(name), popGraphicsState());
        } else {
          const image = jpeg && png.length > jpeg.length * 1.5 ? await doc.embedJpg(jpeg) : await doc.embedPng(png);
          page.drawImage(image, { x: 0, y: 0, width: widthPt, height: heightPt });
        }
      }
      canvas.width = canvas.height = 0;
      const runs = pages.textRuns(i);
      if (runs.length) {
        const ops = [pushGraphicsState(), beginText()];
        const names = new Map<string, string>();
        for (const [r, run] of runs.entries()) {
          const f = await font(run.family, run.bold, run.italic);
          let name = names.get(f.name);
          if (!name) {
            name = page.node.newFontDictionary(f.name, f.ref).asString().replace(/^\//, '');
            names.set(f.name, name);
          }
          const size = run.size * PT_PER_MM;
          const natural = f.widthOfTextAtSize(run.text, size);
          const k = natural > 0 ? Math.min(3, Math.max(0.3, (run.width * PT_PER_MM) / natural)) : 1;
          // A real space between the words of a line, so copied and searched text keeps its words apart.
          const next = runs[r + 1];
          const spaced = !!next && Math.abs(next.baseline - run.baseline) < run.size * 0.2 && next.x - (run.x + run.width) > run.size * 0.08;
          ops.push(
            setTextRenderingMode(run.unseen ? TextRenderingMode.Invisible : TextRenderingMode.Fill),
            setFillingRgbColor(run.color[0] / 255, run.color[1] / 255, run.color[2] / 255),
            setFontAndSize(name, size),
            setTextMatrix(k, 0, 0, 1, run.x * PT_PER_MM, heightPt - run.baseline * PT_PER_MM),
            showText(f.encodeText(spaced ? `${run.text} ` : run.text))
          );
        }
        ops.push(endText(), popGraphicsState());
        page.pushOperators(...ops);
      }
      onPage?.(i + 1, pages.count);
    }
    return { bytes: await doc.save({ useObjectStreams: true }), pageCount: pages.count };
  } finally {
    pages.dispose();
  }
}

/** Every page of a PDF as images in an A4 HTML document, for Print on Seznik, the print dialog and Send to phone. */
export async function pdfToPrintHtml(bytes: Uint8Array, title = 'Document', onPage?: (done: number, total: number) => void) {
  const pdf = await openPdfjs(bytes);
  try {
    const parts: string[] = [];
    for (let i = 0; i < pdf.numPages; i += 1) {
      const { canvas, widthPt, heightPt } = await renderPdfPage(pdf, i, { scale: 200 / 72 });
      const landscape = widthPt > heightPt;
      const url = URL.createObjectURL(await canvasBlob(canvas, 'image/jpeg', 0.9));
      canvas.width = canvas.height = 0;
      parts.push(`<div class="pg" data-a4-sheet><img src="${url}" alt=""${landscape ? ' class="land"' : ''} /></div>`);
      onPage?.(i + 1, pdf.numPages);
    }
    const esc = title.replace(/[<&>"]/g, '');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc}</title><style>
      @page { size: A4; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; }
      .pg { width: 210mm; height: 297mm; overflow: hidden; break-after: page; position: relative; display: flex; align-items: center; justify-content: center; }
      .pg:last-child { break-after: auto; }
      .pg img { width: 210mm; height: 297mm; object-fit: contain; display: block; }
      /* Landscape pages are turned a quarter so they print as big as the sheet allows. */
      .pg img.land { position: absolute; left: 0; top: 0; width: 297mm; height: 210mm; transform-origin: top left; transform: translate(210mm, 0) rotate(90deg); }
    </style></head><body>${parts.join('')}</body></html>`;
  } finally {
    void pdf.loadingTask.destroy();
  }
}

/** Frees the page images of pdfToPrintHtml. */
export function revokePrintHtml(html: string) {
  freePrintFiles(html);
}

export function downloadBytes(bytes: Uint8Array | Blob, fileName: string, type = 'application/pdf') {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function sizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export async function fileBytes(file: Blob) {
  return new Uint8Array(await file.arrayBuffer());
}
