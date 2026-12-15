import { detectLang, median } from './geometry';
import { listMarker } from './layout';
import type { DocBlock, DocBlockKind, DocTable, OcrDoc, OcrPage } from './types';

/* The editable document: build it from read pages, edit it with these pure helpers, export it. */

export function toEditableDoc(pages: OcrPage[], title = 'Extracted text'): OcrDoc {
  const blocks: DocBlock[] = [];
  for (const page of pages) {
    for (const block of page.blocks) {
      const lineH = median(block.lines.map((line) => line.bbox.h), block.bbox.h);
      const base = { id: block.id, src: { page: page.index, bbox: block.bbox, lineH }, lang: block.lang, confidence: block.confidence };
      switch (block.kind) {
        case 'heading':
          blocks.push({ ...base, kind: 'heading', text: block.text, level: block.level ?? 2 });
          break;
        case 'list':
          blocks.push({ ...base, kind: 'list', ordered: block.ordered ?? false, items: (block.items ?? []).map((item) => item.text) });
          break;
        case 'table':
          blocks.push({ ...base, kind: 'table', rows: block.table?.rows.map((row) => [...row]) ?? [], header: block.table?.header ?? false });
          break;
        case 'field':
          blocks.push({ ...base, kind: 'field', label: block.label ?? '', value: block.value ?? '' });
          break;
        default:
          blocks.push({ ...base, kind: 'paragraph', text: block.text });
      }
    }
  }
  const sizes: { width: number; height: number }[] = [];
  for (const page of pages) sizes[page.index] = { width: page.width, height: page.height };
  return { version: 1, title, pages: Array.from(sizes, (size) => size ?? { width: 0, height: 0 }), blocks };
}

/** Adds pages read later (keeps the edits already made). */
export function appendPages(doc: OcrDoc, pages: OcrPage[]): OcrDoc {
  const offset = doc.pages.length;
  const shifted = pages.map((page, index) => ({
    ...page,
    index: offset + index,
    blocks: page.blocks.map((block) => ({ ...block, id: `${block.id}-${offset + index}-${Date.now().toString(36)}` })),
  }));
  const extra = toEditableDoc(shifted, doc.title);
  return { ...doc, pages: [...doc.pages, ...extra.pages.slice(offset)], blocks: [...doc.blocks, ...extra.blocks] };
}

/**
 * Swaps one page's blocks for a fresh read of that page (after re-cropping, say), keeping
 * every other block and edit. New blocks go where the page's first old block was.
 */
export function replacePage(doc: OcrDoc, page: OcrPage): OcrDoc {
  const fresh = toEditableDoc([page], doc.title).blocks.map((block) => ({ ...block, id: `${block.id}-${Date.now().toString(36)}` }));
  const first = doc.blocks.findIndex((block) => block.src?.page === page.index);
  const kept = doc.blocks.filter((block) => block.src?.page !== page.index);
  const at = first < 0 ? kept.length : doc.blocks.slice(0, first).filter((block) => block.src?.page !== page.index).length;
  const pages = [...doc.pages];
  pages[page.index] = { width: page.width, height: page.height };
  return { ...doc, pages: Array.from(pages, (size) => size ?? { width: 0, height: 0 }), blocks: [...kept.slice(0, at), ...fresh, ...kept.slice(at)] };
}

let counter = 0;
export function newId() {
  counter += 1;
  return `n${Date.now().toString(36)}${counter}`;
}

export function newBlock(kind: DocBlockKind): DocBlock {
  const id = newId();
  switch (kind) {
    case 'heading':
      return { id, kind, text: 'Heading', level: 2 };
    case 'list':
      return { id, kind, ordered: false, items: [''] };
    case 'table':
      return { id, kind, header: true, rows: [['Column 1', 'Column 2'], ['', '']] };
    case 'field':
      return { id, kind, label: 'Label', value: '' };
    default:
      return { id, kind: 'paragraph', text: '' };
  }
}

export function updateBlock(doc: OcrDoc, id: string, patch: Partial<DocBlock>): OcrDoc {
  return { ...doc, blocks: doc.blocks.map((block) => (block.id === id ? ({ ...block, ...patch } as DocBlock) : block)) };
}

export function removeBlock(doc: OcrDoc, id: string): OcrDoc {
  return { ...doc, blocks: doc.blocks.filter((block) => block.id !== id) };
}

export function insertBlock(doc: OcrDoc, block: DocBlock, afterId?: string): OcrDoc {
  const index = afterId ? doc.blocks.findIndex((item) => item.id === afterId) : -1;
  const blocks = [...doc.blocks];
  blocks.splice(index < 0 ? blocks.length : index + 1, 0, block);
  return { ...doc, blocks };
}

export function moveBlock(doc: OcrDoc, id: string, by: number): OcrDoc {
  const index = doc.blocks.findIndex((block) => block.id === id);
  if (index < 0) return doc;
  const blocks = [...doc.blocks];
  const [block] = blocks.splice(index, 1);
  blocks.splice(Math.max(0, Math.min(blocks.length, index + by)), 0, block);
  return { ...doc, blocks };
}

/** Turns a block into another kind, keeping its text. */
export function convertBlock(block: DocBlock, kind: DocBlockKind): DocBlock {
  if (block.kind === kind) return block;
  const text = blockPlainText(block);
  const base = { id: block.id, src: block.src, lang: block.lang, confidence: block.confidence };
  switch (kind) {
    case 'heading':
      return { ...base, kind, text: text.replace(/\s*\n\s*/g, ' '), level: 2 };
    case 'list':
      return { ...base, kind, ordered: false, items: text.split('\n').map((line) => listMarker(line)?.rest ?? line.trim()).filter(Boolean) };
    case 'table':
      return { ...base, kind, header: false, rows: rowsFromText(text) };
    case 'field': {
      const [label, ...rest] = text.split(/[:：]/);
      return { ...base, kind, label: rest.length ? label.trim() : 'Label', value: rest.length ? rest.join(':').trim() : text.trim() };
    }
    default:
      return { ...base, kind: 'paragraph', text };
  }
}

function rowsFromText(text: string) {
  const lines = text.split('\n').filter((line) => line.trim());
  const rows = lines.map((line) => (line.includes('\t') ? line.split('\t') : line.split(/\s{2,}/)).map((cell) => cell.trim()));
  return normalizeRows(rows.length ? rows : [['']]);
}

/* ---------- Table editing ---------- */

/** Pads rows so every row has the same number of cells. */
export function normalizeRows(rows: string[][]) {
  const width = Math.max(1, ...rows.map((row) => row.length));
  return rows.map((row) => [...row, ...Array.from({ length: width - row.length }, () => '')]);
}

export function setCell(rows: string[][], row: number, column: number, value: string) {
  return rows.map((cells, r) => (r === row ? cells.map((cell, c) => (c === column ? value : cell)) : cells));
}

export function addRow(rows: string[][], at = rows.length) {
  const width = rows[0]?.length ?? 1;
  const next = [...rows];
  next.splice(at, 0, Array.from({ length: width }, () => ''));
  return next;
}

export function removeRow(rows: string[][], at: number) {
  return rows.length <= 1 ? rows : rows.filter((_, index) => index !== at);
}

export function addColumn(rows: string[][], at = rows[0]?.length ?? 0) {
  return rows.map((row) => {
    const next = [...row];
    next.splice(at, 0, '');
    return next;
  });
}

export function removeColumn(rows: string[][], at: number) {
  if ((rows[0]?.length ?? 0) <= 1) return rows;
  return rows.map((row) => row.filter((_, index) => index !== at));
}

/* ---------- Exports ---------- */

export function blockPlainText(block: DocBlock): string {
  switch (block.kind) {
    case 'list':
      return block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : '•'} ${item}`).join('\n');
    case 'table':
      return block.rows.map((row) => row.join('\t')).join('\n');
    case 'field':
      return `${block.label}: ${block.value}`;
    default:
      return block.text;
  }
}

/** Plain text: blocks separated by a blank line, tables tab-separated. */
export function docToText(doc: OcrDoc) {
  return doc.blocks
    .map(blockPlainText)
    .filter((text) => text.trim() !== '')
    .join('\n\n');
}

const mdCell = (value: string) => value.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim();
const mdText = (value: string) => value.replace(/([\\`*_[\]#<>])/g, '\\$1');

export function tableToMarkdown(table: Pick<DocTable, 'rows' | 'header'>) {
  const rows = normalizeRows(table.rows);
  if (rows.length === 0) return '';
  const head = table.header ? rows[0] : rows[0].map((_, index) => `Column ${index + 1}`);
  const body = table.header ? rows.slice(1) : rows;
  const line = (cells: string[]) => `| ${cells.map(mdCell).join(' | ')} |`;
  return [line(head), `|${head.map(() => ' --- ').join('|')}|`, ...body.map(line)].join('\n');
}

export function docToMarkdown(doc: OcrDoc) {
  const out: string[] = [];
  for (const block of doc.blocks) {
    switch (block.kind) {
      case 'heading':
        out.push(`${'#'.repeat(block.level)} ${mdText(block.text)}`);
        break;
      case 'list':
        out.push(block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : '-'} ${mdText(item)}`).join('\n'));
        break;
      case 'table':
        out.push(tableToMarkdown(block));
        break;
      case 'field':
        out.push(`**${mdText(block.label)}:** ${mdText(block.value)}`);
        break;
      default:
        if (block.text.trim()) out.push(mdText(block.text));
    }
  }
  return out.filter(Boolean).join('\n\n');
}

export function rowsToCsv(rows: string[][]) {
  return rows
    .map((row) => row.map((value) => (/[",\n\r]/.test(value) || /^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(','))
    .join('\r\n');
}

export function docTables(doc: OcrDoc): DocTable[] {
  return doc.blocks.filter((block): block is DocTable => block.kind === 'table');
}

/** One CSV per table, named "<title>-table-1.csv"… */
export function docTablesCsv(doc: OcrDoc) {
  const base = doc.title.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w\- ]+/g, '').trim().slice(0, 40) || 'extracted';
  return docTables(doc).map((table, index) => ({ id: table.id, name: `${base}-table-${index + 1}.csv`, csv: rowsToCsv(table.rows) }));
}

/** Plain text (as typed in the Text tab) back into blocks: blank lines split paragraphs. */
export function docFromText(text: string, previous?: OcrDoc): OcrDoc {
  const blocks: DocBlock[] = [];
  for (const chunk of text.replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    const lines = chunk.split('\n').filter((line) => line.trim() !== '');
    if (lines.length === 0) continue;
    const lang = detectLang(chunk);
    const markers = lines.map((line) => listMarker(line));
    if (markers.every(Boolean)) {
      blocks.push({ id: newId(), kind: 'list', lang, ordered: markers[0]?.ordered ?? false, items: markers.map((marker) => marker?.rest ?? '') });
    } else if (lines.length > 1 && lines.every((line) => line.includes('\t'))) {
      blocks.push({ id: newId(), kind: 'table', lang, header: false, rows: normalizeRows(lines.map((line) => line.split('\t'))) });
    } else if (lines.length === 1 && /^[^:]{1,32}:\s*\S/.test(lines[0]) && lines[0].length < 100) {
      const at = lines[0].indexOf(':');
      blocks.push({ id: newId(), kind: 'field', lang, label: lines[0].slice(0, at).trim(), value: lines[0].slice(at + 1).trim() });
    } else {
      blocks.push({ id: newId(), kind: 'paragraph', lang, text: lines.join('\n') });
    }
  }
  return { version: 1, title: previous?.title ?? 'Extracted text', pages: previous?.pages ?? [], blocks };
}

export function docHasHindi(doc: OcrDoc) {
  return doc.blocks.some((block) => block.lang === 'hi' || block.lang === 'mixed' || /[ऀ-ॿ]/.test(blockPlainText(block)));
}
