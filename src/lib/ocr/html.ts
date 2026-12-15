import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';

import { docHasHindi, normalizeRows } from './doc';
import type { DocBlock, DocField, OcrDoc } from './types';

/*
 * Print HTML for an OCR document, in the same conventions as src/lib/printables:
 * one self-contained page, @page A4, black on white, nothing wider than the printable area.
 *   reflow  clean document; long text flows onto more pages
 *   layout  each source page becomes one A4 page with blocks where they were (scaled to fit)
 */

export type OcrPrintMode = 'reflow' | 'layout';

export type OcrPrintOptions = {
  mode?: OcrPrintMode;
  /** Body text size in points (clean mode). In layout mode it scales the measured sizes (11 = as on the page). */
  fontSize?: number;
  /** 'noto' loads Noto Sans Devanagari from Google Fonts; 'system' uses fonts already on the device. Default: noto when the text has Hindi. */
  hindiFont?: 'noto' | 'system';
  /** Page margin in mm (default 12). */
  margin?: number;
  /** Print the document title at the top (clean mode). */
  showTitle?: boolean;
};

const A4_W = 210;
const A4_H = 297;
const PT_PER_MM = 72 / 25.4;
const DEVA_STACK = `"Noto Sans Devanagari", "Nirmala UI", Mangal, "Kohinoor Devanagari", "Devanagari Sangam MN"`;
const NOTO_LINK =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" />';

const e = (value: string) => escapeHtml(value);
/** Escaped text with its line breaks kept. */
const multiline = (value: string) => e(value).replace(/\n/g, '<br/>');

function langAttr(block: DocBlock) {
  return block.lang === 'hi' || block.lang === 'mixed' ? ' lang="hi"' : '';
}

function tableHtml(rows: string[][], header: boolean) {
  const grid = normalizeRows(rows);
  if (grid.length === 0) return '';
  const columns = grid[0].length;
  // Many columns: smaller text so cells stay readable within the page width.
  const size = columns >= 9 ? 0.72 : columns >= 7 ? 0.8 : columns >= 5 ? 0.9 : 1;
  const head = header ? `<thead><tr>${grid[0].map((cell) => `<th>${multiline(cell)}</th>`).join('')}</tr></thead>` : '';
  const body = (header ? grid.slice(1) : grid).map((row) => `<tr>${row.map((cell) => `<td>${multiline(cell)}</td>`).join('')}</tr>`).join('');
  return `<table class="grid" style="font-size:${size}em">${head}<tbody>${body}</tbody></table>`;
}

function fieldsHtml(fields: DocField[]) {
  const rows = fields
    .map((field) => `<tr${langAttr(field)}><th>${e(field.label)}</th><td>${multiline(field.value) || '&nbsp;'}</td></tr>`)
    .join('');
  return `<table class="kv"><colgroup><col style="width:32%"/><col/></colgroup><tbody>${rows}</tbody></table>`;
}

function blockHtml(block: DocBlock) {
  const lang = langAttr(block);
  switch (block.kind) {
    case 'heading':
      return `<h${block.level}${lang}>${multiline(block.text)}</h${block.level}>`;
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      return `<${tag}${lang}>${block.items.map((item) => `<li>${multiline(item)}</li>`).join('')}</${tag}>`;
    }
    case 'table':
      return `<div${lang}>${tableHtml(block.rows, block.header)}</div>`;
    case 'field':
      return fieldsHtml([block]);
    default:
      return block.text.trim() ? `<p${lang}>${multiline(block.text)}</p>` : '';
  }
}

/** Blocks in order, with neighbouring fields gathered into one label/value table. */
function flowHtml(blocks: DocBlock[]) {
  const out: string[] = [];
  let fields: DocField[] = [];
  const flush = () => {
    if (fields.length) out.push(fieldsHtml(fields));
    fields = [];
  };
  for (const block of blocks) {
    if (block.kind === 'field') {
      fields.push(block);
      continue;
    }
    flush();
    out.push(blockHtml(block));
  }
  flush();
  return out.join('\n');
}

function baseCss(margin: number, fontSize: number) {
  return `
  @page { size: A4; margin: ${margin}mm; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body { padding: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, ${DEVA_STACK}, sans-serif; font-size: ${fontSize}pt; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc { width: 100%; max-width: ${A4_W - margin * 2}mm; margin: 0 auto; overflow-wrap: anywhere; }
  .doc * { box-sizing: border-box; max-width: 100%; }
  :lang(hi) { font-family: ${DEVA_STACK}, system-ui, sans-serif; line-height: 1.6; }
  .doc-title { font-size: 1.9em; margin: 0 0 4mm; line-height: 1.2; }
  h1, h2, h3 { margin: 0.6em 0 0.35em; line-height: 1.25; color: #000; break-after: avoid; page-break-after: avoid; }
  h1 { font-size: 1.75em; } h2 { font-size: 1.4em; } h3 { font-size: 1.15em; }
  .doc > :first-child { margin-top: 0; }
  p { margin: 0 0 0.75em; orphans: 3; widows: 3; }
  ul, ol { margin: 0 0 0.75em; padding-left: 1.5em; }
  li { margin: 0 0 0.2em; break-inside: avoid; page-break-inside: avoid; }
  table { border-collapse: collapse; width: 100%; table-layout: fixed; margin: 0 0 0.9em; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  table.grid td, table.grid th { border: 0.6pt solid #222; padding: 1.1mm 1.5mm; vertical-align: top; text-align: left; overflow-wrap: anywhere; word-break: break-word; }
  table.grid th { font-weight: 700; border-bottom-width: 1.4pt; }
  table.kv th, table.kv td { border: 0; border-bottom: 0.5pt dotted #777; padding: 1mm 1.5mm 1mm 0; vertical-align: top; text-align: left; overflow-wrap: anywhere; }
  table.kv th { font-weight: 600; }
  `;
}

function reflowBody(doc: OcrDoc, showTitle: boolean) {
  const title = showTitle && doc.title.trim() ? `<h1 class="doc-title">${e(doc.title)}</h1>` : '';
  return `<main class="doc">${title}${flowHtml(doc.blocks)}</main>`;
}

function layoutBody(doc: OcrDoc, margin: number, scaleText: number) {
  const areaW = A4_W - margin * 2;
  const areaH = A4_H - margin * 2;
  const placed = new Set<string>();
  const pages = doc.pages.map((page, index) => {
    if (!page.width || !page.height) return '';
    const scale = Math.min(areaW / page.width, areaH / page.height); // mm per source pixel
    const blocks = doc.blocks.filter((block) => block.src?.page === index);
    const inner = blocks
      .map((block) => {
        const src = block.src!;
        placed.add(block.id);
        const left = src.bbox.x * scale;
        const top = src.bbox.y * scale;
        // A little extra width for text that grew while editing, but never past the page edge.
        const width = Math.max(4, Math.min(areaW - left, src.bbox.w * scale * 1.04 + 1));
        const lineMm = (src.lineH ?? src.bbox.h) * scale;
        const size = Math.max(5, Math.min(48, lineMm * 0.72 * PT_PER_MM * scaleText));
        const content = block.kind === 'table' ? tableHtml(block.rows, block.header) : block.kind === 'field' ? `<p><b>${e(block.label)}:</b> ${multiline(block.value)}</p>` : blockHtml(block);
        return `<div class="lb"${langAttr(block)} style="left:${left.toFixed(2)}mm;top:${top.toFixed(2)}mm;width:${width.toFixed(2)}mm;font-size:${size.toFixed(1)}pt">${content}</div>`;
      })
      .join('');
    return `<section class="lp" style="width:${areaW}mm;height:${(areaH - 0.5).toFixed(2)}mm">${inner}</section>`;
  });
  const rest = doc.blocks.filter((block) => !placed.has(block.id));
  const extra = rest.length ? `<main class="doc lp-rest">${flowHtml(rest)}</main>` : '';
  return pages.join('') + extra;
}

const LAYOUT_CSS = `
  .lp { position: relative; overflow: hidden; margin: 0 auto; break-after: page; page-break-after: always; }
  .lp:last-child { break-after: auto; page-break-after: auto; }
  .lb { position: absolute; line-height: 1.18; overflow-wrap: anywhere; }
  .lb h1, .lb h2, .lb h3 { font-size: 1em; margin: 0; }
  .lb p, .lb ul, .lb ol, .lb table { margin: 0; }
  .lb ul, .lb ol { padding-left: 1.2em; }
  .lb table.grid td, .lb table.grid th { padding: 0.3mm 0.8mm; }
  .lp-rest { margin-top: 0; }
`;

/** A4 print document for an OCR doc (see OcrPrintOptions). */
export function ocrDocHtml(doc: OcrDoc, options: OcrPrintOptions = {}) {
  const margin = Math.max(5, Math.min(25, options.margin ?? 12));
  const fontSize = Math.max(7, Math.min(24, options.fontSize ?? 11));
  const hindi = docHasHindi(doc);
  const font = (options.hindiFont ?? (hindi ? 'noto' : 'system')) === 'noto' && hindi ? NOTO_LINK : '';
  const layout = options.mode === 'layout' && doc.pages.some((page) => page.width > 0 && page.height > 0);
  const empty = doc.blocks.length === 0 ? '<main class="doc"><p style="color:#666">No text yet.</p></main>' : '';
  const body = empty || (layout ? layoutBody(doc, margin, fontSize / 11) : reflowBody(doc, options.showTitle ?? false));
  return wrapPrintHtml(`${font}${body}`, baseCss(margin, fontSize) + (layout ? LAYOUT_CSS : ''));
}
