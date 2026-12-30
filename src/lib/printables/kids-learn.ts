import {
  CW,
  Ci,
  Ln,
  ML,
  MB,
  MR,
  PW,
  Pa,
  Rc,
  T,
  bool,
  emptyPage,
  fitText,
  heartPath,
  lines,
  n,
  nameRow,
  num,
  oneOf,
  pageTitle,
  poly,
  ri,
  rng,
  shuffle,
  starPoints,
  str,
  textWidth,
  type Rng,
  type Values,
  footerNote,
  CURSIVE_DOTS,
  canCursive,
  cursiveRow,
} from '@/lib/printables/sheet';

/**
 * Learning sheets for little ones: letter and number tracing, shapes, counting, matching,
 * odd-one-out and patterns. Big, bold, black-only so they print crisply and are easy to colour.
 */

// ---------------------------------------------------------------------------
// Icons

export type IconKind = 'circle' | 'square' | 'triangle' | 'star' | 'heart' | 'diamond' | 'flower' | 'sun';
const ICONS: IconKind[] = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'flower', 'sun'];

export function icon(kind: IconKind, cx: number, cy: number, s: number, filled = false, sw = 0.55) {
  const fill = filled ? '#000' : 'none';
  switch (kind) {
    case 'circle':
      return Ci(cx, cy, s / 2, { sw, fill });
    case 'square':
      return Rc(cx - s / 2, cy - s / 2, s, s, { sw, fill, r: s * 0.08 });
    case 'triangle':
      return poly([[cx, cy - s / 2], [cx + s / 2, cy + s / 2], [cx - s / 2, cy + s / 2]], { sw, fill });
    case 'star':
      return poly(starPoints(cx, cy + s * 0.04, s / 2, 0.45), { sw, fill });
    case 'heart':
      return Pa(heartPath(cx, cy, s * 0.95), { sw, fill });
    case 'diamond':
      return poly([[cx, cy - s / 2], [cx + s * 0.38, cy], [cx, cy + s / 2], [cx - s * 0.38, cy]], { sw, fill });
    case 'flower': {
      let out = '';
      for (let i = 0; i < 6; i += 1) {
        const a = (i * 60 * Math.PI) / 180;
        out += Ci(cx + Math.cos(a) * s * 0.28, cy + Math.sin(a) * s * 0.28, s * 0.2, { sw, fill });
      }
      return out + Ci(cx, cy, s * 0.14, { sw, fill: '#000' });
    }
    default: {
      let out = Ci(cx, cy, s * 0.28, { sw, fill });
      for (let i = 0; i < 8; i += 1) {
        const a = (i * 45 * Math.PI) / 180;
        out += Ln(cx + Math.cos(a) * s * 0.36, cy + Math.sin(a) * s * 0.36, cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5, sw);
      }
      return out;
    }
  }
}

// ---------------------------------------------------------------------------
// Tracing

const SWAR = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'];
const VYANJAN = ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ', 'ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न', 'प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'श', 'ष', 'स', 'ह', 'क्ष', 'त्र', 'ज्ञ'];
const CAPS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const SMALL = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i));

function traceRows(items: string[], title: string, v: Values, opts: { size: number; rowH: number; wide?: boolean; cursive?: boolean }): string[] {
  const dashed = num(v, 'dashed', 4, 1, 5);
  // Joined capitals are wider.
  const cellsPerRow = Math.round(CW / (opts.size * (opts.wide ? 2.2 : opts.cursive ? 1.75 : 1.55)));
  const withName = bool(v, 'name', true);
  const first = pageTitle(title, 'Trace the dotted letters, then write your own.');
  const top = first.y + (withName ? 9 : 1);
  const perPage = Math.max(1, Math.floor((MB - top) / opts.rowH));
  const pages: string[] = [];
  const cw = CW / cellsPerRow;
  for (let s = 0; s < items.length; s += perPage) {
    const t = pageTitle(title, 'Trace the dotted letters, then write your own.');
    let svg = (opts.cursive ? CURSIVE_DOTS : '') + t.svg + (withName ? nameRow(t.y + 3) : '');
    items.slice(s, s + perPage).forEach((item, i) => {
      const y = top + i * opts.rowH;
      if (opts.cursive) {
        const cells = Array.from({ length: Math.min(cellsPerRow, dashed + 1) }, (_, k) => ({ text: item, x: ML + k * cw + cw / 2, maxW: cw - 2, dotted: k > 0 }));
        svg += cursiveRow(cells, y, opts.rowH, 'middle');
        return;
      }
      const base = y + opts.rowH - 4;
      const x = ML;
      svg += Ln(x, base, MR, base, 0.5);
      svg += Ln(x, base - opts.size * 0.98, MR, base - opts.size * 0.98, 0.25, '1.5 1.5');
      for (let k = 0; k < cellsPerRow; k += 1) {
        const cx = x + k * cw + cw / 2;
        const solid = k === 0;
        const trace = k > 0 && k <= dashed;
        if (solid) svg += fitText(item, cx, base - 0.8, cw - 3, opts.size, { anchor: 'middle', weight: 800 });
        else if (trace) svg += fitText(item, cx, base - 0.8, cw - 3, opts.size, { anchor: 'middle', weight: 800, fill: 'none', stroke: 0.3, dash: '0.7 0.9' });
      }
    });
    pages.push(svg);
  }
  return pages;
}

export function alphabetTracing(v: Values): string[] {
  const set = str(v, 'set', 'caps');
  const ends = [Math.round(num(v, 'from', 1, 1, 52)), Math.round(num(v, 'to', 26, 1, 52))];
  // Start after end: the same letters, not one letter.
  const from = Math.min(...ends);
  const to = Math.max(...ends);
  const rowH = num(v, 'rowh', 21, 16, 30);
  let items: string[];
  let title: string;
  switch (set) {
    case 'small':
      items = SMALL;
      title = 'Trace the small letters a to z';
      break;
    case 'both':
      items = CAPS.map((c, i) => `${c}${SMALL[i]}`);
      title = 'Trace the letters Aa to Zz';
      break;
    case 'swar':
      items = SWAR;
      title = 'स्वर लिखना सीखें';
      break;
    case 'vyanjan':
      items = VYANJAN;
      title = 'व्यंजन लिखना सीखें';
      break;
    default:
      items = CAPS;
      title = 'Trace the capital letters A to Z';
  }
  const slice = set === 'caps' || set === 'small' || set === 'both' ? items.slice(Math.min(from, items.length) - 1, Math.max(from, Math.min(to, items.length))) : set === 'vyanjan' ? items.slice(Math.min(from, items.length) - 1, Math.max(from, Math.min(to === 26 ? items.length : to, items.length))) : items;
  return traceRows(slice.length ? slice : items, title, v, { size: rowH * 0.62, rowH, wide: set === 'both', cursive: set !== 'swar' && set !== 'vyanjan' && str(v, 'style', 'print') === 'cursive' });
}

export function numberTracing(v: Values): string[] {
  const from = Math.round(num(v, 'from', 1, 0, 99));
  const to = Math.max(from, Math.round(num(v, 'to', 20, 1, 100)));
  const items = Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
  const rowH = num(v, 'rowh', 21, 16, 30);
  return traceRows(items, `Trace the numbers ${from} to ${to}`, v, { size: rowH * 0.62, rowH });
}

export function nameTracing(v: Values): string[] {
  const text = (str(v, 'text', 'Aarav').trim() || 'Aarav').slice(0, 30);
  const rows = Math.round(num(v, 'rows', 8, 2, 12));
  const t = pageTitle('Trace my name');
  let svg = t.svg;
  const rowH = (MB - t.y) / rows;
  const size = Math.min(rowH * 0.62, 26);
  if (str(v, 'style', 'print') === 'cursive' && canCursive(text)) {
    // Lower rows than print letters need: the tails go under the line.
    const high = Math.min(rowH, 34);
    for (let i = 0; i < rows; i += 1) svg += cursiveRow(i <= Math.ceil(rows / 2) ? [{ text, x: ML + 4, maxW: CW - 6, dotted: i > 0 }] : [], t.y + 2 + i * rowH, high - 2);
    return [CURSIVE_DOTS + svg];
  }
  for (let i = 0; i < rows; i += 1) {
    const base = t.y + i * rowH + rowH - 5;
    svg += Ln(ML, base, MR, base, 0.5) + Ln(ML, base - size * 0.98, MR, base - size * 0.98, 0.25, '1.5 1.5');
    if (i === 0) svg += fitText(text, ML + 2, base - 0.8, CW - 4, size, { weight: 800 });
    else if (i <= Math.ceil(rows / 2)) svg += fitText(text, ML + 2, base - 0.8, CW - 4, size, { weight: 800, fill: 'none', stroke: 0.3, dash: '0.7 0.9' });
  }
  return [svg];
}

// ---------------------------------------------------------------------------
// Shapes and colours

const SHAPE_LIST: { id: string; en: string; hi: string }[] = [
  { id: 'circle', en: 'Circle', hi: 'वृत्त' },
  { id: 'square', en: 'Square', hi: 'वर्ग' },
  { id: 'triangle', en: 'Triangle', hi: 'त्रिभुज' },
  { id: 'rectangle', en: 'Rectangle', hi: 'आयत' },
  { id: 'star', en: 'Star', hi: 'तारा' },
  { id: 'heart', en: 'Heart', hi: 'दिल' },
  { id: 'diamond', en: 'Diamond', hi: 'समचतुर्भुज' },
  { id: 'oval', en: 'Oval', hi: 'अंडाकार' },
  { id: 'pentagon', en: 'Pentagon', hi: 'पंचभुज' },
  { id: 'hexagon', en: 'Hexagon', hi: 'षट्भुज' },
  { id: 'crescent', en: 'Moon', hi: 'चाँद' },
  { id: 'cross', en: 'Plus', hi: 'जोड़' },
];

function bigShape(id: string, cx: number, cy: number, s: number, dashed: boolean) {
  const o = { sw: dashed ? 0.5 : 1.1, dash: dashed ? '1.4 1.6' : undefined };
  const reg = (sides: number, rot = -90) =>
    poly(Array.from({ length: sides }, (_, i) => [cx + (s / 2) * Math.cos(((rot + (i * 360) / sides) * Math.PI) / 180), cy + (s / 2) * Math.sin(((rot + (i * 360) / sides) * Math.PI) / 180)] as [number, number]), o);
  switch (id) {
    case 'circle':
      return Ci(cx, cy, s / 2, o);
    case 'square':
      return Rc(cx - s / 2, cy - s / 2, s, s, o);
    case 'rectangle':
      return Rc(cx - s * 0.62, cy - s * 0.36, s * 1.24, s * 0.72, o);
    case 'triangle':
      return poly([[cx, cy - s / 2], [cx + s / 2, cy + s / 2], [cx - s / 2, cy + s / 2]], o);
    case 'star':
      return poly(starPoints(cx, cy + s * 0.04, s / 2, 0.42), o);
    case 'heart':
      return Pa(heartPath(cx, cy, s), o);
    case 'diamond':
      return poly([[cx, cy - s / 2], [cx + s * 0.4, cy], [cx, cy + s / 2], [cx - s * 0.4, cy]], o);
    case 'oval':
      return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(s * 0.62)}" ry="${n(s * 0.4)}" fill="none" stroke="#000" stroke-width="${o.sw}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
    case 'pentagon':
      return reg(5);
    case 'hexagon':
      return reg(6, 0);
    case 'crescent':
      return Pa(`M${n(cx + s * 0.41)} ${n(cy - s * 0.383)}A${n(s / 2)} ${n(s / 2)} 0 1 0 ${n(cx + s * 0.41)} ${n(cy + s * 0.383)}A${n(s * 0.42)} ${n(s * 0.42)} 0 1 1 ${n(cx + s * 0.41)} ${n(cy - s * 0.383)}Z`, o);
    default:
      return poly([[cx - s * 0.16, cy - s / 2], [cx + s * 0.16, cy - s / 2], [cx + s * 0.16, cy - s * 0.16], [cx + s / 2, cy - s * 0.16], [cx + s / 2, cy + s * 0.16], [cx + s * 0.16, cy + s * 0.16], [cx + s * 0.16, cy + s / 2], [cx - s * 0.16, cy + s / 2], [cx - s * 0.16, cy + s * 0.16], [cx - s / 2, cy + s * 0.16], [cx - s / 2, cy - s * 0.16], [cx - s * 0.16, cy - s * 0.16]], o);
  }
}

export function shapesSheet(v: Values): string[] {
  const lang = str(v, 'lang', 'both');
  const dashed = bool(v, 'dashed', false);
  const perPage = 6;
  const pages: string[] = [];
  const cols = 2;
  const rows = 3;
  for (let s = 0; s < SHAPE_LIST.length; s += perPage) {
    const t = pageTitle(dashed ? 'Trace the shapes' : 'Colour the shapes');
    let svg = t.svg;
    const cw = CW / cols;
    const ch = (MB - t.y) / rows;
    SHAPE_LIST.slice(s, s + perPage).forEach((shape, i) => {
      const cx = ML + (i % cols) * cw + cw / 2;
      const cy = t.y + Math.floor(i / cols) * ch + ch * 0.42;
      svg += bigShape(shape.id, cx, cy, Math.min(cw * 0.5, ch * 0.5), dashed);
      const label = lang === 'hindi' ? shape.hi : lang === 'english' ? shape.en : `${shape.en} · ${shape.hi}`;
      svg += fitText(label, cx, t.y + Math.floor(i / cols) * ch + ch * 0.9, cw - 6, 6, { anchor: 'middle', weight: 800 });
    });
    pages.push(svg);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Counting

export function countingSheet(v: Values): string[] {
  const max = Math.round(num(v, 'max', 10, 3, 20));
  const r = rng(num(v, 'seed', 1));
  const rows = 8;
  const t = pageTitle('Count and write the number');
  const top = t.y + (bool(v, 'name', true) ? 9 : 1);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  const rowH = (MB - top) / rows;
  const kinds = shuffle(ICONS, r);
  const counts: number[] = [];
  for (let i = 0; i < rows; i += 1) {
    const kind = kinds[i % kinds.length];
    const k = ri(r, 1, max);
    counts.push(k);
    const perLine = 10;
    const lineCount = Math.ceil(k / perLine);
    const size = Math.min(9, (rowH - 6) / lineCount - 1, 120 / Math.min(k, perLine));
    const x0 = ML + 6;
    for (let j = 0; j < k; j += 1) {
      const cx = x0 + (j % perLine) * (size + 2.5) + size / 2;
      const cy = top + i * rowH + 4 + size / 2 + Math.floor(j / perLine) * (size + 2);
      svg += icon(kind, cx, cy, size);
    }
    const bx = MR - 26;
    const by = top + i * rowH + rowH / 2 - 7;
    svg += Rc(bx, by, 22, 14, { sw: 0.6, r: 2 });
    svg += Ln(ML, top + (i + 1) * rowH - 1.5, MR, top + (i + 1) * rowH - 1.5, 0.2, '1 2');
  }
  const pages = [svg];
  if (bool(v, 'key', false)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    counts.forEach((c, i) => (ks += T(`${i + 1}.  ${c}`, ML + (i % 4) * (CW / 4), k.y + 6 + Math.floor(i / 4) * 9, 5, { weight: 600 })));
    pages.push(ks);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Matching

const LETTER_WORDS: [string, string][] = [
  ['A', 'Apple'], ['B', 'Ball'], ['C', 'Cat'], ['D', 'Dog'], ['E', 'Egg'], ['F', 'Fish'], ['G', 'Goat'], ['H', 'Hat'], ['I', 'Ice'], ['J', 'Jug'], ['K', 'Kite'], ['L', 'Lion'], ['M', 'Moon'], ['N', 'Nest'], ['O', 'Owl'], ['P', 'Pen'], ['Q', 'Queen'], ['R', 'Rain'], ['S', 'Sun'], ['T', 'Tree'], ['U', 'Umbrella'], ['V', 'Van'], ['W', 'Watch'], ['X', 'Xylophone'], ['Y', 'Yak'], ['Z', 'Zebra'],
];
const HINDI_WORDS: [string, string][] = [
  ['अ', 'अनार'], ['आ', 'आम'], ['इ', 'इमली'], ['ई', 'ईख'], ['उ', 'उल्लू'], ['ऊ', 'ऊन'], ['ए', 'एक'], ['ऐ', 'ऐनक'], ['ओ', 'ओखली'], ['औ', 'औरत'], ['क', 'कबूतर'], ['ख', 'खरगोश'], ['ग', 'गमला'], ['घ', 'घर'], ['च', 'चम्मच'], ['छ', 'छतरी'], ['ज', 'जहाज'], ['झ', 'झंडा'], ['ट', 'टमाटर'], ['ठ', 'ठठेरा'], ['ड', 'डमरू'], ['त', 'तारा'], ['थ', 'थाली'], ['द', 'दवात'], ['न', 'नल'], ['प', 'पतंग'], ['फ', 'फल'], ['ब', 'बतख'], ['भ', 'भालू'], ['म', 'मछली'], ['र', 'रथ'], ['ल', 'लड्डू'], ['व', 'वायुयान'], ['स', 'सेब'], ['ह', 'हल'],
];

export function matchingSheet(v: Values): string[] {
  const mode = str(v, 'mode', 'letter-word');
  const r = rng(num(v, 'seed', 1));
  const sheets = Math.round(num(v, 'sheets', 1, 1, 3));
  const pairsPer = 8;
  const titles: Record<string, string> = {
    'letter-word': 'Match the letter with its word',
    'hindi-word': 'अक्षर को शब्द से मिलाओ',
    'number-dots': 'Match the number with the dots',
    case: 'Match the capital with the small letter',
    'shape-name': 'Match the shape with its name',
  };
  const pages: string[] = [];
  const keys: string[] = [];
  for (let sh = 0; sh < sheets; sh += 1) {
    let left: { label: string; draw?: (x: number, y: number) => string }[] = [];
    let right: { label: string; draw?: (x: number, y: number) => string; id: number }[] = [];
    if (mode === 'number-dots') {
      const nums = shuffle(Array.from({ length: 10 }, (_, i) => i + 1), r).slice(0, pairsPer);
      left = nums.map((k) => ({ label: String(k) }));
      right = shuffle(nums.map((k, id) => ({ label: '', id, draw: (x: number, y: number) => dotsGroup(k, x, y) })), r);
    } else if (mode === 'case') {
      const idx = shuffle(Array.from({ length: 26 }, (_, i) => i), r).slice(0, pairsPer);
      left = idx.map((k) => ({ label: CAPS[k] }));
      right = shuffle(idx.map((k, id) => ({ label: SMALL[k], id })), r);
    } else if (mode === 'shape-name') {
      const ids = shuffle(['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'flower', 'sun'] as IconKind[], r).slice(0, pairsPer);
      left = ids.map((k) => ({ label: '', draw: (x: number, y: number) => icon(k, x, y, 13, false, 0.8) }));
      right = shuffle(ids.map((k, id) => ({ label: k[0].toUpperCase() + k.slice(1), id })), r);
    } else {
      const bank = mode === 'hindi-word' ? HINDI_WORDS : LETTER_WORDS;
      const pick = shuffle(bank, r).slice(0, pairsPer);
      left = pick.map(([a]) => ({ label: a }));
      right = shuffle(pick.map(([, b], id) => ({ label: b, id })), r);
    }
    const t = pageTitle(titles[mode] ?? 'Match');
    let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
    const top = t.y + (bool(v, 'name', true) ? 12 : 4);
    const rowH = (MB - top) / pairsPer;
    left.forEach((item, i) => {
      const y = top + i * rowH + rowH / 2;
      if (item.draw) svg += item.draw(ML + 38, y);
      else svg += T(item.label, ML + 38, y + 4.5, 12, { anchor: 'middle', weight: 800 });
      svg += Ci(ML + 70, y, 1.5, { fill: '#000', sw: 0 });
    });
    right.forEach((item, i) => {
      const y = top + i * rowH + rowH / 2;
      svg += Ci(MR - 70, y, 1.5, { fill: '#000', sw: 0 });
      if (item.draw) svg += item.draw(MR - 38, y);
      else svg += fitText(item.label, MR - 38, y + 4, 56, mode === 'case' ? 12 : 8, { anchor: 'middle', weight: 800 });
    });
    pages.push(svg);
    if (bool(v, 'key', false)) {
      const k = pageTitle('Answers');
      let ks = k.svg;
      const order = left.map((_, i) => i);
      order.forEach((i) => {
        const rightIdx = right.findIndex((x) => x.id === i);
        ks += T(`${i + 1} → ${String.fromCharCode(65 + rightIdx)}`, ML + (i % 4) * (CW / 4), k.y + 6 + Math.floor(i / 4) * 9, 4.6, { weight: 600 });
      });
      keys.push(ks);
    }
  }
  return [...pages, ...keys];
}

function dotsGroup(k: number, cx: number, cy: number) {
  let out = '';
  const cols = Math.min(5, k);
  const rowsN = Math.ceil(k / 5);
  for (let i = 0; i < k; i += 1) {
    out += Ci(cx - ((cols - 1) * 5.5) / 2 + (i % 5) * 5.5, cy - ((rowsN - 1) * 5.5) / 2 + Math.floor(i / 5) * 5.5, 2, { fill: '#000', sw: 0 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Odd one out and patterns

export function oddOneOutSheet(v: Values): string[] {
  const mode = str(v, 'mode', 'shape');
  const r = rng(num(v, 'seed', 1));
  const rows = 10;
  const per = mode === 'size' ? 5 : 4;
  const t = pageTitle('Circle the odd one out');
  const top = t.y + (bool(v, 'name', true) ? 9 : 1);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  const rowH = (MB - top) / rows;
  const answers: number[] = [];
  for (let i = 0; i < rows; i += 1) {
    const [a, b] = shuffle(ICONS, r);
    const odd = ri(r, 0, per - 1);
    answers.push(odd + 1);
    const cw = CW / per;
    for (let k = 0; k < per; k += 1) {
      const cx = ML + k * cw + cw / 2;
      const cy = top + i * rowH + rowH / 2;
      if (mode === 'size') svg += icon(a, cx, cy, k === odd ? 7 : 13, false, 0.7);
      else if (mode === 'fill') svg += icon(a, cx, cy, 13, k === odd, 0.7);
      else svg += icon(k === odd ? b : a, cx, cy, 13, false, 0.7);
    }
    svg += Ln(ML, top + (i + 1) * rowH - 0.5, MR, top + (i + 1) * rowH - 0.5, 0.2, '1 2');
  }
  const pages = [svg];
  if (bool(v, 'key', false)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    answers.forEach((a, i) => (ks += T(`${i + 1}.  picture ${a}`, ML + (i % 3) * (CW / 3), k.y + 6 + Math.floor(i / 3) * 9, 4.6, { weight: 600 })));
    pages.push(ks);
  }
  return pages;
}

const PATTERNS = ['AB', 'AAB', 'ABB', 'ABC', 'AABB', 'ABAC'];

export function patternSheet(v: Values): string[] {
  const r = rng(num(v, 'seed', 1));
  const rows = 9;
  const slots = 8;
  const t = pageTitle('What comes next? Finish the pattern');
  const top = t.y + (bool(v, 'name', true) ? 9 : 1);
  let svg = t.svg + (bool(v, 'name', true) ? nameRow(t.y + 3) : '');
  const rowH = (MB - top) / rows;
  const key: string[] = [];
  for (let i = 0; i < rows; i += 1) {
    const rule = oneOf(PATTERNS, r);
    const kinds = shuffle(ICONS, r);
    const map: Record<string, IconKind> = { A: kinds[0], B: kinds[1], C: kinds[2] };
    const filled: Record<string, boolean> = { A: false, B: r() < 0.5, C: false };
    const cw = CW / slots;
    for (let k = 0; k < slots; k += 1) {
      const sym = rule[k % rule.length];
      const cx = ML + k * cw + cw / 2;
      const cy = top + i * rowH + rowH / 2;
      if (k >= slots - 2) svg += Rc(cx - 8, cy - 8, 16, 16, { sw: 0.5, r: 2, dash: '1.5 1.5' });
      else svg += icon(map[sym], cx, cy, 12, filled[sym], 0.65);
    }
    key.push(`${i + 1}.  ${[...Array(2)].map((_, q) => map[rule[(slots - 2 + q) % rule.length]]).join(', ')}`);
  }
  const pages = [svg];
  if (bool(v, 'key', false)) {
    const k = pageTitle('Answers');
    let ks = k.svg;
    key.forEach((line, i) => (ks += T(line, ML, k.y + 6 + i * 8, 4.4, { weight: 600 })));
    pages.push(ks);
  }
  return pages;
}

export { emptyPage, footerNote, lines, PW, textWidth, type Rng };
