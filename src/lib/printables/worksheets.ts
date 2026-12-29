import {
  CW,
  Ci,
  ML,
  MR,
  MB,
  PW,
  Ln,
  Pa,
  Rc,
  T,
  bool,
  emptyPage,
  fitText,
  nameRow,
  num,
  oneOf,
  pageTitle,
  ri,
  rng,
  shuffle,
  str,
  type Rng,
  type Values,
  footerNote,
  n,
  FONT_BOLD,
} from '@/lib/printables/sheet';

/**
 * Maths worksheets for the Study section: sums, tables, grids, number lines, clocks, fractions, place
 * value and number sense. A seed makes a sheet repeatable; a new seed gives fresh problems.
 */

// ---------------------------------------------------------------------------
// Sums

type Op = '+' | '−' | '×' | '÷';
type Prob = { a: number; b: number; op: Op; ans: number };

function rand(r: Rng, lo: number, hi: number) {
  return ri(r, lo, hi);
}

function makeProblem(r: Rng, op: Op, level: number): Prob {
  switch (op) {
    case '+': {
      const hi = [20, 99, 999, 9999][level - 1];
      const lo = level === 1 ? 1 : Math.pow(10, level - 1);
      const a = rand(r, lo, hi);
      const b = rand(r, lo, hi);
      return { a, b, op, ans: a + b };
    }
    case '−': {
      const hi = [20, 99, 999, 9999][level - 1];
      const lo = level === 1 ? 1 : Math.pow(10, level - 1);
      const a = rand(r, lo, hi);
      const b = rand(r, 1, a);
      return { a, b, op, ans: a - b };
    }
    case '×': {
      const [al, ah, bl, bh] = [
        [2, 10, 2, 10],
        [10, 99, 2, 9],
        [10, 99, 11, 99],
        [100, 999, 11, 99],
      ][level - 1];
      const a = rand(r, al, ah);
      const b = rand(r, bl, bh);
      return { a, b, op, ans: a * b };
    }
    default: {
      const [bl, bh, ql, qh] = [
        [2, 10, 2, 10],
        [2, 9, 10, 99],
        [11, 25, 10, 40],
        [2, 9, 100, 999],
      ][level - 1];
      const b = rand(r, bl, bh);
      const q = rand(r, ql, qh);
      return { a: b * q, b, op, ans: q };
    }
  }
}

export function mathsSheet(v: Values): string[] {
  const opChoice = str(v, 'op', 'add');
  const level = num(v, 'level', 2, 1, 4);
  const count = Math.round(num(v, 'count', 20, 4, 60));
  const layout = str(v, 'layout', 'vertical');
  const seed = num(v, 'seed', 1);
  const r = rng(seed);
  const ops: Op[] = opChoice === 'add' ? ['+'] : opChoice === 'sub' ? ['−'] : opChoice === 'mul' ? ['×'] : opChoice === 'div' ? ['÷'] : ['+', '−', '×', '÷'];
  const probs = Array.from({ length: count }, (_, i) => makeProblem(r, ops.length === 1 ? ops[0] : ops[i % ops.length], level));
  const mixed = ops.length > 1 ? shuffle(probs, r) : probs;

  const title = { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division', mix: 'Mixed sums' }[opChoice] ?? 'Sums';
  const vertical = layout === 'vertical';
  const cols = vertical ? 4 : 2;
  const cellW = CW / cols;
  const rowH = vertical ? 40 : 17;
  const pages: string[] = [];
  const withName = bool(v, 'name', true);

  const head = (suffix: string) => {
    const t = pageTitle(`${title}${suffix}`, undefined);
    return { svg: t.svg + (withName ? nameRow(t.y + 3) : ''), y: t.y + (withName ? 9 : 2) };
  };
  const first = head('');
  const perPage = Math.max(cols, Math.floor((MB - first.y) / rowH)) * cols;
  const rowsFit = Math.floor((MB - first.y) / rowH);

  for (let start = 0; start < mixed.length; start += rowsFit * cols) {
    const h = head(mixed.length > rowsFit * cols ? ` · sheet ${pages.length + 1}` : '');
    let svg = h.svg;
    mixed.slice(start, start + rowsFit * cols).forEach((p, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ML + col * cellW;
      const y = h.y + row * rowH;
      const number = start + i + 1;
      svg += T(`${number}.`, x + 1, y + 4, 3.2, { weight: 700 });
      if (vertical && p.op !== '÷') {
        const right = x + cellW - 9;
        svg += T(String(p.a), right, y + 11, 6.2, { anchor: 'end', weight: 600 });
        svg += T(p.op, x + 8, y + 18.5, 6.2, { weight: 600 });
        svg += T(String(p.b), right, y + 18.5, 6.2, { anchor: 'end', weight: 600 });
        svg += Ln(x + 7, y + 21.5, right + 1, y + 21.5, 0.7);
      } else if (vertical) {
        svg += T(`${p.a} ÷ ${p.b}`, x + cellW / 2, y + 12, 6, { anchor: 'middle', weight: 600 });
        svg += Ln(x + 7, y + 26, x + cellW - 8, y + 26, 0.4);
        svg += T('=', x + 3, y + 25, 4.5);
      } else {
        const y0 = y + 9;
        svg += T(`${p.a} ${p.op} ${p.b} =`, x + 7, y0, 5.6, { weight: 600 });
        svg += Ln(x + 7 + 34, y0 + 0.8, x + cellW - 6, y0 + 0.8, 0.45);
      }
    });
    pages.push(svg);
    void perPage;
  }

  if (bool(v, 'key', true)) {
    const h = pageTitle(`${title} · answers`);
    let svg = h.svg;
    const kc = 5;
    const kw = CW / kc;
    mixed.forEach((p, i) => {
      const col = i % kc;
      const row = Math.floor(i / kc);
      svg += T(`${i + 1}.`, ML + col * kw, h.y + 6 + row * 9, 3.6, { weight: 700 });
      svg += T(String(p.ans), ML + col * kw + 8, h.y + 6 + row * 9, 4.6);
    });
    pages.push(svg);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Tables

export function timesTables(v: Values): string[] {
  const from = Math.round(num(v, 'from', 2, 1, 30));
  const to = Math.max(from, Math.round(num(v, 'to', 10, 1, 30)));
  const upto = Math.round(num(v, 'upto', 10, 5, 20));
  const style = str(v, 'style', 'list');
  const r = rng(num(v, 'seed', 1));
  const cols = 4;
  const cw = CW / cols;
  const lead = style === 'test' ? 7.2 : 6.4;
  const boxH = (upto + 1) * lead + 6;
  const t0 = pageTitle(style === 'list' ? 'Multiplication tables' : style === 'practice' ? 'Table practice · fill in the answers' : 'Table test · write the answers');
  const rowsPerPage = Math.max(1, Math.floor((MB - t0.y) / boxH));
  const tables = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const pages: string[] = [];
  const perPage = rowsPerPage * cols;
  for (let s = 0; s < tables.length; s += perPage) {
    const t = pageTitle(t0.svg ? (style === 'list' ? 'Multiplication tables' : style === 'practice' ? 'Table practice · fill in the answers' : 'Table test · write the answers') : '');
    let svg = t.svg;
    tables.slice(s, s + perPage).forEach((table, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ML + col * cw + 1.5;
      const y = t.y + row * boxH;
      const w = cw - 3;
      svg += Rc(x, y, w, boxH - 3, { sw: 0.5, r: 2 });
      svg += T(`Table of ${table}`, x + w / 2, y + 5.5, 4.2, { anchor: 'middle', weight: 800 });
      svg += Ln(x + 2, y + 7.2, x + w - 2, y + 7.2, 0.4);
      const order = style === 'test' ? shuffle(Array.from({ length: upto }, (_, k) => k + 1), r) : Array.from({ length: upto }, (_, k) => k + 1);
      order.forEach((m, k) => {
        const yy = y + 7.2 + (k + 1) * lead - 0.8;
        const label = `${table} × ${m} =`;
        svg += T(label, x + 3, yy, 3.9, { weight: 600 });
        if (style === 'list') svg += T(String(table * m), x + w - 3, yy, 3.9, { anchor: 'end', weight: 600 });
        else svg += Ln(x + 3 + textWidthPad(label), yy + 0.8, x + w - 3, yy + 0.8, 0.3);
      });
    });
    pages.push(svg);
  }
  return pages;
}

function textWidthPad(label: string) {
  return label.length * 2.15 + 1.5;
}

export function timesGrid(v: Values): string[] {
  const size = Math.round(num(v, 'size', 12, 5, 20));
  const filled = bool(v, 'filled', true);
  const cells = size + 1;
  const cell = Math.min(CW / cells, 15);
  const gridW = cell * cells;
  const t = pageTitle(filled ? `Multiplication grid · 1 to ${size}` : `Fill the multiplication grid · 1 to ${size}`);
  const x0 = (PW - gridW) / 2;
  const y0 = t.y + 4;
  let svg = t.svg;
  const font = Math.min(5, cell * 0.42);
  for (let rr = 0; rr < cells; rr += 1) {
    for (let cc = 0; cc < cells; cc += 1) {
      const x = x0 + cc * cell;
      const y = y0 + rr * cell;
      const header = rr === 0 || cc === 0;
      if (rr === 0 && cc === 0) {
        svg += Rc(x, y, cell, cell, { fill: '#000', sw: 0.4 });
        svg += T('×', x + cell / 2, y + cell / 2 + font * 0.35, font, { anchor: 'middle', weight: 800, fill: '#fff' });
      } else if (header) {
        svg += Rc(x, y, cell, cell, { fill: '#000', sw: 0.4 });
        svg += T(String(rr === 0 ? cc : rr), x + cell / 2, y + cell / 2 + font * 0.35, font, { anchor: 'middle', weight: 800, fill: '#fff' });
      } else {
        svg += Rc(x, y, cell, cell, { sw: 0.35 });
        if (filled) svg += T(String(rr * cc), x + cell / 2, y + cell / 2 + font * 0.33, font * 0.88, { anchor: 'middle', weight: 600 });
      }
    }
  }
  return [svg + footerNote('Find a row and a column: where they meet is the answer.')];
}

// ---------------------------------------------------------------------------
// Number line

export function numberLines(v: Values): string[] {
  const from = Math.round(num(v, 'from', 0, -1000, 1000));
  const step = Math.round(num(v, 'step', 1, 1, 100));
  const mode = str(v, 'mode', 'missing');
  const ticks = Math.round(num(v, 'ticks', 11, 6, 21));
  const lines = Math.round(num(v, 'lines', 8, 3, 12));
  const r = rng(num(v, 'seed', 1));
  const t = pageTitle(mode === 'missing' ? 'Fill in the missing numbers' : mode === 'mark' ? 'Mark the number on the line' : 'Number lines');
  let svg = t.svg;
  const gap = (MB - t.y) / lines;
  const x0 = ML + 6;
  const x1 = MR - 6;
  const dx = (x1 - x0) / (ticks - 1);
  for (let i = 0; i < lines; i += 1) {
    const y = t.y + gap * i + gap * 0.62;
    const start = mode === 'plain' ? from : from + ri(r, 0, 9) * step;
    svg += Ln(x0 - 4, y, x1 + 4, y, 0.7);
    svg += Pa(`M${n(x1 + 4)} ${n(y)}l-2.2 -1.3M${n(x1 + 4)} ${n(y)}l-2.2 1.3`, { sw: 0.5 });
    svg += Pa(`M${n(x0 - 4)} ${n(y)}l2.2 -1.3M${n(x0 - 4)} ${n(y)}l2.2 1.3`, { sw: 0.5 });
    const hide = new Set<number>();
    if (mode === 'missing') {
      while (hide.size < Math.min(ticks - 3, Math.ceil(ticks / 2))) hide.add(ri(r, 0, ticks - 1));
    }
    const target = ri(r, 1, ticks - 2);
    for (let k = 0; k < ticks; k += 1) {
      const x = x0 + k * dx;
      svg += Ln(x, y - 2.2, x, y + 2.2, 0.6);
      const value = start + k * step;
      if (mode === 'missing') {
        if (hide.has(k)) svg += Rc(x - 4, y + 4, 8, 6.4, { sw: 0.4, r: 1 });
        else svg += T(String(value), x, y + 8.5, 4, { anchor: 'middle', weight: 700 });
      } else if (mode === 'mark') {
        if (k === 0 || k === ticks - 1 || k % 5 === 0) svg += T(String(value), x, y + 8.5, 3.8, { anchor: 'middle', weight: 700 });
      } else {
        svg += T(String(value), x, y + 8.5, 3.8, { anchor: 'middle', weight: 700 });
      }
    }
    if (mode === 'mark') {
      svg += T(`Mark ${start + target * step} with a dot`, x0, y - 6.5, 3.8, { weight: 600 });
    }
  }
  return [svg];
}

// ---------------------------------------------------------------------------
// Clocks

function clockFace(cx: number, cy: number, R: number, h: number | null, m: number | null) {
  let svg = Ci(cx, cy, R, { sw: 0.9 }) + Ci(cx, cy, R * 0.95, { sw: 0.3 });
  for (let i = 0; i < 60; i += 1) {
    const a = (i * 6 * Math.PI) / 180;
    const major = i % 5 === 0;
    const r0 = R * (major ? 0.86 : 0.91);
    svg += Ln(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0, cx + Math.sin(a) * R * 0.95, cy - Math.cos(a) * R * 0.95, major ? 0.5 : 0.25);
  }
  for (let i = 1; i <= 12; i += 1) {
    const a = (i * 30 * Math.PI) / 180;
    svg += T(String(i), cx + Math.sin(a) * R * 0.72, cy - Math.cos(a) * R * 0.72 + R * 0.11, R * 0.28, { anchor: 'middle', weight: 800 });
  }
  if (h !== null && m !== null) {
    const ma = (m * 6 * Math.PI) / 180;
    const ha = (((h % 12) * 30 + m * 0.5) * Math.PI) / 180;
    svg += Ln(cx, cy, cx + Math.sin(ha) * R * 0.5, cy - Math.cos(ha) * R * 0.5, 1.6);
    svg += Ln(cx, cy, cx + Math.sin(ma) * R * 0.78, cy - Math.cos(ma) * R * 0.78, 0.9);
  }
  return svg + Ci(cx, cy, 1.3, { fill: '#000' });
}

export function clockSheet(v: Values): string[] {
  const per = Math.round(num(v, 'per', 9, 4, 12));
  const precision = str(v, 'precision', 'quarter');
  const mode = str(v, 'mode', 'read');
  const r = rng(num(v, 'seed', 1));
  const cols = per <= 6 ? 2 : 3;
  const rows = Math.ceil(per / cols);
  const t = pageTitle(mode === 'read' ? 'What time is it?' : 'Draw the hands on the clock');
  const nameBlock = bool(v, 'name', true) ? nameRow(t.y + 3) : '';
  const top = t.y + (bool(v, 'name', true) ? 8 : 0);
  const cellW = CW / cols;
  const cellH = (MB - top) / rows;
  const R = Math.min(cellW / 2 - 6, (cellH - 14) / 2);
  const mins = precision === 'hour' ? [0] : precision === 'half' ? [0, 30] : precision === 'quarter' ? [0, 15, 30, 45] : Array.from({ length: 12 }, (_, i) => i * 5);
  const times = Array.from({ length: per }, () => ({ h: ri(r, 1, 12), m: oneOf(mins, r) }));
  const fmt = (x: { h: number; m: number }) => `${x.h}:${String(x.m).padStart(2, '0')}`;
  let svg = t.svg + nameBlock;
  times.forEach((time, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = ML + col * cellW + cellW / 2;
    const cy = top + row * cellH + R + 3;
    svg += T(`${i + 1}.`, cx - cellW / 2 + 2, cy - R + 2, 3.4, { weight: 700 });
    if (mode === 'read') {
      svg += clockFace(cx, cy, R, time.h, time.m);
      svg += T('Time:', cx - R * 0.8, cy + R + 7, 3.8, { weight: 700 });
      svg += Ln(cx - R * 0.8 + 12, cy + R + 7.8, cx + R * 0.8, cy + R + 7.8, 0.4);
    } else {
      svg += clockFace(cx, cy, R, null, null);
      svg += T(fmt(time), cx, cy + R + 7.5, 5, { anchor: 'middle', weight: 800 });
    }
  });
  const pages = [svg];
  if (bool(v, 'key', true)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    times.forEach((time, i) => {
      ks += T(`${i + 1}.  ${fmt(time)}`, ML + (i % 4) * (CW / 4), k.y + 6 + Math.floor(i / 4) * 9, 4.4, { weight: 600 });
    });
    pages.push(ks);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Fractions

function pie(cx: number, cy: number, R: number, den: number, shaded: number) {
  let svg = '';
  for (let i = 0; i < shaded; i += 1) {
    const a0 = ((i * 360) / den - 90) * (Math.PI / 180);
    const a1 = (((i + 1) * 360) / den - 90) * (Math.PI / 180);
    const large = 360 / den > 180 ? 1 : 0;
    svg += `<path d="M${n(cx)} ${n(cy)}L${n(cx + R * Math.cos(a0))} ${n(cy + R * Math.sin(a0))}A${n(R)} ${n(R)} 0 ${large} 1 ${n(cx + R * Math.cos(a1))} ${n(cy + R * Math.sin(a1))}Z" fill="#000" stroke="#000" stroke-width="0.4"/>`;
  }
  svg += Ci(cx, cy, R, { sw: 0.7 });
  if (den > 1) {
    for (let i = 0; i < den; i += 1) {
      const a = ((i * 360) / den - 90) * (Math.PI / 180);
      svg += Ln(cx, cy, cx + R * Math.cos(a), cy + R * Math.sin(a), 0.5);
    }
  }
  return svg;
}

function bar(x: number, y: number, w: number, h: number, den: number, shaded: number) {
  let svg = '';
  for (let i = 0; i < den; i += 1) {
    svg += Rc(x + (i * w) / den, y, w / den, h, { sw: 0.5, fill: i < shaded ? '#000' : 'none' });
  }
  return svg;
}

export function fractionSheet(v: Values): string[] {
  const mode = str(v, 'mode', 'name');
  const shape = str(v, 'shape', 'mixed');
  const maxDen = Math.round(num(v, 'maxden', 8, 4, 12));
  const count = Math.round(num(v, 'count', 9, 4, 12));
  const r = rng(num(v, 'seed', 1));
  const cols = 3;
  const rows = Math.ceil(count / cols);
  const t = pageTitle(mode === 'name' ? 'Write the fraction that is shaded' : 'Shade the fraction');
  const top = t.y + (bool(v, 'name', true) ? 8 : 0);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  const cellW = CW / cols;
  const cellH = (MB - top) / rows;
  const items = Array.from({ length: count }, () => {
    const den = ri(r, 2, maxDen);
    return { den, num: ri(r, 1, den - 1), kind: shape === 'mixed' ? (r() < 0.5 ? 'pie' : 'bar') : shape };
  });
  items.forEach((it, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = ML + col * cellW;
    const y = top + row * cellH;
    const cx = x + cellW / 2;
    const size = Math.min(cellW - 14, cellH - 22, 44);
    svg += T(`${i + 1}.`, x + 1, y + 4, 3.4, { weight: 700 });
    const shadedCount = mode === 'name' ? it.num : 0;
    if (it.kind === 'pie') svg += pie(cx, y + 3 + size / 2 + 3, size / 2, it.den, shadedCount);
    else svg += bar(cx - size / 2 - 3, y + 8 + size / 4, size + 6, size / 2.2, it.den, shadedCount);
    const fy = y + size + 15;
    if (mode === 'name') {
      svg += Rc(cx - 5, fy - 6, 10, 6.5, { sw: 0.4, r: 1 });
      svg += Ln(cx - 6, fy + 1.4, cx + 6, fy + 1.4, 0.6);
      svg += Rc(cx - 5, fy + 2.4, 10, 6.5, { sw: 0.4, r: 1 });
    } else {
      svg += T(`${it.num}/${it.den}`, cx, fy + 4, 7, { anchor: 'middle', weight: 800 });
    }
  });
  const pages = [svg];
  if (bool(v, 'key', true)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    items.forEach((it, i) => {
      ks += T(`${i + 1}.  ${it.num}/${it.den}`, ML + (i % 4) * (CW / 4), k.y + 6 + Math.floor(i / 4) * 9, 4.6, { weight: 600 });
    });
    pages.push(ks);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Place value

function indian(value: number) {
  const s = String(value);
  if (s.length <= 3) return s;
  const last = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last}`;
}
function international(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function placeValueSheet(v: Values): string[] {
  const mode = str(v, 'mode', 'expand');
  const digits = Math.round(num(v, 'digits', 4, 2, 7));
  const system = str(v, 'system', 'indian');
  const count = Math.round(num(v, 'count', 10, 4, 14));
  const r = rng(num(v, 'seed', 1));
  const fmt = system === 'indian' ? indian : international;
  const values = Array.from({ length: count }, () => ri(r, Math.pow(10, digits - 1), Math.pow(10, digits) - 1));
  const names = system === 'indian' ? ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Lakhs', 'Ten lakhs'] : ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Hundred thousands', 'Millions'];
  const short = system === 'indian' ? ['O', 'T', 'H', 'Th', 'TTh', 'L', 'TL'] : ['O', 'T', 'H', 'Th', 'TTh', 'HTh', 'M'];
  const t = pageTitle(mode === 'expand' ? 'Write in expanded form' : 'Place value chart', mode === 'expand' ? '4,567 = 4000 + 500 + 60 + 7' : undefined);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  let y = t.y + (bool(v, 'name', true) ? 12 : 4);
  const key: string[] = [];
  if (mode === 'expand') {
    const rowH = Math.min(22, (MB - y) / count);
    values.forEach((value, i) => {
      const parts: number[] = [];
      String(value)
        .split('')
        .forEach((d, k, all) => {
          if (d !== '0') parts.push(Number(d) * Math.pow(10, all.length - k - 1));
        });
      svg += T(`${i + 1}.  ${fmt(value)}  =`, ML, y + rowH * 0.6, 5.2, { weight: 700 });
      const start = ML + 58;
      const boxW = Math.min(24, (MR - start - 8 * (parts.length - 1)) / parts.length);
      parts.forEach((_, k) => {
        svg += Ln(start + k * (boxW + 8), y + rowH * 0.62 + 1, start + k * (boxW + 8) + boxW, y + rowH * 0.62 + 1, 0.4);
        if (k < parts.length - 1) svg += T('+', start + k * (boxW + 8) + boxW + 4, y + rowH * 0.6, 5, { anchor: 'middle', weight: 700 });
      });
      key.push(`${i + 1}. ${fmt(value)} = ${parts.join(' + ')}`);
      y += rowH;
    });
  } else {
    const colW = Math.min(20, (CW - 36) / digits);
    const x0 = ML + 36;
    // Header row.
    for (let k = 0; k < digits; k += 1) {
      const x = x0 + (digits - 1 - k) * colW;
      svg += Rc(x, y, colW, 11, { fill: '#000', sw: 0.4 });
      svg += T(short[k], x + colW / 2, y + 7, 3.6, { anchor: 'middle', weight: 800, fill: '#fff' });
    }
    y += 11;
    const rowH = Math.min(18, (MB - y - 12) / count);
    values.forEach((value, i) => {
      svg += T(`${i + 1}.  ${fmt(value)}`, ML, y + rowH * 0.62, 4.6, { weight: 700 });
      for (let k = 0; k < digits; k += 1) svg += Rc(x0 + k * colW, y, colW, rowH, { sw: 0.35 });
      key.push(`${i + 1}. ${fmt(value)} = ${String(value).split('').map((d, k, all) => `${short[all.length - k - 1]} ${d}`).join('  ·  ')}`);
      y += rowH;
    });
    svg += T(`${names.slice(0, digits).reverse().join(' · ')}`.slice(0, 90), PW / 2, MB + 3, 2.6, { anchor: 'middle' });
  }
  if (!bool(v, 'key', true)) return [svg];
  const k = pageTitle('Place value · answers');
  return [svg, k.svg + key.map((line, i) => T(line, ML, k.y + 8 + i * 11, 4.6, { weight: 600 })).join('')];
}

// ---------------------------------------------------------------------------
// Number sense: compare, order, skip-counting gaps

export function numberSense(v: Values): string[] {
  const mode = str(v, 'mode', 'compare');
  const digits = Math.round(num(v, 'digits', 2, 1, 4));
  const r = rng(num(v, 'seed', 1));
  const lo = digits === 1 ? 1 : Math.pow(10, digits - 1);
  const hi = Math.pow(10, digits) - 1;
  const title = { compare: 'Write >, < or =', 'order-up': 'Write in ascending order (smallest first)', 'order-down': 'Write in descending order (biggest first)', skip: 'Fill the missing numbers' }[mode] ?? 'Number sense';
  const t = pageTitle(title);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  const top = t.y + (bool(v, 'name', true) ? 10 : 2);
  const key: string[] = [];
  if (mode === 'compare') {
    const cols = 3;
    const rowH = 15;
    const rows = Math.floor((MB - top) / rowH);
    const cw = CW / cols;
    for (let i = 0; i < rows * cols; i += 1) {
      const a = ri(r, lo, hi);
      const b = r() < 0.15 ? a : ri(r, lo, hi);
      const x = ML + (i % cols) * cw;
      const y = top + Math.floor(i / cols) * rowH + 9;
      svg += T(String(a), x + 13, y, 6, { anchor: 'end', weight: 600 });
      svg += Ci(x + 22, y - 2, 4.8, { sw: 0.5 });
      svg += T(String(b), x + 31, y, 6, { weight: 600 });
      key.push(`${i + 1}. ${a} ${a > b ? '>' : a < b ? '<' : '='} ${b}`);
    }
  } else if (mode === 'skip') {
    const step = Math.round(num(v, 'step', 5, 1, 100));
    const rowH = 17;
    const rows = Math.floor((MB - top) / rowH);
    for (let i = 0; i < rows; i += 1) {
      const start = ri(r, 0, 20) * step;
      const hide = new Set<number>();
      while (hide.size < 3) hide.add(ri(r, 0, 7));
      const y = top + i * rowH + 8;
      const cw = CW / 8;
      for (let k = 0; k < 8; k += 1) {
        const x = ML + k * cw;
        svg += Rc(x + 0.8, y - 6, cw - 1.6, 9.5, { sw: 0.4, r: 1 });
        if (!hide.has(k)) svg += T(String(start + k * step), x + cw / 2, y, 4.8, { anchor: 'middle', weight: 700 });
      }
      key.push(`${i + 1}. ${Array.from({ length: 8 }, (_, k) => start + k * step).join(', ')}`);
    }
  } else {
    const per = 5;
    const rowH = 25;
    const rows = Math.floor((MB - top) / rowH);
    for (let i = 0; i < rows; i += 1) {
      const set = Array.from({ length: per }, () => ri(r, lo, hi));
      const y = top + i * rowH + 7;
      svg += T(`${i + 1}.`, ML, y, 3.6, { weight: 700 });
      set.forEach((value, k) => {
        svg += T(String(value), ML + 10 + k * 33, y, 6, { weight: 600 });
        if (k < per - 1) svg += T(',', ML + 10 + k * 33 + textW(String(value)), y, 6);
      });
      for (let k = 0; k < per; k += 1) svg += Ln(ML + 10 + k * 33, y + 11.5, ML + 10 + k * 33 + 27, y + 11.5, 0.4);
      const sorted = [...set].sort((a, b) => (mode === 'order-up' ? a - b : b - a));
      key.push(`${i + 1}. ${sorted.join(', ')}`);
    }
  }
  const pages = [svg];
  if (bool(v, 'key', true) && key.length) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    const kc = mode === 'order-up' || mode === 'order-down' || mode === 'skip' ? 1 : 3;
    key.forEach((line, i) => {
      const per = Math.ceil(key.length / kc);
      ks += T(line, ML + Math.floor(i / per) * (CW / kc), k.y + 6 + (i % per) * 7.5, mode === 'skip' ? 4 : 4.4, { weight: 600 });
    });
    pages.push(ks);
  }
  return pages.length ? pages : [emptyPage('Nothing to print')];
}

function textW(s: string) {
  return s.length * 3.5 + 1;
}

export { FONT_BOLD, fitText };
