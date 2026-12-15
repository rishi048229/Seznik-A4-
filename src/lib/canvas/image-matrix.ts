import type { ImageEl } from './types';

/**
 * One colour matrix (Skia ColorMatrix and SVG feColorMatrix share the 4 × 5 row-major layout)
 * for the photo modes. The printer prints black on white, so "Black & white" is a hard threshold
 * and "Grey" a plain grey-scale; both honour brightness and contrast.
 */
export function imageMatrix(el: Pick<ImageEl, 'mode' | 'brightness' | 'contrast' | 'threshold'>): number[] {
  const { mode, brightness, contrast, threshold } = el;
  const c = contrast;
  const offset = 0.5 - 0.5 * c + brightness;
  if (mode === 'bw') {
    const gain = 40;
    const shift = -gain * threshold + 0.5;
    const r = 0.299 * gain;
    const g = 0.587 * gain;
    const b = 0.114 * gain;
    // The threshold slider moves the cut-off; brightness shifts it too.
    const s = shift - brightness * gain * 0.5;
    return [r, g, b, 0, s, r, g, b, 0, s, r, g, b, 0, s, 0, 0, 0, 1, 0];
  }
  if (mode === 'gray') {
    const r = 0.299 * c;
    const g = 0.587 * c;
    const b = 0.114 * c;
    return [r, g, b, 0, offset, r, g, b, 0, offset, r, g, b, 0, offset, 0, 0, 0, 1, 0];
  }
  return [c, 0, 0, 0, offset, 0, c, 0, 0, offset, 0, 0, c, 0, offset, 0, 0, 0, 1, 0];
}

/** The matrix is identity when nothing changes, so renderers can skip the filter. */
export function isPlain(el: Pick<ImageEl, 'mode' | 'brightness' | 'contrast'>) {
  return el.mode === 'color' && el.brightness === 0 && el.contrast === 1;
}

/** SVG feColorMatrix wants the values as text; its alpha row is the last four numbers. */
export function matrixValues(matrix: number[]) {
  return matrix.map((v) => Math.round(v * 1000) / 1000).join(' ');
}

/** Preview of how the printer sees everything: grey-scale with a little extra contrast. */
export const PRINT_PREVIEW_MATRIX = (() => {
  const c = 1.5;
  const off = 0.5 - 0.5 * c;
  const r = 0.299 * c;
  const g = 0.587 * c;
  const b = 0.114 * c;
  return [r, g, b, 0, off, r, g, b, 0, off, r, g, b, 0, off, 0, 0, 0, 1, 0];
})();
