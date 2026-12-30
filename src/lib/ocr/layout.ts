import { bottom, centerX, centerY, detectLang, median, overlapY, right, union, weightedConfidence } from './geometry';
import type { BBox, OcrBlock, OcrEngine, OcrLine, OcrListItem, OcrPage, OcrWord } from './types';

/*
 * Layout analysis from boxes alone, so it works the same on ML Kit and Tesseract output:
 *   1. split lines at wide gaps into pieces (table cells, two columns read as one line)
 *   2. group pieces into rows by vertical overlap
 *   3. key-value rows ("Name: …") → fields; runs of aligned multi-piece rows → tables
 *   4. find a vertical gutter → two-column bands, read left column then right
 *   5. merge the remaining lines into headings (by line height), lists (by marker) and paragraphs
 */

type Seg = {
  id: number;
  text: string;
  bbox: BBox;
  words: OcrWord[];
  confidence: number;
  group?: number;
  /** Text size (see OcrLine.size). */
  size: number;
};

type Row = { segs: Seg[]; bbox: BBox };

type Field = { label: string; value: string; segs: Seg[] };

type Entry =
  | { kind: 'line'; segs: Seg[]; bbox: BBox; column: number; colLeft: number; colRight: number }
  | { kind: 'table'; segs: Seg[]; bbox: BBox; column: number; rows: string[][]; boxes: (BBox | null)[][]; header: boolean }
  | { kind: 'fields'; fields: Field[]; segs: Seg[]; bbox: BBox; column: number }
  | { kind: 'break' };

export type LayoutOptions = {
  engine: OcrEngine;
  pageIndex?: number;
};

/** Builds a page (blocks in reading order) from raw OCR lines. */
export function analyzeLayout(lines: OcrLine[], width: number, height: number, options: LayoutOptions): OcrPage {
  const pageIndex = options.pageIndex ?? 0;
  const segs = splitLines(lines.filter((line) => line.text.trim() !== ''));
  if (segs.length === 0) {
    return { width, height, blocks: [], engine: options.engine, confidence: 0, index: pageIndex, columns: 1 };
  }
  const lineHeight = median(segs.map((seg) => seg.size), 20);
  const rows = groupRows(segs);

  // Fields first (strongest signal), then tables among what is left.
  const fieldRows = new Map<Row, Field[]>();
  for (const row of rows) {
    const fields = parseFieldRow(row);
    if (fields) fieldRows.set(row, fields);
  }
  const tables = findTables(rows, fieldRows, width, lineHeight);
  const tableRows = new Set(tables.flatMap((table) => table.rows));

  // Label + amount rows outside tables ("Total      ₹1,200").
  for (const row of rows) {
    if (fieldRows.has(row) || tableRows.has(row)) continue;
    const amountField = parseAmountRow(row);
    if (amountField) fieldRows.set(row, [amountField]);
  }

  const items: Placed[] = [];
  for (const table of tables) items.push({ kind: 'table', bbox: table.bbox, table });
  for (const [row, fields] of fieldRows) items.push({ kind: 'fields', bbox: row.bbox, fields, row });
  for (const row of rows) {
    if (fieldRows.has(row) || tableRows.has(row)) continue;
    for (const seg of row.segs) items.push({ kind: 'seg', bbox: seg.bbox, seg });
  }

  const { entries, columns } = orderEntries(items, width, lineHeight);
  const blocks = buildBlocks(entries, pageIndex);
  return {
    width,
    height,
    blocks,
    engine: options.engine,
    confidence: weightedConfidence(segs),
    index: pageIndex,
    columns,
  };
}

/* ---------- 1. Split lines at wide gaps ---------- */

function splitLines(lines: OcrLine[]): Seg[] {
  // Typical word gap on this page, relative to line height.
  const ratios: number[] = [];
  for (const line of lines) {
    const words = [...line.words].sort((a, b) => a.bbox.x - b.bbox.x);
    for (let i = 1; i < words.length; i += 1) {
      const gap = words[i].bbox.x - right(words[i - 1].bbox);
      if (line.bbox.h > 0) ratios.push(Math.max(0, gap) / line.bbox.h);
    }
  }
  const typical = median(ratios, 0.3);
  const limit = Math.max(1.2, typical * 3.5);

  const out: Seg[] = [];
  let id = 0;
  for (const line of lines) {
    const words = [...line.words].filter((word) => word.text.trim()).sort((a, b) => a.bbox.x - b.bbox.x);
    if (words.length < 2) {
      out.push({ id: id++, text: line.text.trim(), bbox: line.bbox, words: line.words, confidence: line.confidence, group: line.group, size: line.size ?? line.bbox.h });
      continue;
    }
    const height = Math.max(1, median(words.map((word) => word.bbox.h), line.bbox.h));
    const pieces: OcrWord[][] = [[words[0]]];
    for (let i = 1; i < words.length; i += 1) {
      const gap = words[i].bbox.x - right(words[i - 1].bbox);
      if (gap > limit * height) pieces.push([words[i]]);
      else pieces[pieces.length - 1].push(words[i]);
    }
    if (pieces.length === 1) {
      out.push({ id: id++, text: line.text.trim(), bbox: line.bbox, words, confidence: line.confidence, group: line.group, size: line.size ?? line.bbox.h });
      continue;
    }
    // The engine grouped a line that spans a gap (two columns, table cells): its paragraph hint is unreliable.
    for (const piece of pieces) {
      const box = union(piece.map((word) => word.bbox));
      out.push({
        id: id++,
        text: piece.map((word) => word.text).join(' ').trim(),
        bbox: { x: box.x, y: Math.min(box.y, line.bbox.y), w: box.w, h: Math.max(box.h, line.bbox.h) },
        words: piece,
        confidence: weightedConfidence(piece),
        size: line.size ?? line.bbox.h,
      });
    }
  }
  return out.filter((seg) => seg.text !== '');
}

/* ---------- 2. Rows ---------- */

function groupRows(segs: Seg[]): Row[] {
  const sorted = [...segs].sort((a, b) => centerY(a.bbox) - centerY(b.bbox));
  const rows: { segs: Seg[]; bbox: BBox; h: number }[] = [];
  for (const seg of sorted) {
    let target: (typeof rows)[number] | undefined;
    for (let i = rows.length - 1; i >= Math.max(0, rows.length - 4); i -= 1) {
      const row = rows[i];
      const band: BBox = { x: row.bbox.x, y: centerY(row.bbox) - row.h / 2, w: row.bbox.w, h: row.h };
      if (overlapY(band, seg.bbox) >= 0.5 * Math.min(row.h, seg.bbox.h) && !row.segs.some((other) => xOverlaps(other.bbox, seg.bbox))) {
        target = row;
        break;
      }
    }
    if (target) {
      target.segs.push(seg);
      target.bbox = union(target.segs.map((item) => item.bbox));
      target.h = median(target.segs.map((item) => item.bbox.h));
    } else {
      rows.push({ segs: [seg], bbox: seg.bbox, h: seg.bbox.h });
    }
  }
  return rows
    .map((row) => ({ segs: row.segs.sort((a, b) => a.bbox.x - b.bbox.x), bbox: row.bbox }))
    .sort((a, b) => a.bbox.y - b.bbox.y);
}

function xOverlaps(a: BBox, b: BBox) {
  return Math.min(right(a), right(b)) - Math.max(a.x, b.x) > 0.3 * Math.min(a.w, b.w);
}

/* ---------- 3a. Fields ---------- */

const LETTER = 'A-Za-z\\u00C0-\\u024F\\u0900-\\u097F';
const LABEL = new RegExp(`^([${LETTER}][${LETTER}0-9 .,'’()/&#-]{0,40}?)\\s*[:：]\\s*(.*)$`);
const AMOUNT_ONLY = /^(?:₹|rs\.?|inr|रु\.?)?\s*[-+]?\d[\d,]*(?:\.\d{1,2})?\s*(?:\/-)?$/i;

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function matchLabel(text: string) {
  const match = LABEL.exec(text.trim());
  if (!match) return null;
  const label = match[1].trim();
  const value = match[2].trim();
  if (/^(https?|www|ftp|mailto)$/i.test(label) || value.startsWith('//')) return null;
  if (wordCount(label) > 4 || label.length > 32) return null;
  if (wordCount(value) > 12 || value.length > 90) return null;
  return { label, value };
}

/** A row where every piece is "Label: value" (or "Label:" followed by its value piece). */
function parseFieldRow(row: Row): Field[] | null {
  const fields: Field[] = [];
  const segs = row.segs;
  for (let i = 0; i < segs.length; i += 1) {
    const parsed = matchLabel(segs[i].text);
    if (!parsed) return null;
    if (parsed.value === '' && i + 1 < segs.length && !matchLabel(segs[i + 1].text)) {
      fields.push({ label: parsed.label, value: segs[i + 1].text, segs: [segs[i], segs[i + 1]] });
      i += 1;
      continue;
    }
    if (parsed.value === '' && wordCount(parsed.label) > 3) return null;
    fields.push({ label: parsed.label, value: parsed.value, segs: [segs[i]] });
  }
  return fields.length ? fields : null;
}

/** "Total        ₹1,200.00": a short label piece and an amount piece. */
function parseAmountRow(row: Row): Field | null {
  if (row.segs.length !== 2) return null;
  const [label, value] = row.segs;
  const text = label.text.replace(/[:：]\s*$/, '').trim();
  if (!new RegExp(`^[${LETTER}]`).test(text) || wordCount(text) > 4 || /\d{3,}/.test(text)) return null;
  if (!AMOUNT_ONLY.test(value.text.trim())) return null;
  return { label: text, value: value.text.trim(), segs: [label, value] };
}

/* ---------- 3b. Tables ---------- */

type FoundTable = { rows: Row[]; bbox: BBox; grid: string[][]; boxes: (BBox | null)[][]; header: boolean; segs: Seg[] };

function findTables(rows: Row[], fieldRows: Map<Row, Field[]>, width: number, lineHeight: number): FoundTable[] {
  const found: FoundTable[] = [];
  let run: Row[] = [];

  const flush = () => {
    // Trim single-piece rows at the ends of the run.
    while (run.length && run[run.length - 1].segs.length < 2) run.pop();
    while (run.length && run[0].segs.length < 2) run.shift();
    if (run.filter((row) => row.segs.length >= 2).length >= 2) {
      const table = buildTable(run, width, lineHeight);
      if (table) found.push(table);
    }
    run = [];
  };

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const previous = run[run.length - 1];
    const gapOk = !previous || row.bbox.y - bottom(previous.bbox) <= 2.5 * lineHeight;
    if (fieldRows.has(row) || !gapOk) {
      flush();
      if (fieldRows.has(row)) continue;
    }
    if (row.segs.length >= 2) {
      run.push(row);
    } else if (run.length && i + 1 < rows.length && rows[i + 1].segs.length >= 2 && !fieldRows.has(rows[i + 1]) && row.bbox.w < 0.5 * width) {
      // One-piece row inside a table (a wrapped cell or a section title).
      run.push(row);
    } else {
      flush();
    }
  }
  flush();
  return found;
}

function buildTable(rows: Row[], width: number, lineHeight: number): FoundTable | null {
  const segs = rows.flatMap((row) => row.segs);
  const left = Math.min(...segs.map((seg) => seg.bbox.x));
  const end = Math.max(...segs.map((seg) => right(seg.bbox)));
  const span = Math.ceil(end - left) + 1;
  if (span <= 2) return null;

  // Column gutters: x ranges that no piece covers (a wide spanning cell may cross one).
  const coverage = new Uint16Array(span);
  for (const seg of segs) {
    for (let x = Math.floor(seg.bbox.x - left); x < Math.ceil(right(seg.bbox) - left); x += 1) coverage[x] += 1;
  }
  const allowed = rows.length >= 5 ? 1 : 0;
  const minGutter = Math.max(2, 0.45 * lineHeight);
  const cuts: number[] = [];
  let start = -1;
  for (let x = 0; x < span; x += 1) {
    if (coverage[x] <= allowed) {
      if (start < 0) start = x;
    } else if (start >= 0) {
      if (x - start >= minGutter && start > 0) cuts.push(left + (start + x) / 2);
      start = -1;
    }
  }
  if (cuts.length === 0) return null;

  const columnOf = (seg: Seg) => {
    const middle = centerX(seg.bbox);
    let column = 0;
    while (column < cuts.length && middle > cuts[column]) column += 1;
    return column;
  };

  let grid: string[][] = [];
  let boxes: (BBox | null)[][] = [];
  let previousBottom = -Infinity;
  for (const row of rows) {
    const cells: string[] = Array.from({ length: cuts.length + 1 }, () => '');
    const cellBoxes: (BBox | null)[] = Array.from({ length: cuts.length + 1 }, () => null);
    for (const seg of row.segs) {
      const column = columnOf(seg);
      cells[column] = cells[column] ? `${cells[column]} ${seg.text}` : seg.text;
      cellBoxes[column] = cellBoxes[column] ? union([cellBoxes[column] as BBox, seg.bbox]) : seg.bbox;
    }
    const filled = cells.filter(Boolean).length;
    // A tight one-cell row under a full row is a wrapped cell: join it to the row above.
    if (filled === 1 && grid.length && row.bbox.y - previousBottom < 0.35 * lineHeight) {
      const column = cells.findIndex(Boolean);
      const above = grid[grid.length - 1];
      above[column] = above[column] ? `${above[column]} ${cells[column]}` : cells[column];
      const aboveBoxes = boxes[boxes.length - 1];
      aboveBoxes[column] = aboveBoxes[column] ? union([aboveBoxes[column] as BBox, cellBoxes[column] as BBox]) : cellBoxes[column];
    } else {
      grid.push(cells);
      boxes.push(cellBoxes);
    }
    previousBottom = bottom(row.bbox);
  }

  // Drop columns that ended up empty.
  const keep = grid[0].map((_, column) => grid.some((row) => row[column].trim() !== ''));
  grid = grid.map((row) => row.filter((_, column) => keep[column]));
  boxes = boxes.map((row) => row.filter((_, column) => keep[column]));
  const columns = grid[0]?.length ?? 0;
  if (columns < 2 || grid.length < 2) return null;

  const multi = grid.filter((row) => row.filter(Boolean).length >= 2).length;
  if (multi < Math.max(2, Math.ceil(grid.length * 0.6))) return null;

  // Two columns of running text are not a table.
  if (columns === 2) {
    const cells = grid.flat().filter(Boolean);
    const wordsPerCell = cells.reduce((sum, cell) => sum + wordCount(cell), 0) / Math.max(1, cells.length);
    const widths = [0, 1].map((column) => median(boxes.map((row) => row[column]?.w ?? 0).filter(Boolean)));
    if (wordsPerCell >= 4 && widths.every((w) => w >= 0.25 * width)) return null;
  }

  return { rows, bbox: union(segs.map((seg) => seg.bbox)), grid, boxes, header: looksLikeHeader(grid), segs };
}

const NUMERIC = /^[\s₹$%.,:/()+\-–\d]*\d[\s₹$%.,:/()+\-–\d]*(?:rs\.?|\/-)?$/i;

function looksLikeHeader(grid: string[][]) {
  const [first, ...rest] = grid;
  if (!first || rest.length === 0) return false;
  const filled = first.filter(Boolean);
  if (filled.length < Math.ceil(first.length * 0.6)) return false;
  if (filled.some((cell) => NUMERIC.test(cell) || cell.length > 40)) return false;
  return rest.some((row) => row.some((cell) => NUMERIC.test(cell))) || rest.length >= 2;
}

/* ---------- 4. Columns and reading order ---------- */

type Placed =
  | { kind: 'seg'; bbox: BBox; seg: Seg }
  | { kind: 'table'; bbox: BBox; table: FoundTable }
  | { kind: 'fields'; bbox: BBox; fields: Field[]; row: Row };

function orderEntries(items: Placed[], width: number, lineHeight: number): { entries: Entry[]; columns: 1 | 2 } {
  const gutter = findGutter(items, width, lineHeight);
  const sorted = [...items].sort((a, b) => a.bbox.y - b.bbox.y || a.bbox.x - b.bbox.x);
  let bands: Placed[][] = [];
  let current: Placed[] = [];
  for (const item of sorted) {
    if (gutter !== null && crosses(item.bbox, gutter)) {
      if (current.length) bands.push(current);
      bands.push([item]);
      current = [];
    } else {
      current.push(item);
    }
  }
  if (current.length) bands.push(current);
  if (gutter !== null) bands = bands.flatMap((band) => splitAtWhitespace(band, gutter, lineHeight));

  const entries: Entry[] = [];
  let columns: 1 | 2 = 1;
  for (const band of bands) {
    if (gutter !== null && isTwoColumnBand(band, gutter, width)) {
      columns = 2;
      const leftItems = band.filter((item) => centerX(item.bbox) < gutter);
      const rightItems = band.filter((item) => centerX(item.bbox) >= gutter);
      entries.push({ kind: 'break' });
      entries.push(...flowEntries(leftItems, 0));
      entries.push({ kind: 'break' });
      entries.push(...flowEntries(rightItems, 1));
      entries.push({ kind: 'break' });
    } else {
      entries.push(...flowEntries(band, 0));
    }
  }
  return { entries, columns };
}

/**
 * Cuts a band at full-width blank strips, so a list under two columns is not read as part of the
 * left column. Neighbouring pieces that both have text on each side of the gutter stay together
 * (paragraph breaks at the same height in both columns).
 */
function splitAtWhitespace(band: Placed[], gutter: number, lineHeight: number): Placed[][] {
  const sorted = [...band].sort((a, b) => a.bbox.y - b.bbox.y);
  const pieces: Placed[][] = [];
  let piece: Placed[] = [];
  let reach = -Infinity;
  for (const item of sorted) {
    if (piece.length && item.bbox.y - reach >= 1.2 * lineHeight) {
      pieces.push(piece);
      piece = [];
    }
    piece.push(item);
    reach = Math.max(reach, bottom(item.bbox));
  }
  if (piece.length) pieces.push(piece);

  const twoSided = (items: Placed[]) => items.some((item) => right(item.bbox) <= gutter) && items.some((item) => item.bbox.x >= gutter);
  const merged: Placed[][] = [];
  for (const items of pieces) {
    const last = merged[merged.length - 1];
    if (last && twoSided(last) && twoSided(items)) last.push(...items);
    else merged.push([...items]);
  }
  return merged;
}

function crosses(box: BBox, gutter: number) {
  return box.x < gutter - 2 && right(box) > gutter + 2;
}

function isTexty(item: Placed, width: number) {
  return item.kind === 'seg' && (wordCount(item.seg.text) >= 3 || item.bbox.w >= 0.18 * width);
}

function isTwoColumnBand(band: Placed[], gutter: number, width: number) {
  const leftItems = band.filter((item) => right(item.bbox) <= gutter + 2);
  const rightItems = band.filter((item) => item.bbox.x >= gutter - 2);
  if (leftItems.filter((item) => isTexty(item, width)).length < 3) return false;
  if (rightItems.filter((item) => isTexty(item, width)).length < 3) return false;
  const leftBox = union(leftItems.map((item) => item.bbox));
  const rightBox = union(rightItems.map((item) => item.bbox));
  return overlapY(leftBox, rightBox) >= 0.4 * Math.min(leftBox.h, rightBox.h);
}

/** The x of the page's column gutter, if the page has two columns of text anywhere. */
function findGutter(items: Placed[], width: number, lineHeight: number): number | null {
  const texty = items.filter((item) => isTexty(item, width));
  if (texty.length < 6) return null;
  let best: { x: number; score: number } | null = null;
  const step = Math.max(0.5, width / 600);
  const sorted = [...items].sort((a, b) => a.bbox.y - b.bbox.y);
  for (let x = width * 0.28; x <= width * 0.72; x += step) {
    // Must be a real gap: nothing texty may sit within half a line of it on either side.
    const near = texty.some((item) => item.bbox.x < x + lineHeight * 0.4 && right(item.bbox) > x - lineHeight * 0.4 && !crosses(item.bbox, x));
    if (near) continue;
    let band: Placed[] = [];
    let score = 0;
    const close = () => {
      if (band.length && isTwoColumnBand(band, x, width)) score += band.length;
      band = [];
    };
    for (const item of sorted) {
      if (crosses(item.bbox, x)) close();
      else band.push(item);
    }
    close();
    if (score > 0 && (!best || score > best.score || (score === best.score && Math.abs(x - width / 2) < Math.abs(best.x - width / 2)))) {
      best = { x, score };
    }
  }
  return best ? best.x : null;
}

/** One column's items as entries: rows top to bottom, pieces on one row read left to right. */
function flowEntries(items: Placed[], column: number): Entry[] {
  if (items.length === 0) return [];
  const colLeft = Math.min(...items.map((item) => item.bbox.x));
  const colRight = Math.max(...items.map((item) => right(item.bbox)));
  const sorted = [...items].sort((a, b) => a.bbox.y - b.bbox.y || a.bbox.x - b.bbox.x);
  const entries: Entry[] = [];
  let line: { segs: Seg[]; bbox: BBox } | null = null;
  const flushLine = () => {
    if (line) entries.push({ kind: 'line', segs: line.segs, bbox: line.bbox, column, colLeft, colRight });
    line = null;
  };
  for (const item of sorted) {
    if (item.kind === 'table') {
      flushLine();
      entries.push({ kind: 'table', segs: item.table.segs, bbox: item.bbox, column, rows: item.table.grid, boxes: item.table.boxes, header: item.table.header });
      continue;
    }
    if (item.kind === 'fields') {
      flushLine();
      entries.push({ kind: 'fields', fields: item.fields, segs: item.row.segs, bbox: item.bbox, column });
      continue;
    }
    const current = line as { segs: Seg[]; bbox: BBox } | null;
    if (current && overlapY(current.bbox, item.bbox) >= 0.5 * Math.min(current.bbox.h, item.bbox.h)) {
      current.segs.push(item.seg);
      current.segs.sort((a, b) => a.bbox.x - b.bbox.x);
      current.bbox = union(current.segs.map((seg) => seg.bbox));
    } else {
      flushLine();
      line = { segs: [item.seg], bbox: item.bbox };
    }
  }
  flushLine();
  return entries;
}

/* ---------- 5. Blocks ---------- */

const BULLET = /^\s*([•·▪●◦○■□►▸➢➤✓✔*»]|[-–—](?=\s))\s*(.+)$/u;
const NUMBERED = /^\s*(\(?(?:\d{1,3}|[a-z]|[ivx]{1,4}|[०-९]{1,3})[.)]|\(?[A-Z]\))\s+(.+)$/u;

export function listMarker(text: string): { marker: string; rest: string; ordered: boolean } | null {
  const numbered = NUMBERED.exec(text);
  if (numbered) return { marker: numbered[1], rest: numbered[2].trim(), ordered: true };
  const bullet = BULLET.exec(text);
  if (bullet) return { marker: bullet[1], rest: bullet[2].trim(), ordered: false };
  return null;
}

/** Joins two lines of a paragraph, mending words hyphenated across the break. */
export function joinLines(previous: string, next: string) {
  if (/[A-Za-z]-$/.test(previous) && /^[a-z]/.test(next)) return previous.slice(0, -1) + next;
  if (!previous) return next;
  return `${previous} ${next}`;
}

function segText(segs: Seg[]) {
  return segs.map((seg) => seg.text).join('  ');
}

function toLine(seg: Seg): OcrLine {
  return { text: seg.text, bbox: seg.bbox, confidence: seg.confidence, words: seg.words, group: seg.group, size: seg.size };
}

function buildBlocks(entries: Entry[], pageIndex: number): OcrBlock[] {
  const lineEntries = entries.filter((entry): entry is Extract<Entry, { kind: 'line' }> => entry.kind === 'line');
  // Body text height per script: Devanagari lines are taller than Latin ones at the same size.
  const bodyHeight = (deva: boolean) => {
    const heights = lineEntries
      .filter((entry) => /[ऀ-ॿ]/.test(segText(entry.segs)) === deva && wordCount(segText(entry.segs)) >= 3)
      .map((entry) => median(entry.segs.map((seg) => seg.size)));
    const all = lineEntries.map((entry) => median(entry.segs.map((seg) => seg.size)));
    return heights.length >= 3 ? median(heights) : median(all, 20);
  };
  const bodyLatin = bodyHeight(false);
  const bodyDeva = bodyHeight(true);

  const blocks: OcrBlock[] = [];
  let open: { kind: 'paragraph' | 'heading' | 'list'; entries: Extract<Entry, { kind: 'line' }>[]; level?: 1 | 2 | 3; ordered?: boolean; items?: { marker: string; text: string; x: number }[] } | null = null;

  const make = (kind: OcrBlock['kind'], segs: Seg[], column: number, extra: Partial<OcrBlock>, text: string): OcrBlock => {
    const lines = segs.map(toLine);
    return {
      id: `p${pageIndex}-b${blocks.length}`,
      kind,
      bbox: union(segs.map((seg) => seg.bbox)),
      lines,
      text,
      lang: detectLang(text),
      confidence: weightedConfidence(segs),
      column,
      ...extra,
    };
  };

  const close = () => {
    if (!open) return;
    const segs = open.entries.flatMap((entry) => entry.segs);
    const column = open.entries[0].column;
    if (open.kind === 'list') {
      const items: OcrListItem[] = (open.items ?? []).map((item) => ({ marker: item.marker, text: item.text }));
      blocks.push(make('list', segs, column, { ordered: open.ordered, items }, items.map((item) => `${item.marker} ${item.text}`).join('\n')));
    } else {
      const text = open.entries.reduce((acc, entry) => joinLines(acc, segText(entry.segs)), '');
      blocks.push(make(open.kind, segs, column, open.kind === 'heading' ? { level: open.level } : {}, text));
    }
    open = null;
  };

  for (const entry of entries) {
    if (entry.kind === 'break') {
      close();
      continue;
    }
    if (entry.kind === 'table') {
      close();
      blocks.push(
        make('table', entry.segs, entry.column, { table: { rows: entry.rows, boxes: entry.boxes, header: entry.header } }, entry.rows.map((row) => row.join('\t')).join('\n'))
      );
      continue;
    }
    if (entry.kind === 'fields') {
      close();
      for (const field of entry.fields) {
        blocks.push(make('field', field.segs, entry.column, { label: field.label, value: field.value }, `${field.label}: ${field.value}`));
      }
      continue;
    }

    const text = segText(entry.segs);
    const h = median(entry.segs.map((seg) => seg.size));
    const body = /[ऀ-ॿ]/.test(text) ? bodyDeva : bodyLatin;
    const ratio = h / Math.max(1, body);
    const marker = listMarker(text);
    const words = wordCount(text);
    const letters = text.replace(/[^A-Za-z]/g, '');
    const caps = letters.length >= 4 && letters === letters.toUpperCase() && words <= 8 && !/[.,;]$/.test(text);
    const level: 1 | 2 | 3 | null =
      words <= 14 && text.length <= 110 && entry.segs.length === 1 && !/[,;]$/.test(text)
        ? ratio >= 1.7
          ? 1
          : ratio >= 1.3
            ? 2
            : caps && !marker
              ? 3
              : null
        : null;

    const previous = open?.entries[open.entries.length - 1];
    const gap = previous ? entry.bbox.y - bottom(previous.bbox) : Infinity;
    const avgH = previous ? (h + median(previous.segs.map((seg) => seg.size))) / 2 : h;

    if (level !== null) {
      if (open?.kind === 'heading' && open.level === level && gap < 0.7 * avgH) {
        open.entries.push(entry);
        continue;
      }
      close();
      open = { kind: 'heading', entries: [entry], level };
      continue;
    }

    if (marker) {
      if (open?.kind === 'list' && open.ordered === marker.ordered && gap < 1.6 * avgH) {
        open.entries.push(entry);
        open.items?.push({ marker: marker.marker, text: marker.rest, x: entry.bbox.x });
        continue;
      }
      close();
      open = { kind: 'list', entries: [entry], ordered: marker.ordered, items: [{ marker: marker.marker, text: marker.rest, x: entry.bbox.x }] };
      continue;
    }

    if (open?.kind === 'list' && previous && gap < 0.8 * avgH && entry.segs.length === 1) {
      // A wrapped list item: indented past the marker, no marker of its own.
      const items = open.items ?? [];
      const last = items[items.length - 1];
      if (last && entry.bbox.x > last.x + 0.4 * h) {
        last.text = joinLines(last.text, text);
        open.entries.push(entry);
        continue;
      }
    }

    if (open?.kind === 'paragraph' && previous && entry.segs.length === 1 && previous.segs.length === 1) {
      const first = open.entries[0];
      const paraH = median(open.entries.map((item) => median(item.segs.map((seg) => seg.size))));
      const colWidth = Math.max(1, entry.colRight - entry.colLeft);
      const previousText = segText(previous.segs);
      const endedShort = right(previous.bbox) < entry.colRight - 0.2 * colWidth && /[.!?।:]$/.test(previousText);
      const aligned =
        Math.abs(entry.bbox.x - first.bbox.x) <= 2.5 * avgH ||
        Math.abs(centerX(entry.bbox) - centerX(previous.bbox)) <= 1.5 * avgH;
      const sameGroup = previous.segs[0].group === undefined || entry.segs[0].group === undefined || previous.segs[0].group === entry.segs[0].group;
      if (
        gap <= 0.85 * avgH &&
        Math.abs(h - paraH) <= 0.3 * paraH &&
        aligned &&
        !endedShort &&
        (sameGroup || gap <= 0.4 * avgH)
      ) {
        open.entries.push(entry);
        continue;
      }
    }

    close();
    open = { kind: 'paragraph', entries: [entry] };
    if (entry.segs.length > 1) close();
  }
  close();
  return blocks;
}
