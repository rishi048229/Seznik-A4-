import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';

/**
 * Printable A4 paper styles and practice sheets.
 *
 * Every page is drawn as SVG in millimetres on a 210 × 297 viewBox, so the same markup
 * drives the in-app preview (viewBox 0 0 210 297) and the print HTML (the 194 × 280 mm
 * area inside an 8 mm page margin, sized in mm so rulings are physically exact).
 * Black only: the printer cannot print grey, so "light / normal / dark" changes line width.
 */

export const PAPER_TYPE_IDS = [
  'wide-ruled',
  'college-ruled',
  'margin-ruled',
  'blank-border',
  'grid-5mm',
  'grid-1cm',
  'graph-mm',
  'dot-grid',
  'isometric',
  'hex-grid',
  'handwriting-4line',
  'hindi-practice',
  'calligraphy',
  'music-staff',
  'letter-tracing',
  'number-tracing',
  'maths-worksheet',
  'todo-list',
  'weekly-planner',
  'monthly-calendar',
  'habit-tracker',
  'daily-schedule',
] as const;

export type PaperTypeId = (typeof PAPER_TYPE_IDS)[number];

export function isPaperTypeId(value: unknown): value is PaperTypeId {
  return typeof value === 'string' && (PAPER_TYPE_IDS as readonly string[]).includes(value);
}

export type PaperSectionId = 'notebook' | 'grid' | 'handwriting' | 'kids' | 'planner';

export const PAPER_SECTIONS: { id: PaperSectionId; title: string }[] = [
  { id: 'notebook', title: 'Notebook' },
  { id: 'grid', title: 'Grid & graph' },
  { id: 'handwriting', title: 'Handwriting' },
  { id: 'kids', title: 'Kids & school' },
  { id: 'planner', title: 'Planners' },
];

export type LineWeight = 'light' | 'normal' | 'dark';
export type MathsOp = 'add' | 'sub' | 'mul' | 'mix';

export type PaperTypeInfo = {
  id: PaperTypeId;
  section: PaperSectionId;
  name: string;
  blurb: string;
  /** Spacing choices in mm. Absent when the type has a fixed spacing. */
  spacings?: readonly number[];
  defaultSpacing: number;
  spacingLabel?: string;
  /** Offers the Name / Date line. */
  header: boolean;
  defaultHeader: boolean;
  defaultTitle: string;
};

const RULED = [6, 7, 8, 10] as const;

export const PAPER_TYPES: PaperTypeInfo[] = [
  { id: 'wide-ruled', section: 'notebook', name: 'Wide ruled', blurb: 'Roomy lines', spacings: RULED, defaultSpacing: 8, spacingLabel: 'Line spacing', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'college-ruled', section: 'notebook', name: 'College ruled', blurb: 'Narrow lines', spacings: RULED, defaultSpacing: 7, spacingLabel: 'Line spacing', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'margin-ruled', section: 'notebook', name: 'Ruled with margin', blurb: 'Lines and a margin', spacings: RULED, defaultSpacing: 8, spacingLabel: 'Line spacing', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'blank-border', section: 'notebook', name: 'Blank with border', blurb: 'Plain page, framed', defaultSpacing: 0, header: true, defaultHeader: false, defaultTitle: '' },

  { id: 'grid-5mm', section: 'grid', name: '5 mm grid', blurb: 'Small squares', defaultSpacing: 5, header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'grid-1cm', section: 'grid', name: '1 cm grid', blurb: 'Big squares', defaultSpacing: 10, header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'graph-mm', section: 'grid', name: 'Graph paper', blurb: '1 mm with 5 and 10 mm', defaultSpacing: 1, header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'dot-grid', section: 'grid', name: 'Dot grid', blurb: 'Dots for journals', spacings: [5, 7, 10], defaultSpacing: 5, spacingLabel: 'Dot spacing', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'isometric', section: 'grid', name: 'Isometric', blurb: 'Triangles or dots', spacings: [5, 7, 10], defaultSpacing: 7, spacingLabel: 'Triangle size', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'hex-grid', section: 'grid', name: 'Hex grid', blurb: 'Honeycomb', spacings: [5, 7, 10], defaultSpacing: 7, spacingLabel: 'Hexagon size', header: true, defaultHeader: false, defaultTitle: '' },

  { id: 'handwriting-4line', section: 'handwriting', name: 'English 4-line', blurb: 'Kids handwriting', spacings: [4, 5, 6, 8], defaultSpacing: 6, spacingLabel: 'Line gap', header: true, defaultHeader: true, defaultTitle: '' },
  { id: 'hindi-practice', section: 'handwriting', name: 'Hindi practice', blurb: 'Shirorekha lines', spacings: [6, 8, 10, 12], defaultSpacing: 8, spacingLabel: 'Letter height', header: true, defaultHeader: true, defaultTitle: '' },
  { id: 'calligraphy', section: 'handwriting', name: 'Calligraphy', blurb: '55° slant guides', spacings: [5, 7, 9, 12], defaultSpacing: 7, spacingLabel: 'Letter height', header: true, defaultHeader: false, defaultTitle: '' },
  { id: 'music-staff', section: 'handwriting', name: 'Music staff', blurb: 'Five-line staves', spacings: RULED, defaultSpacing: 8, spacingLabel: 'Staff height', header: true, defaultHeader: false, defaultTitle: '' },

  { id: 'letter-tracing', section: 'kids', name: 'Letter tracing', blurb: 'Trace your own text', spacings: RULED, defaultSpacing: 8, spacingLabel: 'Line gap', header: true, defaultHeader: true, defaultTitle: '' },
  { id: 'number-tracing', section: 'kids', name: 'Number tracing', blurb: 'Trace 0 to 9', spacings: RULED, defaultSpacing: 6, spacingLabel: 'Line gap', header: true, defaultHeader: true, defaultTitle: '' },
  { id: 'maths-worksheet', section: 'kids', name: 'Maths worksheet', blurb: 'Sums with answers', defaultSpacing: 0, header: true, defaultHeader: true, defaultTitle: 'Maths practice' },

  { id: 'todo-list', section: 'planner', name: 'To-do list', blurb: 'Checkbox lines', spacings: [8, 10, 12], defaultSpacing: 10, spacingLabel: 'Row height', header: true, defaultHeader: false, defaultTitle: 'To do' },
  { id: 'weekly-planner', section: 'planner', name: 'Weekly planner', blurb: 'Monday to Sunday', defaultSpacing: 7, header: false, defaultHeader: false, defaultTitle: 'Weekly planner' },
  { id: 'monthly-calendar', section: 'planner', name: 'Monthly calendar', blurb: 'Real dates', defaultSpacing: 0, header: false, defaultHeader: false, defaultTitle: '' },
  { id: 'habit-tracker', section: 'planner', name: 'Habit tracker', blurb: '31 days', defaultSpacing: 0, header: false, defaultHeader: false, defaultTitle: 'Habit tracker' },
  { id: 'daily-schedule', section: 'planner', name: 'Daily schedule', blurb: 'Hour by hour', defaultSpacing: 0, header: false, defaultHeader: false, defaultTitle: 'Daily schedule' },
];

export function paperInfo(id: PaperTypeId): PaperTypeInfo {
  return PAPER_TYPES.find((item) => item.id === id) ?? PAPER_TYPES[0];
}

export type PaperOptions = {
  /** mm; meaning depends on the type (line gap, dot pitch, staff height...). */
  spacing: number;
  weight: LineWeight;
  /** Name / Date line at the top. */
  header: boolean;
  title: string;
  /** 1–10 copies of the page (consecutive months for the calendar). */
  pages: number;
  /** Letter tracing: what to trace. Space-separated items get their own rows. */
  traceText: string;
  isoStyle: 'lines' | 'dots';
  mathsOp: MathsOp;
  mathsDigits: 1 | 2 | 3;
  mathsCount: 20 | 30 | 40;
  answerKey: boolean;
  seed: number;
  /** 0–11 */
  month: number;
  year: number;
  weekStart: 'mon' | 'sun';
  /** Habit names, one per line or comma separated. */
  habits: string;
  habitRows: number;
  startHour: number;
  endHour: number;
};

export function defaultPaperOptions(id: PaperTypeId, now = new Date()): PaperOptions {
  const info = paperInfo(id);
  return {
    spacing: info.defaultSpacing,
    weight: 'normal',
    header: info.defaultHeader,
    title: info.defaultTitle,
    pages: 1,
    traceText: 'A B C',
    isoStyle: 'lines',
    mathsOp: 'add',
    mathsDigits: 2,
    mathsCount: 30,
    answerKey: true,
    seed: 1,
    month: now.getMonth(),
    year: now.getFullYear(),
    weekStart: 'mon',
    habits: '',
    habitRows: 15,
    startHour: 6,
    endHour: 22,
  };
}

/** Options to keep when switching to another type: the rest go back to that type's defaults. */
export function switchPaperType(id: PaperTypeId, current: PaperOptions): PaperOptions {
  const next = defaultPaperOptions(id);
  return {
    ...current,
    spacing: next.spacing,
    header: next.header,
    title: next.title,
  };
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function paperDocTitle(id: PaperTypeId, opts: PaperOptions) {
  if (id === 'monthly-calendar') return `${MONTH_NAMES[opts.month]} ${opts.year}`;
  return opts.title.trim() || paperInfo(id).name;
}

/* ---------------------------------------------------------------- drawing */

const PAGE_W = 210;
const PAGE_H = 297;
/** Printer-safe page margin used for the print HTML. */
const PRINT_MARGIN = 8;
/** Drawing bounds, kept inside the printable area. */
const L = 12;
const R = 198;
const T = 12;
const B = 285;
const FONT = 'sans-serif';
const SQRT3 = Math.sqrt(3);

type Pen = {
  /** Main line width (mm). */
  w: number;
  /** Fine lines (1 mm graph, guides). */
  fine: number;
  /** Emphasis lines (borders, baselines). */
  bold: number;
  /** Dot diameter. */
  dot: number;
};

const WIDTHS: Record<LineWeight, number> = { light: 0.18, normal: 0.28, dark: 0.45 };
const DOTS: Record<LineWeight, number> = { light: 0.45, normal: 0.6, dark: 0.85 };

function pen(weight: LineWeight, boost = 1): Pen {
  const w = WIDTHS[weight] * boost;
  return { w, fine: Math.max(0.14 * boost, w * 0.55), bold: w * 1.7, dot: DOTS[weight] * boost };
}

const n = (value: number) => String(Math.round(value * 100) / 100);

function stroke(d: string, width: number, extra = '') {
  if (!d) return '';
  return `<path d="${d}" fill="none" stroke="#000" stroke-width="${n(width)}"${extra}/>`;
}

const dashed = (dash: number, gap = dash) => ` stroke-dasharray="${n(dash)} ${n(gap)}"`;

function hLine(y: number, x1 = L, x2 = R) {
  return `M${n(x1)} ${n(y)}H${n(x2)}`;
}

function vLine(x: number, y1: number, y2: number) {
  return `M${n(x)} ${n(y1)}V${n(y2)}`;
}

function rect(x: number, y: number, w: number, h: number) {
  return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
}

function text(
  x: number,
  y: number,
  value: string,
  size: number,
  { anchor = 'start', bold = false, extra = '' }: { anchor?: 'start' | 'middle' | 'end'; bold?: boolean; extra?: string } = {}
) {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${FONT}" font-size="${n(size)}"${bold ? ' font-weight="bold"' : ''} text-anchor="${anchor}" fill="#000"${extra}>${escapeHtml(value)}</text>`;
}

/** Clip a segment to a rectangle (Liang–Barsky). */
function clipSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  box: { x1: number; y1: number; x2: number; y2: number }
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, x1 - box.x1],
    [dx, box.x2 - x1],
    [-dy, y1 - box.y1],
    [dy, box.y2 - y1],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return '';
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return '';
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return '';
      if (r < t1) t1 = r;
    }
  }
  if (t1 - t0 < 1e-6) return '';
  return `M${n(x1 + t0 * dx)} ${n(y1 + t0 * dy)}L${n(x1 + t1 * dx)} ${n(y1 + t1 * dy)}`;
}

/** Title and Name / Date line. Returns the y where the page content can start. */
function pageHeader(opts: PaperOptions, p: Pen, title = opts.title.trim(), allowHeader = true) {
  let svg = '';
  let y = T;
  if (title) {
    // Long titles shrink to stay inside the margins (bold runs ~10% wider than textWidth).
    const size = Math.min(7, (7 * (R - L)) / (textWidth(title, 7) * 1.1));
    svg += text(PAGE_W / 2, y + 7, title, size, { anchor: 'middle', bold: true });
    y += 12;
  }
  if (allowHeader && opts.header) {
    svg += text(L, y + 5, 'Name', 4.2);
    svg += text(132, y + 5, 'Date', 4.2);
    svg += stroke(hLine(y + 5.8, L + 13, 126) + hLine(y + 5.8, 143, R), p.w);
    y += 12;
  }
  return { svg, top: y === T ? T : y + 2 };
}

/** Centre a whole number of cells of size s in [a, b]. */
function fit(a: number, b: number, s: number) {
  const count = Math.max(1, Math.floor((b - a) / s + 1e-6));
  const start = a + (b - a - count * s) / 2;
  return { count, start, end: start + count * s };
}

/* ------------------------------------------------------------- page kinds */

type PageContext = { opts: PaperOptions; p: Pen; page: number };

function ruledPage({ opts, p }: PageContext, withMargin: boolean) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const first = head.top === T ? T + 14 : head.top + s;
  let d = '';
  for (let y = first; y <= B + 1e-6; y += s) d += hLine(y);
  let svg = head.svg + stroke(d, p.w);
  if (withMargin) svg += stroke(vLine(36, head.top === T ? T : head.top - 1, B), p.bold);
  return svg;
}

function borderPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  return head.svg + stroke(rect(L, head.top, R - L, B - head.top), p.bold);
}

function gridPage({ opts, p }: PageContext, s: number) {
  const head = pageHeader(opts, p);
  const xs = fit(L, R, s);
  const ys = fit(head.top, B, s);
  let d = '';
  for (let i = 0; i <= xs.count; i++) d += vLine(xs.start + i * s, ys.start, ys.end);
  for (let j = 0; j <= ys.count; j++) d += hLine(ys.start + j * s, xs.start, xs.end);
  return head.svg + stroke(d, p.w);
}

function graphPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const xs = fit(L, R, 10);
  const ys = fit(head.top, B, 10);
  let fine = '';
  let mid = '';
  let bold = '';
  const add = (i: number, path: string) => {
    if (i % 10 === 0) bold += path;
    else if (i % 5 === 0) mid += path;
    else fine += path;
  };
  for (let i = 0; i <= xs.count * 10; i++) add(i, vLine(xs.start + i, ys.start, ys.end));
  for (let j = 0; j <= ys.count * 10; j++) add(j, hLine(ys.start + j, xs.start, xs.end));
  return head.svg + stroke(fine, p.fine) + stroke(mid, p.w) + stroke(bold, p.bold);
}

function dotsPath(points: [number, number][]) {
  return points.map(([x, y]) => `M${n(x)} ${n(y)}h0.01`).join('');
}

function dotPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const xs = fit(L, R, s);
  const ys = fit(head.top, B, s);
  const points: [number, number][] = [];
  for (let j = 0; j <= ys.count; j++) for (let i = 0; i <= xs.count; i++) points.push([xs.start + i * s, ys.start + j * s]);
  return head.svg + stroke(dotsPath(points), p.dot, ' stroke-linecap="round"');
}

function isometricPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const h = (s * SQRT3) / 2;
  const xs = fit(L, R, s);
  const rows = Math.max(1, Math.floor((B - head.top) / h));
  const y0 = head.top + (B - head.top - rows * h) / 2;
  const y1 = y0 + rows * h;
  if (opts.isoStyle === 'dots') {
    const points: [number, number][] = [];
    for (let j = 0; j <= rows; j++) {
      const offset = j % 2 ? s / 2 : 0;
      for (let i = 0; i <= xs.count; i++) {
        const x = xs.start + offset + i * s;
        if (x <= xs.end + 1e-6) points.push([x, y0 + j * h]);
      }
    }
    return head.svg + stroke(dotsPath(points), p.dot, ' stroke-linecap="round"');
  }
  const box = { x1: xs.start, y1: y0, x2: xs.end, y2: y1 };
  let d = '';
  for (let j = 0; j <= rows; j++) d += hLine(y0 + j * h, xs.start, xs.end);
  const run = (y1 - y0) / SQRT3;
  for (let c = xs.start - Math.ceil(run / s) * s; c <= xs.end + run + 1e-6; c += s) {
    d += clipSegment(c, y0, c + run, y1, box);
    d += clipSegment(c, y0, c - run, y1, box);
  }
  return head.svg + stroke(d, p.w);
}

function hexPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const a = opts.spacing;
  const w = SQRT3 * a;
  let d = '';
  for (let r = 0; ; r++) {
    const cy = head.top + a + r * 1.5 * a;
    if (cy + a > B + 1e-6) break;
    const offset = r % 2 ? w / 2 : 0;
    for (let c = 0; ; c++) {
      const cx = L + w / 2 + offset + c * w;
      if (cx + w / 2 > R + 1e-6) break;
      const pts = [-90, -30, 30, 90, 150, 210].map((deg) => {
        const t = (deg * Math.PI) / 180;
        return `${n(cx + a * Math.cos(t))} ${n(cy + a * Math.sin(t))}`;
      });
      d += `M${pts.join('L')}Z`;
    }
  }
  return head.svg + stroke(d, p.w, ' stroke-linejoin="round"');
}

/** Four-line handwriting row: top, dashed middle, baseline, descender line. */
function fourLines(y: number, s: number, p: Pen) {
  return (
    stroke(hLine(y) + hLine(y + 3 * s), p.w) +
    stroke(hLine(y + s), p.w, dashed(1.6, 1.2)) +
    stroke(hLine(y + 2 * s), p.bold)
  );
}

function handwritingPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const pitch = 4 * s;
  let svg = head.svg;
  for (let y = head.top + 2; y + 3 * s <= B + 1e-6; y += pitch) svg += fourLines(y, s, p);
  return svg;
}

function hindiPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const above = s * 0.6;
  const below = s * 0.6;
  const pitch = above + s + below + s * 0.6;
  let top = '';
  let shiro = '';
  let base = '';
  for (let y = head.top + 2; y + above + s + below <= B + 1e-6; y += pitch) {
    top += hLine(y) + hLine(y + above + s + below);
    shiro += hLine(y + above);
    base += hLine(y + above + s);
  }
  return head.svg + stroke(top, p.fine, dashed(1, 1)) + stroke(shiro, p.bold * 1.2) + stroke(base, p.w);
}

function calligraphyPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const x = opts.spacing;
  const asc = x * 0.8;
  const desc = x * 0.8;
  const band = asc + x + desc;
  const pitch = band + x * 0.6;
  const run = band / Math.tan((55 * Math.PI) / 180);
  const step = x * 1.4;
  let guides = '';
  let main = '';
  let base = '';
  let slant = '';
  for (let y = head.top + 2; y + band <= B + 1e-6; y += pitch) {
    guides += hLine(y) + hLine(y + band);
    main += hLine(y + asc);
    base += hLine(y + asc + x);
    for (let sx = L; sx + run <= R + 1e-6; sx += step) slant += `M${n(sx)} ${n(y + band)}L${n(sx + run)} ${n(y)}`;
  }
  return (
    head.svg +
    stroke(slant, p.fine) +
    stroke(guides, p.w, dashed(1.6, 1.2)) +
    stroke(main, p.w) +
    stroke(base, p.bold)
  );
}

function musicPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const h = opts.spacing;
  const gap = h / 4;
  const top = head.top + 4;
  const count = Math.max(1, Math.floor((B - top + h * 1.4) / (h * 2.4)));
  const pitch = count > 1 ? (B - top - h) / (count - 1) : 0;
  let lines = '';
  let bars = '';
  for (let i = 0; i < count; i++) {
    const y = top + i * pitch;
    for (let k = 0; k < 5; k++) lines += hLine(y + k * gap);
    bars += vLine(L, y, y + h) + vLine(R, y, y + h);
  }
  return head.svg + stroke(lines, p.w) + stroke(bars, p.bold);
}

/* ----------------------------------------------------------------- tracing */

/** Rough glyph advance in em for the default sans font. */
function textWidth(value: string, size: number) {
  let em = 0;
  for (const ch of value) {
    if (/[MWmw@]/.test(ch)) em += 0.86;
    else if (/[A-Z]/.test(ch)) em += 0.66;
    else if (/[0-9]/.test(ch)) em += 0.56;
    else if (/[ilIj.,:;!|'1]/.test(ch)) em += 0.3;
    else if (ch === ' ') em += 0.28;
    else em += 0.55;
  }
  return em * size;
}

function traceTokens(id: PaperTypeId, opts: PaperOptions) {
  if (id === 'number-tracing') return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const tokens = opts.traceText
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.slice(0, 16));
  return tokens.length ? tokens : ['A'];
}

function tracingRows(top: number, s: number) {
  const rows: number[] = [];
  const pitch = 3 * s + s * 0.8;
  for (let y = top + 2; y + 3 * s <= B + 1e-6; y += pitch) rows.push(y);
  return rows;
}

function tracingPage({ opts, p, page }: PageContext, id: PaperTypeId) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  const rows = tracingRows(head.top, s);
  const tokens = traceTokens(id, opts);
  const pages = clampPages(opts.pages);
  const total = rows.length * pages;
  const size = (2 * s) / 0.71;
  const outline = Math.max(0.25, p.w);
  let svg = head.svg;
  rows.forEach((y, r) => {
    svg += fourLines(y, s, p);
    const g = page * rows.length + r;
    const token = tokens.length <= total ? tokens[Math.floor((g * tokens.length) / total)] : tokens[g % tokens.length];
    const tokenW = textWidth(token, size);
    const gapW = Math.max(size * 0.45, 4);
    const baseline = y + 2 * s;
    let x = L + 3;
    let first = true;
    while (x + tokenW <= R - 1) {
      svg += first
        ? text(x, baseline, token, size)
        : text(x, baseline, token, size, {
            extra: ` fill-opacity="0" stroke="#000" stroke-width="${n(outline)}" stroke-dasharray="${n(outline * 3)} ${n(outline * 2.4)}" stroke-linejoin="round"`,
          });
      x += tokenW + gapW;
      first = false;
    }
  });
  return svg;
}

/* ------------------------------------------------------------------- maths */

type Problem = { a: number; b: number; op: '+' | '−' | '×'; answer: number };

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function mathsProblems(opts: PaperOptions, page: number): Problem[] {
  const random = rng(opts.seed * 7919 + page * 104729 + 17);
  const between = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const digits = (d: number) => (d <= 1 ? between(1, 9) : between(10 ** (d - 1), 10 ** d - 1));
  const ops: Problem['op'][] = opts.mathsOp === 'add' ? ['+'] : opts.mathsOp === 'sub' ? ['−'] : opts.mathsOp === 'mul' ? ['×'] : ['+', '−', '×'];
  const list: Problem[] = [];
  for (let i = 0; i < opts.mathsCount; i++) {
    const op = ops[Math.floor(random() * ops.length)];
    if (op === '×') {
      const a = digits(opts.mathsDigits);
      const b = digits(Math.max(1, opts.mathsDigits - 1));
      list.push({ a, b, op, answer: a * b });
    } else {
      let a = digits(opts.mathsDigits);
      let b = digits(opts.mathsDigits);
      if (op === '−' && b > a) [a, b] = [b, a];
      list.push({ a, b, op, answer: op === '+' ? a + b : a - b });
    }
  }
  return list;
}

function mathsPage({ opts, p }: PageContext, sheet: number, answers: boolean) {
  const base = opts.title.trim() || 'Maths practice';
  const sheetLabel = clampPages(opts.pages) > 1 ? ` ${sheet + 1}` : '';
  const title = answers ? `Answers${sheetLabel ? ` (sheet${sheetLabel})` : ''}` : `${base}${sheetLabel ? ` · sheet${sheetLabel}` : ''}`;
  const head = pageHeader(opts, p, title, !answers);
  const problems = mathsProblems(opts, sheet);
  const perCol = Math.ceil(problems.length / 2);
  const rowH = Math.min(16, (B - head.top - 4) / perCol);
  const size = Math.min(6, rowH * 0.48);
  const colW = (R - L) / 2;
  let svg = head.svg;
  problems.forEach((pr, i) => {
    const col = Math.floor(i / perCol);
    const row = i % perCol;
    const x = L + col * colW;
    const y = head.top + 4 + row * rowH + rowH * 0.62;
    svg += text(x + 7, y, `${i + 1}.`, size * 0.72, { anchor: 'end' });
    const sum = `${pr.a} ${pr.op} ${pr.b} =`;
    svg += text(x + 10, y, sum, size);
    const ax = x + 10 + textWidth(sum, size) + 3;
    if (answers) svg += text(ax, y, String(pr.answer), size, { bold: true });
    else svg += stroke(hLine(y + 0.8, ax, Math.min(x + colW - 6, ax + 34)), p.w);
  });
  return svg;
}

/* ---------------------------------------------------------------- planners */

function checkbox(x: number, y: number, size: number, width: number) {
  return stroke(rect(x, y, size, size), width);
}

function todoPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  const s = opts.spacing;
  let svg = head.svg;
  let lines = '';
  const box = Math.min(5, s * 0.55);
  for (let y = head.top + s; y <= B + 1e-6; y += s) {
    svg += checkbox(L + 1, y - box - 0.6, box, p.w);
    lines += hLine(y, L + box + 5, R);
  }
  return svg + stroke(lines, p.w);
}

const DAYS_MON = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function weeklyPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  let svg = head.svg;
  svg += text(L, head.top + 4, 'Week of', 4);
  svg += stroke(hLine(head.top + 4.8, L + 17, L + 80), p.w);
  const top = head.top + 10;
  const gap = 4;
  const colW = (R - L - gap) / 2;
  const rowH = (B - top - gap * 3) / 4;
  const labels = [...DAYS_MON, 'Notes'];
  let boxes = '';
  let lines = '';
  labels.forEach((label, i) => {
    const x = L + (i % 2) * (colW + gap);
    const y = top + Math.floor(i / 2) * (rowH + gap);
    boxes += rect(x, y, colW, rowH);
    svg += text(x + 3, y + 6.5, label, 4.4, { bold: true });
    for (let ly = y + 15; ly <= y + rowH - 3; ly += 7) lines += hLine(ly, x + 3, x + colW - 3);
  });
  return svg + stroke(lines, p.fine) + stroke(boxes, p.bold);
}

function calendarPage({ opts, p, page }: PageContext) {
  const monthIndex = opts.month + page;
  const year = opts.year + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12;
  let svg = '';
  let y = T;
  const custom = opts.title.trim();
  if (custom) {
    svg += text(PAGE_W / 2, y + 5, custom, 5, { anchor: 'middle' });
    y += 8;
  }
  svg += text(PAGE_W / 2, y + 9, `${MONTH_NAMES[month]} ${year}`, 9.5, { anchor: 'middle', bold: true });
  y += 16;
  const names = opts.weekStart === 'mon' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cellW = (R - L) / 7;
  names.forEach((name, i) => {
    svg += text(L + cellW * i + cellW / 2, y + 5, name, 4.2, { anchor: 'middle', bold: true });
  });
  y += 8;
  const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
  const offset = opts.weekStart === 'mon' ? (firstDay + 6) % 7 : firstDay;
  const days = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((offset + days) / 7);
  const cellH = (B - y) / weeks;
  let grid = '';
  for (let i = 0; i <= 7; i++) grid += vLine(L + i * cellW, y, B);
  for (let j = 0; j <= weeks; j++) grid += hLine(y + j * cellH);
  for (let day = 1; day <= days; day++) {
    const index = offset + day - 1;
    const cx = L + (index % 7) * cellW;
    const cy = y + Math.floor(index / 7) * cellH;
    svg += text(cx + 2.2, cy + 6, String(day), 4.6, { bold: true });
  }
  return svg + stroke(grid, p.w);
}

function habitPage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  let svg = head.svg;
  svg += text(L, head.top + 4, 'Month', 4);
  svg += stroke(hLine(head.top + 4.8, L + 14, L + 80), p.w);
  const top = head.top + 10;
  const nameW = 44;
  const dayW = (R - L - nameW) / 31;
  const headH = 7;
  const names = opts.habits
    .split(/[\n,]/)
    .map((h) => h.trim())
    .filter(Boolean);
  // Every habit that was typed gets a row.
  const rows = Math.max(1, Math.min(25, Math.max(Math.round(opts.habitRows), names.length)));
  const rowH = Math.min(20, (B - top - headH) / rows);
  const bottom = top + headH + rows * rowH;
  svg += text(L + 2, top + 5, 'Habit', 3.6, { bold: true });
  for (let d = 0; d < 31; d++) {
    svg += text(L + nameW + d * dayW + dayW / 2, top + 4.9, String(d + 1), 2.6, { anchor: 'middle' });
  }
  let grid = '';
  for (let d = 0; d <= 31; d++) grid += vLine(L + nameW + d * dayW, top, bottom);
  for (let r = 1; r <= rows; r++) grid += hLine(top + headH + r * rowH);
  for (let r = 0; r < rows; r++) {
    const name = names[r];
    if (name) svg += text(L + 2, top + headH + r * rowH + rowH / 2 + 1.4, name.slice(0, 22), Math.min(4, rowH * 0.42));
  }
  return svg + stroke(grid, p.w) + stroke(rect(L, top, R - L, bottom - top) + hLine(top + headH) + vLine(L + nameW, top, bottom), p.bold);
}

function hourLabel(hour: number) {
  const h = hour % 24;
  if (h === 0) return '12 am';
  if (h === 12) return '12 pm';
  return h < 12 ? `${h} am` : `${h - 12} pm`;
}

function schedulePage({ opts, p }: PageContext) {
  const head = pageHeader(opts, p);
  let svg = head.svg;
  svg += text(L, head.top + 4, 'Date', 4);
  svg += stroke(hLine(head.top + 4.8, L + 11, L + 70), p.w);
  const top = head.top + 10;
  const start = Math.min(opts.startHour, opts.endHour - 1);
  const slots = Math.max(1, opts.endHour - start);
  const split = 128;
  const rowH = (B - top) / slots;
  let solid = '';
  let half = '';
  for (let i = 0; i < slots; i++) {
    const y = top + i * rowH;
    solid += hLine(y, L, split);
    half += hLine(y + rowH / 2, L + 18, split);
    svg += text(L + 1, y + 5, hourLabel(start + i), 3.8, { bold: true });
  }
  solid += hLine(B, L, split) + vLine(L + 17, top, B);
  // Right column: priorities, then notes.
  const cx = split + 6;
  svg += text(cx, top + 5, 'Top priorities', 4.2, { bold: true });
  let lines = '';
  for (let i = 0; i < 3; i++) {
    const y = top + 15 + i * 10;
    svg += checkbox(cx, y - 5, 4.5, p.w);
    lines += hLine(y, cx + 7, R);
  }
  const notesTop = top + 52;
  svg += text(cx, notesTop, 'Notes', 4.2, { bold: true });
  for (let y = notesTop + 9; y <= B + 1e-6; y += 8) lines += hLine(y, cx, R);
  return svg + stroke(solid, p.w) + stroke(half, p.fine, dashed(1.2, 1.2)) + stroke(lines, p.w);
}

/* ------------------------------------------------------------------ output */

function clampPages(pages: number) {
  return Math.max(1, Math.min(10, Math.round(pages) || 1));
}

function drawPage(id: PaperTypeId, ctx: PageContext): string {
  switch (id) {
    case 'wide-ruled':
    case 'college-ruled':
      return ruledPage(ctx, false);
    case 'margin-ruled':
      return ruledPage(ctx, true);
    case 'blank-border':
      return borderPage(ctx);
    case 'grid-5mm':
      return gridPage(ctx, 5);
    case 'grid-1cm':
      return gridPage(ctx, 10);
    case 'graph-mm':
      return graphPage(ctx);
    case 'dot-grid':
      return dotPage(ctx);
    case 'isometric':
      return isometricPage(ctx);
    case 'hex-grid':
      return hexPage(ctx);
    case 'handwriting-4line':
      return handwritingPage(ctx);
    case 'hindi-practice':
      return hindiPage(ctx);
    case 'calligraphy':
      return calligraphyPage(ctx);
    case 'music-staff':
      return musicPage(ctx);
    case 'letter-tracing':
    case 'number-tracing':
      return tracingPage(ctx, id);
    case 'maths-worksheet':
      return mathsPage(ctx, ctx.page, false);
    case 'todo-list':
      return todoPage(ctx);
    case 'weekly-planner':
      return weeklyPage(ctx);
    case 'monthly-calendar':
      return calendarPage(ctx);
    case 'habit-tracker':
      return habitPage(ctx);
    case 'daily-schedule':
      return schedulePage(ctx);
  }
}

function pageAt(id: PaperTypeId, opts: PaperOptions, p: Pen, index: number) {
  const count = clampPages(opts.pages);
  if (index < count) return drawPage(id, { opts, p, page: index });
  const sheet = index - count;
  return mathsPage({ opts, p, page: sheet }, sheet, true);
}

export function paperPageCount(id: PaperTypeId, opts: PaperOptions) {
  const count = clampPages(opts.pages);
  return id === 'maths-worksheet' && opts.answerKey ? count * 2 : count;
}

/** Inner SVG markup of every page, in page millimetres (0–210 × 0–297). */
export function paperPages(id: PaperTypeId, opts: PaperOptions, boost = 1): string[] {
  const p = pen(opts.weight, boost);
  return Array.from({ length: paperPageCount(id, opts) }, (_, index) => pageAt(id, opts, p, index));
}

/** One page as a standalone SVG for the in-app preview (viewBox matches A4 in mm). */
export function paperPreviewSvg(id: PaperTypeId, opts: PaperOptions, page = 0): string {
  const index = Math.max(0, Math.min(page, paperPageCount(id, opts) - 1));
  const inner = pageAt(id, opts, pen(opts.weight), index);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE_W} ${PAGE_H}">${inner}</svg>`;
}

const thumbCache = new Map<PaperTypeId, string>();

/** Small picker thumbnail (A4 proportions), lines drawn heavier so they read at tile size. */
export function paperThumbSvg(id: PaperTypeId): string {
  const cached = thumbCache.get(id);
  if (cached) return cached;
  const opts = { ...defaultPaperOptions(id, new Date(2026, 0, 1)), header: false, pages: 1 };
  // Planners and worksheets read best as a whole page; rulings as a close-up corner.
  const whole = paperInfo(id).section === 'planner' || id === 'maths-worksheet';
  const inner = paperPages(id, opts, whole ? 1.6 : id === 'graph-mm' ? 1.2 : 2.2)[0] ?? '';
  const box = whole ? `0 0 ${PAGE_W} ${PAGE_H}` : `${L - 4} ${T - 4} 92 130`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>`;
  thumbCache.set(id, svg);
  return svg;
}

/** Print HTML: each page is an exact-size SVG of the area inside an 8 mm page margin. */
export function paperHtml(id: PaperTypeId, opts: PaperOptions): string {
  // printableBox keeps 1 mm of height free, so rounding never spills onto a blank extra page.
  const { width: w, height: h } = printableBox(PRINT_MARGIN);
  const body = paperPages(id, opts)
    .map(
      (inner) =>
        `<div class="pg"><svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${PRINT_MARGIN} ${PRINT_MARGIN} ${w} ${h}">${inner}</svg></div>`
    )
    .join('');
  const css = `${pageCss(PRINT_MARGIN)}
      body{padding:0;margin:0}
      .pg{width:${w}mm;height:${h}mm;overflow:hidden;page-break-after:always;break-after:page}
      .pg:last-child{page-break-after:auto;break-after:auto}
      .pg svg{display:block}`;
  return madeHere(wrapPrintHtml(body, css));
}
