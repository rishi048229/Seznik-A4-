import { escapeHtml } from '@/lib/documents/html';

import { docHtml, sanitizeHtml, type DocOptions } from './doc-html';

/**
 * File → A4 HTML converters shared by the phone app and the website. The libraries are loaded only
 * when a converter runs (a separate chunk on the website):
 *   Markdown: marked (MIT), GitHub-flavoured (tables, task lists, strikethrough).
 *   Word .docx: mammoth (BSD-2-Clause), which keeps the document's structure (headings, lists, tables,
 *     bold/italic, links, images) but not its exact layout: page size, columns, text boxes, headers and
 *     footers, fonts and spacing are approximated by our A4 stylesheet.
 *   CSV / Excel: SheetJS Community Edition (Apache-2.0), from the official CDN build.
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

export async function docxToHtml(bytes: Uint8Array, options: DocOptions = {}): Promise<{ html: string; messages: string[] }> {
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
  const messages = (result.messages ?? [])
    .filter((m: { type: string }) => m.type === 'warning')
    .map((m: { message: string }) => m.message)
    .slice(0, 5);
  const css = `.title { border: 0; text-align: center; } .subtitle { text-align: center; color: #444; font-size: 1.1em; }`;
  return { html: docHtml(sanitizeHtml(result.value || '<p>(This document has no text.)</p>'), options, css), messages };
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

export type SheetBook = { names: string[]; read: (name: string) => string[][] };

/** Reads a CSV (text) or an Excel/ODS workbook (bytes). */
export async function readSheetBook(input: { bytes?: Uint8Array; text?: string }): Promise<SheetBook> {
  const XLSX = await import('xlsx');
  const book =
    input.text !== undefined
      ? XLSX.read(input.text.replace(/^\uFEFF/, ''), { type: 'string', raw: true, dense: true })
      : XLSX.read(input.bytes!, { type: 'array', cellDates: true, dense: true });
  return {
    names: book.SheetNames,
    read(name) {
      const sheet = book.Sheets[name];
      if (!sheet) return [];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, blankrows: false, defval: '' });
      return rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : String(cell))));
    },
  };
}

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

export function sheetsToHtml(book: SheetBook, options: SheetOptions = {}) {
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
  return { html: docHtml(body.replace(/<h2><\/h2>/g, ''), layout, css), rows: all.length, sheets: names };
}
