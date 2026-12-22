import type { PDFDocumentProxy } from 'pdfjs-dist';

import { A4_MM } from '@/lib/documents/html';
import { rasterPagesToPdf, type TextRaster } from '@/lib/convert/pdf-tools';
import { MODELS, type PrinterModel } from '~/lib/printer/protocol';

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
  await page.render({ canvas, canvasContext: context, viewport }).promise;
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

/** A model that is really "A4 at 12 dots per mm" (305 dpi): sharp enough for a downloaded PDF. */
const HI_RES: PrinterModel = { ...MODELS.A80, dotsPerMm: 12, pageWidthDots: A4_MM.width * 12 };

/**
 * HTML → a PDF file, laid out exactly like Print on Seznik (same page breaks). The pages are images
 * (305 dpi), so the text is not selectable; "Save with sharp text" (the print dialog) gives a text PDF.
 */
export async function htmlToPdfBytes(html: string, onPage?: (done: number, total: number) => void, title?: string) {
  const { htmlPages } = await import('~/lib/printer/render');
  const pages = await htmlPages(html, HI_RES);
  try {
    const out: { jpeg: Uint8Array; widthPt: number; heightPt: number }[] = [];
    for (let i = 0; i < pages.count; i += 1) {
      const canvas = await pages.render(i);
      out.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', 0.9), widthPt: (A4_MM.width * 72) / 25.4, heightPt: (A4_MM.height * 72) / 25.4 });
      canvas.width = canvas.height = 0;
      onPage?.(i + 1, pages.count);
    }
    return { bytes: await rasterPagesToPdf(out, title), pageCount: out.length };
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
      parts.push(`<div class="pg"><img src="${url}" alt=""${landscape ? ' class="land"' : ''} /></div>`);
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
  for (const m of html.matchAll(/src="(blob:[^"]+)"/g)) URL.revokeObjectURL(m[1]);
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
