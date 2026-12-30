import { escapeHtml } from '@/lib/documents/html';

import { docHtml, sanitizeHtml, type DocOptions } from './doc-html';
import { richSheetsToHtml, sheetsLandscape } from './xlsx-html';
import type { LibBook } from './xlsx-library';
import type { RichBook } from './xlsx-model';

/**
 * File → A4 HTML converters shared by the phone app and the website. The libraries are loaded only
 * when a converter runs (a separate chunk on the website):
 *   Markdown: marked (MIT), GitHub-flavoured (tables, task lists, strikethrough).
 *   Word .docx: our own layout engine (docx.ts), which keeps the document's layout and its pictures where
 *     they are. mammoth (BSD-2-Clause) stays as a fallback that reads only the structure.
 *   Excel .xlsx: our own reader (xlsx.ts), which keeps formatting, sizes and pictures.
 *   CSV / .xls / .ods: SheetJS Community Edition (Apache-2.0), from the official CDN build; also number formats.
 * All pure JavaScript: they run in Hermes as well as in browsers (no DOM).
 */

export type ConvertedDoc = { html: string; title: string; notes: string[] };

/* ------------------------------------------------------------------ Markdown */

export async function markdownToHtml(markdown: string, options: DocOptions = {}): Promise<string> {
  const { Marked } = await import('marked');
  const marked = new Marked({ gfm: true, breaks: false, async: false });
  const body = marked.parse(markdown.replace(/^\uFEFF/, '')) as string;
  return docHtml(sanitizeHtml(body), options);
}

/* ------------------------------------------------------------------ Word */

/**
 * Word → A4 pages that look like the document. Options left out (margin, fontPt, font) follow the file.
 * A file our engine cannot lay out still converts, with a simpler look.
 */
export async function docxToHtml(bytes: Uint8Array, options: DocOptions = {}): Promise<{ html: string; messages: string[]; landscape: boolean }> {
  const { docxPages } = await import('./docx');
  try {
    const { html, notes, landscape } = await docxPages(bytes, options);
    return { html, messages: notes, landscape };
  } catch (error) {
    const simple = await simpleDocx(bytes, options).catch(() => null);
    if (!simple) throw error;
    return { html: simple, messages: ['This file has an unusual layout, so it was converted in a simpler form. Check the pictures before printing.'], landscape: false };
  }
}

async function simpleDocx(bytes: Uint8Array, options: DocOptions): Promise<string> {
  const mod = await import('mammoth');
  // CommonJS module: the functions sit on `default` in bundlers that wrap it, on the module itself elsewhere.
  const mammoth = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      // Common Word styles that mammoth does not map by default.
      styleMap: ["p[style-name='Title'] => h1.title:fresh", "p[style-name='Subtitle'] => p.subtitle:fresh", "p[style-name='Quote'] => blockquote:fresh"],
    }
  );
  const css = `.title { border: 0; text-align: center; } .subtitle { text-align: center; color: #444; font-size: 1.1em; }`;
  return docHtml(sanitizeHtml(result.value || '<p>(This document has no text.)</p>'), options, css);
}

/** Old binary .doc files cannot be read in the browser or on the phone. */
export function isLegacyDoc(name: string) {
  return /\.doc$/i.test(name);
}

/* ------------------------------------------------------------------ Spreadsheets */

export type SheetOptions = DocOptions & {
  /** Which sheets (names); all when empty. */
  sheets?: string[];
  /** Treat the first row as the header (bold, repeated on every page). */
  header?: boolean;
  gridlines?: boolean;
};

export type SheetBook = {
  names: string[];
  read: (name: string) => string[][];
  /** The sheets with their look; a book without it converts as plain tables. */
  rich?: RichBook;
};

/**
 * Reads a CSV (text) or an Excel/ODS workbook (bytes). .xlsx files are read with their formatting and pictures
 * (xlsx.ts); the other kinds through the spreadsheet library, which gives values, sizes and merged cells.
 */
export async function readSheetBook(input: { bytes?: Uint8Array; text?: string }): Promise<SheetBook> {
  const [XLSX, { libraryBook }] = await Promise.all([import('xlsx'), import('./xlsx-library')]);
  const { bytes, text } = input;
  let rich: RichBook | null = null;
  let failed = false;
  const zipped = text === undefined && bytes![0] === 0x50 && bytes![1] === 0x4b;
  if (zipped) {
    const { readXlsx } = await import('./xlsx');
    rich = await readXlsx(bytes!, XLSX.SSF).catch(() => {
      failed = true;
      return null;
    });
  }
  if (!rich) {
    const book =
      text !== undefined ? XLSX.read(text.replace(/^\uFEFF/, ''), { type: 'string', raw: true, dense: true }) : XLSX.read(bytes!, { type: 'array', cellStyles: true, cellNF: true, dense: true });
    rich = libraryBook(book as LibBook, XLSX.SSF, text !== undefined ? 'csv' : zipped ? 'ods' : 'xls');
    if (failed) rich.notes.push('This file has an unusual layout, so it was converted in a simpler form, without its pictures and colours.');
    else if (text === undefined) rich.notes.push('Only .xlsx files keep their fonts, borders and pictures. For those, open this file in Excel, save it as .xlsx and convert that.');
  }
  const sheets = rich.sheets;
  return {
    names: sheets.map((s) => s.name),
    rich,
    read(name) {
      const sheet = sheets.find((s) => s.name === name);
      if (!sheet?.used) return [];
      const width = sheet.used.c2 + 1;
      return sheet.rows.filter((row) => row?.some((cell) => cell?.text)).map((row) => Array.from({ length: width }, (_, c) => (row![c] ? `${row![c].left ?? ''}${row![c].text}`.trim() : '')));
    },
  };
}

/** Whether the chosen sheets print sideways when nobody chooses: the file's own setting, or because they are wide. */
export function sheetBookLandscape(book: SheetBook, options: SheetOptions = {}): boolean {
  if (!book.rich) return suggestSheetLayout(book.names.flatMap((n) => book.read(n))).landscape;
  return sheetsLandscape(chosenSheets(book.rich, options), options);
}

const chosenSheets = (rich: RichBook, options: SheetOptions) => (options.sheets?.length ? rich.sheets.filter((s) => options.sheets!.includes(s.name)) : rich.sheets);

/** Columns that hold numbers are right-aligned, like a spreadsheet. */
function numericColumns(rows: string[][], skipFirst: boolean) {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const numeric: boolean[] = [];
  for (let c = 0; c < width; c += 1) {
    let numbers = 0;
    let filled = 0;
    for (const row of skipFirst ? rows.slice(1) : rows) {
      const v = (row[c] ?? '').trim();
      if (!v) continue;
      filled += 1;
      if (/^[-+(]?[₹$€£]?\s?[\d,]+(\.\d+)?%?\)?$/.test(v)) numbers += 1;
    }
    numeric.push(filled > 0 && numbers / filled >= 0.8);
  }
  return numeric;
}

export function sheetTableHtml(name: string, rows: string[][], options: SheetOptions = {}) {
  const width = Math.max(0, ...rows.map((r) => r.length));
  if (!rows.length || !width) return `<h2>${escapeHtml(name)}</h2><p>(Empty sheet)</p>`;
  const header = options.header !== false;
  const numeric = numericColumns(rows, header);
  const cell = (tag: 'td' | 'th', value: string, c: number) => `<${tag}${numeric[c] && tag === 'td' ? ' class="num"' : ''}>${escapeHtml(value)}</${tag}>`;
  const pad = (row: string[]) => Array.from({ length: width }, (_, c) => row[c] ?? '');
  const head = header ? `<thead><tr>${pad(rows[0]).map((v, c) => cell('th', v, c)).join('')}</tr></thead>` : '';
  const body = (header ? rows.slice(1) : rows).map((row) => `<tr>${pad(row).map((v, c) => cell('td', v, c)).join('')}</tr>`).join('');
  return `<section class="sheet-block"><h2>${escapeHtml(name)}</h2><table class="grid${options.gridlines === false ? ' nogrid' : ''}">${head}<tbody>${body}</tbody></table></section>`;
}

/** Many columns: smaller text and landscape, so a wide sheet still fits across the page. */
export function suggestSheetLayout(rows: string[][]) {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const longest = Math.max(0, ...rows.slice(0, 200).flatMap((r) => r.map((v) => v.length)));
  const landscape = width > 7 || (width > 5 && longest > 24);
  const fontPt = width > 14 ? 7 : width > 10 ? 8 : width > 6 ? 9 : 10;
  return { landscape, fontPt };
}

export function sheetsToHtml(book: SheetBook, options: SheetOptions = {}): { html: string; rows: number; sheets: string[]; notes: string[]; landscape: boolean } {
  if (book.rich) {
    const chosen = chosenSheets(book.rich, options);
    const out = richSheetsToHtml(chosen, options);
    return { ...out, sheets: chosen.map((s) => s.name), notes: [...book.rich.notes, ...out.notes] };
  }
  const names = options.sheets?.length ? book.names.filter((n) => options.sheets!.includes(n)) : book.names;
  const tables = names.map((name) => ({ name, rows: book.read(name) }));
  const all = tables.flatMap((t) => t.rows);
  const auto = suggestSheetLayout(all);
  const layout = { ...options, landscape: options.landscape ?? auto.landscape, fontPt: options.fontPt ?? auto.fontPt, margin: options.margin ?? 'narrow' };
  const css = `
    .sheet-block + .sheet-block { break-before: page; }
    .sheet-block h2 { font-size: 1.15em; border: 0; margin: 0 0 0.5em; }
    table.grid { font-size: 1em; }
    table.grid td, table.grid th { padding: 0.25em 0.4em; overflow-wrap: break-word; word-break: normal; }
    table.grid td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    table.nogrid td, table.nogrid th { border: 0; border-bottom: 1px solid #ccc; }
    table.grid tbody tr:nth-child(even) td { background: #f7f7f7; }
  `;
  const body = tables.map((t) => sheetTableHtml(tables.length > 1 || t.name !== 'Sheet1' ? t.name : '', t.rows, options)).join('');
  return { html: docHtml(body.replace(/<h2><\/h2>/g, ''), layout, css), rows: all.length, sheets: names, notes: [], landscape: layout.landscape };
}
