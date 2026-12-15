import type { BBox, OcrLang } from './types';

export const right = (box: BBox) => box.x + box.w;
export const bottom = (box: BBox) => box.y + box.h;
export const centerX = (box: BBox) => box.x + box.w / 2;
export const centerY = (box: BBox) => box.y + box.h / 2;

export function union(boxes: readonly BBox[]): BBox {
  if (boxes.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const box of boxes) {
    x0 = Math.min(x0, box.x);
    y0 = Math.min(y0, box.y);
    x1 = Math.max(x1, right(box));
    y1 = Math.max(y1, bottom(box));
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Vertical overlap of two boxes in pixels (negative when apart). */
export function overlapY(a: BBox, b: BBox) {
  return Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
}

export function median(values: readonly number[], fallback = 0) {
  if (values.length === 0) return fallback;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const DEVANAGARI = /[ऀ-ॿ]/g;
const LATIN = /[A-Za-z]/g;

export function hasDevanagari(text: string) {
  return /[ऀ-ॿ]/.test(text);
}

/** Script of a piece of text: mostly Devanagari → 'hi', mostly Latin → 'en', a real mix → 'mixed'. */
export function detectLang(text: string): OcrLang {
  const deva = text.match(DEVANAGARI)?.length ?? 0;
  const latin = text.match(LATIN)?.length ?? 0;
  if (deva === 0) return 'en';
  if (latin === 0) return 'hi';
  const share = deva / (deva + latin);
  if (share > 0.85) return 'hi';
  if (share < 0.15) return 'en';
  return 'mixed';
}

/** Confidence weighted by how much text each part has. */
export function weightedConfidence(parts: readonly { text: string; confidence: number }[]) {
  let total = 0;
  let weight = 0;
  for (const part of parts) {
    const chars = Math.max(1, part.text.length);
    total += part.confidence * chars;
    weight += chars;
  }
  return weight ? total / weight : 0;
}
