import { placePage, type PlaceOptions } from '@/lib/printer/paper';

/** First and last rows with anything that can print on them, or -1 for a blank page. Same rule as inkRows in Documents.kt. */
export function inkRows(context: CanvasRenderingContext2D, width: number, height: number): { firstInk: number; lastInk: number } {
  const BAND = 64;
  const rowsIn = (top: number, rows: number) => {
    const { data } = context.getImageData(0, top, width, rows);
    return (row: number) => {
      const end = (row + 1) * width * 4;
      for (let i = row * width * 4; i < end; i += 4) {
        // Very light greys never print.
        if (data[i + 3] > 8 && data[i] * 3 + data[i + 1] * 6 + data[i + 2] < 2450) return true;
      }
      return false;
    };
  };
  let firstInk = -1;
  for (let top = 0; top < height && firstInk < 0; top += BAND) {
    const rows = Math.min(BAND, height - top);
    const hasInk = rowsIn(top, rows);
    for (let row = 0; row < rows && firstInk < 0; row++) if (hasInk(row)) firstInk = top + row;
  }
  if (firstInk < 0) return { firstInk, lastInk: -1 };
  for (let end = height; end > firstInk; end -= BAND) {
    const top = Math.max(firstInk, end - BAND);
    const hasInk = rowsIn(top, end - top);
    for (let row = end - top - 1; row >= 0; row--) if (hasInk(row)) return { firstInk, lastInk: top + row };
  }
  return { firstInk, lastInk: firstInk };
}

/**
 * Puts a rendered page on the paper in the printer (length, sheet end, calibration), by the shared rules in
 * src/lib/printer/paper.ts. A page that needs no change comes back as it is.
 */
export function placeOnPaper(page: HTMLCanvasElement, options: PlaceOptions, dotsPerMm: number): HTMLCanvasElement {
  const { width, height } = page;
  const plainRoll = options.kind === 'roll' && (options.keepScale || options.rollLength === 'a4');
  if (plainRoll && options.calibration.lengthPct === 100 && options.calibration.leftMm === 0) return page;
  const source = page.getContext('2d', { willReadFrequently: true });
  if (!source) throw new Error('Canvas is not available.');
  const at = placePage({ width, height, ...inkRows(source, width, height) }, options, dotsPerMm);
  const trueSize = at.scaleX === 1 && at.scaleY === 1;
  // Whole dots when the size stays: text keeps its sharp edges.
  const x = trueSize ? Math.round(at.x) : at.x;
  const y = trueSize ? Math.round(at.y) : at.y;
  if (trueSize && x === 0 && y === 0 && at.height === height) return page;

  const out = document.createElement('canvas');
  out.width = width;
  out.height = at.height;
  const context = out.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is not available.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, at.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(page, x, y, width * at.scaleX, height * at.scaleY);
  // Free the first canvas's memory straight away.
  page.width = 0;
  page.height = 0;
  return out;
}
