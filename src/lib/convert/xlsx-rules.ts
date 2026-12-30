import { parseRange, tint, type ColorReader, type PartStyle } from './xlsx-parts';
import type { Cell, CellStyle, Range, Sides } from './xlsx-model';
import { child, children, textOf, type XmlElement } from './xml';

/**
 * Looks that are not stored on the cells: "Format as table" styles and conditional formatting. Both change the
 * cells of the sheet in place.
 */

type Target = { rows: (Cell[] | undefined)[]; base: CellStyle; dxfs: PartStyle[] };

function cellAt(target: Target, r: number, c: number): Cell {
  const row = (target.rows[r] ??= []);
  return (row[c] ??= { text: '', style: target.base, kind: 'text' });
}

/* ------------------------------------------------------------------ tables */

type TableLook = { all?: PartStyle; head: PartStyle; band?: PartStyle; other?: PartStyle; total: PartStyle; rowLine?: string; colLine?: string; outline?: string };

/** Excel's built-in table styles (they are not in the file), from their family and number. */
function tableLook(name: string, theme: Record<string, string>): TableLook | null {
  const m = /^TableStyle(Light|Medium|Dark)(\d+)$/.exec(name);
  if (!m) return null;
  const n = Number(m[2]) - 1;
  const group = Math.floor(n / 7);
  const accent = n % 7 === 0 ? theme.dk1 : theme[`accent${n % 7}`];
  const light = (t: number) => `#${tint(accent, t)}`;
  const solid = `#${accent}`;
  const white = '#ffffff';
  const line = (color: string, w = 0.75) => `${w}pt solid ${color}`;
  if (m[1] === 'Light') {
    if (group === 0) return { head: { b: true, border: { t: line(solid), b: line(solid) } }, band: { fill: light(0.8) }, total: { b: true, border: { t: line(solid), b: line(solid) } }, outline: undefined };
    if (group === 1) return { head: { b: true, color: white, fill: solid }, rowLine: line(solid), outline: line(solid), total: { b: true, border: { t: `2.25pt double ${solid}` } } };
    return { head: { b: true, border: { b: line(solid, 1.5) } }, band: { fill: light(0.8) }, rowLine: line(solid), colLine: line(solid), outline: line(solid), total: { b: true, border: { t: `2.25pt double ${solid}` } } };
  }
  if (m[1] === 'Medium') {
    if (group === 0) return { head: { b: true, color: white, fill: solid }, band: { fill: light(0.8) }, rowLine: line(light(0.4)), outline: line(light(0.4)), total: { b: true, border: { t: `2.25pt double ${solid}` } } };
    if (group === 1) return { head: { b: true, color: white, fill: solid, border: { b: line(white, 2.25) } }, band: { fill: light(0.6) }, other: { fill: light(0.8) }, rowLine: line(white), colLine: line(white), total: { b: true, color: white, fill: solid, border: { t: line(white, 2.25) } } };
    if (group === 2) return { head: { b: true, color: white, fill: solid, border: { t: line('#000000', 1.5), b: line('#000000', 1.5) } }, band: { fill: '#d9d9d9' }, total: { b: true, border: { t: '2.25pt double #000000' } } };
    return { head: { b: true, fill: light(0.8) }, band: { fill: light(0.6) }, other: { fill: light(0.8) }, rowLine: line(light(0.4)), colLine: line(light(0.4)), outline: line(light(0.4)), total: { b: true, fill: light(0.8), border: { t: line(solid, 1.5) } } };
  }
  return { all: { color: n < 7 ? white : undefined }, head: { b: true, color: white, fill: '#000000' }, band: { fill: n < 7 ? `#${tint(accent, -0.25)}` : light(0.6) }, other: { fill: n < 7 ? solid : light(0.8) }, total: { b: true, border: { t: `2.25pt double ${n < 7 ? white : '#000000'}` } } };
}

export function applyTables(target: Target, tables: XmlElement[], theme: Record<string, string>): Range[] {
  const out: Range[] = [];
  const dark = (c: string | undefined) => !c || c === target.base.color || /^#0{6}$/.test(c);
  for (const table of tables) {
    const range = parseRange(table.attrs.ref ?? '');
    const info = child(table, 'tableStyleInfo');
    const look = tableLook(info?.attrs.name ?? '', theme);
    if (!range || !look) continue;
    out.push(range);
    const heads = Number(table.attrs.headerRowCount ?? 1);
    const totals = Number(table.attrs.totalsRowCount ?? 0);
    const stripes = info?.attrs.showRowStripes === '1';
    const bold = { first: info?.attrs.showFirstColumn === '1', last: info?.attrs.showLastColumn === '1' };
    for (let r = range.r1; r <= Math.min(range.r2, range.r1 + 20000); r += 1) {
      const head = r < range.r1 + heads;
      const total = r > range.r2 - totals;
      const odd = (r - range.r1 - heads) % 2 === 0;
      const part = head ? look.head : total ? look.total : (stripes && odd ? look.band : look.other) ?? {};
      for (let c = range.c1; c <= range.c2; c += 1) {
        const cell = cellAt(target, r, c);
        const own = cell.style;
        const border: Sides = {
          t: r === range.r1 ? look.outline : look.rowLine,
          b: r === range.r2 ? look.outline : look.rowLine,
          l: c === range.c1 ? look.outline : look.colLine,
          r: c === range.c2 ? look.outline : look.colLine,
          ...part.border,
        };
        const b = part.b || (c === range.c1 && bold.first) || (c === range.c2 && bold.last);
        // What the author set on the cell itself wins.
        cell.style = { ...own, fill: own.fill ?? part.fill, b: own.b || b, color: dark(own.color) ? (part.color ?? look.all?.color ?? own.color) : own.color, border: { ...pick(border), ...own.border } };
      }
    }
  }
  return out;
}

const pick = (s: Sides): Sides => {
  const out: Sides = {};
  for (const k of ['l', 'r', 't', 'b'] as const) if (s[k]) out[k] = s[k];
  return out;
};

/* ------------------------------------------------------------------ conditional formatting */

type Value = number | string;
/** A constant or a cell reference; references move with the cell unless they have $. */
type Operand = (r: number, c: number) => Value | undefined;

function operand(target: Target, text: string | undefined, from: Range): Operand | null {
  const t = (text ?? '').trim();
  if (/^[-+]?[\d.]+(e[-+]?\d+)?%?$/i.test(t)) {
    const v = t.endsWith('%') ? parseFloat(t) / 100 : Number(t);
    return () => v;
  }
  if (/^"[^"]*"$/.test(t)) return () => t.slice(1, -1);
  const ref = /^(\$?)([A-Z]{1,3})(\$?)(\d+)$/i.exec(t);
  if (!ref) return null;
  const at = parseRange(t)!;
  return (r, c) => valueOf(target.rows[at.r1 + (ref[3] ? 0 : r - from.r1)]?.[at.c1 + (ref[1] ? 0 : c - from.c1)]);
}

const valueOf = (cell: Cell | undefined): Value | undefined => (cell ? (cell.num ?? (cell.text || undefined)) : undefined);

function compare(op: string, a: Value | undefined, b: Value | undefined): boolean {
  const x = a ?? (typeof b === 'number' ? 0 : '');
  const y = b ?? (typeof x === 'number' ? 0 : '');
  // Any text sorts after any number.
  const order = typeof x === 'number' && typeof y === 'number' ? x - y : typeof x === typeof y ? String(x).toLowerCase().localeCompare(String(y).toLowerCase()) : typeof x === 'string' ? 1 : -1;
  switch (op) {
    case 'lessThan': case '<': return order < 0;
    case 'lessThanOrEqual': case '<=': return order <= 0;
    case 'greaterThan': case '>': return order > 0;
    case 'greaterThanOrEqual': case '>=': return order >= 0;
    case 'notEqual': case '<>': return order !== 0;
    default: return order === 0;
  }
}

type Test = (cell: Cell | undefined, r: number, c: number) => boolean;

/** What a rule of the "show this look when…" kinds tests; null when it cannot be worked out. */
function testOf(target: Target, rule: XmlElement, cells: Cell[], from: Range): Test | null {
  const formulas = children(rule, 'formula').map(textOf);
  const text = (rule.attrs.text ?? '').toLowerCase();
  const numbers = () => cells.map((c) => c.num).filter((v): v is number => v !== undefined);
  switch (rule.attrs.type) {
    case 'cellIs': {
      const op = rule.attrs.operator ?? 'equal';
      const a = operand(target, formulas[0], from);
      if (!a) return null;
      if (op === 'between' || op === 'notBetween') {
        const b = operand(target, formulas[1], from);
        if (!b) return null;
        return (cell, r, c) => {
          const v = valueOf(cell);
          return v !== undefined && (compare('>=', v, a(r, c)) && compare('<=', v, b(r, c))) === (op === 'between');
        };
      }
      return (cell, r, c) => compare(op, valueOf(cell), a(r, c));
    }
    case 'containsText': return (cell) => !!cell?.text.toLowerCase().includes(text);
    case 'notContainsText': return (cell) => !cell?.text.toLowerCase().includes(text);
    case 'beginsWith': return (cell) => !!cell?.text.toLowerCase().startsWith(text);
    case 'endsWith': return (cell) => !!cell?.text.toLowerCase().endsWith(text);
    case 'containsBlanks': return (cell) => !cell?.text.trim();
    case 'notContainsBlanks': return (cell) => !!cell?.text.trim();
    case 'duplicateValues': case 'uniqueValues': {
      const count = new Map<string, number>();
      for (const c of cells) if (c.text) count.set(c.text.toLowerCase(), (count.get(c.text.toLowerCase()) ?? 0) + 1);
      const wantMany = rule.attrs.type === 'duplicateValues';
      return (cell) => !!cell?.text && (count.get(cell.text.toLowerCase())! > 1) === wantMany;
    }
    case 'top10': {
      const sorted = numbers().sort((a, b) => (rule.attrs.bottom === '1' ? a - b : b - a));
      const n = Number(rule.attrs.rank ?? 10);
      const last = sorted[Math.min(sorted.length, Math.max(1, rule.attrs.percent === '1' ? Math.floor((sorted.length * n) / 100) : n)) - 1];
      return (cell) => cell?.num !== undefined && last !== undefined && (rule.attrs.bottom === '1' ? cell.num <= last : cell.num >= last);
    }
    case 'aboveAverage': {
      if (rule.attrs.stdDev) return null;
      const all = numbers();
      const mean = all.reduce((s, v) => s + v, 0) / (all.length || 1);
      const below = rule.attrs.aboveAverage === '0';
      const same = rule.attrs.equalAverage === '1';
      return (cell) => cell?.num !== undefined && ((same && cell.num === mean) || (below ? cell.num < mean : cell.num > mean));
    }
    case 'expression': {
      const f = (formulas[0] ?? '').replace(/^=/, '').trim();
      const mod = /^MOD\((ROW|COLUMN)\(\),(\d+)\)=(\d+)$/i.exec(f.replace(/\s/g, ''));
      if (mod) return (_, r, c) => ((/row/i.test(mod[1]) ? r : c) + 1) % Number(mod[2]) === Number(mod[3]);
      const m = /^([^<>=]+?)\s*(<=|>=|<>|=|<|>)\s*([^<>=]+)$/.exec(f);
      const a = m && operand(target, m[1], from);
      const b = m && operand(target, m[3], from);
      return a && b ? (_, r, c) => compare(m[2], a(r, c), b(r, c)) : null;
    }
    default:
      return null;
  }
}

function threshold(cfvo: XmlElement | undefined, sorted: number[]): number {
  const v = Number(cfvo?.attrs.val ?? 0);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  switch (cfvo?.attrs.type) {
    case 'num': return v;
    case 'max': case 'autoMax': return max;
    case 'percent': return min + ((max - min) * v) / 100;
    case 'percentile': {
      const i = ((sorted.length - 1) * v) / 100;
      const lo = sorted[Math.floor(i)];
      return lo + (sorted[Math.ceil(i)] - lo) * (i % 1);
    }
    default: return min;
  }
}

const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;

/** Returns false when some rule could not be worked out. */
export function applyConditional(target: Target, blocks: XmlElement[], color: ColorReader): boolean {
  let complete = true;
  const rules: { rule: XmlElement; ranges: Range[] }[] = [];
  for (const block of blocks) {
    const ranges = (block.attrs.sqref ?? '').split(/\s+/).map(parseRange).filter((r): r is Range => !!r);
    if (ranges.length) for (const rule of children(block, 'cfRule')) rules.push({ rule, ranges });
  }
  // The most important rule (lowest priority number) is applied last, so it wins.
  rules.sort((a, b) => Number(b.rule.attrs.priority ?? 0) - Number(a.rule.attrs.priority ?? 0));
  const painted: (() => void)[] = [];
  for (const { rule, ranges } of rules) {
    const each = (visit: (cell: Cell | undefined, r: number, c: number) => void) => {
      for (const g of ranges) {
        const last = Math.min(g.r2, target.rows.length - 1);
        for (let r = g.r1; r <= last; r += 1) for (let c = g.c1; c <= Math.min(g.c2, g.c1 + 400); c += 1) visit(target.rows[r]?.[c], r, c);
      }
    };
    const cells: Cell[] = [];
    each((cell) => cell && cells.push(cell));
    const scale = child(rule, 'colorScale') ?? child(rule, 'dataBar');
    if (scale) {
      const sorted = cells.map((c) => c.num).filter((v): v is number => v !== undefined).sort((a, b) => a - b);
      if (!sorted.length) continue;
      const stops = children(scale, 'cfvo').map((v) => threshold(v, sorted));
      const colors = children(scale, 'color').map((c) => color(c) ?? '#ffffff');
      if (rule.attrs.type === 'dataBar') {
        const span = stops[1] - stops[0] || 1;
        for (const cell of cells) if (cell.num !== undefined) cell.bar = { color: colors[0] ?? '#638ec6', part: Math.min(1, Math.max(0, (cell.num - stops[0]) / span)) };
        continue;
      }
      for (const cell of cells) {
        if (cell.num === undefined) continue;
        let i = 0;
        while (i < stops.length - 2 && cell.num > stops[i + 1]) i += 1;
        const t = Math.min(1, Math.max(0, (cell.num - stops[i]) / (stops[i + 1] - stops[i] || 1)));
        cell.style = { ...cell.style, fill: mix(colors[i], colors[i + 1] ?? colors[i], t) };
      }
      continue;
    }
    const look = target.dxfs[Number(rule.attrs.dxfId ?? -1)];
    if (rule.attrs.type === 'iconSet') {
      complete = false;
      continue;
    }
    if (!look) continue;
    const test = testOf(target, rule, cells, ranges[0]);
    if (!test) {
      complete = false;
      continue;
    }
    each((cell, r, c) => {
      if (!test(cell, r, c)) return;
      // An empty cell in a coloured row is coloured too.
      if (!cell && !look.fill && !Object.keys(look.border ?? {}).length) return;
      painted.push(() => {
        const at = cellAt(target, r, c);
        at.style = { ...at.style, ...look, border: { ...at.style.border, ...look.border } };
      });
    });
  }
  for (const paint of painted) paint();
  return complete;
}
