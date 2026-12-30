import type { PDFDocumentProxy } from 'pdfjs-dist';

import type { LayerWord } from '@/lib/convert/pdf-pages';
import { readingSpot, type DocxPicture } from '@/lib/convert/docx-write';
import { analyzeLayout, detectLang, fromTesseract, linesFromTesseract, listMarker, union, type BBox, type OcrBlock, type OcrLine, type OcrPage } from '@/lib/ocr';
import type { OcrLangCode, OcrProgress } from '~/lib/ocr/tesseract';

import { findGrids, readShapes, type Grid, type PageShapes } from './page-shapes';
import { canvasBytes, openPdfjs, renderPdfPage } from './render';

/**
 * Words out of a PDF in the browser, for PDF to Word / text, Compare and OCR: pdf.js reads the text a PDF
 * already has; pages that are only pictures (scans) are read by Tesseract.js (the same engine as /extract),
 * loaded only when such a page turns up. Both feed the shared layout engine (src/lib/ocr), which finds
 * headings, paragraphs, lists and tables. Tables drawn with lines are taken from the lines themselves
 * (page-shapes.ts), and pictures can be cut out for the Word file.
 */

type TextItem = { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean };

const OCR_DPI = 200;

type Piece = { text: string; x: number; y: number; w: number; h: number };
type PageText = { pieces: Piece[]; width: number; height: number; chars: number; shapes: PageShapes };

/** Bullets set in Symbol and Wingdings have no letters of their own. */
const SYMBOL_BULLETS = /^[\uf0b7\uf0a7\uf0d8\uf0a8\uf076\uf0fc\uf06e\uf071\uf02d\u00b7]$/;

/** The words of one page with their places in top-left pixel space (scale 1 = points), and what else it draws. */
async function readPage(pdf: PDFDocumentProxy, index: number): Promise<PageText> {
  const pdfjs = await import('pdfjs-dist');
  const page = await pdf.getPage(index + 1);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const shapes = await readShapes(page).catch((): PageShapes => ({ across: [], down: [], dots: [], pictures: [], fonts: [] }));
  const pieces: Piece[] = [];
  for (const raw of content.items as TextItem[]) {
    if (!('str' in raw) || !raw.str) continue;
    const t = pdfjs.Util.transform(viewport.transform, raw.transform) as number[];
    const h = Math.hypot(t[2], t[3]) || raw.height || 10;
    // Vowel signs and other marks take no room of their own.
    const letters = raw.str.replace(/\p{M}/gu, '').length;
    const w = Math.max(raw.width * (Math.hypot(t[0], t[1]) / Math.max(1e-6, Math.hypot(raw.transform[0], raw.transform[1]))), letters * h * 0.2);
    // pdf.js fills a wide gap (table cells, columns) with one stretched space, which would join the cells into one line.
    if (!raw.str.trim() && w > h * 1.2) continue;
    const text = SYMBOL_BULLETS.test(raw.str.trim()) ? '•' : raw.str;
    // Words turned on their side (a margin note) keep a box of their own.
    const turned = Math.abs(t[1]) > Math.abs(t[0]);
    pieces.push(turned ? { text, x: t[4] - (t[1] < 0 ? h * 0.85 : h * 0.15), y: t[1] < 0 ? t[5] - w : t[5], w: h, h } : { text, x: t[4], y: t[5] - h * 0.85, w, h });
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
  // Bullets drawn as dots, not typed: put one in front of the words beside it.
  for (const dot of shapes.dots) {
    const beside = pieces.filter((p) => p.text.trim() && p.x > dot.x && p.x - dot.x - dot.w < p.h * 2.5 && Math.abs(p.y + p.h / 2 - dot.y - dot.h / 2) < p.h * 0.5).sort((a, b) => a.x - b.x)[0];
    if (beside && !pieces.some((p) => p.text.trim() && p.x < dot.x && p.x + p.w > dot.x - beside.h * 2 && Math.abs(p.y - beside.y) < beside.h * 0.5)) pieces.push({ text: '• ', x: dot.x, y: beside.y, w: Math.max(1, beside.x - dot.x - 0.5), h: beside.h });
  }
  page.cleanup();
  return { pieces, width: viewport.width, height: viewport.height, chars: pieces.reduce((n, p) => n + p.text.trim().length, 0), shapes };
}

/** Vowel signs drawn before their letter (ि, ে, ே…). PDFs often store them as drawn; Unicode wants them behind. */
const SIGN_FIRST = /(^|[^\p{L}\u093c\u09bc\u0a3c\u0abc\u0b3c])([\u093f\u09bf\u09c7\u09c8\u0a3f\u0abf\u0b47\u0bc6-\u0bc8\u0d46-\u0d48])((?:\p{Lo}[\u093c\u09bc]?[\u094d\u09cd\u0acd])*\p{Lo}[\u093c\u09bc]?)/gu;
const clean = (text: string) =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/g, '')
    .replace(SIGN_FIRST, '$1$3$2')
    .replace(/(\p{L})\s+(?=\p{M})/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** Pieces → lines, left to right. A wide gap splits a row (columns, table cells) unless `whole`. */
function toLines(pieces: Piece[], whole = false): OcrLine[] {
  const sorted = [...pieces].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: Piece[][] = [];
  for (const p of sorted) {
    const row = rows.find((r) => Math.abs(r[0].y + r[0].h / 2 - (p.y + p.h / 2)) < Math.min(r[0].h, p.h) * 0.5);
    if (row) row.push(p);
    else rows.push([p]);
  }
  const lines: OcrLine[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let cur: Piece[] = [];
    const textOf = () => {
      let text = '';
      for (const [i, p] of cur.entries()) {
        if (i) {
          const prev = cur[i - 1];
          const gap = p.x - (prev.x + prev.w);
          if (gap > prev.h * 0.15 && !text.endsWith(' ') && !p.text.startsWith(' ')) text += ' ';
        }
        text += p.text;
      }
      return clean(text);
    };
    const flush = () => {
      const text = cur.length ? textOf() : '';
      if (text) {
        const bbox = union(cur.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })));
        const words = text.split(' ');
        const unit = bbox.w / Math.max(1, text.length);
        let at = bbox.x;
        lines.push({
          text,
          bbox,
          confidence: 1,
          size: Math.max(...cur.map((p) => p.h)),
          words: words.map((word) => {
            const box = { x: at, y: bbox.y, w: word.length * unit, h: bbox.h };
            at += (word.length + 1) * unit;
            return { text: word, bbox: box, confidence: 1 };
          }),
        });
      }
      cur = [];
    };
    for (const p of row) {
      const prev = cur[cur.length - 1];
      if (prev && !whole) {
        const gap = p.x - (prev.x + prev.w);
        const size = Math.max(prev.h, p.h);
        // "1." and its words may be a tab apart.
        if (gap > size * 1.6 && (gap > size * 5 || !/^(?:\(?[0-9a-zA-Z]{1,3}[.)]|[•·▪●○■►➢✓*–-])$/.test(textOf()))) flush();
      }
      cur.push(p);
    }
    flush();
  }
  return lines;
}

const NUMBER = /^[\s₹$%.,:/()+\-–\d]*\d[\s₹$%.,:/()+\-–\d]*(?:rs\.?|\/-)?$/i;

/** The words inside a ruled table, cell by cell. Null when it is an empty frame. */
function gridBlock(grid: Grid, pieces: Piece[], id: string, fromOcr: boolean): OcrBlock | null {
  const { xs, ys, home } = grid;
  const cells = new Map<string, Piece[]>();
  for (const p of pieces) {
    const x = p.x + Math.min(p.w, p.h) / 2;
    const y = p.y + p.h / 2;
    const c = xs.findIndex((edge, i) => i + 1 < xs.length && x >= edge && x < xs[i + 1]);
    const r = ys.findIndex((edge, i) => i + 1 < ys.length && y >= edge && y < ys[i + 1]);
    if (c < 0 || r < 0) continue;
    const key = home[r][c].join();
    cells.set(key, [...(cells.get(key) ?? []), p]);
  }
  let rows = home.map((_, r) => xs.slice(1).map((__, c) => {
    const inside = cells.get(`${r},${c}`);
    if (!inside) return '';
    const lines = toLines(inside, true)
      // OCR takes the lines around a cell for letters.
      .map((l) => (fromOcr ? { ...l, text: l.text.replace(/^[|[\]\s]+|[|[\]\s]+$/g, '') } : l))
      .filter((l) => l.text);
    if (!lines.length) return '';
    const right = Math.max(...lines.map((l) => l.bbox.x + l.bbox.w));
    // A line that stops well short of the others ended on purpose (an address); the rest just wrapped.
    return lines.reduce((text, l, i) => (i ? `${text}${lines[i - 1].bbox.x + lines[i - 1].bbox.w < right - (xs[c + 1] - xs[c]) * 0.3 ? '\n' : ' '}${l.text}` : l.text), '');
  }));
  let boxes = rows.map((row, r) => row.map((text, c): BBox | null => (text ? { x: xs[c], y: ys[r], w: xs[c + 1] - xs[c], h: ys[r + 1] - ys[r] } : null)));
  const used = xs.slice(1).map((_, c) => rows.some((row) => row[c]));
  rows = rows.map((row) => row.filter((_, c) => used[c]));
  boxes = boxes.map((row) => row.filter((_, c) => used[c]));
  if ((rows[0]?.length ?? 0) < 2 || rows.flat().filter(Boolean).length < 3) return null;
  const [first, ...rest] = rows;
  const header = rest.length > 0 && first.filter(Boolean).length >= Math.ceil(first.length * 0.6) && !first.some((cell) => NUMBER.test(cell) || cell.length > 40);
  const text = rows.map((row) => row.join('\t')).join('\n');
  return { id, kind: 'table', bbox: grid.box, lines: toLines(pieces), text, lang: detectLang(text), confidence: 1, column: 0, table: { rows, boxes, header } };
}

const inside = (p: BBox, box: BBox) => p.x + p.w / 2 > box.x && p.x + p.w / 2 < box.x + box.w && p.y + p.h / 2 > box.y && p.y + p.h / 2 < box.y + box.h;

/** One page laid out: ruled tables from their lines, everything else by the shared layout engine. */
function layOut(page: PageText, index: number, fromOcr = false): OcrPage {
  let rest = page.pieces;
  const tables: OcrBlock[] = [];
  for (const [i, grid] of findGrids(page.shapes).entries()) {
    const block = gridBlock(grid, rest.filter((p) => inside(p, grid.box)), `p${index}-t${i}`, fromOcr);
    if (!block) continue;
    tables.push(block);
    rest = rest.filter((p) => !inside(p, grid.box));
  }
  const out = analyzeLayout(toLines(rest), page.width, page.height, { engine: 'tesseract', pageIndex: index });
  const blocks = out.blocks.flatMap(keepNumbers);
  for (const table of tables.sort((a, b) => a.bbox.y - b.bbox.y)) blocks.splice(readingSpot(blocks.map((b) => b.bbox), table.bbox), 0, table);
  return { ...out, blocks, confidence: 1 };
}

/** Points numbered 1, 2, 3… stay a list; "4." after a break, "(b)" or "iv." keep the number they were given. */
function keepNumbers(block: OcrBlock): OcrBlock[] {
  if (block.kind !== 'list' || !block.ordered || !block.items || block.items.every((item, i) => item.marker === `${i + 1}.`)) return [block];
  return block.items.map((item, i) => {
    const line = block.lines.find((l) => listMarker(l.text)?.marker === item.marker && item.text.startsWith(listMarker(l.text)!.rest.slice(0, 12)));
    return { ...block, id: `${block.id}-${i}`, kind: 'paragraph', text: `${item.marker} ${item.text}`, items: undefined, bbox: line?.bbox ?? block.bbox, lines: line ? [line] : block.lines };
  });
}

/** Fonts from before Unicode: the file says "jke dqekj" where the page shows राम कुमार. */
const OLD_HINDI = /kruti|devlys|chanakya|shusha|susha|shree-?dev|aps-?dv|dv-?tt|walkman|bhaskar|shivaji|dvb-?tt|krishna|narad|agra ?thin/i;

/** Hindi whose letters the PDF does not give back whole (Word and many websites save it so): read it from the page instead. */
function brokenHindi(page: PageText) {
  if (page.shapes.fonts.some((name) => OLD_HINDI.test(name))) return true;
  const text = page.pieces.map((p) => p.text).join('');
  const letters = text.match(/[\u0904-\u0939]/g)?.length ?? 0;
  if (letters < 8 || /[\u0980-\u0d7f]{3}/.test(text)) return false;
  const bad = (text.match(/(?:^|[^\u0915-\u0939\u0958-\u095f\u093c])[\u093e-\u094d\u0901-\u0903]/g)?.length ?? 0) - (text.match(/[\u093e-\u094d][\u0901-\u0903]|[\u0904-\u0914][\u0901-\u0903]/g)?.length ?? 0) + (text.match(/[\u0000\ufffd\ue000-\uf8ff]/g)?.length ?? 0);
  return bad > Math.max(1, letters * 0.02);
}

/** A page that is a picture of paper, perhaps with a line typed on top ("Scanned with CamScanner", a page number). */
function isScan(page: PageText) {
  const area = page.width * page.height;
  const biggest = Math.max(0, ...page.shapes.pictures.map((b) => b.w * b.h));
  if (page.chars === 0) return true;
  return biggest > area * 0.5 && page.chars < 80;
}

export type TextPagesResult = { pages: OcrPage[]; ocrPages: number; pageCount: number; pictures: DocxPicture[] };

/** The photos and logos of a page, cut from its drawing so turned, masked and unusual ones come out as shown. */
async function pagePictures(pdf: PDFDocumentProxy, index: number, page: PageText): Promise<DocxPicture[]> {
  const boxes = page.shapes.pictures
    .map((b) => {
      const x = Math.max(0, b.x);
      const y = Math.max(0, b.y);
      return { x, y, w: Math.min(page.width, b.x + b.w) - x, h: Math.min(page.height, b.y + b.h) - y };
    })
    // Lines, dots, and backgrounds with the page's words on them are not pictures of their own.
    .filter((b) => b.w >= 18 && b.h >= 18 && b.w * b.h < page.width * page.height * 0.85 && page.pieces.filter((p) => p.text.trim() && inside(p, b)).length < 6)
    .slice(0, 40);
  if (!boxes.length) return [];
  const scale = 200 / 72;
  const { canvas } = await renderPdfPage(pdf, index, { scale });
  const out: DocxPicture[] = [];
  for (const b of boxes) {
    const cut = document.createElement('canvas');
    cut.width = Math.max(1, Math.round(b.w * scale));
    cut.height = Math.max(1, Math.round(b.h * scale));
    cut.getContext('2d')!.drawImage(canvas, -Math.round(b.x * scale), -Math.round(b.y * scale));
    out.push({ page: index, bbox: b, bytes: await canvasBytes(cut, 'image/jpeg', 0.9), type: 'image/jpeg' });
    cut.width = cut.height = 0;
  }
  canvas.width = canvas.height = 0;
  return out;
}

/** Whether anything is drawn on a page (a blank one needs no reading). */
function isBlank(canvas: HTMLCanvasElement) {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.length; i += 4) if (data[i] < 200 || data[i + 1] < 200 || data[i + 2] < 200) return false;
  return true;
}

/**
 * Every page as a laid-out OcrPage. `ocr`: 'auto' reads picture-only pages (and Hindi the file does not store as
 * proper text) with Tesseract, 'never' skips them. `pictures` also cuts out the pictures of pages with text.
 */
export async function pdfTextPages(bytes: Uint8Array, options: { ocr?: 'auto' | 'never'; langs?: OcrLangCode[]; pictures?: boolean; onProgress?: (label: string, done: number, total: number) => void } = {}): Promise<TextPagesResult> {
  const pdf = await openPdfjs(bytes);
  try {
    const pages: OcrPage[] = [];
    const pictures: DocxPicture[] = [];
    let ocrPages = 0;
    for (let i = 0; i < pdf.numPages; i += 1) {
      options.onProgress?.('Reading text…', i, pdf.numPages);
      const read = await readPage(pdf, i);
      const hindi = brokenHindi(read);
      const scan = isScan(read);
      if ((scan || hindi) && options.ocr !== 'never') {
        const { canvas } = await renderPdfPage(pdf, i, { scale: OCR_DPI / 72 });
        const W = canvas.width;
        const H = canvas.height;
        if (scan && isBlank(canvas)) {
          canvas.width = canvas.height = 0;
          pages.push(layOut(read, i));
          continue;
        }
        options.onProgress?.(hindi && !scan ? `Reading the Hindi on page ${i + 1}…` : `Reading scanned page ${i + 1}…`, i, pdf.numPages);
        const { readImage } = await import('~/lib/ocr/tesseract');
        const langs = options.langs ?? ['eng'];
        const result = await readImage(canvas, hindi && !langs.includes('hin') ? [...langs, 'hin'] : langs);
        canvas.width = canvas.height = 0;
        ocrPages += 1;
        if (scan) {
          const found = fromTesseract(result.page, { width: W, height: H }, i);
          pages.push({ ...found, blocks: found.blocks.flatMap(keepNumbers) });
        } else {
          const k = 72 / OCR_DPI;
          const pieces = linesFromTesseract(result.page).flatMap((line) => line.words.map((word) => ({ text: word.text, x: word.bbox.x * k, w: word.bbox.w * k, y: line.bbox.y * k, h: line.bbox.h * k })));
          pages.push(layOut({ ...read, pieces }, i, true));
          if (options.pictures) pictures.push(...(await pagePictures(pdf, i, read)));
        }
        continue;
      }
      pages.push(layOut(read, i));
      if (options.pictures) pictures.push(...(await pagePictures(pdf, i, read)));
    }
    options.onProgress?.('Done', pdf.numPages, pdf.numPages);
    return { pages, ocrPages, pageCount: pdf.numPages, pictures };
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
      // In reading order, so columns and table cells are compared as people read them.
      out.push(
        layOut(await readPage(pdf, i), i)
          .blocks.map((b) => b.text)
          .join('\n')
      );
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
        if (!isScan(await readPage(pdf, i))) {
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
        // One height for the whole line, so readers keep its words together; a slanting line keeps each word's own.
        const tallest = Math.max(...line.words.map((word) => word.bbox.h));
        for (const word of line.words) {
          const { y, h } = line.bbox.h < tallest * 1.35 ? line.bbox : word.bbox;
          list.push({ text: word.text, x: word.bbox.x / W, y: y / H, w: word.bbox.w / W, h: h / H });
        }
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
