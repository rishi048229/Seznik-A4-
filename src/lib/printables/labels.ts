import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { barcodeSvg, qrSvg } from '@/lib/printables/codes';

/*
 * Labels on A4-true pages (pure TypeScript, shared by the phone app and the web).
 *
 * The printer prints on a plain 210 × 297 mm sheet, so every label size is laid out on an A4
 * grid in millimetres: either the grid of a real sticker sheet (Avery-style L7160, L7163 …) or,
 * for sizes you cut yourself (shipping, price, jar, round …), as many labels as fit. The page
 * pipeline only knows A4, so "continuous roll" is not offered; "one label per sheet" puts a
 * single label in the middle of each sheet instead.
 *
 * Page geometry: `@page` margin 0 and a 210 × 296 mm box per page (the 1 mm the phone's
 * 595 × 842 pt page leaves, see PAGE_SAFETY_MM in html.ts). Labels are absolutely positioned in
 * mm, so the geometry is exact. The print head cannot reach the outer ~1 mm of the sheet
 * (MIN_SAFE_MARGIN_MM in html.ts is the comfortable minimum): sheets that run to the paper edge
 * are flagged `tight`.
 */

export const LABEL_PAGE = { width: 210, height: 296 } as const;
/** Hard cap on labels in one job, so a typo cannot ask for thousands of pages. */
export const MAX_LABELS = 1500;
export const MAX_PAGES = 60;

/* ───────────────────────── Sizes ───────────────────────── */

export type LabelPreset = {
  id: string;
  name: string;
  group: LabelGroup;
  /** Label size in mm. */
  w: number;
  h: number;
  round?: boolean;
  /** A fixed sticker-sheet grid. Without it the labels are packed to fit the page (cut yourself). */
  cols?: number;
  rows?: number;
  gapX: number;
  gapY: number;
  hint: string;
};

export type LabelGroup = 'Sticker sheets' | 'Cut from paper' | 'Round' | 'Special';

export const LABEL_GROUPS: LabelGroup[] = ['Sticker sheets', 'Cut from paper', 'Round', 'Special'];

function sheet(id: string, w: number, h: number, cols: number, rows: number, gapX: number, gapY: number, hint: string): LabelPreset {
  return { id, name: `${w} × ${h} mm`, group: 'Sticker sheets', w, h, cols, rows, gapX, gapY, hint: `${cols * rows}-up · ${hint}` };
}

function cut(id: string, name: string, w: number, h: number, hint: string, group: LabelGroup = 'Cut from paper'): LabelPreset {
  return { id, name, group, w, h, gapX: 2, gapY: 2, hint };
}

function round(id: string, d: number, hint: string): LabelPreset {
  return { id, name: `Round ${d} mm`, group: 'Round', w: d, h: d, round: true, gapX: 2, gapY: 2, hint };
}

export const LABEL_PRESETS: LabelPreset[] = [
  // Standard A4 sticker sheets (grid of the sheet; labels are centred on the page).
  sheet('s-99x38', 99.1, 38.1, 2, 7, 2.5, 0, 'address, 14 per sheet'),
  sheet('s-64x38', 63.5, 38.1, 3, 7, 2.5, 0, 'address, 21 per sheet'),
  sheet('s-70x37', 70, 37, 3, 8, 0, 0, 'edge to edge'),
  sheet('s-105x37', 105, 37, 2, 8, 0, 0, 'edge to edge'),
  sheet('s-105x48', 105, 48, 2, 6, 0, 0, 'edge to edge'),
  sheet('s-99x68', 99.1, 67.7, 2, 4, 2.5, 0, 'large address'),
  sheet('s-105x74', 105, 74, 2, 4, 0, 0, 'edge to edge'),
  sheet('s-99x93', 99.1, 93.1, 2, 3, 2.5, 0, 'parcel label'),
  sheet('s-99x139', 99.1, 139, 2, 2, 2.5, 0, 'shipping label'),
  sheet('s-64x72', 63.5, 72, 3, 4, 2.5, 0, 'product label'),
  sheet('s-64x47', 63.5, 46.6, 3, 6, 2.5, 0, 'product label'),
  sheet('s-64x30', 63.5, 29.6, 3, 9, 2.5, 0, 'small address'),
  sheet('s-46x21', 45.7, 21.2, 4, 12, 2.5, 0, 'small product'),
  sheet('s-49x25', 48.5, 25.4, 4, 11, 0, 0, 'small product'),
  sheet('s-38x21', 38.1, 21.2, 5, 13, 2.5, 0, 'mini, 65 per sheet'),
  sheet('s-25x10', 25.4, 10, 7, 27, 2.54, 0, 'tiny tags, 189 per sheet'),
  // Sizes you cut from plain paper: packed to fit the sheet with a 2 mm gap.
  cut('c-50x25', '50 × 25 mm', 50, 25, 'small product / barcode'),
  cut('c-40x30', '40 × 30 mm', 40, 30, 'small product'),
  cut('c-50x30', '50 × 30 mm', 50, 30, 'product'),
  cut('c-40x20', '40 × 20 mm', 40, 20, 'price tag'),
  cut('c-60x40', '60 × 40 mm', 60, 40, 'product / jar'),
  cut('c-76x51', '76 × 51 mm (3 × 2 in)', 76.2, 50.8, 'product'),
  cut('c-89x36', '89 × 36 mm', 89, 36, 'address'),
  cut('c-90x60', '90 × 60 mm', 90, 60, 'name badge', 'Special'),
  cut('c-50x80', '50 × 80 mm', 50, 80, 'bottle / tall'),
  cut('c-100x50', '100 × 50 mm', 100, 50, 'product / shelf'),
  cut('c-100x150', '100 × 150 mm (4 × 6 in)', 101.6, 152.4, 'shipping label', 'Special'),
  cut('c-70x25', '70 × 25 mm', 70, 25, 'name sticker', 'Special'),
  cut('c-60x60', '60 × 60 mm', 60, 60, 'jar lid / square', 'Special'),
  cut('c-50x50', '50 × 50 mm', 50, 50, 'spice jar / QR', 'Special'),
  round('r-30', 30, 'jar lid, small seal'),
  round('r-40', 40, 'jar lid'),
  round('r-50', 50, 'jar / tin lid'),
  round('r-60', 60, 'large lid'),
];

export function presetById(id: string) {
  return LABEL_PRESETS.find((preset) => preset.id === id);
}

/* ───────────────────────── Layout ───────────────────────── */

export type LabelLayoutSpec = {
  w: number;
  h: number;
  round?: boolean;
  /** 0 = as many as fit. */
  cols: number;
  rows: number;
  gapX: number;
  gapY: number;
  /** Blank border kept around an auto-fit grid. */
  margin: number;
  /** Nudges the whole grid, to line up with a sheet the printer drifts on. */
  offsetX: number;
  offsetY: number;
  /** One label centred on each sheet. */
  single: boolean;
};

export function specFromPreset(preset: LabelPreset): LabelLayoutSpec {
  return {
    w: preset.w,
    h: preset.h,
    round: preset.round,
    cols: preset.cols ?? 0,
    rows: preset.rows ?? 0,
    gapX: preset.gapX,
    gapY: preset.gapY,
    margin: preset.cols ? 0 : 6,
    offsetX: 0,
    offsetY: 0,
    single: false,
  };
}

export type LabelLayout = {
  w: number;
  h: number;
  round: boolean;
  cols: number;
  rows: number;
  perPage: number;
  /** Left edge of each column and top edge of each row, in mm from the sheet's corner. */
  xs: number[];
  ys: number[];
  /** The grid touches the paper edge (within 1 mm), where the print head cannot reach. */
  tight: boolean;
  /** Labels were clipped to fit (label bigger than the sheet). */
  clamped: boolean;
};

function clampNumber(value: number, min: number, max: number, fallback: number) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function resolveLayout(spec: LabelLayoutSpec): LabelLayout {
  const maxW = LABEL_PAGE.width - 2;
  const maxH = LABEL_PAGE.height - 2;
  const w = clampNumber(spec.w, 5, maxW, 50);
  const h = clampNumber(spec.h, 5, maxH, 25);
  const clamped = w !== spec.w || h !== spec.h;
  const gapX = clampNumber(spec.gapX, 0, 30, 0);
  const gapY = clampNumber(spec.gapY, 0, 30, 0);
  const margin = clampNumber(spec.margin, 0, 40, 5);
  const availW = LABEL_PAGE.width - 2 * margin;
  const availH = LABEL_PAGE.height - 2 * margin;
  const fitCols = Math.max(1, Math.floor((availW + gapX + 1e-6) / (w + gapX)));
  const fitRows = Math.max(1, Math.floor((availH + gapY + 1e-6) / (h + gapY)));
  const hardCols = Math.max(1, Math.floor((LABEL_PAGE.width + gapX + 1e-6) / (w + gapX)));
  const hardRows = Math.max(1, Math.floor((LABEL_PAGE.height + gapY + 1e-6) / (h + gapY)));
  const cols = spec.single ? 1 : spec.cols > 0 ? Math.min(Math.floor(spec.cols), hardCols) : fitCols;
  const rows = spec.single ? 1 : spec.rows > 0 ? Math.min(Math.floor(spec.rows), hardRows) : fitRows;
  const gridW = cols * w + (cols - 1) * gapX;
  const gridH = rows * h + (rows - 1) * gapY;
  const x0 = (LABEL_PAGE.width - gridW) / 2 + clampNumber(spec.offsetX, -20, 20, 0);
  const y0 = (LABEL_PAGE.height - gridH) / 2 + clampNumber(spec.offsetY, -20, 20, 0);
  const xs = Array.from({ length: cols }, (_, i) => round2(x0 + i * (w + gapX)));
  const ys = Array.from({ length: rows }, (_, i) => round2(y0 + i * (h + gapY)));
  const tight = x0 < 1 || y0 < 1 || x0 + gridW > LABEL_PAGE.width - 1 || y0 + gridH > LABEL_PAGE.height - 1;
  return { w, h, round: Boolean(spec.round), cols, rows, perPage: cols * rows, xs, ys, tight, clamped };
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

/* ───────────────────────── What goes on a label ───────────────────────── */

export type LabelKind = 'text' | 'address' | 'shipping' | 'product' | 'code' | 'name' | 'jar';

export type LabelSlot = { key: string; label: string; placeholder: string; multiline?: boolean };

/** The fields of each kind, in order. A bulk row fills them left to right, split by "|". */
export const KIND_SLOTS: Record<LabelKind, LabelSlot[]> = {
  text: [{ key: 'text', label: 'Text', placeholder: 'Anything: a line or a few', multiline: true }],
  address: [
    { key: 'name', label: 'Name', placeholder: 'Recipient' },
    { key: 'address', label: 'Address', placeholder: 'Street, city, PIN', multiline: true },
    { key: 'phone', label: 'Phone', placeholder: '98765 43210' },
  ],
  shipping: [
    { key: 'toName', label: 'Ship to · name', placeholder: 'Customer name' },
    { key: 'toAddress', label: 'Ship to · address', placeholder: 'Street, city, PIN', multiline: true },
    { key: 'toPhone', label: 'Ship to · phone', placeholder: '98765 43210' },
    { key: 'order', label: 'Order / AWB no.', placeholder: 'ORD-1001' },
    { key: 'weight', label: 'Weight / note', placeholder: '0.5 kg · COD ₹499' },
    { key: 'from', label: 'From (sender)', placeholder: 'Your shop, address, phone', multiline: true },
  ],
  product: [
    { key: 'name', label: 'Product', placeholder: 'Item name' },
    { key: 'price', label: 'Price', placeholder: '399' },
    { key: 'mrp', label: 'MRP (optional)', placeholder: '499' },
    { key: 'code', label: 'Barcode no.', placeholder: '8901234567890' },
    { key: 'mfg', label: 'Mfg date', placeholder: '01/2026' },
    { key: 'exp', label: 'Expiry', placeholder: '01/2027' },
  ],
  code: [
    { key: 'value', label: 'Code value', placeholder: 'Number, text or link' },
    { key: 'caption', label: 'Caption', placeholder: 'Shown under the code' },
  ],
  name: [
    { key: 'name', label: 'Name', placeholder: 'Aarav Sharma' },
    { key: 'line2', label: 'Second line', placeholder: 'Class 5 · B' },
  ],
  jar: [
    { key: 'title', label: 'Title', placeholder: 'Mango pickle' },
    { key: 'subtitle', label: 'Subtitle', placeholder: 'Home made' },
    { key: 'packed', label: 'Packed on', placeholder: '12 Jan 2026' },
    { key: 'best', label: 'Best before', placeholder: '12 Jul 2026' },
    { key: 'note', label: 'Note', placeholder: 'Keep dry · refrigerate after opening' },
  ],
};

export const KIND_INFO: Record<LabelKind, { label: string; hint: string; serialSlot: number | null; codeSlot: number | null }> = {
  text: { label: 'Text', hint: 'Any words', serialSlot: 0, codeSlot: null },
  address: { label: 'Address', hint: 'Name, address, phone', serialSlot: null, codeSlot: null },
  shipping: { label: 'Shipping', hint: 'From, to, order', serialSlot: 3, codeSlot: 3 },
  product: { label: 'Product', hint: 'Price, MRP, barcode', serialSlot: 3, codeSlot: 3 },
  code: { label: 'Barcode / QR', hint: 'Just a code', serialSlot: 0, codeSlot: 0 },
  name: { label: 'Name sticker', hint: 'Big name', serialSlot: 1, codeSlot: null },
  jar: { label: 'Jar label', hint: 'Title and dates', serialSlot: null, codeSlot: null },
};

export type LabelStyle = {
  border: 'none' | 'solid' | 'dashed';
  /** Corner radius in mm (rectangular labels). */
  radius: number;
  align: 'left' | 'center' | 'right';
  bold: boolean;
  /** Base text size in pt; 0 = fit the label automatically. */
  fontPt: number;
  codeType: 'barcode' | 'qr';
};

export type LabelSerial = { start: number; step: number; pad: number; prefix: string; suffix: string; count: number };

export type LabelJob = {
  kind: LabelKind;
  /** One value per slot of the kind (see KIND_SLOTS). */
  fields: string[];
  /** Bulk list: one array of slot values per label ("|"-split by parseBulk). Empty cells use `fields`. */
  rows?: string[][];
  serial?: LabelSerial | null;
  /** Labels per entry; with a single entry, the number of labels. */
  copies: number;
  layout: LabelLayoutSpec;
  style: LabelStyle;
  /** First label slot used on the first sheet (1 = top-left); earlier slots stay blank. */
  startSlot: number;
};

export const DEFAULT_STYLE: LabelStyle = {
  border: 'dashed',
  radius: 1.5,
  align: 'center',
  bold: false,
  fontPt: 0,
  codeType: 'barcode',
};

/** Kinds where the number is added after the words ("Table 001"); on the others it takes the field's place. */
const SERIAL_JOINS: ReadonlySet<LabelKind> = new Set(['text', 'name']);

/** Where the numbers go, for the hint under "Numbers". */
export function serialNote(kind: LabelKind) {
  const slot = KIND_INFO[kind].serialSlot;
  if (slot === null) return '';
  const field = KIND_SLOTS[kind][slot].label;
  return SERIAL_JOINS.has(kind) ? `One label per number, added after “${field}”.` : `One label per number. It is used as the “${field}”.`;
}

/** Turns pasted lines ("Name | Address | Phone") into rows of slot values. */
export function parseBulk(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split('|').map((part) => part.trim()));
}

function serialValue(serial: LabelSerial, index: number) {
  const n = serial.start + index * serial.step;
  const digits = String(Math.abs(n)).padStart(Math.max(0, Math.floor(serial.pad)), '0');
  return `${serial.prefix}${n < 0 ? '-' : ''}${digits}${serial.suffix}`;
}

/** The values of every label of the job, in print order (copies applied). */
export function expandEntries(job: LabelJob): string[][] {
  const slots = KIND_SLOTS[job.kind].length;
  const base = Array.from({ length: slots }, (_, i) => (job.fields[i] ?? '').trim());
  const serialSlot = KIND_INFO[job.kind].serialSlot;
  let entries: string[][];
  if (job.serial && serialSlot !== null) {
    const count = Math.min(MAX_LABELS, Math.max(1, Math.floor(job.serial.count)));
    entries = Array.from({ length: count }, (_, i) => {
      const entry = [...base];
      const number = serialValue(job.serial as LabelSerial, i);
      entry[serialSlot] = SERIAL_JOINS.has(job.kind) && base[serialSlot] ? `${base[serialSlot]} ${number}` : number;
      return entry;
    });
  } else if (job.rows && job.rows.length > 0) {
    entries = job.rows.map((row) => base.map((value, i) => (row[i] ?? '').trim() || value));
  } else {
    entries = [base];
  }
  const copies = Math.min(MAX_LABELS, Math.max(1, Math.floor(job.copies) || 1));
  const out: string[][] = [];
  for (const entry of entries) {
    for (let i = 0; i < copies && out.length < MAX_LABELS; i += 1) out.push(entry);
  }
  return out;
}

export type LabelCounts = {
  labels: number;
  perPage: number;
  pages: number;
  /** The job is longer than MAX_PAGES and was cut. */
  truncated: boolean;
  layout: LabelLayout;
};

export function countLabels(job: LabelJob): LabelCounts {
  const layout = resolveLayout(job.layout);
  const labels = expandEntries(job).length;
  const skip = job.layout.single ? 0 : clampSlot(job.startSlot, layout.perPage) - 1;
  const rawPages = Math.max(1, Math.ceil((skip + labels) / layout.perPage));
  return { labels, perPage: layout.perPage, pages: Math.min(MAX_PAGES, rawPages), truncated: rawPages > MAX_PAGES, layout };
}

function clampSlot(slot: number, perPage: number) {
  return Math.min(perPage, Math.max(1, Math.floor(slot) || 1));
}

/* ───────────────────────── Text fitting ───────────────────────── */

const PT_MM = 25.4 / 72;
const LINE_H = 1.22;
/** Devanagari (Hindi) lines are taller: the matras above and below need room. */
const LINE_H_DEVANAGARI = 1.45;

type Line = {
  text: string;
  /** Size relative to the base size. */
  rel: number;
  bold?: boolean;
  strike?: boolean;
  italic?: boolean;
  /** Never wraps (a price). */
  nowrap?: boolean;
};

const DEVANAGARI = /[\u0900-\u097F]/;
const NARROW = new Set("iljtfrI.,:;'|!() ".split(''));
const WIDE = new Set('mwMW@%&'.split(''));

/** Width of one glyph in em, a little generous so wrapped text never comes out taller than planned. */
function glyphEm(ch: string) {
  const code = ch.codePointAt(0) ?? 0;
  if (NARROW.has(ch)) return ch === ' ' ? 0.3 : 0.34;
  if (WIDE.has(ch)) return 0.95;
  if (ch >= 'A' && ch <= 'Z') return 0.74;
  if (ch >= '0' && ch <= '9') return 0.62;
  if (code > 0x2000 && !(code >= 0x0900 && code <= 0x097f)) return 0.9;
  return 0.6;
}

/** Devanagari: vowel signs that take their own space, and signs that sit on the letter before. */
const DEVA_SPACING_SIGNS = new Set([0x0903, 0x093e, 0x093f, 0x0940, 0x0949, 0x094a, 0x094b, 0x094c]);

function isDevaMark(code: number) {
  return (
    (code >= 0x0900 && code <= 0x0902) ||
    code === 0x093a ||
    code === 0x093c ||
    (code >= 0x0941 && code <= 0x0948) ||
    code === 0x094d ||
    (code >= 0x0951 && code <= 0x0957) ||
    code === 0x0962 ||
    code === 0x0963
  );
}

function wordEm(word: string, bold: boolean) {
  let em = 0;
  let afterHalant = false;
  for (const ch of word) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x0900 && code <= 0x097f) {
      if (isDevaMark(code)) {
        afterHalant = code === 0x094d;
        em += afterHalant ? 0 : 0.05;
      } else if (DEVA_SPACING_SIGNS.has(code)) {
        em += 0.36;
        afterHalant = false;
      } else if (code >= 0x0966 && code <= 0x096f) {
        em += 0.62;
        afterHalant = false;
      } else {
        // A letter that joins the one before (क्ष) takes about half the room of a free one.
        em += afterHalant ? 0.42 : 0.8;
        afterHalant = false;
      }
    } else {
      em += glyphEm(ch);
      afterHalant = false;
    }
  }
  return em * (bold ? 1.1 : 1.04);
}

function lineHeightOf(text: string) {
  return DEVANAGARI.test(text) ? LINE_H_DEVANAGARI : LINE_H;
}

function linesNeeded(line: Line, sizeMm: number, widthMm: number, forceBold: boolean) {
  const bold = Boolean(line.bold || forceBold);
  if (line.nowrap) return 1;
  const maxEm = widthMm / sizeMm;
  const space = glyphEm(' ');
  let lines = 1;
  let used = 0;
  for (const word of line.text.split(/\s+/).filter(Boolean)) {
    const em = wordEm(word, bold);
    if (em > maxEm) {
      // A word longer than a line is broken across lines.
      if (used > 0) lines += 1;
      lines += Math.max(1, Math.ceil(em / maxEm)) - 1;
      used = em % maxEm || maxEm;
    } else if (used === 0) {
      used = em;
    } else if (used + space + em <= maxEm) {
      used += space + em;
    } else {
      lines += 1;
      used = em;
    }
  }
  return lines;
}

function stackHeight(lines: Line[], basePt: number, widthMm: number, forceBold: boolean) {
  return lines.reduce((sum, line) => {
    const size = basePt * line.rel * PT_MM;
    return sum + linesNeeded(line, size, widthMm, forceBold) * size * lineHeightOf(line.text);
  }, 0);
}

function stackFits(lines: Line[], pt: number, widthMm: number, heightMm: number, forceBold: boolean) {
  const tooWide = lines.some(
    (line) => line.nowrap && wordEm(line.text, Boolean(line.bold || forceBold)) * pt * line.rel * PT_MM > widthMm
  );
  return !tooWide && stackHeight(lines, pt, widthMm, forceBold) <= heightMm;
}

const MIN_PT = 4;

/** Largest base size (pt) at which the lines fit the box; falls to the minimum when nothing does. */
export function fitBasePt(lines: Line[], widthMm: number, heightMm: number, maxPt = 60, forceBold = false) {
  if (lines.length === 0) return MIN_PT;
  for (let pt = maxPt; pt > MIN_PT; pt -= 0.5) {
    if (stackFits(lines, pt, widthMm, heightMm, forceBold)) return pt;
  }
  return MIN_PT;
}

/** Fits the lines, and when even the smallest legible size does not, drops the least important line. */
function fitStack(lines: Line[], widthMm: number, heightMm: number, maxPt: number, forceBold: boolean) {
  let kept = lines;
  for (;;) {
    const pt = fitBasePt(kept, widthMm, heightMm, maxPt, forceBold);
    if (kept.length <= 1 || stackFits(kept, pt, widthMm, heightMm, forceBold)) return { lines: kept, pt };
    // Remove the smallest line (the last of equals): the optional details go first.
    let drop = 0;
    kept.forEach((line, i) => {
      if (line.rel <= kept[drop].rel) drop = i;
    });
    kept = kept.filter((_, i) => i !== drop);
  }
}

function splitLines(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function money(value: string) {
  const v = value.trim();
  if (!v) return '';
  return /^[\d.,]+$/.test(v) ? `₹${v}` : v;
}

/* ───────────────────────── Label faces ───────────────────────── */

type Face = {
  lines: Line[];
  /** A barcode or QR under the text. */
  code?: { value: string; caption?: string };
  /** Text above the code in small print on tiny labels is dropped (From block of a shipping label). */
  gap?: number;
};

function buildFace(kind: LabelKind, v: string[], w: number, h: number): Face {
  const small = Math.min(w, h) < 28;
  switch (kind) {
    case 'text':
      return { lines: splitLines(v[0] || 'Your text').map((text) => ({ text, rel: 1 })) };
    case 'address': {
      const lines: Line[] = [{ text: v[0] || 'Name', rel: 1.2, bold: true }];
      for (const part of splitLines(v[1] || 'Address')) lines.push({ text: part, rel: 1 });
      if (v[2]) lines.push({ text: `Ph: ${v[2]}`, rel: 0.95 });
      return { lines };
    }
    case 'shipping': {
      const lines: Line[] = [];
      if (!small && v[5]) {
        lines.push({ text: 'FROM', rel: 0.5, bold: true });
        for (const part of splitLines(v[5])) lines.push({ text: part, rel: 0.6 });
      }
      lines.push({ text: 'SHIP TO', rel: 0.55, bold: true });
      lines.push({ text: v[0] || 'Customer name', rel: 1.5, bold: true });
      for (const part of splitLines(v[1] || 'Address')) lines.push({ text: part, rel: 1.05 });
      if (v[2]) lines.push({ text: `Ph: ${v[2]}`, rel: 1 });
      const meta = [v[3] ? `Order ${v[3]}` : '', v[4]].filter(Boolean).join('  ·  ');
      if (meta) lines.push({ text: meta, rel: 0.8, bold: true });
      return { lines, code: v[3] ? { value: v[3] } : undefined };
    }
    case 'product': {
      const lines: Line[] = [{ text: v[0] || 'Product', rel: 1, bold: true }];
      if (v[1]) lines.push({ text: money(v[1]), rel: 2.2, bold: true, nowrap: true });
      if (v[2]) lines.push({ text: `MRP ${money(v[2])}`, rel: 0.7, strike: true });
      const dates = [v[4] ? `Mfg ${v[4]}` : '', v[5] ? `Exp ${v[5]}` : ''].filter(Boolean).join('  ·  ');
      if (dates) lines.push({ text: dates, rel: 0.6 });
      return { lines, code: v[3] ? { value: v[3] } : undefined };
    }
    case 'code':
      return { lines: [], code: { value: v[0] || '123456', caption: v[1] } };
    case 'name': {
      const lines: Line[] = [{ text: v[0] || 'Name', rel: 1.7, bold: true }];
      if (v[1]) lines.push({ text: v[1], rel: 0.8 });
      return { lines };
    }
    case 'jar': {
      const lines: Line[] = [{ text: v[0] || 'Title', rel: 1.6, bold: true }];
      if (v[1]) lines.push({ text: v[1], rel: 0.9, italic: true });
      if (v[2]) lines.push({ text: `Packed: ${v[2]}`, rel: 0.65 });
      if (v[3]) lines.push({ text: `Best before: ${v[3]}`, rel: 0.65 });
      if (v[4]) lines.push({ text: v[4], rel: 0.55 });
      return { lines };
    }
  }
}

/** Barcode/QR sizing inside the inner box of a label. */
function codeBox(innerW: number, innerH: number, hasText: boolean, codeType: 'barcode' | 'qr', captioned: boolean) {
  const captionH = captioned ? Math.min(4, innerH * 0.18) : 0;
  const share = hasText ? 0.42 : 1;
  const areaH = Math.max(4, innerH * share - captionH);
  if (codeType === 'qr') {
    const side = Math.max(6, Math.min(areaH, innerW * (hasText ? 0.5 : 1)));
    return { w: side, h: side, captionH, total: side + captionH };
  }
  const h2 = Math.max(5, Math.min(areaH, hasText ? 14 : innerH - captionH));
  return { w: innerW, h: h2, captionH, total: h2 + captionH };
}

function labelHtml(job: LabelJob, values: string[], layout: LabelLayout, x: number, y: number) {
  const { style } = job;
  const { w, h } = layout;
  const pad = Math.max(0.8, Math.min(4, Math.min(w, h) * 0.07)) + (layout.round ? Math.min(w, h) * 0.08 : 0);
  const innerW = w - 2 * pad;
  const innerH = h - 2 * pad;
  const face = buildFace(job.kind, values, w, h);
  const hasText = face.lines.length > 0;
  const useQr = job.kind === 'code' ? style.codeType === 'qr' : style.codeType === 'qr' && Boolean(face.code);
  // A code needs room: on a label too small for text and code together, the text wins.
  const showCode = Boolean(face.code) && !(hasText && innerH < 16);
  const cb = face.code && showCode ? codeBox(innerW, innerH, hasText, useQr ? 'qr' : 'barcode', Boolean(face.code.caption)) : null;
  // 4% spare height: a line can come out a pixel taller than planned.
  const textH = Math.max(2, (innerH - (cb ? cb.total + 0.8 : 0)) * 0.96);
  const fitted =
    style.fontPt > 0
      ? { lines: face.lines, pt: style.fontPt }
      : fitStack(face.lines, innerW, textH, job.kind === 'name' ? 80 : 40, style.bold);
  const base = fitted.pt;

  const lineHtml = fitted.lines
    .map((line) => {
      const size = Math.round(base * line.rel * 10) / 10;
      const css = [
        `font-size:${size}pt`,
        `line-height:${lineHeightOf(line.text)}`,
        line.bold || style.bold ? 'font-weight:800' : 'font-weight:500',
        line.italic ? 'font-style:italic' : '',
        line.strike ? 'text-decoration:line-through' : '',
        line.nowrap ? 'white-space:nowrap' : '',
      ]
        .filter(Boolean)
        .join(';');
      return `<div class="ln" style="${css}">${escapeHtml(line.text)}</div>`;
    })
    .join('');

  let codeHtml = '';
  if (face.code && cb) {
    const value = face.code.value || ' ';
    // Rendered in px at 1 px = 0.2646 mm so the SVG is crisp at the sizes the CSS sets in mm.
    const pxW = Math.max(60, Math.round(cb.w / 0.2646));
    const pxH = Math.max(24, Math.round(cb.h / 0.2646));
    const svg = useQr ? qrSvg(value, pxW) : barcodeSvg(value, pxW, pxH);
    codeHtml = `<div class="cd" style="width:${round2(cb.w)}mm;height:${round2(cb.h)}mm">${svg}</div>`;
    if (face.code.caption) {
      codeHtml += `<div class="cap" style="font-size:${Math.max(5, Math.min(9, base * 0.7)).toFixed(1)}pt">${escapeHtml(face.code.caption)}</div>`;
    }
  }

  const radius = layout.round ? '50%' : `${Math.max(0, style.radius)}mm`;
  const border = style.border === 'none' ? 'none' : `0.25mm ${style.border} #000`;
  const justify = hasText && !cb ? 'center' : 'flex-start';
  const align = style.align === 'left' ? 'flex-start' : style.align === 'right' ? 'flex-end' : 'center';
  return `<div class="lb" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm;border-radius:${radius};border:${border};padding:${round2(pad)}mm;align-items:${align};text-align:${style.align};justify-content:${justify}">${lineHtml}${codeHtml}</div>`;
}

/* ───────────────────────── The sheet ───────────────────────── */

const SHEET_CSS = `
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { padding: 0; font-family: system-ui, -apple-system, "Noto Sans Devanagari", "Segoe UI", sans-serif; color: #000; line-height: ${LINE_H}; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pg { position: relative; width: ${LABEL_PAGE.width}mm; height: ${LABEL_PAGE.height}mm; overflow: hidden; page-break-after: always; break-after: page; }
  .pg:last-child { page-break-after: auto; break-after: auto; }
  .lb { position: absolute; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; }
  .ln { max-width: 100%; overflow-wrap: anywhere; }
  .cd { flex: none; margin-top: 0.8mm; max-width: 100%; }
  .cd svg { display: block; width: 100%; height: 100%; }
  .cap { text-align: center; line-height: 1.1; font-family: monospace; max-width: 100%; overflow: hidden; }
`;

/** The printable HTML of a label job: one A4 page per sheet, labels placed in exact mm. */
export function buildLabelsHtml(job: LabelJob) {
  const counts = countLabels(job);
  const { layout } = counts;
  const entries = expandEntries(job);
  const skip = job.layout.single ? 0 : clampSlot(job.startSlot, layout.perPage) - 1;
  const pages: string[] = [];
  for (let page = 0; page < counts.pages; page += 1) {
    let cells = '';
    for (let slot = 0; slot < layout.perPage; slot += 1) {
      const entry = entries[page * layout.perPage + slot - skip];
      if (!entry || page * layout.perPage + slot < skip) continue;
      const col = slot % layout.cols;
      const row = Math.floor(slot / layout.cols);
      cells += labelHtml(job, entry, layout, layout.xs[col], layout.ys[row]);
    }
    pages.push(`<div class="pg">${cells}</div>`);
  }
  return wrapPrintHtml(pages.join(''), SHEET_CSS);
}

/** The old name/address/phone repeater, kept for existing callers. */
export function labelsHtml(input: { name: string; address: string; phone: string; copies: number }) {
  const preset = presetById('s-99x38') as LabelPreset;
  return buildLabelsHtml({
    kind: 'address',
    fields: [input.name, input.address, input.phone],
    copies: Math.min(14, Math.max(1, input.copies)),
    layout: specFromPreset(preset),
    style: DEFAULT_STYLE,
    startSlot: 1,
  });
}

/** A short line for the recents list. */
export function labelTitle(job: LabelJob) {
  const first = (job.fields.find((field) => field.trim()) ?? '').trim().split(/\r?\n/)[0];
  return first ? `Labels · ${first.slice(0, 24)}` : `${KIND_INFO[job.kind].label} labels`;
}

/* ───────────────────────── Ready-made labels ───────────────────────── */

/**
 * Prefilled starting points for common office, school and home labels: a kind, a real label size,
 * sample text to change, a look and (for numbered labels) a serial. Shared by the app and website.
 */
export type LabelStarter = {
  id: string;
  name: string;
  hint: string;
  kind: LabelKind;
  presetId: string;
  /** One value per slot of the kind. */
  fields: string[];
  style?: Partial<LabelStyle>;
  /** Numbered labels (roll numbers, asset tags): prints `count` labels from `start`. */
  serial?: { start: number; pad: number; prefix: string; count: number };
};

export const LABEL_STARTERS: LabelStarter[] = [
  {
    id: 'file-label',
    name: 'File label',
    hint: 'File no., subject, section',
    kind: 'text',
    presetId: 's-99x38',
    fields: ['FILE NO. A-12/2026\nEstablishment: Leave records\nAdministration Section'],
    style: { border: 'solid', bold: true, align: 'left', radius: 0 },
  },
  {
    id: 'box-file',
    name: 'Box file spine',
    hint: 'Tall label for a box file',
    kind: 'text',
    presetId: 'c-50x80',
    fields: ['ACCOUNTS\n2025–26\n\nVouchers\nApr – Sep'],
    style: { border: 'solid', bold: true, radius: 0, fontPt: 18 },
  },
  {
    id: 'address-label',
    name: 'Address label',
    hint: '14 per sheet, 99 × 38 mm',
    kind: 'address',
    presetId: 's-99x38',
    fields: ['Shri R. K. Verma', 'House 21, Sector 14\nGurugram, Haryana 122001', '98765 43210'],
    style: { border: 'none', align: 'left' },
  },
  {
    id: 'book-label',
    name: 'Book & notebook',
    hint: 'Name, class, subject',
    kind: 'name',
    presetId: 'c-70x25',
    fields: ['Aarav Sharma', 'Class 5 B · Mathematics'],
    style: { border: 'dashed', radius: 3 },
  },
  {
    id: 'roll-numbers',
    name: 'Exam roll numbers',
    hint: 'Numbered desk stickers',
    kind: 'text',
    presetId: 's-64x38',
    fields: ['Roll No.'],
    style: { border: 'solid', bold: true },
    serial: { start: 2601, pad: 0, prefix: 'Roll No. ', count: 21 },
  },
  {
    id: 'asset-tag',
    name: 'Asset tag',
    hint: 'Numbered, with a barcode',
    kind: 'code',
    presetId: 's-46x21',
    fields: ['AST-0001', 'Property of Collectorate, Pune'],
    style: { border: 'solid', codeType: 'barcode' },
    serial: { start: 1, pad: 4, prefix: 'AST-', count: 48 },
  },
  {
    id: 'shipping-label',
    name: 'Shipping label',
    hint: '4 × 6 inch parcel label',
    kind: 'shipping',
    presetId: 'c-100x150',
    fields: ['Neha Gupta', 'Flat 7B, Lake View Apartments\nSalt Lake, Kolkata 700091', '98300 12345', 'ORD-1042', '0.5 kg · Prepaid', 'Sharma Handicrafts\nMG Road, Jaipur 302001 · 94140 56789'],
    style: { border: 'solid', align: 'left', codeType: 'barcode' },
  },
  {
    id: 'product-label',
    name: 'Product label',
    hint: 'Price, MRP and barcode',
    kind: 'product',
    presetId: 's-64x38',
    fields: ['Masala Chai 250 g', '180', '199', '8901234567890', '01/2026', '12/2026'],
    style: { border: 'dashed' },
  },
  {
    id: 'jar-label',
    name: 'Jar lid',
    hint: 'Round, with dates',
    kind: 'jar',
    presetId: 'r-50',
    fields: ['Mango pickle', 'Home made', '12 Jan 2026', '12 Jul 2026', 'Keep dry'],
    style: { border: 'solid' },
  },
];

/** The full job of a starter: its size, look and sample text, one sheet's worth. */
export function starterJob(starter: LabelStarter): LabelJob {
  const preset = presetById(starter.presetId) ?? LABEL_PRESETS[0];
  const layout = specFromPreset(preset);
  const perPage = resolveLayout(layout).perPage;
  return {
    kind: starter.kind,
    fields: starter.fields,
    serial: starter.serial ? { start: starter.serial.start, step: 1, pad: starter.serial.pad, prefix: starter.serial.prefix, suffix: '', count: Math.min(starter.serial.count, perPage) } : null,
    copies: starter.serial ? 1 : perPage,
    layout,
    style: { ...DEFAULT_STYLE, ...starter.style },
    startSlot: 1,
  };
}
