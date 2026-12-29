import type { PDFDocumentProxy } from 'pdfjs-dist';

import type { LayerWord } from '@/lib/convert/pdf-pages';
import { analyzeLayout, fromTesseract, linesFromTesseract, type OcrLine, type OcrPage } from '@/lib/ocr';
import type { OcrLangCode, OcrProgress } from '~/lib/ocr/tesseract';

import { openPdfjs, renderPdfPage } from './render';

/**
 * Words out of a PDF in the browser, for PDF to Word / text, Compare and OCR: pdf.js reads the text a PDF
 * already has; pages that are only pictures (scans) are read by Tesseract.js (the same engine as /extract),
 * loaded only when such a page turns up. Both feed the shared layout engine (src/lib/ocr), which finds
 * headings, paragraphs, lists and tables.
 */

type TextItem = { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean };

const OCR_DPI = 200;

/** pdf.js text items of one page → lines in top-left pixel space (scale 1 = points). */
async function pageLines(pdf: PDFDocumentProxy, index: number): Promise<{ lines: OcrLine[]; width: number; height: number; chars: number }> {
  const pdfjs = await import('pdfjs-dist');
  const page = await pdf.getPage(index + 1);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  type Piece = { text: string; x: number; y: number; w: number; h: number };
  const pieces: Piece[] = [];
  for (const raw of content.items as TextItem[]) {
    if (!('str' in raw) || !raw.str) continue;
    const t = pdfjs.Util.transform(viewport.transform, raw.transform) as number[];
    const h = Math.hypot(t[2], t[3]) || raw.height || 10;
    const w = Math.max(raw.width * (Math.hypot(t[0], t[1]) / Math.max(1e-6, Math.hypot(raw.transform[0], raw.transform[1]))), raw.str.length * h * 0.3);
    // pdf.js fills a wide gap (table cells, columns) with one stretched space, which would join the cells into one line.
    if (!raw.str.trim() && w > h * 1.2) continue;
    pieces.push({ text: raw.str, x: t[4], y: t[5] - h * 0.85, w, h });
  }
  // What people typed into form fields is not part of the page's own text.
  for (const field of await page.getAnnotations().catch(() => [])) {
    if (field.subtype !== 'Widget' || !/^(Tx|Ch)$/.test(field.fieldType ?? '') || field.hidden || field.password) continue;
    const typed = (Array.isArray(field.fieldValue) ? field.fieldValue : [field.fieldValue]).filter((v: unknown) => typeof v === 'string').join(', ');
    const rows = typed.split(/\r\n?|\n/);
    if (!typed.trim()) continue;
    const [x1, y1] = viewport.convertToViewportPoint(field.rect[0], field.rect[1]) as number[];
    const [x2, y2] = viewport.convertToViewportPoint(field.rect[2], field.rect[3]) as number[];
    const h = Math.min(12, Math.abs(y2 - y1) / rows.length);
    const top = Math.min(y1, y2) + (rows.length > 1 ? 0 : (Math.abs(y2 - y1) - h) / 2);
    for (const [i, text] of rows.entries()) {
      if (text.trim()) pieces.push({ text, x: Math.min(x1, x2), y: top + i * h * 1.2, w: Math.min(Math.abs(x2 - x1), text.length * h * 0.5), h });
    }
  }
  page.cleanup();
  pieces.sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: Piece[][] = [];
  for (const p of pieces) {
    const row = rows.find((r) => Math.abs(r[0].y + r[0].h / 2 - (p.y + p.h / 2)) < Math.min(r[0].h, p.h) * 0.5);
    if (row) row.push(p);
    else rows.push([p]);
  }
  const lines: OcrLine[] = [];
  let chars = 0;
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    // A wide gap splits a row into separate lines (columns, table cells).
    let cur: Piece[] = [];
    const flush = () => {
      if (!cur.length) return;
      let text = '';
      for (const [i, p] of cur.entries()) {
        if (i) {
          const prev = cur[i - 1];
          const gap = p.x - (prev.x + prev.w);
          if (gap > prev.h * 0.15 && !text.endsWith(' ') && !p.text.startsWith(' ')) text += ' ';
        }
        text += p.text;
      }
      text = text.replace(/\s+/g, ' ').trim();
      if (!text) {
        cur = [];
        return;
      }
      chars += text.length;
      const x = Math.min(...cur.map((p) => p.x));
      const y = Math.min(...cur.map((p) => p.y));
      const right = Math.max(...cur.map((p) => p.x + p.w));
      const bottom = Math.max(...cur.map((p) => p.y + p.h));
      const size = Math.max(...cur.map((p) => p.h));
      const bbox = { x, y, w: right - x, h: bottom - y };
      const words = text.split(' ');
      const unit = bbox.w / Math.max(1, text.length);
      let at = x;
      lines.push({
        text,
        bbox,
        confidence: 1,
        size,
        words: words.map((word) => {
          const box = { x: at, y, w: word.length * unit, h: bbox.h };
          at += (word.length + 1) * unit;
          return { text: word, bbox: box, confidence: 1 };
        }),
      });
      cur = [];
    };
    for (const p of row) {
      const prev = cur[cur.length - 1];
      if (prev && p.x - (prev.x + prev.w) > Math.max(prev.h, p.h) * 2.2) flush();
      cur.push(p);
    }
    flush();
  }
  return { lines, width: viewport.width, height: viewport.height, chars };
}

export type TextPagesResult = { pages: OcrPage[]; ocrPages: number; pageCount: number };

/**
 * Every page as a laid-out OcrPage. `ocr`: 'auto' reads picture-only pages with Tesseract, 'never' skips them.
 */
export async function pdfTextPages(bytes: Uint8Array, options: { ocr?: 'auto' | 'never'; langs?: OcrLangCode[]; onProgress?: (label: string, done: number, total: number) => void } = {}): Promise<TextPagesResult> {
  const pdf = await openPdfjs(bytes);
  try {
    const pages: OcrPage[] = [];
    let ocrPages = 0;
    for (let i = 0; i < pdf.numPages; i += 1) {
      options.onProgress?.('Reading text…', i, pdf.numPages);
      const read = await pageLines(pdf, i);
      if (read.chars < 12 && options.ocr !== 'never') {
        const { readImage } = await import('~/lib/ocr/tesseract');
        const { canvas } = await renderPdfPage(pdf, i, { scale: OCR_DPI / 72 });
        options.onProgress?.(`Reading scanned page ${i + 1}…`, i, pdf.numPages);
        const result = await readImage(canvas, options.langs ?? ['eng']);
        pages.push(fromTesseract(result.page, { width: canvas.width, height: canvas.height }, i));
        canvas.width = canvas.height = 0;
        ocrPages += 1;
        continue;
      }
      pages.push(analyzeLayout(read.lines, read.width, read.height, { engine: 'tesseract', pageIndex: i }));
    }
    options.onProgress?.('Done', pdf.numPages, pdf.numPages);
    return { pages, ocrPages, pageCount: pdf.numPages };
  } finally {
    void pdf.loadingTask.destroy();
  }
}

/** Plain text of each page (no OCR), for Compare. */
export async function pdfPlainText(bytes: Uint8Array): Promise<string[]> {
  const pdf = await openPdfjs(bytes);
  try {
    const out: string[] = [];
    for (let i = 0; i < pdf.numPages; i += 1) {
      const read = await pageLines(pdf, i);
      out.push(read.lines.map((l) => l.text).join('\n'));
    }
    return out;
  } finally {
    void pdf.loadingTask.destroy();
  }
}

/**
 * OCR for a searchable PDF: the words of each page with boxes as fractions of the page. Pages that already
 * have text get null (left alone) unless `all`.
 */
export async function ocrPdfWords(bytes: Uint8Array, options: { langs: OcrLangCode[]; all?: boolean; onProgress?: (label: string, done: number, total: number, step?: OcrProgress) => void }): Promise<{ words: (LayerWord[] | null)[]; read: number; hadText: number }> {
  const pdf = await openPdfjs(bytes);
  const { readImage } = await import('~/lib/ocr/tesseract');
  try {
    const words: (LayerWord[] | null)[] = [];
    let read = 0;
    let hadText = 0;
    for (let i = 0; i < pdf.numPages; i += 1) {
      options.onProgress?.(`Page ${i + 1} of ${pdf.numPages}…`, i, pdf.numPages);
      if (!options.all) {
        const existing = await pageLines(pdf, i);
        if (existing.chars >= 12) {
          words.push(null);
          hadText += 1;
          continue;
        }
      }
      const { canvas } = await renderPdfPage(pdf, i, { scale: OCR_DPI / 72 });
      const result = await readImage(canvas, options.langs, (step) => options.onProgress?.(`Page ${i + 1} of ${pdf.numPages}: ${step.label}`, i, pdf.numPages, step));
      const W = canvas.width;
      const H = canvas.height;
      canvas.width = canvas.height = 0;
      const list: LayerWord[] = [];
      for (const line of linesFromTesseract(result.page)) {
        for (const word of line.words) list.push({ text: word.text, x: word.bbox.x / W, y: word.bbox.y / H, w: word.bbox.w / W, h: word.bbox.h / H });
      }
      words.push(list);
      read += 1;
    }
    options.onProgress?.('Done', pdf.numPages, pdf.numPages);
    return { words, read, hadText };
  } finally {
    void pdf.loadingTask.destroy();
  }
}
