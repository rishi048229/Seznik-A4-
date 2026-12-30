import { A4_MM, escapeHtml, wrapPrintHtml } from '@/lib/documents/html';

import { MARGIN_MM } from './doc-html';
import type { SheetOptions } from './documents';
import { textWidth } from './xlsx-format';
import type { Cell, CellStyle, Drawing, Range, SheetModel } from './xlsx-model';

/**
 * Sheet model → A4 pages. Each sheet becomes one or more tables with fixed column widths, so the browser on the
 * website and on the phone lay it out the same way. What Excel does and a table does not is worked out here:
 * text running over empty neighbours, heading rows repeating, wide sheets shrunk or continued on more pages,
 * pictures placed from the cell they start in.
 */

const PT_PER_MM = 72 / 25.4;
/** Text is never made smaller than this (points) to fit a page: the columns continue on another page instead. */
const SMALLEST = 6.5;
/** Unless the file itself asks to fit the page. */
const SMALLEST_ASKED = 5.5;
const PAD = 2;
/** Excel's own pages come out this much smaller than the sizes in the file. */
const PRINTED = 0.94;
const GRID = '0.5pt solid #a6a6a6';

const n2 = (v: number) => String(Math.round(v * 100) / 100);

export function fontStack(name: string) {
  const clean = name.replace(/["'<>;{}\\]/g, '').trim() || 'Calibri';
  const rest = /cour|consol|mono/i.test(clean)
    ? `'Courier New',monospace`
    : /times|cambria|georgia|garamond|book|roman|palat|century|serif/i.test(clean) && !/sans/i.test(clean)
      ? `'Times New Roman','Noto Serif','Noto Serif Devanagari',serif`
      : /calibri|narrow/i.test(clean)
        ? // Phones have no Calibri: their condensed font is the one as narrow, so numbers still fit their columns.
          `Calibri,Carlito,sans-serif-condensed,'Segoe UI','Noto Sans','Noto Sans Devanagari',Arial,sans-serif`
        : `'Segoe UI','Noto Sans','Noto Sans Devanagari',Roboto,Arial,sans-serif`;
  return `'${clean}',${rest}`;
}

type Paper = { width: number; height: number };

/** Sheets that are printed: the ones chosen, with their print areas. */
type Plan = { sheet: SheetModel; area: Range; cols: number[]; width: (c: number) => number };

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const sum = (list: number[], of: (i: number) => number) => list.reduce((s, i) => s + of(i), 0);

const contentWidth = (cell: Cell) => textWidth((cell.left ?? '') + cell.text, cell.style.size, cell.style.font, !!cell.style.b) + 2 * PAD + (cell.style.indent ?? 0) * 6.75 + (cell.left ? 3 : 0);
const spills = (cell: Cell) => cell.kind === 'text' && !!cell.text && !cell.style.wrap && !cell.style.shrink && !cell.style.rot && !/^(fill|justify|distributed|centerContinuous)$/.test(cell.style.h ?? '');

/** Column widths in use: the file's, widened a little where a number would not fit (Excel shows #### there). */
function plan(sheet: SheetModel, area: Range): Plan {
  const widths = new Map<number, number>();
  const cols = range(area.c1, area.c2).filter((c) => sheet.colWidth(c) > 0);
  const merged = new Set(sheet.merges.filter((m) => m.c2 > m.c1).map((m) => `${m.r1},${m.c1}`));
  const need = new Map<number, number>();
  const last = Math.min(area.r2, sheet.rows.length - 1);
  for (let r = area.r1; r <= last; r += 1) {
    if (sheet.rowHeight(r) === 0) continue;
    sheet.rows[r]?.forEach((cell, c) => {
      if (!cell.text || (cell.kind === 'text' && !sheet.autoWidth) || cell.style.rot || cell.style.shrink || merged.has(`${r},${c}`)) return;
      // A long fraction in the General format is rounded to its column instead.
      const w = cell.general && /[.e]/i.test(cell.text) && !sheet.autoWidth ? 0 : contentWidth(cell);
      if (w > (need.get(c) ?? 0)) need.set(c, w);
    });
  }
  for (const c of cols) {
    const own = sheet.colWidth(c);
    const wanted = need.get(c) ?? 0;
    widths.set(c, sheet.autoWidth ? Math.max(24, Math.min(260, wanted * 1.06 + 2)) : wanted > own ? Math.min(own * 2.5 + 20, wanted) : own);
  }
  return { sheet, area, cols, width: (c) => widths.get(c) ?? sheet.colWidth(c) };
}

/** Text running past the last column prints too: the area grows over the empty columns it covers. */
function withSpill(sheet: SheetModel, used: Range): Range {
  let c2 = used.c2;
  sheet.rows.forEach((row, r) => {
    if (!row || sheet.rowHeight(r) === 0) return;
    const c = row.length - 1;
    const cell = row[c];
    if (!cell || !spills(cell) || /right|center/.test(cell.style.h ?? '')) return;
    if (sheet.merges.some((m) => m.r1 === r && m.c1 <= c && m.c2 >= c)) return;
    let left = contentWidth(cell) - sheet.colWidth(c);
    let end = c;
    while (left > 0 && end < c + 12) {
      end += 1;
      left -= sheet.colWidth(end);
    }
    if (end > c2) c2 = end;
  });
  return { ...used, c2 };
}

const textSize = (sheet: SheetModel) => {
  const count = new Map<number, number>();
  for (const row of sheet.rows) row?.forEach((cell) => cell.text && count.set(cell.style.size, (count.get(cell.style.size) ?? 0) + 1));
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 11;
};

const plansOf = (sheet: SheetModel): Plan[] => {
  if (!sheet.used) return [];
  const used = sheet.used;
  // A print area drawn as whole columns or rows ends where the sheet does.
  const areas = sheet.print.areas.map((a) => ({ r1: a.r1, c1: a.c1, r2: Math.min(a.r2, a.r2 >= 1048575 ? used.r2 : a.r2), c2: Math.min(a.c2, a.c2 >= 16383 ? used.c2 : a.c2) })).filter((a) => a.r2 >= a.r1 && a.c2 >= a.c1);
  return (areas.length ? areas : [withSpill(sheet, used)]).map((a) => plan(sheet, a));
};

/** Whether the pages should be sideways: the file's choice, or because the sheet is too wide to read upright. */
function wantsLandscape(plans: Plan[], margins: [number, number, number, number]): boolean {
  const wishes: boolean[] = [];
  for (const sheet of new Set(plans.map((p) => p.sheet))) {
    const widest = Math.max(...plans.filter((p) => p.sheet === sheet).map((p) => sum(p.cols, p.width))) * sheet.print.scale * PRINTED;
    const fits = ((A4_MM.width - margins[1] - margins[3]) * PT_PER_MM) / widest;
    const { orientation, fit } = sheet.print;
    const sideways = orientation === 'landscape' || (orientation === 'portrait' ? !fit && fits < 0.62 : fits < 0.7);
    wishes.push(sideways);
  }
  // One document has one page shape: what most sheets want, or the first one when they are even.
  const yes = wishes.filter(Boolean).length;
  return yes * 2 === wishes.length ? !!wishes[0] : yes * 2 > wishes.length;
}

/** A sheet's own margins (mm), kept inside what the printers can reach. */
const ownMargins = (sheet: SheetModel | undefined): [number, number, number, number] => {
  const m = sheet?.print.margins ?? (sheet?.plain ? [8, 8, 8, 8] : [14, 12, 14, 12]);
  return m.map((v) => Math.min(40, Math.max(5, Math.round(v * 10) / 10))) as [number, number, number, number];
};

function pageSetup(sheets: SheetModel[], options: SheetOptions) {
  const plans = sheets.flatMap(plansOf);
  const margins: [number, number, number, number] = options.margin ? (Array(4).fill(MARGIN_MM[options.margin]) as [number, number, number, number]) : ownMargins(plans[0]?.sheet ?? sheets[0]);
  return { plans, margins, landscape: options.landscape ?? wantsLandscape(plans, margins) };
}

/** Whether these sheets print sideways when nobody chooses. */
export const sheetsLandscape = (sheets: SheetModel[], options: SheetOptions = {}) => pageSetup(sheets, options).landscape;

export function richSheetsToHtml(sheets: SheetModel[], options: SheetOptions): { html: string; rows: number; landscape: boolean; notes: string[] } {
  const { plans, margins, landscape } = pageSetup(sheets, options);
  const paper: Paper = { width: ((landscape ? A4_MM.height : A4_MM.width) - margins[1] - margins[3]) * PT_PER_MM, height: ((landscape ? A4_MM.width : A4_MM.height) - margins[0] - margins[2]) * PT_PER_MM };
  const css = new Classes();
  const parts: string[] = [];
  const notes = new Set<string>();
  const titled = sheets.length > 1;
  plans.forEach((p) => {
    const maker = new PageMaker(p, paper, options, css, notes);
    const title = titled && p.sheet.plain ? `<h2>${escapeHtml(p.sheet.name)}</h2>` : '';
    maker.pages().forEach((html, i) => parts.push(`<section class="xl${parts.length ? ' next' : ''}"${p.sheet.rtl ? ' dir="rtl"' : ''}>${i ? '' : title}${html}</section>`));
  });
  if (!parts.length) parts.push('<p>(Empty sheet)</p>');
  const rows = plans.reduce((s, p) => s + p.area.r2 - p.area.r1 + 1, 0);
  const sheetCss = `
    @page { size: A4${landscape ? ' landscape' : ''}; margin: ${margins.map((m) => `${m}mm`).join(' ')}; }
    body { padding: 0; font-size: 11pt; line-height: 1.2; overflow-wrap: normal; }
    /* The hair of space keeps a table's outer lines on their own page. */
    .xl { padding-bottom: 0.75pt; }
    .next { break-before: page; padding-top: 0.75pt; }
    .xl h2 { font-size: 12pt; margin: 0 0 6pt; }
    table.x { border-collapse: collapse; table-layout: fixed; margin: 0; }
    table.x thead { display: table-header-group; }
    table.x tbody.k { break-inside: avoid; }
    table.x td { border: 0; padding: 0; overflow: hidden; white-space: pre; vertical-align: bottom; text-align: left; font-weight: 400; }
    table.x .o { overflow: visible; }
    table.x .d { overflow: visible; position: relative; }
    .xt { overflow: hidden; }
    .xl .f { float: left; }
    ${css.text()}
  `;
  return { html: wrapPrintHtml(parts.join(''), sheetCss), rows, landscape, notes: [...notes] };
}

/** One CSS class per look: a long sheet repeats a few looks thousands of times. */
class Classes {
  private names = new Map<string, string>();
  add(rule: string) {
    let name = this.names.get(rule);
    if (!name) this.names.set(rule, (name = `c${this.names.size}`));
    return name;
  }
  text() {
    return [...this.names].map(([rule, name]) => `table.x .${name}{${rule}}`).join('\n');
  }
}

type Box = { cell?: Cell; style?: CellStyle; r2: number; right?: CellStyle; bottom?: CellStyle; first: boolean };

class PageMaker {
  private sheet: SheetModel;
  private area: Range;
  /** Scale of everything on the sheet. */
  private k = 1;
  private size: number;
  private grid: boolean;
  /** Where the cells end: no lines around pictures lying further out. */
  private cells = { r2: -1, c2: -1 };
  private tidy: boolean;
  private headStyle?: [number, number];
  private looks = new Map<string, WeakMap<CellStyle, string>>();

  constructor(
    private plan: Plan,
    private paper: Paper,
    private options: SheetOptions,
    private css: Classes,
    private notes: Set<string>
  ) {
    this.sheet = plan.sheet;
    this.area = plan.area;
    this.size = textSize(this.sheet);
    this.tidy = this.sheet.plain;
    // Asked for: the lines seen on screen. Not said: only in exported data, or as the file prints.
    this.grid = options.gridlines ?? (this.sheet.print.grid || this.sheet.plain);
    if (!this.sheet.showGrid && !this.sheet.print.grid) this.grid = false;
    this.sheet.rows.forEach((row, r) => {
      if (!row) return;
      this.cells.r2 = r;
      this.cells.c2 = Math.max(this.cells.c2, row.length - 1);
    });
    if (this.sheet.autoWidth) this.narrow();
  }

  /** Exported data too wide for the page: its long text columns wrap sooner, before anything is made small. */
  private narrow() {
    const { cols, width } = this.plan;
    for (const cap of [200, 150, 120, 95]) {
      if (sum(cols, this.plan.width) * 0.8 <= this.paper.width) return;
      this.plan = { ...this.plan, width: (c) => (this.plan.sheet.rows.some((row) => row?.[c] && row[c].kind !== 'text') ? width(c) : Math.min(width(c), cap)) };
    }
  }

  private lined = (r: number, c: number) => this.grid && r <= this.cells.r2 && c <= this.cells.c2;

  /** The sides of a stretch of cells that get a grid line: not where a neighbour has a line of its own. */
  private gridSides(r: number, c: number, r2: number, c2: number): string {
    if (!this.lined(r, c)) return '';
    const at = (y: number, x: number) => this.sheet.rows[y]?.[x]?.style.border;
    return `${at(r, c - 1)?.r ? '' : 'l'}${at(r, c2 + 1)?.l ? '' : 'r'}${at(r - 1, c)?.b ? '' : 't'}${at(r2 + 1, c)?.t ? '' : 'b'}`;
  }

  private height = (r: number) => this.sheet.rowHeight(r) ?? this.sheet.defaultRowHeight;

  pages(): string[] {
    const rows = range(this.area.r1, this.area.r2).filter((r) => this.sheet.rowHeight(r) !== 0);
    if (!rows.length || !this.plan.cols.length) return [];
    const groups = this.columnGroups(rows);
    if (groups.length > 1) this.notes.add(`“${this.sheet.name}” is too wide to read on one page, so its columns continue on more pages (${groups.length} across).`);
    if (groups.length === 1) return [this.table(groups[0], rows)];
    const heads = this.headRows(rows);
    const before = new Set<number>();
    return groups.flatMap((cols) => {
      const last = this.lastRow(cols.filter((c) => !before.has(c)), rows);
      cols.forEach((c) => before.add(c));
      return last < 0 ? [] : [this.table(cols, rows.filter((r) => r <= last), heads)];
    });
  }

  /** The last row with anything to print in these columns: the empty rows under a chart beside a long list would print as blank pages. */
  private lastRow(cols: number[], rows: number[]): number {
    const { sheet } = this;
    let last = -1;
    for (const d of sheet.drawings) if (cols.some((c) => c >= d.col && c <= this.drawingEnd(d))) last = Math.max(last, this.drawingLast(d));
    for (const m of sheet.merges) if (sheet.rows[m.r1]?.[m.c1] && cols.some((c) => c >= m.c1 && c <= m.c2)) last = Math.max(last, m.r2);
    for (let i = rows.length - 1; i >= 0 && rows[i] > last; i -= 1) {
      const r = rows[i];
      const shows = cols.some((c) => {
        const cell = sheet.rows[r]?.[c];
        return this.lined(r, c) || !!(cell && (cell.text || cell.image || cell.style.fill || Object.keys(cell.style.border).length));
      });
      if (shows) return r;
    }
    return last;
  }

  /* ---------------------------------------------------------------- columns and scale */

  private columnGroups(rows: number[]): number[][] {
    const { cols, width, sheet } = this.plan;
    const { print } = sheet;
    const total = sum(cols, width);
    const wanted = this.options.fontPt ? this.options.fontPt / this.size : print.scale * PRINTED;
    const smallest = Math.min(wanted, (print.fit ? SMALLEST_ASKED : SMALLEST) / this.size);
    const breaks = print.fit ? [] : print.colBreaks.filter((c) => c > cols[0] && c <= cols[cols.length - 1]);
    const fits = this.paper.width / total;
    if (!breaks.length && fits >= smallest) {
      this.k = Math.min(wanted, fits);
      if (print.fit && print.fitHeight === 1 && !this.options.fontPt) {
        const tall = this.paper.height / (sum(rows, this.height) * 1.01);
        if (tall >= smallest) this.k = Math.min(this.k, tall);
      }
      return [cols];
    }
    const at = (k: number) => this.split(this.paper.width / k, breaks);
    // As few pages across as readable text allows, then as large as those pages allow.
    let k = Math.min(wanted, Math.max(smallest, Math.min(1, 8 / this.size)));
    const count = at(k).length;
    for (let next = k + 0.02; next <= wanted && at(next).length === count; next += 0.02) k = next;
    this.k = k;
    return at(k);
  }

  /** Columns page by page, repeating the title (or frozen) columns, and not cutting through merged cells or pictures. */
  private split(room: number, breaks: number[]): number[][] {
    const { cols, width, sheet } = this.plan;
    const title = sheet.print.titleCols ?? (sheet.frozen.cols > 0 && sheet.frozen.cols <= 4 ? ([this.area.c1, sheet.frozen.cols - 1] as [number, number]) : null);
    let repeated = title ? cols.filter((c) => c >= title[0] && c <= title[1]) : [];
    if (sum(repeated, width) > room * 0.4) repeated = [];
    const solid = [...sheet.merges.filter((m) => m.c2 > m.c1).map((m) => [m.c1, m.c2]), ...sheet.drawings.map((d) => [d.col, this.drawingEnd(d)])];
    const out: number[][] = [];
    let i = 0;
    while (i < cols.length) {
      const first = i;
      const extra = out.length ? repeated.filter((c) => c < cols[first]) : [];
      let used = sum(extra, width);
      while (i < cols.length && (i === first || used + width(cols[i]) <= room + 0.5) && !(i > first && breaks.includes(cols[i]))) {
        used += width(cols[i]);
        i += 1;
      }
      if (i < cols.length && !breaks.includes(cols[i])) {
        let cut = i;
        for (const [a, b] of solid) if (a < cols[cut] && b >= cols[cut] && a > cols[first]) cut = cols.findIndex((c) => c >= a);
        if (cut > first && sum(cols.slice(first, cut), width) > room * 0.5) i = cut;
      }
      out.push([...extra, ...cols.slice(first, i)]);
    }
    return out;
  }

  private drawingEnd(d: Drawing) {
    let c = d.col;
    for (let left = d.dx + d.w - this.plan.width(c); left > 1 && c < this.area.c2; left -= this.plan.width(c)) c += 1;
    return c;
  }

  private drawingLast(d: Drawing) {
    let last = d.row;
    for (let left = d.dy + d.h - this.height(last); left > 1 && last < this.area.r2; left -= this.height(last)) last += 1;
    return last;
  }

  /* ---------------------------------------------------------------- rows */

  /** The rows that repeat on every page. */
  private headRows(rows: number[]): number[] {
    if (this.options.header === false) return [];
    const { print, frozen, headRow } = this.sheet;
    const between = (a: number, b: number) => {
      const list = range(a, b).filter((r) => this.sheet.rowHeight(r) !== 0);
      return sum(list, this.height) * this.k < this.paper.height * 0.3 ? list : [];
    };
    if (print.titleRows) return between(...print.titleRows);
    const filled = (r: number) => (this.sheet.rows[r] ?? []).filter((c) => c?.text);
    if (frozen.rows > 0) {
      const start = rows.find((r) => filled(r).length > 0) ?? 0;
      return between(start, frozen.rows - 1);
    }
    if (headRow !== undefined && headRow >= rows[0] && headRow <= rows[rows.length - 1]) return between(headRow, headRow);
    // A heading names most of the columns, in words; a title line above it does not.
    const width = Math.max(...rows.slice(0, 200).map((r) => filled(r).length));
    const head = rows.slice(0, 15).find((r) => filled(r).length >= Math.max(1, width * 0.7));
    if (head === undefined) return [];
    const words = filled(head).filter((c) => (c.kind !== 'number' && c.kind !== 'date') || /^(19|20)\d\d$/.test(c.text)).length;
    return (this.tidy ? words * 2 > filled(head).length : words > 1 && words === filled(head).length) ? between(head, head) : [];
  }

  private table(cols: number[], rows: number[], heads = this.headRows(rows)): string {
    const start = heads.length ? heads[heads.length - 1] : -1;
    this.headStyle = this.tidy && heads.length ? [heads[0], start] : undefined;
    const before = heads.length ? rows.filter((r) => r < heads[0]) : [];
    const body = heads.length ? rows.filter((r) => r > start) : rows;
    const width = Math.min(sum(cols, (c) => this.plan.width(c)) * this.k, this.paper.width);
    const open = (next: boolean) =>
      `${next ? '<div class="next">' : ''}<table class="x" style="width:${n2(width)}pt;${this.sheet.print.centered ? 'margin-left:auto;margin-right:auto;' : ''}"><colgroup>${cols.map((c) => `<col style="width:${n2(Math.min(this.plan.width(c) * this.k, this.paper.width))}pt">`).join('')}</colgroup>`;
    const breaks = this.sheet.print.fitHeight === 1 ? [] : this.sheet.print.rowBreaks.filter((b) => b > this.area.r1 && b <= this.area.r2);
    const stretches = (list: number[]) => {
      const out: number[][] = [[]];
      for (const r of list) {
        const cur = out[out.length - 1];
        if (cur.length && breaks.some((b) => b <= r && b > cur[cur.length - 1])) out.push([r]);
        else cur.push(r);
      }
      return out.filter((l) => l.length);
    };
    let html = '';
    for (const s of stretches(before)) html += html ? `${open(true)}${this.bodies(cols, s)}</table></div>` : `${open(false)}${this.bodies(cols, s)}</table>`;
    const head = heads.length ? `<thead>${this.section(cols, heads)}</thead>` : '';
    const parts = stretches(body);
    if (!parts.length && head) html += `${open(false)}${head}</table>`;
    parts.forEach((s, i) => {
      const cut = i > 0 || (!!before.length && breaks.some((b) => b > before[before.length - 1] && b <= (heads[0] ?? s[0])));
      html += `${open(cut)}${head}${this.bodies(cols, s)}</table>${cut ? '</div>' : ''}`;
    });
    return html;
  }

  /** Rows as table bodies: rows held together by a merged cell or a picture stay in one, on one page if they fit. */
  private bodies(cols: number[], rows: number[]): string {
    const spans: [number, number][] = [];
    for (const m of this.sheet.merges) if (m.r2 > m.r1 && m.r2 >= rows[0] && m.r1 <= rows[rows.length - 1]) spans.push([m.r1, m.r2]);
    for (const d of this.sheet.drawings) {
      const last = this.drawingLast(d);
      if (last > d.row) spans.push([d.row, last]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    let html = '';
    let loose: number[] = [];
    const flush = () => {
      if (loose.length) html += `<tbody>${this.section(cols, loose)}</tbody>`;
      loose = [];
    };
    let s = 0;
    for (let i = 0; i < rows.length; ) {
      while (s < spans.length && spans[s][1] < rows[i]) s += 1;
      if (s >= spans.length || spans[s][0] > rows[i]) {
        loose.push(rows[i]);
        i += 1;
        continue;
      }
      let end = spans[s][1];
      for (let j = s + 1; j < spans.length && spans[j][0] <= end; j += 1) end = Math.max(end, spans[j][1]);
      const group: number[] = [];
      while (i < rows.length && rows[i] <= end) group.push(rows[i++]);
      flush();
      html += `<tbody${sum(group, this.height) * this.k < this.paper.height * 0.7 ? ' class="k"' : ''}>${this.section(cols, group)}</tbody>`;
    }
    flush();
    return html;
  }

  /* ---------------------------------------------------------------- cells */

  private section(cols: number[], rows: number[]): string {
    const { sheet } = this;
    const place = new Map(cols.map((c, i) => [c, i]));
    const line = new Map(rows.map((r, i) => [r, i]));
    // Which merged area covers a cell, cut to the rows and columns of this section.
    const merged = new Map<number, { c1: number; c2: number; r1: number; r2: number; m: Range; lead: boolean }>();
    for (const m of sheet.merges) {
      if (m.r2 < rows[0] || m.r1 > rows[rows.length - 1] || m.c2 < cols[0] || m.c1 > cols[cols.length - 1]) continue;
      const rs = rows.filter((r) => r >= m.r1 && r <= m.r2);
      const cs = cols.filter((c) => c >= m.c1 && c <= m.c2);
      if (!rs.length || !cs.length) continue;
      // A title repeated beside other columns can leave a gap: only neighbours join.
      const box = { r1: line.get(rs[0])!, r2: line.get(rs[rs.length - 1])!, c1: place.get(cs[0])!, c2: place.get(cs[0])! + cs.length - 1, m, lead: rs[0] === rows.find((r) => r >= m.r1) && (cs[0] === m.c1 || cs[0] === this.plan.cols.find((c) => c >= m.c1)) };
      for (let r = box.r1; r <= box.r2; r += 1) for (let c = box.c1; c <= box.c2; c += 1) merged.set(r * 16384 + c, box);
    }
    const drawings = new Map<number, Drawing[]>();
    for (const d of sheet.drawings) {
      const row = rows.find((r) => r >= d.row);
      const col = cols.find((c) => c >= d.col);
      if (row === undefined || col === undefined || d.row < this.area.r1 || d.col < this.area.c1 || (row !== d.row && sheet.rowHeight(d.row) !== 0)) continue;
      // On a page of continued columns, a picture belongs to the page where it starts.
      if (col !== d.col && sheet.colWidth(d.col) > 0) continue;
      const moved = { ...d, dx: col === d.col ? d.dx : 0, dy: row === d.row ? d.dy : 0, row, col };
      drawings.set(line.get(row)!, [...(drawings.get(line.get(row)!) ?? []), moved]);
    }

    let html = '';
    rows.forEach((r, y) => {
      const cells = sheet.rows[r];
      const own = sheet.rowHeight(r);
      const widths = cols.map((c) => this.plan.width(c));
      const owner = this.spillRow(cols, widths, r, (i) => merged.has(y * 16384 + i));
      let tds = '';
      for (let i = 0; i < cols.length; ) {
        const box = merged.get(y * 16384 + i);
        let end = i;
        let part: Box;
        let open = false;
        if (box) {
          end = box.c2;
          if (box.r1 !== y || box.c1 !== i) {
            i = end + 1;
            continue;
          }
          const lead = sheet.rows[box.m.r1]?.[box.m.c1];
          part = { cell: box.lead ? lead : undefined, style: lead?.style, r2: box.r2, right: sheet.rows[box.m.r1]?.[box.m.c2]?.style, bottom: sheet.rows[box.m.r2]?.[box.m.c1]?.style, first: true };
        } else {
          const span = owner[i];
          const c = cols[span?.at ?? i];
          if (span) {
            end = span.b;
            open = span.open;
          } else if (!cells?.[c] && !this.lined(r, c) && !this.sheet.blank(r, c)) {
            // Runs of empty cells are one cell: fewer pieces for a long sheet.
            while (end + 1 < cols.length && !cells?.[cols[end + 1]] && !this.lined(r, cols[end + 1]) && !owner[end + 1] && !merged.has(y * 16384 + end + 1) && !this.sheet.blank(r, cols[end + 1])) end += 1;
          }
          const cell = cells?.[c];
          part = { cell, style: cell?.style ?? sheet.blank(r, c), r2: y, first: true };
        }
        const w = sum(range(i, end), (n) => widths[n]);
        const tall = sum(range(y, part.r2), (n) => this.height(rows[n]));
        const over: { d: Drawing; x: number; y: number }[] = [];
        for (let q = y; q <= part.r2; q += 1) {
          for (const d of drawings.get(q) ?? []) {
            const at = place.get(d.col)!;
            if (at < i || at > end) continue;
            over.push({ d, x: sum(range(i, at - 1), (n) => widths[n]) + d.dx, y: sum(range(y, q - 1), (n) => this.height(rows[n])) + d.dy });
          }
        }
        tds += this.cell(part, w, tall, end - i + 1, part.r2 - y + 1, open, over, sum(range(i, cols.length - 1), (n) => widths[n]), r, this.gridSides(r, cols[i], rows[part.r2], cols[end]));
        i = end + 1;
      }
      html += `<tr style="height:${n2((own ?? sheet.defaultRowHeight) * this.k)}pt">${tds}</tr>`;
    });
    return html;
  }

  /** For each column position: the stretch of cells a running text takes, so the lines between them do not cross it. */
  private spillRow(cols: number[], widths: number[], r: number, taken: (i: number) => boolean) {
    const owner: ({ at: number; b: number; open: boolean } | undefined)[] = [];
    const cells = this.sheet.rows[r];
    if (!cells) return owner;
    const free = (i: number, fill: string | undefined) => {
      if (i < 0 || i >= cols.length || owner[i] || taken(i)) return false;
      const c = cells[cols[i]];
      const style = c?.style ?? this.sheet.blank(r, cols[i]);
      return !c?.text && !c?.image && !Object.keys(style?.border ?? {}).length && style?.fill === fill;
    };
    for (let i = 0; i < cols.length; i += 1) {
      const cell = cells[cols[i]];
      if (!cell || taken(i) || owner[i]) continue;
      let a = i;
      let b = i;
      let done = true;
      if (cell.style.h === 'centerContinuous' && cell.text) {
        while (b + 1 < cols.length && !taken(b + 1) && cells[cols[b + 1]] && !cells[cols[b + 1]].text && cells[cols[b + 1]].style.h === 'centerContinuous') b += 1;
      } else if (spills(cell)) {
        const need = contentWidth(cell) * 1.03;
        const fill = cell.style.fill;
        const side = cell.style.h === 'right' ? 'l' : cell.style.h === 'center' ? 'both' : 'r';
        if (Object.keys(cell.style.border).length) {
          // Its own lines stay around the cell; the words run past them.
          done = need <= widths[i];
        } else if (side !== 'both') {
          let left = need - widths[i];
          while (left > 0 && side === 'r' && free(b + 1, fill)) left -= widths[++b];
          while (left > 0 && side === 'l' && free(a - 1, fill)) left -= widths[--a];
          done = left <= 0;
        } else {
          let half = (need - widths[i]) / 2;
          while (half > 0 && free(b + 1, fill) && free(a - 1, fill)) {
            half -= Math.min(widths[b + 1], widths[a - 1]);
            b += 1;
            a -= 1;
          }
        }
        // Over cells of another colour the text still runs on, just not as one cell.
        if (!done && side === 'r' && b + 1 < cols.length && !taken(b + 1) && !cells[cols[b + 1]]?.text) done = true;
      }
      if (a === i && b === i && !spills(cell)) continue;
      const span = { at: i, b, open: done && spills(cell) };
      for (let n = a; n <= b; n += 1) owner[n] = span;
    }
    return owner;
  }

  private cell(box: Box, w: number, h: number, colspan: number, rowspan: number, open: boolean, over: { d: Drawing; x: number; y: number }[], room: number, r: number, lines: string): string {
    const { k } = this;
    const { cell } = box;
    const head = !!this.headStyle && r >= this.headStyle[0] && r <= this.headStyle[1];
    let style = box.style;
    let text = cell?.text ?? '';
    let extra = '';
    if (cell && text) {
      const need = contentWidth(cell);
      if (cell.general && need > w) text = fitNumber(cell, w);
      else if (style?.shrink && need > w) extra += `font-size:${n2(Math.max(4, (style.size * k * w) / need))}pt;`;
    }
    if (cell?.bar) extra += `background:linear-gradient(90deg,${cell.bar.color},#fff ${n2(10 + cell.bar.part * 80)}%,transparent ${n2(10 + cell.bar.part * 80)}%);`;
    if (head && style) style = { ...style, b: true, fill: style.fill ?? '#ececec' };
    // A short row keeps its height: its single line of text is as tall as the row.
    if (text && style && !style.wrap && !style.rot && rowspan === 1 && h < style.size * 1.25) extra += `line-height:${n2(h * k * 0.96)}pt;`;
    const names = [this.look(style, box, cell?.kind ?? 'text', !!text, lines)];
    if (over.length) names.push('d');
    else if (open) names.push('o');
    let inside = '';
    if (text) {
      inside = cell!.runs && style ? cell!.runs.map((run) => `<span style="${this.runCss(run.style ?? style!, style!)}">${escapeHtml(run.text)}</span>`).join('') : escapeHtml(text);
      if (!style?.wrap) inside = inside.replace(/\n/g, ' ');
      if (cell!.left) inside = `<span class="f">${escapeHtml(cell!.left)}</span>${inside}`;
      if (style?.va) inside = `<span style="vertical-align:${style.va};font-size:70%">${inside}</span>`;
      const turn = style?.rot ?? 0;
      if (turn === 255) inside = `<span style="display:inline-block;white-space:pre-line;text-align:center;line-height:1.05">${[...text].map(escapeHtml).join('\n')}</span>`;
      else if (turn >= 45) inside = `<span style="display:inline-block;writing-mode:vertical-rl;${turn <= 90 ? 'transform:rotate(180deg);' : ''}max-height:${n2(h * k)}pt">${inside}</span>`;
    } else if (cell?.image) inside = `<img src="${cell.image}" alt="" style="display:block;margin:auto;max-width:${n2((w - 2) * k)}pt;max-height:${n2((h - 2) * k)}pt;width:auto;height:auto">`;
    if (over.length) {
      if (inside) inside = `<div class="xt">${inside}</div>`;
      const side = this.sheet.rtl ? 'right' : 'left';
      for (const { d, x, y } of over) {
        // A box as large as the picture; what runs off the page is cut there, as Excel does.
        const wide = Math.min(d.w, room - x);
        const cut = wide < d.w - 1 ? 'overflow:hidden;' : '';
        inside += `<div style="position:absolute;${side}:${n2(x * k)}pt;top:${n2(y * k)}pt;width:${n2(wide * k)}pt;height:${n2(d.h * k)}pt;white-space:normal;${cut}">${d.html(k)}</div>`;
      }
    }
    return `<td class="${names.join(' ')}"${colspan > 1 ? ` colspan="${colspan}"` : ''}${rowspan > 1 ? ` rowspan="${rowspan}"` : ''}${extra ? ` style="${extra}"` : ''}>${inside}</td>`;
  }

  private runCss(s: CellStyle, base: CellStyle) {
    return [
      s.font !== base.font ? `font-family:${fontStack(s.font)}` : '',
      s.size !== base.size ? `font-size:${n2(s.size * this.k)}pt` : '',
      s.b !== base.b ? `font-weight:${s.b ? 700 : 400}` : '',
      s.i !== base.i ? `font-style:${s.i ? 'italic' : 'normal'}` : '',
      s.color !== base.color ? `color:${s.color ?? '#000'}` : '',
      s.va ? `vertical-align:${s.va};font-size:${n2(s.size * this.k * 0.7)}pt` : '',
      s.u || s.strike ? `text-decoration:${decoration(s)}` : '',
    ]
      .filter(Boolean)
      .join(';');
  }

  /** The class for a look. */
  private look(style: CellStyle | undefined, box: Box, kind: Cell['kind'], text: boolean, lines: string): string {
    const merged = box.right || box.bottom;
    const key = `${kind}${text}${lines}`;
    let cache = this.looks.get(key);
    if (!cache) this.looks.set(key, (cache = new WeakMap()));
    const known = style && !merged ? cache.get(style) : undefined;
    if (known) return known;
    const { k } = this;
    const border = { ...style?.border, ...(merged ? { r: box.right?.border.r, b: box.bottom?.border.b } : {}) };
    const grid = this.tidy || !style?.fill;
    const rules: string[] = [];
    for (const [side, name] of [['l', 'left'], ['r', 'right'], ['t', 'top'], ['b', 'bottom']] as const) {
      const v = border[side] ?? (grid && lines.includes(side) ? GRID : undefined);
      if (v) rules.push(`border-${name}:${v}`);
    }
    if (style?.fill) rules.push(`background:${style.fill}`);
    if (style && text) {
      const h = style.h ?? (kind === 'number' || kind === 'date' ? 'right' : kind === 'center' ? 'center' : style.rot === 255 || (style.rot ?? 0) >= 45 ? 'center' : 'left');
      const align = /center/i.test(h) ? 'center' : h === 'right' ? 'right' : h === 'justify' || h === 'distributed' ? 'justify' : 'left';
      const indent = (style.indent ?? 0) * 6.75;
      rules.push(
        `font:${style.i ? 'italic ' : ''}${style.b ? '700' : '400'} ${n2(style.size * k)}pt/1.2 ${fontStack(style.font)}`,
        `padding:0 ${n2((PAD + (align === 'right' ? indent : 0)) * k)}pt 0 ${n2((PAD + (align === 'left' ? indent : 0)) * k)}pt`,
        `text-align:${align}`
      );
      if (style.color) rules.push(`color:${style.color}`);
      if (style.u || style.strike) rules.push(`text-decoration:${decoration(style)}`);
      if (style.wrap) rules.push('white-space:pre-wrap;overflow-wrap:break-word');
    }
    if (style?.v && style.v !== 'bottom') rules.push(`vertical-align:${style.v === 'top' || style.v === 'justify' ? 'top' : 'middle'}`);
    const name = this.css.add(rules.join(';'));
    if (style && !merged) cache.set(style, name);
    return name;
  }
}

const decoration = (s: CellStyle) => `${s.u ? 'underline' : ''}${/double/i.test(s.u ?? '') ? ' double' : ''}${s.strike ? `${s.u ? ' ' : ''}line-through` : ''}`;

/** A General number rounded to the decimals its column has room for, as Excel does. */
function fitNumber(cell: Cell, w: number): string {
  const v = cell.num!;
  const digit = textWidth('0', cell.style.size, cell.style.font, !!cell.style.b);
  if (/e/i.test(cell.text)) return v.toExponential(Math.min(5, Math.max(0, Math.floor((w - 2 * PAD) / digit) - 6))).toUpperCase().replace(/E([+-])(\d)$/, 'E$10$2');
  const dot = cell.text.indexOf('.');
  if (dot < 0) return cell.text;
  const spare = Math.floor((w - 2 * PAD - textWidth(cell.text.slice(0, dot + 1), cell.style.size, cell.style.font, !!cell.style.b)) / digit);
  return String(Number(v.toFixed(Math.min(20, Math.max(0, spare)))));
}
