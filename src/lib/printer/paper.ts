/**
 * The paper in the printer and how a page is placed on it. Pure (no storage, no native code), so the phone app and the
 * website follow the same rules. The phone's Kotlin copy of `placePage` is in Documents.kt: keep the two the same.
 *
 *  - Roll: one long strip. The page length can be A4, only as long as what is printed, or a length you choose.
 *  - Sheet paper: every page starts at the top of its own sheet and never runs onto the next one. The printer finds the
 *    edge between sheets with its sensor (the SDK's "gap" paper type), so a page has to end before the sheet does.
 *  - Black mark: joined sheets with a black line printed on the back at every tear line. Placed like sheets, but the
 *    printer lines each page up with the mark.
 */
export type PaperKind = 'roll' | 'sheet' | 'mark';

/** How long one sheet is. All are printed across the same 208 mm. */
export type SheetSize = 'a4' | 'letter' | 'legal';

export const SHEET_SIZES: Record<SheetSize, { label: string; mm: number; hint: string }> = {
  a4: { label: 'A4', mm: 297, hint: '210 × 297 mm' },
  letter: { label: 'Letter', mm: 279, hint: '216 × 279 mm' },
  legal: { label: 'Legal', mm: 355, hint: '216 × 355 mm' },
};

export type Calibration = {
  /** Moves the print down (+) or up (−), in mm. Sheets only: a roll has no top edge. */
  topMm: number;
  /** Moves the print right (+) or left (−), in mm. */
  leftMm: number;
  /** Stretches (over 100) or shortens the print along the paper, in %. */
  lengthPct: number;
};

export type RollLength = 'a4' | 'letter' | 'legal' | 'fit' | 'custom';

export type PaperSetup = {
  kind: PaperKind;
  /** Sheet paper and black mark paper: the length of one sheet. */
  size: SheetSize;
  rollLength: RollLength;
  /** Used when `rollLength` is 'custom'. */
  rollMm: number;
  calibration: Record<PaperKind, Calibration>;
  /** The print head, in dots per inch. The A4 printers are made with either, and nothing they report says which. */
  headDpi: HeadDpi;
};

export type HeadDpi = 200 | 300;

/** Dots per mm, and the widest page: the vendor's rule is 8 mm less than the 216 mm paper at 200 dpi, 4 mm less at 300. */
export const HEADS: Record<HeadDpi, { dotsPerMm: number; widthDots: number }> = {
  200: { dotsPerMm: 8, widthDots: 1664 },
  300: { dotsPerMm: 12, widthDots: 2544 },
};

export const HEAD_OPTIONS: { value: HeadDpi; label: string; hint: string }[] = [
  { value: 300, label: 'HD, 300 dpi', hint: 'If pages come out too big and cut off, choose Standard.' },
  { value: 200, label: 'Standard, 200 dpi', hint: 'If pages come out small with wide empty sides, choose HD.' },
];

const A4_SHEET_MM = SHEET_SIZES.a4.mm;
/** Left empty at the end of a sheet: a page that reaches the edge makes the printer look for the edge one sheet later. */
export const SHEET_END_MM = 4;
/** Blank paper left for the printer to find the edge in. The page is sent this long however short it is: when a short label ended half way down and the edge was missed once, the next copy landed on the same sheet. */
export const SHEET_TAIL_MM = 10;
/** Blank paper kept after the last line when the length follows the page. */
const FIT_TAIL_MM = 5;

export const NO_CALIBRATION: Calibration = { topMm: 0, leftMm: 0, lengthPct: 100 };

export const LIMITS = {
  topMm: { min: -15, max: 15 },
  leftMm: { min: -15, max: 15 },
  lengthPct: { min: 90, max: 110 },
  rollMm: { min: 30, max: 600 },
} as const;

export const DEFAULT_PAPER: PaperSetup = {
  kind: 'roll',
  size: 'a4',
  rollLength: 'a4',
  rollMm: A4_SHEET_MM,
  calibration: { roll: NO_CALIBRATION, sheet: NO_CALIBRATION, mark: NO_CALIBRATION },
  // Real prints at 200 came out at two thirds of the width (December 2026), so 300 is what these printers have.
  headDpi: 300,
};

export const PAPER_KIND_OPTIONS: { value: PaperKind; label: string; hint: string }[] = [
  { value: 'roll', label: 'Paper roll', hint: 'One long strip. You choose the length.' },
  { value: 'sheet', label: 'Sheet paper', hint: 'Separate sheets, put in one by one' },
  { value: 'mark', label: 'Black mark', hint: 'Joined sheets with a black line on the back at each tear line' },
];

export const SHEET_SIZE_OPTIONS = (['a4', 'letter', 'legal'] as const).map((value) => ({ value, label: SHEET_SIZES[value].label, hint: SHEET_SIZES[value].hint }));

/** "Paper roll", "Sheet paper, A4", "Black mark, Letter". */
export function paperName(setup: PaperSetup) {
  const kind = PAPER_KIND_OPTIONS.find((option) => option.value === setup.kind)?.label ?? 'Paper';
  return setup.kind === 'roll' ? kind : `${kind}, ${SHEET_SIZES[setup.size].label}`;
}

export const ROLL_LENGTH_OPTIONS: { value: RollLength; label: string; hint: string }[] = [
  { value: 'a4', label: 'A4', hint: '297 mm for every page' },
  { value: 'letter', label: 'Letter', hint: '279 mm for every page' },
  { value: 'legal', label: 'Legal', hint: '355 mm for every page' },
  { value: 'fit', label: 'Fit page', hint: 'Stops after the last line, saves paper' },
  { value: 'custom', label: 'Custom', hint: 'A length you type' },
];

function within(value: unknown, range: { min: number; max: number }, fallback: number, step = 0.1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const rounded = Math.round(value / step) * step;
  return Number(Math.min(range.max, Math.max(range.min, rounded)).toFixed(2));
}

export function readCalibration(value: unknown): Calibration {
  const v = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof Calibration, unknown>>;
  return {
    topMm: within(v.topMm, LIMITS.topMm, 0),
    leftMm: within(v.leftMm, LIMITS.leftMm, 0),
    lengthPct: within(v.lengthPct, LIMITS.lengthPct, 100),
  };
}

/** A saved setup, with anything missing or damaged replaced by the defaults. */
export function readPaperSetup(value: unknown): PaperSetup {
  const v = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof PaperSetup, unknown>>;
  const cal = (typeof v.calibration === 'object' && v.calibration !== null ? v.calibration : {}) as Partial<Record<PaperKind, unknown>>;
  return {
    kind: v.kind === 'sheet' || v.kind === 'mark' ? v.kind : 'roll',
    size: v.size === 'letter' || v.size === 'legal' ? v.size : 'a4',
    rollLength: ROLL_LENGTH_OPTIONS.find((option) => option.value === v.rollLength)?.value ?? 'a4',
    rollMm: within(v.rollMm, LIMITS.rollMm, A4_SHEET_MM, 1),
    calibration: { roll: readCalibration(cal.roll), sheet: readCalibration(cal.sheet), mark: readCalibration(cal.mark) },
    headDpi: v.headDpi === 200 ? 200 : 300,
  };
}

export function isCalibrated(c: Calibration) {
  return c.topMm !== 0 || c.leftMm !== 0 || c.lengthPct !== 100;
}

/* ---------- Calibration page ---------- */

/** Where the lines of the calibration page are, in mm from the top-left corner of an A4 page. */
export const CAL_MARKS = { top: 20, left: 20, length: 200 } as const;

export type Measured = { top: number; left: number; length: number };

/** What was measured with a ruler on a calibration page printed WITHOUT any calibration, turned into a correction. */
export function calibrationFrom(measured: Measured, kind: PaperKind): Calibration {
  return readCalibration({
    // A roll has no top edge to line up with.
    topMm: kind !== 'roll' ? CAL_MARKS.top - measured.top : 0,
    leftMm: CAL_MARKS.left - measured.left,
    lengthPct: measured.length > 0 ? (CAL_MARKS.length / measured.length) * 100 : 100,
  });
}

/** Measurements this far off are a wrong ruler reading (inches, the wrong line) or a page on the wrong sheet. */
export function measuredProblem(measured: Measured, kind: PaperKind): string | null {
  const off = (value: number, expected: number, by: number) => !Number.isFinite(value) || Math.abs(value - expected) > by;
  if (kind !== 'roll' && off(measured.top, CAL_MARKS.top, 15)) return 'Line A should be between 5 and 35 mm from the top edge. If it is not, tap "Find the sheet edge" and print the page again.';
  if (off(measured.left, CAL_MARKS.left, 15)) return 'Line B should be between 5 and 35 mm from the left edge. Check that the paper sits straight in the printer.';
  if (off(measured.length, CAL_MARKS.length, 20)) return 'A to C should be between 180 and 220 mm. Measure in millimetres.';
  return null;
}

/** One page with three labelled lines to measure, and a frame that shows the edges (higher up on short sheets). */
export function calibrationHtml(kind: PaperKind, checked: boolean, size: SheetSize = 'a4') {
  const foot = kind === 'roll' ? 284 : Math.min(284, SHEET_SIZES[size].mm - 13);
  const { top, left, length } = CAL_MARKS;
  const text = (x: number, y: number, size: number, value: string, weight = 400) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}">${value}</text>`;
  const ticks = Array.from({ length: length / 10 + 1 }, (_, i) => {
    const y = top + i * 10;
    const long = i % 5 === 0;
    return `<path d="M${left} ${y}h${long ? 8 : 4}" stroke-width=".3"/>${long && i > 0 && i < length / 10 ? text(left + 10, y + 1.2, 3.4, String(i * 10)) : ''}`;
  }).join('');
  const steps = checked
    ? ['This page was printed with your calibration.', 'A should be 20 mm from the top edge,', 'B 20 mm from the left edge, and A to C 200 mm.']
    : [
        kind !== 'roll' ? '1. Top edge of the paper to line A (should be 20 mm)' : '1. Skip line A: a roll has no top edge',
        '2. Left edge of the paper to line B (should be 20 mm)',
        '3. Line A to line C (should be 200 mm)',
      ];
  return `<!doctype html><html><head><meta charset="utf-8"><title>Paper calibration</title><style>@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;width:210mm;height:296.5mm}</style></head><body><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 296.5" fill="#000" font-family="Arial, Helvetica, sans-serif"><g fill="none" stroke="#000"><path d="M${left} ${top}H195" stroke-width=".5"/><path d="M${left} ${top}V${top + length}" stroke-width=".5"/><path d="M${left} ${top + length}H195" stroke-width=".5"/><path d="M8 12v-4h4M198 8h4v4M8 ${foot}v4h4M198 ${foot + 4}h4v-4" stroke-width=".6"/></g><g stroke="#000">${ticks}</g>${text(186, 17.5, 9, 'A', 700)}${text(left + 2.5, 32, 9, 'B', 700)}${text(186, 217.5, 9, 'C', 700)}${text(60, 70, 8, checked ? 'Calibration check' : 'Paper calibration', 700)}${text(60, 79, 4.6, kind === 'roll' ? 'Paper roll' : `${kind === 'mark' ? 'Black mark' : 'Sheet'} paper, ${SHEET_SIZES[size].label}`)}${text(60, 95, 4.6, checked ? '' : 'Measure with a ruler, in millimetres:', 700)}${steps.map((line, i) => text(60, 104 + i * 8, 4.6, line)).join('')}${text(60, 136, 4.6, checked ? '' : 'Then type the three numbers in the app or on the website.')}</svg></body></html>`;
}

/* ---------- Placing a page ---------- */

export type PlaceOptions = {
  kind: PaperKind;
  /** Length of one sheet (sheet paper and black mark). */
  sheetMm: number;
  rollLength: 'a4' | 'fit' | 'custom';
  rollMm: number;
  calibration: Calibration;
  /** Plans and posters are joined together: never shrink them, cut the empty end instead. */
  keepScale?: boolean;
};

export type Placement = {
  /** Height of the page to send, in dots. The width stays the print width. */
  height: number;
  /** Where the source page goes: drawn at (x, y), scaled by scaleX and scaleY. */
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
};

/** The options for `placePage` that belong to a setup. */
export function placeOptions(setup: PaperSetup): PlaceOptions {
  // Letter and Legal on a roll are just set lengths.
  const set = setup.rollLength === 'letter' || setup.rollLength === 'legal' ? SHEET_SIZES[setup.rollLength].mm : null;
  return {
    kind: setup.kind,
    sheetMm: SHEET_SIZES[setup.size].mm,
    rollLength: set ? 'custom' : (setup.rollLength as PlaceOptions['rollLength']),
    rollMm: set ?? setup.rollMm,
    calibration: setup.calibration[setup.kind],
  };
}

/**
 * Where a rendered page goes on the paper. `firstInk` / `lastInk` are the first and last rows with anything on them
 * (-1 for a blank page), in dots.
 */
export function placePage(page: { width: number; height: number; firstInk: number; lastInk: number }, options: PlaceOptions, dotsPerMm: number): Placement {
  const { kind, rollLength, calibration } = options;
  const stretch = calibration.lengthPct / 100;
  const blank = page.lastInk < 0;
  const first = blank ? 0 : page.firstInk * stretch;
  const last = blank ? 0 : (page.lastInk + 1) * stretch;
  const full = Math.max(1, Math.round(page.height * stretch));
  const dx = calibration.leftMm * dotsPerMm;
  let y = 0;
  let shrink = 1;
  let height = full;
  if (kind !== 'roll') {
    const max = Math.round((options.sheetMm - SHEET_END_MM) * dotsPerMm);
    // Never push the first line off the top of the sheet.
    y = Math.max(-first, calibration.topMm * dotsPerMm);
    const end = last + y;
    if (end > max && !options.keepScale) shrink = max / end;
    height = Math.min(max, Math.max(Math.round((options.sheetMm - SHEET_TAIL_MM) * dotsPerMm), Math.ceil(end * shrink)));
  } else if (!options.keepScale && rollLength === 'fit') {
    height = Math.min(full, Math.max(10 * dotsPerMm, Math.ceil(last + FIT_TAIL_MM * dotsPerMm)));
  } else if (!options.keepScale && rollLength === 'custom') {
    height = Math.round(options.rollMm * dotsPerMm);
    if (last > height) shrink = height / last;
  }
  return { height, x: dx + (page.width * (1 - shrink)) / 2, y: y * shrink, scaleX: shrink, scaleY: shrink * stretch };
}
