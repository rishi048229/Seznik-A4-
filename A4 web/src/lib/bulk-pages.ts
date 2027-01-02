/**
 * Draws the pages of "Fill from a list" in the browser. The design without its changing words is laid out once by
 * the site's normal renderer; then each row only draws its own words and codes on a copy of it. That is what makes
 * 500 certificates take seconds, with one page in memory at a time.
 *
 * Words are laid out with the print page's own rules (.el.t in lib/canvas/html.ts): same fonts, line height and wrapping.
 */
import { pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject, setFillingRgbColor, rectangle, fill, type PDFDocument, type PDFEmbeddedPage, type PDFPage } from 'pdf-lib';

import { codeSvg, printInk } from '@/lib/canvas/code';
import { checkRow, filledEls, sheetAt, sheetCount, unfilledDoc, type FillPlan, type RowIssue, type SheetPlan } from '@/lib/canvas/bulk-fill';
import { fontDef, PT_MM } from '@/lib/canvas/fonts';
import { designHtml, imageUris } from '@/lib/canvas/html';
import { layoutOnSheet, type Cell } from '@/lib/canvas/sheet-layout';
import type { CodeEl, TextEl } from '@/lib/canvas/types';
import { printableBox } from '@/lib/documents/html';

import { collectAssets } from '~/lib/canvas-export';
import { withMark } from '~/lib/page-mark';
import { canvasBlob, htmlToPdfBytes } from '~/lib/pdf/render';
import { MODELS } from '~/lib/printer/protocol';

export type BulkProgress = (done: number, total: number) => void;
export type BulkJob = { plan: FillPlan; sheets: SheetPlan; rows: number[]; signal: AbortSignal; onProgress: BulkProgress };

/** Thrown when the user stops the work. */
export class BulkStopped extends Error {}

/* ------------------------------------------------------------------ words */

/** Layout units per mm: letters are measured large, so rounding cannot change where a line breaks. */
const K = 12;

let ruler: CanvasRenderingContext2D | null = null;
function measuring() {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) throw new Error('This browser cannot draw the pages.');
  return ruler;
}

const px = (el: TextEl) => el.size * PT_MM * K;

function setFont(ctx: CanvasRenderingContext2D, el: TextEl) {
  ctx.font = `${el.italic ? 'italic ' : ''}${el.bold ? 700 : 400} ${px(el)}px ${fontDef(el.font).css}`;
  ctx.letterSpacing = `${el.letterSpacing * px(el)}px`;
  ctx.fontKerning = 'normal';
  ctx.textRendering = 'geometricPrecision';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

/** The lines of a text in its box: breaks after spaces and hyphens, and inside a word only when it is wider than the box. */
function linesOf(ctx: CanvasRenderingContext2D, el: TextEl): string[] {
  const width = Math.max(1, el.w) * K + 0.5;
  const fits = (text: string) => ctx.measureText(text.trimEnd()).width <= width;
  const out: string[] = [];
  for (const paragraph of el.text.split('\n')) {
    if (fits(paragraph)) {
      out.push(paragraph);
      continue;
    }
    let line = '';
    for (const piece of paragraph.match(/\s+|[^\s-]+-*\s*|-+\s*/g) ?? []) {
      if (fits(line + piece)) {
        line += piece;
        continue;
      }
      if (line) out.push(line);
      line = piece;
      while (!fits(line)) {
        // Whole letters, so a Hindi letter keeps its signs.
        const letters = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line)].map((s) => s.segment);
        let n = letters.length - 1;
        while (n > 1 && !fits(letters.slice(0, n).join(''))) n -= 1;
        if (n < 1) break;
        out.push(letters.slice(0, n).join(''));
        line = letters.slice(n).join('');
      }
    }
    out.push(line);
  }
  return out;
}

/** Height in mm of a text at its width, for planFill. */
export function measureBulk(el: TextEl): number {
  const ctx = measuring();
  setFont(ctx, el);
  return linesOf(ctx, el).length * el.lineHeight * el.size * PT_MM;
}

/** Draws a text with its box's top-left corner at 0,0, in K units per mm. */
function drawText(ctx: CanvasRenderingContext2D, el: TextEl, color: string) {
  setFont(ctx, el);
  const box = ctx.measureText('Ag');
  const line = el.lineHeight * px(el);
  const baseline = (line - box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 2 + box.fontBoundingBoxAscent;
  ctx.fillStyle = color;
  linesOf(ctx, el).forEach((text, i) => {
    const shown = text.trimEnd();
    const free = Math.max(0, Math.max(1, el.w) * K - ctx.measureText(shown).width);
    ctx.fillText(shown, el.align === 'center' ? free / 2 : el.align === 'right' ? free : 0, i * line + baseline);
  });
}

const SHADOW = '#8A8A8A';
const shadowOf = (el: TextEl) => el.size * 0.03 * PT_MM * K;

async function codePicture(el: CodeEl): Promise<HTMLImageElement | null> {
  const svg = codeSvg(el, { print: true, scale: 20 });
  if (!svg) return null;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  return image;
}

/* ------------------------------------------------------------------ keeping the page alive */

/** Lets the browser paint and take clicks. A message, not a timer: timers run once a second in a tab that is not in front. */
const breathe = () =>
  new Promise<void>((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(0);
  });

function pacer(signal: AbortSignal) {
  let last = performance.now();
  return async () => {
    if (signal.aborted) throw new BulkStopped();
    if (performance.now() - last < 24) return;
    await breathe();
    last = performance.now();
    if (signal.aborted) throw new BulkStopped();
  };
}

/* ------------------------------------------------------------------ the part that stays the same */

type Ground = {
  html: string;
  cells: Cell[];
  total: number;
  /** Which page of `html` lies under sheet `index`: the full sheet of that design page, or the last, part-filled one. */
  under: (index: number) => number;
  photos: boolean;
};

async function groundOf({ plan, sheets, rows }: BulkJob): Promise<Ground> {
  const doc = unfilledDoc(plan);
  const pages = doc.pages.length;
  const last = rows.length % sheets.perSheet;
  const list = doc.pages.map((_, page) => Array<number>(sheets.perSheet).fill(page));
  const whole = Math.floor(rows.length / sheets.perSheet);
  if (last) doc.pages.forEach((_, page) => list.push(Array<number>(last).fill(page)));
  const { options } = sheets;
  const html = withMark(designHtml(doc, await collectAssets(doc), { ...options, sheets: list }));
  const fonts = new Set<string>();
  for (const page of plan.targets) for (const { el } of page.values()) if (el.type === 'text') fonts.add(`${el.italic ? 'italic ' : ''}${el.bold ? 700 : 400} 20px ${fontDef(el.font).css}`);
  await Promise.all([...fonts].map((font) => document.fonts.load(font).catch(() => [])));
  return {
    html,
    cells: layoutOnSheet(doc.w, doc.h, { box: printableBox(sheets.margin), mode: options.mode, gap: options.cutMarks ? 5 : 3, copies: options.copies }).cells,
    total: sheetCount(sheets, rows.length, pages),
    under: (index) => (Math.floor(index / pages) < whole ? index % pages : pages + (index % pages)),
    photos: imageUris(doc).length > 0,
  };
}

/* ------------------------------------------------------------------ pictures for printing */

/** One page picture per sheet, as the print HTML the site's print buttons take. Free it with freePrintFiles. */
export async function bulkPrintHtml(job: BulkJob, dotsPerMm: number, title: string): Promise<string> {
  const ground = await groundOf(job);
  const { htmlPages } = await import('~/lib/printer/render');
  const pages = await htmlPages(ground.html, MODELS.A80, {});
  const urls: string[] = [];
  const pause = pacer(job.signal);
  try {
    const papers = new Map<number, HTMLCanvasElement>();
    let type: 'image/png' | 'image/jpeg' = 'image/png';
    const sheet = document.createElement('canvas');
    for (let i = 0; i < ground.total; i += 1) {
      await pause();
      const at = ground.under(i);
      let paper = papers.get(at);
      if (!paper) {
        paper = await pages.renderSheet(at, dotsPerMm);
        papers.set(at, paper);
        // Photos make very large PNGs, and there are hundreds of pages.
        if (ground.photos && (await canvasBlob(paper, 'image/png')).size > 700_000) type = 'image/jpeg';
      }
      if (i === 0) {
        sheet.width = paper.width;
        sheet.height = paper.height;
      }
      const ctx = sheet.getContext('2d')!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(paper, 0, 0);
      const { page, rows } = sheetAt(job.sheets, job.rows, job.plan.doc.pages.length, i);
      for (const [place, row] of rows.entries()) {
        const cell = ground.cells[place];
        for (const el of filledEls(job.plan, job.plan.table.rows[row], page).els) {
          const picture = el.type === 'code' ? await codePicture(el) : null;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.scale(dotsPerMm, dotsPerMm);
          ctx.translate(job.sheets.margin + cell.x + (cell.turned ? cell.w : 0), job.sheets.margin + cell.y);
          if (cell.turned) ctx.rotate(Math.PI / 2);
          ctx.scale(cell.scale, cell.scale);
          ctx.beginPath();
          ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
          ctx.rotate((el.rot * Math.PI) / 180);
          ctx.translate(-el.w / 2, -el.h / 2);
          ctx.globalAlpha = el.opacity;
          if (el.type === 'code') {
            if (picture) ctx.drawImage(picture, 0, 0, el.w, el.h);
            continue;
          }
          ctx.scale(1 / K, 1 / K);
          if (el.shadow) {
            const off = shadowOf(el);
            ctx.translate(off, off);
            drawText(ctx, el, SHADOW);
            ctx.translate(-off, -off);
          }
          drawText(ctx, el, el.color);
        }
      }
      urls.push(URL.createObjectURL(await canvasBlob(sheet, type, 0.9)));
      job.onProgress(i + 1, ground.total);
    }
    for (const paper of papers.values()) paper.width = paper.height = 0;
    sheet.width = sheet.height = 0;
  } catch (error) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  } finally {
    pages.dispose();
  }
  const name = title.replace(/[<&>"]/g, '');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${name}</title><style>
    @page { size: A4; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .pg { width: 210mm; height: 297mm; overflow: hidden; break-after: page; }
    .pg:last-child { break-after: auto; }
    .pg img { width: 210mm; height: 297mm; display: block; }
  </style></head><body>${urls.map((url) => `<div class="pg" data-a4-sheet><img src="${url}" alt="" /></div>`).join('')}</body></html>`;
}

/* ------------------------------------------------------------------ one PDF */

/** Words in the PDF: 500 dpi in plain black or colour, tiny once packed and sharp on any printer. */
const PDF_DOTS = 20;
const MM = 72 / 25.4;

function rgb(color: string, opacity: number): [number, number, number] {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1] ?? '000000';
  const value = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return value.map((v) => 1 - (1 - v) * opacity) as [number, number, number];
}

/** Places on the sheet, in mm from its top-left corner. */
type Spot = { x: number; y: number };
type Put = (x: number, y: number) => Spot;

function onSheet(el: TextEl | CodeEl, cell: Cell, margin: number): Put {
  const turn = (el.rot * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return (x, y) => {
    const dx = x - el.w / 2;
    const dy = y - el.h / 2;
    const px = (el.x + el.w / 2 + dx * cos - dy * sin) * cell.scale;
    const py = (el.y + el.h / 2 + dx * sin + dy * cos) * cell.scale;
    return cell.turned ? { x: margin + cell.x + cell.w - py, y: margin + cell.y + px } : { x: margin + cell.x + px, y: margin + cell.y + py };
  };
}

/** The drawn part of a canvas as a one-bit stencil for the PDF, painted in one colour. */
function stencil(doc: PDFDocument, ctx: CanvasRenderingContext2D, width: number, height: number, solid: (data: Uint8ClampedArray, i: number) => boolean) {
  const { data } = ctx.getImageData(0, 0, width, height);
  const stride = Math.ceil(width / 8);
  const bits = new Uint8Array(stride * height);
  for (let y = 0, i = 0; y < height; y += 1) for (let x = 0; x < width; x += 1, i += 4) if (solid(data, i)) bits[y * stride + (x >> 3)] |= 0x80 >> (x & 7);
  return doc.context.register(doc.context.flateStream(bits, { Type: 'XObject', Subtype: 'Image', ImageMask: true, Width: width, Height: height, BitsPerComponent: 1, Decode: [1, 0] }));
}

/** All the rows as one PDF. A sideways page is shown upright on screen and still prints on upright A4. */
export async function bulkPdf(job: BulkJob, title: string): Promise<Uint8Array> {
  const ground = await groundOf(job);
  const { PDFDocument, degrees } = await import('pdf-lib');
  const fixed = await PDFDocument.load((await htmlToPdfBytes(ground.html)).bytes);
  const pause = pacer(job.signal);
  await pause();
  const doc = await PDFDocument.create();
  doc.setProducer('Seznik A4');
  doc.setCreator('Seznik A4');
  doc.setTitle(title);
  const papers: PDFEmbeddedPage[] = await doc.embedPdf(fixed, fixed.getPageIndices());
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot draw the pages.');

  const place = (page: PDFPage, ref: ReturnType<typeof stencil>, color: [number, number, number], put: Put, x: number, y: number, w: number, h: number) => {
    const [a, right, under] = [put(x, y), put(x + w, y), put(x, y + h)];
    const H = page.getHeight();
    page.pushOperators(
      pushGraphicsState(),
      setFillingRgbColor(...color),
      concatTransformationMatrix((right.x - a.x) * MM, (a.y - right.y) * MM, (a.x - under.x) * MM, (under.y - a.y) * MM, under.x * MM, H - under.y * MM),
      drawObject(page.node.newXObject('W', ref)),
      popGraphicsState()
    );
  };

  for (let i = 0; i < ground.total; i += 1) {
    const page = doc.addPage([210 * MM, 297 * MM]);
    page.drawPage(papers[ground.under(i)], { x: 0, y: 0, width: 210 * MM, height: 297 * MM });
    const sheet = sheetAt(job.sheets, job.rows, job.plan.doc.pages.length, i);
    for (const [at, row] of sheet.rows.entries()) {
      const cell = ground.cells[at];
      for (const el of filledEls(job.plan, job.plan.table.rows[row], sheet.page).els) {
        await pause();
        const put = onSheet(el, cell, job.sheets.margin);
        if (el.type === 'code') {
          const picture = await codePicture(el);
          if (!picture) continue;
          canvas.width = Math.ceil(el.w * PDF_DOTS);
          canvas.height = Math.ceil(el.h * PDF_DOTS);
          ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
          const [a, b, c] = [put(0, 0), put(el.w, 0), put(0, el.h)];
          const H = page.getHeight();
          // The white box of the code, over whatever lies under it.
          page.pushOperators(
            pushGraphicsState(),
            setFillingRgbColor(1, 1, 1),
            concatTransformationMatrix((b.x - a.x) * MM, (a.y - b.y) * MM, (a.x - c.x) * MM, (c.y - a.y) * MM, c.x * MM, H - c.y * MM),
            rectangle(0, 0, 1, 1),
            fill(),
            popGraphicsState()
          );
          place(page, stencil(doc, ctx, canvas.width, canvas.height, (d, k) => d[k] + d[k + 1] + d[k + 2] < 384), rgb(printInk(el.color), 1), put, 0, 0, el.w, el.h);
          continue;
        }
        // A little room around the box: accents, tails and slanted letters reach past it.
        const pad = el.size * PT_MM * 0.4;
        const w = el.w + pad * 2;
        // A paragraph may run past its box.
        const h = Math.max(el.h, measureBulk(el)) + pad * 2;
        canvas.width = Math.ceil(w * PDF_DOTS * cell.scale);
        canvas.height = Math.ceil(h * PDF_DOTS * cell.scale);
        ctx.setTransform(canvas.width / w / K, 0, 0, canvas.height / h / K, (pad * canvas.width) / w, (pad * canvas.height) / h);
        drawText(ctx, el, '#000000');
        const ref = stencil(doc, ctx, canvas.width, canvas.height, (d, k) => d[k + 3] > 127);
        if (el.shadow) {
          const off = shadowOf(el) / K;
          place(page, ref, rgb(SHADOW, el.opacity), put, off - pad, off - pad, w, h);
        }
        place(page, ref, rgb(el.color, el.opacity), put, -pad, -pad, w, h);
      }
    }
    if (job.sheets.perSheet === 1 && ground.cells[0]?.turned) page.setRotation(degrees(270));
    job.onProgress(i + 1, ground.total);
  }
  canvas.width = canvas.height = 0;
  return doc.save({ useObjectStreams: true, objectsPerTick: 60 });
}

/* ------------------------------------------------------------------ checking */

/** Looks at every row, a few at a time; null when it was stopped. */
export async function checkRows(plan: FillPlan, signal: AbortSignal): Promise<RowIssue[] | null> {
  const out: RowIssue[] = [];
  const pause = pacer(signal);
  try {
    for (let i = 0; i < plan.table.rows.length; i += 1) {
      await pause();
      const issue = checkRow(plan, i);
      if (issue) out.push(issue);
    }
    return out;
  } catch (error) {
    if (error instanceof BulkStopped) return null;
    throw error;
  }
}
