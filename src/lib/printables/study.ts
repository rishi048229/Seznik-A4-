import {
  CW,
  Ci,
  Ln,
  ML,
  MB,
  MR,
  MT,
  PW,
  Pa,
  Rc,
  T,
  bool,
  box,
  emptyPage,
  fitText,
  lines,
  n,
  nameRow,
  num,
  pageTitle,
  para,
  poly,
  starPoints,
  str,
  textWidth,
  wrapLines,
  type Values,
  footerNote,
  CURSIVE_DOTS,
  canCursive,
  cursiveLines,
  cursiveRow,
  cursiveSize,
} from '@/lib/printables/sheet';

/**
 * Study printables: timetables, planners, exam papers and OMR sheets, notes templates, handwriting
 * practice and flashcards. Everything is SVG in page millimetres, black only.
 */

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function parseDate(text: string): Date | null {
  const s = text.trim();
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s);
  if (m) {
    const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
    return new Date(year, Number(m[2]) - 1, Number(m[1]));
  }
  return null;
}

function dateText(d: Date) {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Generic table, paginated

type Cell = string | { box: true } | { stars: number } | { line: true };

type TableOpts = {
  title: string;
  subtitle?: string;
  name?: boolean;
  headers: string[];
  /** Column shares of the width; they should add up to 1. */
  widths: number[];
  rows: Cell[][];
  rowH: number;
  minRows?: number;
  size?: number;
  center?: number[];
  footer?: string;
  headerH?: number;
};

function tablePages(o: TableOpts): string[] {
  const rows = [...o.rows];
  while (rows.length < (o.minRows ?? 0)) rows.push(o.headers.map(() => ''));
  const first = pageTitle(o.title, o.subtitle);
  const top = first.y + (o.name ? 9 : 0);
  const headerH = o.headerH ?? 9;
  const perPage = Math.max(1, Math.floor((MB - top - headerH - (o.footer ? 6 : 0)) / o.rowH));
  const pages: string[] = [];
  const xs: number[] = [ML];
  o.widths.forEach((w) => xs.push(xs[xs.length - 1] + w * CW));
  const size = o.size ?? 4.2;
  for (let s = 0; s < Math.max(rows.length, 1); s += perPage) {
    const t = pageTitle(o.title, o.subtitle);
    let svg = t.svg + (o.name ? nameRow(t.y + 3) : '');
    const chunk = rows.slice(s, s + perPage);
    const h = headerH + chunk.length * o.rowH;
    svg += Rc(ML, top, CW, h, { sw: 0.8 }) + Rc(ML, top, CW, headerH, { fill: '#000', sw: 0 });
    o.headers.forEach((header, c) => {
      svg += fitText(header, (xs[c] + xs[c + 1]) / 2, top + headerH * 0.66, xs[c + 1] - xs[c] - 2, 3.8, { anchor: 'middle', weight: 800, fill: '#fff', minSize: 2.4 });
    });
    chunk.forEach((row, r) => {
      const y = top + headerH + r * o.rowH;
      if (r > 0) svg += Ln(ML, y, MR, y, 0.3);
      row.forEach((cell, c) => {
        const x0 = xs[c];
        const x1 = xs[c + 1];
        const cx = (x0 + x1) / 2;
        if (typeof cell === 'string') {
          if (cell) {
            if (o.center?.includes(c)) svg += fitText(cell, cx, y + o.rowH * 0.64, x1 - x0 - 2, size, { anchor: 'middle', weight: 600, minSize: 2.4 });
            else svg += fitText(cell, x0 + 1.8, y + o.rowH * 0.64, x1 - x0 - 3, size, { weight: 600, minSize: 2.4 });
          }
        } else if ('box' in cell) {
          const b = Math.min(o.rowH * 0.5, 5.5);
          svg += box(cx - b / 2, y + (o.rowH - b) / 2, b);
        } else if ('stars' in cell) {
          const sz = Math.min(o.rowH * 0.34, (x1 - x0) / cell.stars / 2.2);
          for (let k = 0; k < cell.stars; k += 1) svg += poly(starPoints(x0 + ((k + 0.5) * (x1 - x0)) / cell.stars, y + o.rowH / 2, sz, 0.45), { sw: 0.35 });
        } else {
          svg += Ln(x0 + 2, y + o.rowH - 2, x1 - 2, y + o.rowH - 2, 0.25);
        }
      });
    });
    for (let c = 1; c < o.widths.length; c += 1) svg += Ln(xs[c], top + headerH, xs[c], top + h, 0.35);
    if (o.footer) svg += footerNote(o.footer);
    pages.push(svg);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Timetable

function clock(mins: number) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')}`;
}

export function parseClock(text: string, fallback: number) {
  // "8:30", "8.30", "0830", "9", "9 am", "1:00 pm".
  const m = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*(am|pm)?$/i.exec(text.trim());
  if (!m) return fallback;
  let h = Number(m[1]);
  if (m[3]) {
    if (/pm/i.test(m[3]) && h < 12) h += 12;
    if (/am/i.test(m[3]) && h === 12) h = 0;
  }
  return Math.min(23, h) * 60 + Math.min(59, Number(m[2] ?? 0));
}

export function timetable(v: Values): string[] {
  const title = str(v, 'title', '').trim() || 'Class timetable';
  const days = Math.round(num(v, 'days', 6, 5, 7));
  const periods = Math.round(num(v, 'periods', 8, 4, 10));
  const length = Math.round(num(v, 'minutes', 40, 25, 90));
  // After the last period there is nothing to break from.
  const breakAfter = Math.min(periods - 1, Math.round(num(v, 'breakafter', 4, 0, 9)));
  const lunchAfter = Math.min(periods - 1, Math.round(num(v, 'lunchafter', 0, 0, 9)));
  const start = parseClock(str(v, 'start', '8:00'), 480);
  const t = pageTitle(title);
  let svg = t.svg + nameRow(t.y + 3, [['Name', 0.45], ['Class', 0.25], ['Term', 0.3]]);
  const top = t.y + 8;
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].slice(0, days);
  type Row = { kind: 'period' | 'break' | 'lunch'; label: string; time: string };
  const rows: Row[] = [];
  let clockMin = start;
  for (let p = 1; p <= periods; p += 1) {
    rows.push({ kind: 'period', label: String(p), time: `${clock(clockMin)}–${clock(clockMin + length)}` });
    clockMin += length;
    if (p === breakAfter) {
      rows.push({ kind: 'break', label: 'BREAK', time: `${clock(clockMin)}–${clock(clockMin + 15)}` });
      clockMin += 15;
    }
    if (p === lunchAfter) {
      rows.push({ kind: 'lunch', label: 'LUNCH', time: `${clock(clockMin)}–${clock(clockMin + 30)}` });
      clockMin += 30;
    }
  }
  const headH = 11;
  const units = rows.reduce((sum, r) => sum + (r.kind === 'period' ? 1 : 0.55), 0);
  const unit = (MB - top - headH) / units;
  const firstW = 28;
  const dayW = (CW - firstW) / days;
  svg += Rc(ML, top, CW, headH, { fill: '#000', sw: 0 });
  svg += T('Period', ML + firstW / 2, top + 7, 3.8, { anchor: 'middle', weight: 800, fill: '#fff' });
  dayNames.forEach((d, i) => (svg += T(d, ML + firstW + i * dayW + dayW / 2, top + 7, 4.2, { anchor: 'middle', weight: 800, fill: '#fff' })));
  let y = top + headH;
  rows.forEach((row) => {
    const h = row.kind === 'period' ? unit : unit * 0.55;
    if (row.kind !== 'period') {
      svg += Rc(ML, y, CW, h, { fill: '#000', sw: 0 });
      svg += T(`${row.label}  ${row.time}`, PW / 2, y + h * 0.66, Math.min(4, h * 0.6), { anchor: 'middle', weight: 800, fill: '#fff', spacing: 1 });
    } else {
      svg += Rc(ML, y, CW, h, { sw: 0.35 });
      svg += T(row.label, ML + firstW / 2, y + h * 0.45, 5.5, { anchor: 'middle', weight: 800 });
      svg += T(row.time, ML + firstW / 2, y + h * 0.45 + 5, 2.9, { anchor: 'middle', weight: 500 });
      for (let i = 1; i < days; i += 1) svg += Ln(ML + firstW + i * dayW, y, ML + firstW + i * dayW, y + h, 0.3);
      svg += Ln(ML + firstW, y, ML + firstW, y + h, 0.5);
    }
    y += h;
  });
  svg += Rc(ML, top, CW, y - top, { sw: 0.9 });
  return [svg];
}

// ---------------------------------------------------------------------------
// Handwriting practice

export function handwriting(v: Values): string[] {
  const script = str(v, 'script', 'english');
  const text = (script === 'hindi' ? str(v, 'texthi', str(v, 'text', '')) : str(v, 'text', 'The quick brown fox jumps over the lazy dog.')).trim();
  const size = num(v, 'size', 9, 6, 14);
  const copies = Math.round(num(v, 'copies', 1, 1, 3));
  if (!text) return [pageTitle('Handwriting practice').svg + emptyPage('Type a sentence to practise')];
  const cursive = script !== 'hindi' && str(v, 'style', 'print') === 'cursive' && canCursive(text);
  const rowH = size * 1.9 + 4;
  const rowsOfText = cursive ? cursiveLines(text, cursiveSize(rowH - 2)) : text
    .split(/\r?\n/)
    .flatMap((paragraph) => wrapLines(paragraph, CW - 2, size, Infinity, true))
    .filter((l) => l.length);
  const first = pageTitle(script === 'hindi' ? 'लिखावट अभ्यास' : 'Handwriting practice', 'Trace the grey-dotted words, then copy them on the lines below.'.replace('grey-dotted', 'dotted'));
  const top = first.y + (bool(v, 'name', true) ? 9 : 1);
  const blocks = rowsOfText.length * (1 + copies);
  const perPage = Math.max(1, Math.floor((MB - top) / rowH));
  const flat: { text: string; trace: boolean }[] = [];
  rowsOfText.forEach((line) => {
    flat.push({ text: line, trace: true });
    for (let k = 0; k < copies; k += 1) flat.push({ text: '', trace: false });
  });
  void blocks;
  const pages: string[] = [];
  for (let s = 0; s < flat.length; s += perPage) {
    const t = pageTitle(script === 'hindi' ? 'लिखावट अभ्यास' : 'Handwriting practice', 'Trace the dotted words, then copy them on the lines below.');
    let svg = (cursive ? CURSIVE_DOTS : '') + t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
    flat.slice(s, s + perPage).forEach((row, i) => {
      const y = top + i * rowH;
      if (cursive) {
        svg += cursiveRow(row.trace ? [{ text: row.text, x: ML + 3, maxW: CW - 4, dotted: true }] : [], y, rowH - 2);
        return;
      }
      const base = y + rowH - 3;
      svg += Ln(ML, base, MR, base, 0.5);
      if (script === 'hindi') svg += Ln(ML, base - size * 1.05, MR, base - size * 1.05, 0.35);
      else {
        svg += Ln(ML, base - size * 0.95, MR, base - size * 0.95, 0.25, '1.5 1.5');
        svg += Ln(ML, base - size * 0.5, MR, base - size * 0.5, 0.2, '1 2');
      }
      if (row.trace) svg += T(row.text, ML + 1, base - 0.8, size, { weight: 700, fill: 'none', stroke: 0.3, dash: '0.7 0.9' });
    });
    pages.push(svg);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Flashcards, vocabulary, spelling

export function flashcards(v: Values): string[] {
  const items = lines(str(v, 'cards', ''));
  const sides = str(v, 'sides', 'both');
  const per = 8;
  const cols = 2;
  const rows = per / cols;
  const cw = CW / cols;
  const ch = (MB - MT) / rows;
  const cards = (items.length ? items : Array.from({ length: per }, () => '')).map((l) => {
    const i = l.indexOf('=');
    return i < 0 ? { front: l, back: '' } : { front: l.slice(0, i).trim(), back: l.slice(i + 1).trim() };
  });
  const pages: string[] = [];
  for (let s = 0; s < cards.length; s += per) {
    const group = cards.slice(s, s + per);
    let front = '';
    let back = '';
    group.forEach((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const y = MT + row * ch + 2;
      const x = ML + col * cw + 2;
      const w = cw - 4;
      const h = ch - 4;
      front += Rc(x, y, w, h, { sw: 0.5, r: 4, dash: '2 1.5' });
      front += T(String(s + i + 1), x + 4, y + 7, 3.4, { weight: 700 });
      if (card.front) front += fitText(card.front, x + w / 2, y + h / 2 + 4, w - 12, 14, { anchor: 'middle', weight: 800, minSize: 4 });
      // On the back the columns are swapped, so a double-sided print lines each pair up.
      const bx = ML + (cols - 1 - col) * cw + 2;
      back += Rc(bx, y, w, h, { sw: 0.5, r: 4, dash: '2 1.5' });
      if (card.back) {
        const p = para(card.back, bx + w / 2, y + h / 2 - 4, w - 14, 5.4, { anchor: 'middle', weight: 600, maxLines: 5 });
        back += p.svg;
      }
    });
    pages.push(front);
    if (sides === 'both') pages.push(back);
  }
  return pages;
}

export function vocabLog(v: Values): string[] {
  const words = lines(str(v, 'words', ''));
  const rows = words.map((w) => [w, '', { line: true } as const]) as Cell[][];
  return tablePages({
    title: str(v, 'title', '').trim() || 'My word book',
    name: bool(v, 'name', true),
    headers: ['Word', 'Meaning', 'Use it in a sentence'],
    widths: [0.24, 0.32, 0.44],
    rows,
    rowH: 14.5,
    minRows: 16,
    size: 4.6,
  });
}

// ---------------------------------------------------------------------------
// Quiz maker

type Quiz = { q: string; options: string[]; answer: string };

function parseQuiz(text: string): Quiz[] {
  return lines(text).map((line) => {
    const parts = line.split('|').map((p) => p.trim());
    const [q, ...rest] = parts;
    if (rest.length >= 3) {
      const answer = rest.length >= 5 ? rest[rest.length - 1] : '';
      const options = rest.length >= 5 ? rest.slice(0, -1) : rest;
      return { q, options: options.slice(0, 5), answer };
    }
    return { q, options: [], answer: rest[0] ?? '' };
  });
}

export function quizSheet(v: Values): string[] {
  const quiz = parseQuiz(str(v, 'quiz', ''));
  const title = str(v, 'title', '').trim() || 'Quiz';
  if (quiz.length === 0) return [pageTitle(title).svg + emptyPage('Add questions, one per line: Question | A | B | C | D | answer')];
  const size = 4.8;
  const optSize = 4.4;
  const blocks = quiz.map((item) => {
    const qLines = wrapLines(item.q, CW - 14, size, 6);
    const optRows = item.options.length ? Math.ceil(item.options.length / 2) : 0;
    const h = qLines.length * 6.2 + (optRows ? optRows * 7 + 2 : 14) + 5;
    return { item, qLines, optRows, h };
  });
  const first = pageTitle(title);
  const top = first.y + (bool(v, 'name', true) ? 9 : 1);
  const pages: string[] = [];
  let i = 0;
  while (i < blocks.length) {
    const t = pageTitle(title, pages.length === 0 ? undefined : `page ${pages.length + 1}`);
    let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3, [['Name', 0.5], ['Class', 0.2], ['Score', 0.3]]) : '');
    let y = top + 2;
    while (i < blocks.length && (y + blocks[i].h <= MB || y === top + 2)) {
      const b = blocks[i];
      svg += T(`${i + 1}.`, ML, y + 5, size, { weight: 800 });
      b.qLines.forEach((l, k) => (svg += T(l, ML + 9, y + 5 + k * 6.2, size, { weight: 600 })));
      let yy = y + b.qLines.length * 6.2 + 1;
      if (b.optRows) {
        b.item.options.forEach((opt, k) => {
          const x = ML + 11 + (k % 2) * (CW / 2 - 4);
          const oy = yy + Math.floor(k / 2) * 7 + 4;
          svg += Ci(x + 2.2, oy - 1.3, 2.4, { sw: 0.4 });
          svg += T('ABCDE'[k], x + 2.2, oy - 0.2, 2.9, { anchor: 'middle', weight: 700 });
          svg += fitText(opt, x + 6.5, oy, CW / 2 - 18, optSize, { weight: 500, minSize: 2.8 });
        });
        yy += b.optRows * 7 + 2;
      } else {
        svg += Ln(ML + 9, yy + 8, MR, yy + 8, 0.3);
        yy += 14;
      }
      y = yy + 3;
      i += 1;
    }
    pages.push(svg);
  }
  if (bool(v, 'key', true)) {
    const k = pageTitle(`${title} · answers`);
    let ks = k.svg;
    quiz.forEach((item, idx) => {
      ks += T(`${idx + 1}.`, ML + (idx % 4) * (CW / 4), k.y + 6 + Math.floor(idx / 4) * 8, 4.4, { weight: 700 });
      ks += fitText(item.answer || '—', ML + 9 + (idx % 4) * (CW / 4), k.y + 6 + Math.floor(idx / 4) * 8, CW / 4 - 11, 4.4, { weight: 500 });
    });
    pages.push(ks);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Question paper

export function questionPaper(v: Values): string[] {
  const school = str(v, 'school', '').trim();
  const exam = str(v, 'exam', 'Unit Test').trim();
  const subject = str(v, 'subject', '').trim();
  const cls = str(v, 'class', '').trim();
  const time = str(v, 'time', '1 hour').trim();
  const space = str(v, 'space', 'lines');
  const items = lines(str(v, 'questions', ''));
  const parsed: { section?: string; q?: string; marks?: number }[] = [];
  let totalMarks = 0;
  if (items.length === 0) {
    [['Section A · Multiple choice', 6, 1], ['Section B · Short answer', 4, 2], ['Section C · Long answer', 3, 5]].forEach(([title, count, marks]) => {
      parsed.push({ section: String(title) });
      for (let i = 0; i < Number(count); i += 1) parsed.push({ q: '', marks: Number(marks) });
    });
  } else {
    items.forEach((line) => {
      if (line.startsWith('#')) {
        parsed.push({ section: line.replace(/^#+\s*/, '') });
        return;
      }
      const i = line.lastIndexOf('|');
      const marks = i >= 0 ? Number(line.slice(i + 1).trim()) : NaN;
      parsed.push(Number.isFinite(marks) ? { q: line.slice(0, i).trim(), marks } : { q: line });
    });
  }
  parsed.forEach((p) => (totalMarks += p.marks ?? 0));
  const maxMarks = str(v, 'marks', '').trim() || (totalMarks ? String(totalMarks) : '');
  const pages: string[] = [];
  let svg = '';
  let y = MT;
  const head = () => {
    let h = '';
    if (school) h += fitText(school.toUpperCase(), PW / 2, y + 8, CW, 9, { anchor: 'middle', weight: 900, minSize: 5 });
    y += school ? 12 : 2;
    h += fitText(`${exam}${subject ? ` · ${subject}` : ''}`, PW / 2, y + 7, CW, 7, { anchor: 'middle', weight: 800, minSize: 4 });
    y += 11;
    h += Rc(ML, y, CW, 11, { sw: 0.7, r: 1.5 });
    h += fitText(`Class: ${cls || '______'}`, ML + 4, y + 7, 52, 4.4, { weight: 700, minSize: 2.4 });
    h += fitText(`Time: ${time}`, PW / 2, y + 7, 54, 4.4, { anchor: 'middle', weight: 700, minSize: 2.4 });
    h += fitText(`Max. marks: ${maxMarks || '____'}`, MR - 4, y + 7, 54, 4.4, { anchor: 'end', weight: 700, minSize: 2.4 });
    y += 17;
    h += nameRow(y, [['Name', 0.55], ['Roll no.', 0.2], ['Date', 0.25]]);
    y += 6;
    return h;
  };
  svg += head();
  const instructions = str(v, 'instructions', 'All questions are compulsory. Write neatly.').trim();
  if (instructions) {
    const p = para(`Instructions: ${instructions}`, ML + 3, y + 5, CW - 6, 3.8, { weight: 500, maxLines: 3 });
    svg += Rc(ML, y, CW, p.y - y + 1.5, { sw: 0.4, r: 1.5 }) + p.svg;
    y = p.y + 5;
  }
  let qn = 0;
  const flush = () => {
    pages.push(svg);
    svg = '';
    y = MT;
  };
  parsed.forEach((item) => {
    if (item.section !== undefined) {
      if (y + 24 > MB) flush();
      svg += Rc(ML, y, CW, 8, { fill: '#000', sw: 0 }) + fitText(item.section, ML + 3, y + 5.7, CW - 8, 4.6, { weight: 800, fill: '#fff' });
      y += 12;
      return;
    }
    qn += 1;
    const qLines = item.q ? wrapLines(item.q, CW - 30, 4.6, 8) : [''];
    const extra = space === 'none' ? 0 : space === 'lines' ? 14 : 28;
    const h = Math.max(1, qLines.length) * 6.2 + extra + 2;
    if (y + h > MB) flush();
    svg += T(`Q${qn}.`, ML, y + 5, 4.6, { weight: 800 });
    qLines.forEach((l, k) => {
      if (l) svg += T(l, ML + 11, y + 5 + k * 6.2, 4.6, { weight: 500 });
      else if (k === 0) svg += Ln(ML + 11, y + 5.8, MR - 22, y + 5.8, 0.3);
    });
    if (item.marks) svg += T(`[${item.marks}]`, MR, y + 5, 4.4, { anchor: 'end', weight: 700 });
    let yy = y + Math.max(1, qLines.length) * 6.2 + 1;
    for (let k = 0; k < (space === 'lines' ? 2 : space === 'space' ? 4 : 0); k += 1) {
      svg += Ln(ML + 11, yy + 6.5, MR, yy + 6.5, 0.25);
      yy += 7;
    }
    y += h;
  });
  if (svg) pages.push(svg);
  return pages;
}

// ---------------------------------------------------------------------------
// OMR sheet

export function omrSheet(v: Values): string[] {
  const count = Math.round(num(v, 'count', 50, 10, 100));
  const opts = Math.round(num(v, 'options', 4, 4, 5));
  const digits = Math.round(num(v, 'digits', 6, 4, 8));
  const title = str(v, 'title', '').trim() || 'Answer sheet';
  const t = pageTitle(title, 'Use a dark pen or pencil. Fill the circle completely. Do not tick or cross.');
  let svg = t.svg;
  let y = t.y + 1;
  svg += T('Name', ML, y + 5, 4, { weight: 700 }) + Ln(ML + 14, y + 5.8, ML + 100, y + 5.8, 0.4);
  svg += T('Class', ML, y + 14, 4, { weight: 700 }) + Ln(ML + 14, y + 14.8, ML + 45, y + 14.8, 0.4);
  svg += T('Date', ML + 55, y + 14, 4, { weight: 700 }) + Ln(ML + 66, y + 14.8, ML + 100, y + 14.8, 0.4);
  svg += T('Subject', ML, y + 23, 4, { weight: 700 }) + Ln(ML + 17, y + 23.8, ML + 62, y + 23.8, 0.4);
  svg += T('Signature', ML + 66, y + 23, 4, { weight: 700 }) + Ln(ML + 85, y + 23.8, ML + 100, y + 23.8, 0.4);
  // Roll number bubbles.
  const rx = MR - digits * 8 - 2;
  svg += T('Roll number', rx + (digits * 8) / 2, y + 1, 3.6, { anchor: 'middle', weight: 800 });
  for (let d = 0; d < digits; d += 1) {
    const cx = rx + d * 8 + 4;
    svg += Rc(cx - 3.2, y + 3, 6.4, 6.4, { sw: 0.5 });
    for (let k = 0; k < 10; k += 1) {
      const cy = y + 14.5 + k * 5.6;
      svg += Ci(cx, cy, 2.3, { sw: 0.4 });
      svg += T(String(k), cx, cy + 1, 2.7, { anchor: 'middle', weight: 600 });
    }
  }
  y = Math.max(y + 31, y + 14.5 + 10 * 5.6) + 4;
  svg += Ln(ML, y, MR, y, 0.8);
  y += 3;
  const cols = count > 50 ? 4 : count > 30 ? 3 : count > 15 ? 2 : 1;
  const per = Math.ceil(count / cols);
  const rowH = Math.min(7.6, (MB - y - 2) / per);
  const colW = CW / cols;
  for (let q = 0; q < count; q += 1) {
    const col = Math.floor(q / per);
    const row = q % per;
    const x = ML + col * colW;
    const yy = y + row * rowH + rowH / 2;
    svg += T(String(q + 1), x + 6, yy + 1.3, 3.4, { anchor: 'end', weight: 700 });
    for (let o = 0; o < opts; o += 1) {
      const cx = x + 12 + o * 7.2;
      svg += Ci(cx, yy, 2.5, { sw: 0.4 });
      svg += T('ABCDE'[o], cx, yy + 1, 2.8, { anchor: 'middle', weight: 600 });
    }
  }
  return [svg];
}

// ---------------------------------------------------------------------------
// Answer sheet and exam date sheet

export function answerSheet(v: Values): string[] {
  const pagesN = Math.round(num(v, 'pages', 4, 1, 10));
  const gap = num(v, 'gap', 8, 6, 10);
  const school = str(v, 'school', '').trim();
  const exam = str(v, 'exam', 'Answer sheet').trim();
  const pages: string[] = [];
  for (let p = 0; p < pagesN; p += 1) {
    let svg = '';
    let y = MT;
    if (p === 0) {
      if (school) svg += fitText(school.toUpperCase(), PW / 2, y + 8, CW, 8.5, { anchor: 'middle', weight: 900, minSize: 5 });
      y += school ? 11 : 0;
      svg += fitText(exam, PW / 2, y + 7, CW, 6.5, { anchor: 'middle', weight: 800, minSize: 4 });
      y += 11;
      svg += Rc(ML, y, CW, 30, { sw: 0.7, r: 2 });
      const rows: [string, number, number, number][] = [['Name', ML + 4, y + 8, ML + 112], ['Class', ML + 4, y + 17, ML + 56], ['Roll no.', ML + 62, y + 17, ML + 112], ['Subject', ML + 4, y + 26, ML + 70], ['Date', ML + 76, y + 26, ML + 112]];
      rows.forEach(([label, x, yy, x2]) => (svg += T(label, x, yy, 3.8, { weight: 700 }) + Ln(x + textWidth(label, 3.8, true) + 2, yy + 0.8, x2, yy + 0.8, 0.35)));
      svg += Rc(MR - 62, y + 3, 58, 24, { sw: 0.5, r: 1.5 }) + T('For examiner', MR - 33, y + 8, 3.4, { anchor: 'middle', weight: 800 });
      svg += T('Marks', MR - 33, y + 22, 3.4, { anchor: 'middle', weight: 500 });
      y += 36;
    } else {
      svg += T(`${exam} · page ${p + 1}`, ML, y + 4, 3.4, { weight: 600 }) + Ln(ML, y + 6, MR, y + 6, 0.4);
      y += 10;
    }
    svg += Ln(ML + 14, y, ML + 14, MB, 0.6) + Ln(MR - 12, y, MR - 12, MB, 0.4);
    for (let ly = y + gap; ly <= MB; ly += gap) svg += Ln(ML, ly, MR, ly, 0.25);
    pages.push(svg);
  }
  return pages;
}

export function examDateSheet(v: Values): string[] {
  const title = str(v, 'title', '').trim() || 'Exam date sheet';
  const sub = [str(v, 'class', '').trim(), str(v, 'term', '').trim()].filter(Boolean).join(' · ');
  const rows: Cell[][] = lines(str(v, 'rows', '')).map((line) => {
    const [d = '', subject = '', time = ''] = line.split('|').map((x) => x.trim());
    const date = parseDate(d);
    return [date ? dateText(date) : d, date ? WEEKDAYS[date.getDay()] : '', subject, time];
  });
  return tablePages({
    title,
    subtitle: sub || undefined,
    headers: ['Date', 'Day', 'Subject', 'Time'],
    widths: [0.2, 0.2, 0.4, 0.2],
    rows,
    rowH: 14,
    minRows: 12,
    size: 4.8,
    footer: 'Reach the exam hall 15 minutes early. Bring your admit card, pens and pencils.',
  });
}

// ---------------------------------------------------------------------------
// Notes templates

export function mindMap(v: Values): string[] {
  const topic = str(v, 'topic', '').trim();
  const k = Math.round(num(v, 'branches', 6, 3, 8));
  const labels = lines(str(v, 'labels', ''));
  const sub = bool(v, 'sub', true) && k <= 6;
  const t = pageTitle('Mind map');
  let svg = t.svg;
  const cx = PW / 2;
  const cy = (t.y + MB) / 2;
  const rx = sub ? 46 : 62;
  const ry = (MB - t.y) / 2 - 24;
  svg += `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="30" ry="15" fill="none" stroke="#000" stroke-width="1.2"/>`;
  if (topic) svg += fitText(topic, cx, cy + 2, 50, 7, { anchor: 'middle', weight: 800, minSize: 3.5 });
  else svg += T('Topic', cx, cy + 2, 5, { anchor: 'middle', weight: 500 });
  for (let i = 0; i < k; i += 1) {
    const a = (-90 + (i * 360) / k) * (Math.PI / 180);
    const bx = cx + Math.cos(a) * rx;
    const by = cy + Math.sin(a) * ry;
    const ex = cx + Math.cos(a) * 30;
    const ey = cy + Math.sin(a) * 15;
    const midx = (ex + bx) / 2 + Math.sin(a) * 4;
    const midy = (ey + by) / 2 - Math.cos(a) * 4;
    svg += Pa(`M${n(ex)} ${n(ey)}Q${n(midx)} ${n(midy)} ${n(bx)} ${n(by)}`, { sw: 0.9 });
    svg += Rc(bx - 24, by - 7.5, 48, 15, { sw: 0.8, r: 5, fill: '#fff' });
    if (labels[i]) svg += fitText(labels[i], bx, by + 1.8, 42, 4.6, { anchor: 'middle', weight: 700, minSize: 2.8 });
    if (sub) {
      const out = Math.cos(a) >= 0 ? 1 : -1;
      for (let s = -1; s <= 1; s += 2) {
        const sx = bx + out * 24;
        const sy = by + s * 6;
        const room = out > 0 ? MR - (sx + 6) : sx - 6 - ML;
        svg += Pa(`M${n(sx)} ${n(by + s * 2)}L${n(sx + out * 6)} ${n(sy)}H${n(sx + out * (6 + Math.max(4, Math.min(28, room))))}`, { sw: 0.4 });
      }
    }
  }
  return [svg];
}

export function flowChart(v: Values): string[] {
  const t = pageTitle('Flow chart');
  let svg = t.svg;
  // Symbol key.
  const ky = t.y + 2;
  svg += T('Symbols:', ML, ky + 6, 3.8, { weight: 800 });
  svg += `<rect x="${ML + 24}" y="${ky}" width="18" height="9" rx="4.5" fill="none" stroke="#000" stroke-width="0.5"/>` + T('Start / End', ML + 33, ky + 14, 3, { anchor: 'middle' });
  svg += Rc(ML + 52, ky, 18, 9, { sw: 0.5 }) + T('Step', ML + 61, ky + 14, 3, { anchor: 'middle' });
  svg += poly([[ML + 88, ky], [ML + 97, ky + 4.5], [ML + 88, ky + 9], [ML + 79, ky + 4.5]], { sw: 0.5 }) + T('Question', ML + 88, ky + 14, 3, { anchor: 'middle' });
  svg += poly([[ML + 110, ky + 9], [ML + 128, ky + 9], [ML + 125, ky], [ML + 113, ky]], { sw: 0.5 }) + T('Input / output', ML + 119, ky + 14, 3, { anchor: 'middle' });
  const style = str(v, 'style', 'decision');
  const cx = PW / 2;
  let y = ky + 24;
  const gap = 9;
  const arrow = (yy: number, h: number) => Ln(cx, yy, cx, yy + h, 0.7) + Pa(`M${n(cx - 1.6)} ${n(yy + h - 2.6)}L${n(cx)} ${n(yy + h)}L${n(cx + 1.6)} ${n(yy + h - 2.6)}`, { sw: 0.7 });
  const terminal = (label: string) => {
    const s = `<rect x="${n(cx - 24)}" y="${n(y)}" width="48" height="13" rx="6.5" fill="none" stroke="#000" stroke-width="0.8"/>` + T(label, cx, y + 8.4, 4.6, { anchor: 'middle', weight: 800 });
    y += 13;
    return s;
  };
  const step = () => {
    const s = Rc(cx - 34, y, 68, 18, { sw: 0.8 });
    y += 18;
    return s;
  };
  svg += terminal('START');
  const steps = style === 'decision' ? 1 : 3;
  for (let i = 0; i < steps; i += 1) {
    svg += arrow(y, gap);
    y += gap;
    svg += step();
  }
  if (style === 'decision') {
    svg += arrow(y, gap);
    y += gap;
    svg += poly([[cx, y], [cx + 36, y + 20], [cx, y + 40], [cx - 36, y + 20]], { sw: 0.8 });
    svg += T('Yes / No?', cx, y + 21.5, 4.2, { anchor: 'middle', weight: 600 });
    svg += Pa(`M${n(cx + 36)} ${n(y + 20)}H${n(cx + 54)}`, { sw: 0.7 }) + T('Yes', cx + 40, y + 17, 3.6, { weight: 700 });
    svg += Rc(cx + 54, y + 11, 36, 18, { sw: 0.8 });
    svg += Pa(`M${n(cx - 36)} ${n(y + 20)}H${n(cx - 54)}`, { sw: 0.7 }) + T('No', cx - 46, y + 17, 3.6, { weight: 700 });
    svg += Rc(cx - 90, y + 11, 36, 18, { sw: 0.8 });
    y += 40;
    svg += arrow(y, gap);
    y += gap;
    svg += step();
  }
  svg += arrow(y, gap);
  y += gap;
  svg += terminal('END');
  svg += T('Write inside the shapes. Add more shapes and arrows below if you need them.', PW / 2, Math.min(MB, y + 12), 3.6, { anchor: 'middle', weight: 500 });
  return [svg];
}

export function cornellNotes(v: Values): string[] {
  const count = Math.round(num(v, 'pages', 2, 1, 8));
  const gap = num(v, 'gap', 8, 6, 10);
  const pages: string[] = [];
  for (let p = 0; p < count; p += 1) {
    let svg = T('Topic', ML, MT + 4, 3.8, { weight: 700 }) + Ln(ML + 12, MT + 4.8, ML + 110, MT + 4.8, 0.4);
    svg += T('Date', ML + 118, MT + 4, 3.8, { weight: 700 }) + Ln(ML + 129, MT + 4.8, MR, MT + 4.8, 0.4);
    svg += T('Subject', ML, MT + 13, 3.8, { weight: 700 }) + Ln(ML + 16, MT + 13.8, ML + 110, MT + 13.8, 0.4);
    svg += T('Page', ML + 118, MT + 13, 3.8, { weight: 700 }) + Ln(ML + 129, MT + 13.8, MR, MT + 13.8, 0.4);
    const top = MT + 19;
    const sumTop = MB - 52;
    svg += Rc(ML, top, CW, MB - top, { sw: 0.8 });
    svg += Ln(ML + 52, top, ML + 52, sumTop, 0.7) + Ln(ML, sumTop, MR, sumTop, 0.7);
    svg += T('Cues / questions', ML + 2, top + 5, 3.4, { weight: 800 }) + T('Notes', ML + 54, top + 5, 3.4, { weight: 800 }) + T('Summary', ML + 2, sumTop + 5, 3.4, { weight: 800 });
    for (let y = top + 14; y < sumTop - 2; y += gap) svg += Ln(ML + 54, y, MR - 2, y, 0.22);
    for (let y = sumTop + 13; y < MB - 2; y += gap) svg += Ln(ML + 2, y, MR - 2, y, 0.22);
    pages.push(svg);
  }
  return pages;
}

export function revisionPlanner(v: Values): string[] {
  const topics = lines(str(v, 'topics', ''));
  const rows: Cell[][] = topics.map((tp) => [tp, { box: true }, { line: true }, { line: true }, { line: true }, { box: true }]);
  return tablePages({
    title: str(v, 'title', '').trim() || 'Revision planner',
    subtitle: 'Write the date you revised each topic',
    name: true,
    headers: ['Topic / chapter', 'Learnt', '1st revision', '2nd revision', '3rd revision', 'Tested'],
    widths: [0.34, 0.1, 0.15, 0.15, 0.15, 0.11],
    rows,
    rowH: 11,
    minRows: 18,
    size: 4.4,
  });
}

export function formulaSheet(v: Values): string[] {
  const text = str(v, 'text', '').trim();
  const cols = Math.round(num(v, 'columns', 2, 1, 3));
  const size = num(v, 'size', 3.6, 2.8, 5);
  const title = str(v, 'title', '').trim() || 'Formula sheet';
  if (!text) return [pageTitle(title).svg + emptyPage('Paste your formulas or notes. Start a line with # for a heading.')];
  const gutter = 5;
  const colW = (CW - gutter * (cols - 1)) / cols;
  const lead = size * 1.42;
  type L = { text: string; head: boolean };
  const flow: L[] = [];
  text.split(/\r?\n/).forEach((raw) => {
    if (!raw.trim()) {
      flow.push({ text: '', head: false });
      return;
    }
    if (raw.startsWith('#')) {
      flow.push({ text: '', head: false });
      flow.push({ text: raw.replace(/^#+\s*/, ''), head: true });
      return;
    }
    wrapLines(raw.trim(), colW - 1, size, Infinity).forEach((l) => flow.push({ text: l, head: false }));
  });
  const first = pageTitle(title);
  const top = first.y + 2;
  const perCol = Math.floor((MB - top) / lead);
  const pages: string[] = [];
  for (let s = 0; s < flow.length; s += perCol * cols) {
    const t = pageTitle(title);
    let svg = t.svg;
    for (let c = 0; c < cols; c += 1) {
      if (c > 0) svg += Ln(ML + c * (colW + gutter) - gutter / 2, top, ML + c * (colW + gutter) - gutter / 2, MB, 0.3);
      flow.slice(s + c * perCol, s + (c + 1) * perCol).forEach((line, i) => {
        const x = ML + c * (colW + gutter);
        const y = top + i * lead + size;
        if (line.head) {
          svg += Rc(x - 0.5, y - size * 1.05, colW + 1, size * 1.4, { fill: '#000', sw: 0 });
          svg += fitText(line.text, x + 1, y, colW - 2, size * 1.1, { weight: 800, fill: '#fff', minSize: 2.6 });
        } else if (line.text) svg += T(line.text, x, y, size, { weight: 500 });
      });
    }
    pages.push(svg);
  }
  return pages;
}

export function chapterSummary(v: Values): string[] {
  const t = pageTitle(str(v, 'title', '').trim() || 'Chapter summary');
  let svg = t.svg;
  let y = t.y;
  svg += T('Subject', ML, y + 4, 3.8, { weight: 700 }) + Ln(ML + 16, y + 4.8, ML + 80, y + 4.8, 0.4);
  svg += T('Chapter', ML + 88, y + 4, 3.8, { weight: 700 }) + Ln(ML + 104, y + 4.8, MR, y + 4.8, 0.4);
  y += 10;
  const section = (label: string, x: number, yy: number, w: number, h: number, ruled = 0) => {
    let s = Rc(x, yy, w, h, { sw: 0.7, r: 2 }) + Rc(x, yy, w, 6.5, { fill: '#000', sw: 0, r: 2 });
    s += T(label, x + 3, yy + 4.7, 3.8, { weight: 800, fill: '#fff' });
    for (let k = 0; ruled && k < ruled; k += 1) s += Ln(x + 3, yy + 14 + k * 7.5, x + w - 3, yy + 14 + k * 7.5, 0.22);
    return s;
  };
  const colW = (CW - 5) / 2;
  svg += section('Key words', ML, y, colW, 54, 6) + section('Important formulae / facts', ML + colW + 5, y, colW, 54, 6);
  y += 59;
  svg += section('Main points', ML, y, CW, 62, 7);
  y += 67;
  svg += section('Draw a diagram', ML, y, colW, 54) + section('Questions I still have', ML + colW + 5, y, colW, 54, 6);
  y += 59;
  svg += section('In my own words (summary)', ML, y, CW, MB - y, Math.max(2, Math.floor((MB - y - 14) / 7.5)));
  return [svg];
}

export function assignmentTracker(v: Values): string[] {
  const subjects = lines(str(v, 'subjects', ''));
  const rows: Cell[][] = subjects.map((s) => [s, { line: true }, '', '', { box: true }, '']);
  return tablePages({
    title: str(v, 'title', '').trim() || 'Assignment tracker',
    name: true,
    headers: ['Subject', 'Assignment', 'Given', 'Due', 'Done', 'Marks'],
    widths: [0.17, 0.35, 0.12, 0.12, 0.1, 0.14],
    rows,
    rowH: 11.5,
    minRows: 20,
  });
}

export function readingLog(v: Values): string[] {
  return tablePages({
    title: str(v, 'title', '').trim() || 'Reading log',
    name: true,
    headers: ['Book title', 'Author', 'Started', 'Finished', 'Pages', 'My rating'],
    widths: [0.3, 0.2, 0.1, 0.1, 0.08, 0.22],
    rows: [],
    rowH: 13,
    minRows: 16,
    footer: 'Rate each book from one to five stars.',
  }).map((p) => p);
}

export function labReport(v: Values): string[] {
  const school = str(v, 'school', '').trim();
  const subject = str(v, 'subject', 'Physics').trim();
  const copies = Math.round(num(v, 'copies', 2, 1, 6));
  const pages: string[] = [];
  if (bool(v, 'cover', true)) pages.push(projectCoverPage({ title: 'PRACTICAL FILE', subject, school, session: str(v, 'session', ''), label: 'Submitted by' }));
  for (let c = 0; c < copies; c += 1) {
    const t = pageTitle(`${subject} · Practical`, undefined);
    let svg = t.svg;
    let y = t.y;
    svg += T('Experiment no.', ML, y + 4, 3.8, { weight: 700 }) + Ln(ML + 28, y + 4.8, ML + 48, y + 4.8, 0.4);
    svg += T('Title', ML + 54, y + 4, 3.8, { weight: 700 }) + Ln(ML + 63, y + 4.8, ML + 130, y + 4.8, 0.4);
    svg += T('Date', ML + 136, y + 4, 3.8, { weight: 700 }) + Ln(ML + 145, y + 4.8, MR, y + 4.8, 0.4);
    y += 10;
    const block = (label: string, h: number, ruled = true) => {
      let s = Rc(ML, y, CW, h, { sw: 0.6, r: 1.5 }) + T(label, ML + 2.5, y + 4.6, 3.8, { weight: 800 });
      for (let ly = y + 12; ruled && ly < y + h - 2; ly += 7.5) s += Ln(ML + 2.5, ly, MR - 2.5, ly, 0.22);
      y += h + 3;
      return s;
    };
    svg += block('Aim', 15) + block('Apparatus required', 19) + block('Theory / formula', 28);
    svg += block('Procedure', 40);
    // Observation table.
    const th = 54;
    svg += Rc(ML, y, CW, th, { sw: 0.6, r: 1.5 }) + T('Observation table', ML + 2.5, y + 4.6, 3.8, { weight: 800 });
    const colsN = 5;
    const rowsN = 6;
    for (let r = 0; r <= rowsN; r += 1) svg += Ln(ML + 2.5, y + 9 + r * ((th - 12) / rowsN), MR - 2.5, y + 9 + r * ((th - 12) / rowsN), 0.35);
    for (let k = 0; k <= colsN; k += 1) svg += Ln(ML + 2.5 + (k * (CW - 5)) / colsN, y + 9, ML + 2.5 + (k * (CW - 5)) / colsN, y + th - 3, 0.35);
    y += th + 3;
    svg += block('Calculations', 28) + block('Result', 15) + block('Precautions', Math.max(14, MB - y - 12));
    svg += T('Teacher’s sign', MR - 24, MB + 1, 3.4, { anchor: 'middle', weight: 500 });
    pages.push(svg);
  }
  return pages;
}

function projectCoverPage(o: { title: string; subject?: string; school?: string; session?: string; label?: string; name?: string; cls?: string; roll?: string; teacher?: string; style?: string }) {
  let svg = '';
  const style = o.style ?? 'double';
  svg += Rc(ML, MT + 2, CW, MB - MT - 4, { sw: 1.8, r: style === 'rounded' ? 8 : 0 });
  svg += Rc(ML + 4, MT + 6, CW - 8, MB - MT - 12, { sw: 0.5, r: style === 'rounded' ? 6 : 0 });
  if (style === 'stars') {
    for (let i = 0; i < 12; i += 1) {
      const x = ML + 12 + i * ((CW - 24) / 11);
      svg += poly(starPoints(x, MT + 14, 3, 0.45), { fill: '#000', sw: 0 }) + poly(starPoints(x, MB - 10, 3, 0.45), { fill: '#000', sw: 0 });
    }
  }
  if (o.school) svg += fitText(o.school.toUpperCase(), PW / 2, MT + 32, CW - 24, 8, { anchor: 'middle', weight: 800, minSize: 4 });
  const titleLines = wrapLines(o.title, CW - 30, 16, 3, true);
  titleLines.forEach((l, i) => (svg += fitText(l, PW / 2, MT + 80 + i * 20, CW - 30, 16, { anchor: 'middle', weight: 900, minSize: 7 })));
  const ty = MT + 80 + titleLines.length * 20;
  svg += Ln(ML + 40, ty - 6, MR - 40, ty - 6, 1.2);
  if (o.subject) svg += fitText(o.subject, PW / 2, ty + 8, CW - 40, 8, { anchor: 'middle', weight: 600, minSize: 4 });
  const fields: [string, string | undefined][] = [[o.label === 'Submitted by' ? 'Submitted by' : 'Name', o.name], ['Class / section', o.cls], ['Roll no.', o.roll], ['Submitted to', o.teacher], ['Session', o.session]];
  fields.forEach(([label, value], i) => {
    const y = MT + 150 + i * 16;
    svg += T(label, ML + 24, y, 4.6, { weight: 700 });
    if (value && value.trim()) svg += fitText(value, ML + 66, y, CW - 92, 5, { weight: 500 });
    svg += Ln(ML + 64, y + 1, MR - 24, y + 1, 0.4);
  });
  return svg;
}

export function projectCover(v: Values): string[] {
  return [
    projectCoverPage({
      title: str(v, 'title', 'My Project').trim() || 'My Project',
      subject: str(v, 'subject', ''),
      school: str(v, 'school', ''),
      session: str(v, 'session', ''),
      name: str(v, 'name', ''),
      cls: str(v, 'class', ''),
      roll: str(v, 'roll', ''),
      teacher: str(v, 'teacher', ''),
      style: str(v, 'style', 'double'),
    }),
  ];
}

// ---------------------------------------------------------------------------
// Planners

export function monthlyPlanner(v: Values): string[] {
  const now = new Date();
  const month = Math.round(num(v, 'month', now.getMonth() + 1, 1, 12)) - 1;
  const year = Math.round(num(v, 'year', now.getFullYear(), 2000, 2100));
  const mondayFirst = bool(v, 'monday', true);
  const t = pageTitle(`${MONTHS[month]} ${year}`, 'Study planner');
  let svg = t.svg;
  const y0 = t.y + 1;
  const cw = CW / 7;
  const first = new Date(year, month, 1);
  const lead = (first.getDay() - (mondayFirst ? 1 : 0) + 7) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((lead + days) / 7);
  const rowH = Math.min(24, 132 / weeks);
  const names = mondayFirst ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  svg += Rc(ML, y0, CW, 8, { fill: '#000', sw: 0 });
  names.forEach((d, i) => (svg += T(d, ML + i * cw + cw / 2, y0 + 5.6, 3.8, { anchor: 'middle', weight: 800, fill: '#fff' })));
  svg += Rc(ML, y0, CW, 8 + weeks * rowH, { sw: 0.8 });
  for (let w = 0; w < weeks; w += 1) svg += Ln(ML, y0 + 8 + w * rowH, MR, y0 + 8 + w * rowH, 0.35);
  for (let c = 1; c < 7; c += 1) svg += Ln(ML + c * cw, y0 + 8, ML + c * cw, y0 + 8 + weeks * rowH, 0.35);
  for (let d = 1; d <= days; d += 1) {
    const idx = lead + d - 1;
    svg += T(String(d), ML + (idx % 7) * cw + 1.8, y0 + 8 + Math.floor(idx / 7) * rowH + 4.6, 4, { weight: 700 });
  }
  let y = y0 + 8 + weeks * rowH + 6;
  const half = (CW - 5) / 2;
  const listBox = (label: string, x: number, yy: number, w: number, h: number) => {
    let s = Rc(x, yy, w, h, { sw: 0.7, r: 2 }) + Rc(x, yy, w, 6.5, { fill: '#000', sw: 0, r: 2 }) + T(label, x + 3, yy + 4.7, 3.8, { weight: 800, fill: '#fff' });
    for (let ly = yy + 14; ly < yy + h - 2; ly += 7.5) s += Ln(x + 3, ly, x + w - 3, ly, 0.22);
    return s;
  };
  const h = Math.max(30, (MB - y - 5) / 2);
  svg += listBox('My goals this month', ML, y, half, h) + listBox('Exams & deadlines', ML + half + 5, y, half, h);
  y += h + 5;
  svg += listBox('Subjects to focus on', ML, y, half, MB - y) + listBox('Notes', ML + half + 5, y, half, MB - y);
  return [svg];
}

export function examCountdown(v: Values): string[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const items = lines(str(v, 'exams', ''))
    .map((line) => {
      const [subject = '', d = ''] = line.split('|').map((x) => x.trim());
      return { subject, date: parseDate(d) };
    })
    .sort((a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity));
  const rows: Cell[][] = items.map((it) => {
    const days = it.date ? Math.round((it.date.getTime() - today.getTime()) / 86400000) : null;
    return [it.subject, it.date ? dateText(it.date) : '', days === null ? '' : days < 0 ? 'done' : days === 0 ? 'today' : String(days), { box: true }, { box: true }, { box: true }, { box: true }];
  });
  const pages = tablePages({
    title: str(v, 'title', '').trim() || 'Exam countdown',
    subtitle: `Counted from ${dateText(today)}`,
    headers: ['Subject', 'Exam date', 'Days left', 'Syllabus', 'Revision 1', 'Revision 2', 'Mock test'],
    widths: [0.26, 0.16, 0.12, 0.12, 0.12, 0.11, 0.11],
    rows,
    rowH: 13,
    minRows: 10,
    center: [1, 2],
    size: 4.8,
    footer: 'Tick each box as you finish it. Days left is counted on the day you print.',
  });
  return pages;
}

export function attendanceSheet(v: Values): string[] {
  const now = new Date();
  const month = Math.round(num(v, 'month', now.getMonth() + 1, 1, 12)) - 1;
  const year = Math.round(num(v, 'year', now.getFullYear(), 2000, 2100));
  const names = lines(str(v, 'names', ''));
  const rowsN = Math.round(num(v, 'rows', 30, 10, 45));
  const className = str(v, 'class', '').trim();
  const days = new Date(year, month + 1, 0).getDate();
  const list = names.length ? names : Array.from({ length: rowsN }, () => '');
  const first = pageTitle(`Attendance · ${MONTHS[month]} ${year}`, className || undefined);
  const top = first.y + 1;
  const nameW = 46;
  const totalW = 14;
  const dayW = (CW - nameW - totalW) / days;
  const headH = 12;
  const rowH = 6;
  const perPage = Math.floor((MB - top - headH - 6) / rowH);
  const pages: string[] = [];
  for (let s = 0; s < list.length; s += perPage) {
    const t = pageTitle(`Attendance · ${MONTHS[month]} ${year}`, className || undefined);
    let svg = t.svg;
    const chunk = list.slice(s, s + perPage);
    svg += Rc(ML, top, CW, headH + chunk.length * rowH, { sw: 0.8 }) + Rc(ML, top, CW, headH, { fill: '#000', sw: 0 });
    svg += T('Name', ML + 2, top + 7.6, 3.6, { weight: 800, fill: '#fff' }) + T('Total', MR - totalW / 2, top + 7.6, 3.2, { anchor: 'middle', weight: 800, fill: '#fff' });
    for (let d = 1; d <= days; d += 1) {
      const x = ML + nameW + (d - 1) * dayW + dayW / 2;
      svg += T(String(d), x, top + 5, Math.min(2.8, dayW * 0.7), { anchor: 'middle', weight: 700, fill: '#fff' });
      const wd = new Date(year, month, d).getDay();
      svg += T('SMTWTFS'[wd], x, top + 9.6, Math.min(2.6, dayW * 0.65), { anchor: 'middle', weight: 600, fill: '#fff' });
    }
    chunk.forEach((name, i) => {
      const y = top + headH + i * rowH;
      svg += Ln(ML, y, MR, y, 0.25);
      svg += T(String(s + i + 1), ML + 1.5, y + 4.1, 2.8, { weight: 500 });
      if (name) svg += fitText(name, ML + 7, y + 4.1, nameW - 8, 3.6, { weight: 500, minSize: 2.4 });
      for (let d = 1; d <= days; d += 1) {
        if (new Date(year, month, d).getDay() === 0) svg += Ln(ML + nameW + (d - 1) * dayW, y + rowH, ML + nameW + d * dayW, y, 0.25);
      }
    });
    svg += Ln(ML + nameW, top + headH, ML + nameW, top + headH + chunk.length * rowH, 0.5) + Ln(MR - totalW, top + headH, MR - totalW, top + headH + chunk.length * rowH, 0.5);
    for (let d = 1; d < days; d += 1) svg += Ln(ML + nameW + d * dayW, top + headH, ML + nameW + d * dayW, top + headH + chunk.length * rowH, 0.2);
    svg += T('P = present   A = absent   L = leave   (Sundays are crossed)', PW / 2, MB + 3, 3, { anchor: 'middle', weight: 500 });
    pages.push(svg);
  }
  return pages;
}

export function syllabusTracker(v: Values): string[] {
  const input = lines(str(v, 'syllabus', ''));
  const rows: Cell[][] = [];
  if (input.length === 0) {
    for (let i = 1; i <= 22; i += 1) rows.push([`Chapter ${i}`, '', { box: true }, { box: true }, { box: true }]);
  } else {
    input.forEach((line) => {
      const colon = line.indexOf(':');
      if (colon < 0) {
        rows.push([line, '', { box: true }, { box: true }, { box: true }]);
        return;
      }
      const subject = line.slice(0, colon).trim();
      line
        .slice(colon + 1)
        .split(/[,;]/)
        .map((c) => c.trim())
        .filter(Boolean)
        .forEach((c, i) => rows.push([i === 0 ? subject : '', c, { box: true }, { box: true }, { box: true }]));
    });
  }
  return tablePages({
    title: str(v, 'title', '').trim() || 'Syllabus tracker',
    name: true,
    headers: ['Subject', 'Chapter / topic', 'Learnt', 'Revised', 'Tested'],
    widths: [0.2, 0.42, 0.12, 0.13, 0.13],
    rows,
    rowH: 9.2,
    size: 4,
  });
}

export function dayPlanner(v: Values): string[] {
  const from = Math.round(num(v, 'from', 5, 0, 12));
  const to = Math.round(num(v, 'to', 22, 13, 24));
  const step = str(v, 'step', '60') === '30' ? 30 : 60;
  const rows: Cell[][] = [];
  for (let m = from * 60; m < to * 60; m += step) rows.push([clock(m), { line: true }, { box: true }]);
  return tablePages({
    title: str(v, 'title', '').trim() || 'My study day',
    subtitle: 'Plan every hour',
    name: true,
    headers: ['Time', 'What I will study / do', 'Done'],
    widths: [0.15, 0.72, 0.13],
    rows,
    rowH: step === 30 ? 8.4 : 12.5,
    center: [0],
    size: 4.4,
  });
}

export { emptyPage, wrapLines };
