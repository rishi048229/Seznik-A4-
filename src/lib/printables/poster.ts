/**
 * Posters reuse the native "tile" plan printing (modules/thermal-printer Plans.kt): the
 * picture is printed at a chosen real width across overlapping A4 sheets with glue edges,
 * alignment lines and sheet names (A1, A2, B1…).
 */

/** Printable width of each sheet and its picture area height (Plans.kt). */
export const SHEET_W_MM = 208;
export const SHEET_CONTENT_H_MM = 285;

export type PosterSize = '2' | '3' | '4' | 'cm';

/**
 * The picture's real width in its own (unturned) orientation, as PlanSpec.sourceWidthMm.
 * For N×N sizes, the largest width that still fits within N sheets across and N down.
 */
export function posterSourceWidthMm(input: {
  width: number;
  height: number;
  size: PosterSize;
  widthCm: number;
  rotate: boolean;
  overlapMm: number;
}) {
  const { width, height, size, rotate, overlapMm } = input;
  if (width <= 0 || height <= 0) return 0;
  const aspect = height / width;
  // Height / width of the printed poster.
  const printedAspect = rotate ? 1 / aspect : aspect;
  let printedW: number;
  if (size === 'cm') {
    printedW = Math.max(100, input.widthCm * 10);
  } else {
    const n = Number(size);
    const maxW = n * (SHEET_W_MM - overlapMm) + overlapMm;
    const maxH = n * (SHEET_CONTENT_H_MM - overlapMm) + overlapMm;
    // A millimetre short of the limit so rounding never adds a sheet.
    printedW = Math.min(maxW, maxH / printedAspect) - 1;
  }
  // Turned 90°, the printed width is the picture's height.
  return rotate ? printedW / aspect : printedW;
}

/** A1, A2… for the first row, B1, B2… for the next. */
export function sheetName(index: number, cols: number) {
  const row = Math.floor(index / cols);
  let letters = '';
  let n = row;
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `${letters}${(index % cols) + 1}`;
}

export function formatCm(mmValue: number) {
  return `${Math.round(mmValue / 10)} cm`;
}
