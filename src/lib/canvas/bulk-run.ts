import * as Print from 'expo-print';
import { File } from 'expo-file-system';
import { degrees, PDFDocument } from 'pdf-lib';

import { printableBox } from '@/lib/documents/html';
import { loadPdf, savePdf } from '@/lib/convert/pdf-tools';
import { readBytes, safeName, writeFile } from '@/lib/convert/phone-files';
import { drawMark, markFor } from '@/lib/print-pdf';

import { batchDoc, checkRow, sheetCount, type FillPlan, type RowIssue, type SheetPlan } from './bulk-fill';
import { collectAssets, type ExportProblem } from './export';
import { designHtml, imageUris } from './html';
import { layoutOnSheet } from './sheet-layout';


/**
 * The phone side of "Fill from a list": a few pages at a time go through the phone's own HTML → PDF printing, and
 * are added to one PDF. Hundreds of pages in one go would run the phone out of memory.
 */

/** A4 in points, as the rest of the app makes its PDFs. */
const A4 = { width: 595, height: 842 };
const BATCH = 20;
/** A batch longer than this (drawings repeated on every page) is made in halves. */
const MAX_CHARS = 3_000_000;

/** Lets the screen draw and take taps. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** `stopped` is set by the Cancel button. */
export type Stop = { stopped: boolean };

/** Looks at every row, a few at a time; null when it was stopped. */
export async function checkRows(plan: FillPlan, stop: Stop): Promise<RowIssue[] | null> {
  const out: RowIssue[] = [];
  let last = Date.now();
  for (let i = 0; i < plan.table.rows.length; i += 1) {
    if (Date.now() - last > 20) {
      await breathe();
      last = Date.now();
    }
    if (stop.stopped) return null;
    const issue = checkRow(plan, i);
    if (issue) out.push(issue);
  }
  return out;
}

export type BulkPdf = { uri: string; pages: number; photos: boolean };

/**
 * Makes one PDF file of the chosen rows; null when it was stopped. `upright` turns sideways pages the right way up
 * for reading and sending; a print keeps them as they lie on the paper.
 */
export async function makeBulkPdf(job: { plan: FillPlan; sheets: SheetPlan; rows: number[]; stop: Stop; upright: boolean; onProgress: (done: number, total: number) => void }): Promise<BulkPdf | null> {
  const { plan, sheets, rows, stop, upright, onProgress } = job;
  const total = sheetCount(sheets, rows.length, plan.doc.pages.length);
  const problems: ExportProblem[] = [];
  // Every font and photo once, for all the batches.
  const assets = await collectAssets(plan.doc, problems);
  if (problems.length) throw new Error('A photo in this design cannot be read any more. Replace it and try again.');
  const out = await PDFDocument.create();
  let mark: ReturnType<typeof markFor> = null;
  let size = BATCH;
  for (let from = 0; from < total; ) {
    await breathe();
    if (stop.stopped) return null;
    let to = Math.min(total, from + size);
    let html = '';
    for (;;) {
      const { doc, options } = batchDoc(plan, sheets, rows, from, to);
      html = designHtml(doc, assets, options);
      if (html.length <= MAX_CHARS || to - from === 1) break;
      to = from + Math.ceil((to - from) / 2);
      size = to - from;
    }
    mark = markFor(html);
    const { uri } = await Print.printToFileAsync({ html, width: A4.width, height: A4.height });
    if (stop.stopped) {
      drop(uri);
      return null;
    }
    const part = await loadPdf(await readBytes(uri));
    drop(uri);
    const expected = to - from;
    if (part.getPageCount() < expected) throw new Error('The phone left out a page. Try again with fewer rows.');
    const pages = await out.copyPages(
      part,
      Array.from({ length: expected }, (_, i) => i)
    );
    pages.forEach((page) => out.addPage(page));
    from = to;
    onProgress(from, total);
  }
  if (mark) drawMark(out, mark);
  const { options } = sheets;
  const turned = sheets.perSheet === 1 && layoutOnSheet(plan.doc.w, plan.doc.h, { box: printableBox(sheets.margin), mode: options.mode, gap: options.cutMarks ? 5 : 3, copies: options.copies }).turned;
  if (upright && turned) out.getPages().forEach((page) => page.setRotation(degrees(270)));
  out.setTitle(plan.doc.name || 'Design');
  await breathe();
  const bytes = await savePdf(out);
  if (stop.stopped) return null;
  return { uri: writeFile(bytes, safeName(`${plan.doc.name || 'Design'} ${rows.length} pages`)), pages: total, photos: imageUris(plan.doc).length > 0 };
}

function drop(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // The phone clears its cache itself.
  }
}
