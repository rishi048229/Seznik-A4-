/** Line letters for the file icons (story.ts): the word is drawn, so it looks the same in the app and on the website. */

/** Width, then strokes on a 10 high grid. Absolute M, L and C only. */
const LETTERS: Record<string, [number, string]> = {
  A: [7, 'M0 10L3.5 0L7 10M1.2 6.6L5.8 6.6'],
  B: [6.3, 'M0 0L0 10L3.6 10C5.3 10 6.3 9 6.3 7.3C6.3 5.6 5.3 4.7 3.6 4.7L0 4.7M0 0L3.2 0C4.7 0 5.6 0.9 5.6 2.35C5.6 3.8 4.7 4.7 3.2 4.7'],
  C: [6.4, 'M6.4 2.2C5.8 0.8 4.8 0 3.6 0C1.4 0 0 2 0 5C0 8 1.4 10 3.6 10C4.8 10 5.8 9.2 6.4 7.8'],
  D: [6.6, 'M0 0L0 10L2.6 10C5.2 10 6.6 8 6.6 5C6.6 2 5.2 0 2.6 0L0 0'],
  E: [5.2, 'M5.2 0L0 0L0 10L5.2 10M0 5L4.4 5'],
  F: [5.2, 'M5.2 0L0 0L0 10M0 5L4.4 5'],
  G: [6.6, 'M6.3 2.2C5.7 0.8 4.7 0 3.5 0C1.4 0 0 2 0 5C0 8 1.4 10 3.5 10C5.4 10 6.6 8.6 6.6 5.6L4 5.6'],
  H: [6, 'M0 0L0 10M6 0L6 10M0 5L6 5'],
  I: [0, 'M0 0L0 10'],
  J: [4.4, 'M4.4 0L4.4 7C4.4 9 3.6 10 2.2 10C0.9 10 0.1 9.3 0 8'],
  L: [4.8, 'M0 0L0 10L4.8 10'],
  M: [7.8, 'M0 10L0 0L3.9 6.2L7.8 0L7.8 10'],
  O: [7.2, 'M3.6 0C1.4 0 0 2 0 5C0 8 1.4 10 3.6 10C5.8 10 7.2 8 7.2 5C7.2 2 5.8 0 3.6 0'],
  P: [6.2, 'M0 10L0 0L3.4 0C5.2 0 6.2 1.1 6.2 2.9C6.2 4.7 5.2 5.8 3.4 5.8L0 5.8'],
  R: [6.2, 'M0 10L0 0L3.4 0C5.2 0 6.2 1.1 6.2 2.8C6.2 4.5 5.2 5.5 3.4 5.5L0 5.5M3.3 5.5L6.2 10'],
  S: [6, 'M5.7 1.9C5.2 0.6 4.2 0 3 0C1.3 0 0.2 1 0.2 2.5C0.2 5.8 6 4.2 6 7.5C6 9 4.7 10 3 10C1.6 10 0.5 9.3 0 8'],
  T: [6.4, 'M0 0L6.4 0M3.2 0L3.2 10'],
  U: [6, 'M0 0L0 6.4C0 8.7 1.1 10 3 10C4.9 10 6 8.7 6 6.4L6 0'],
  V: [6.8, 'M0 0L3.4 10L6.8 0'],
  W: [9.8, 'M0 0L2.4 10L4.9 2.5L7.4 10L9.8 0'],
  X: [6, 'M0 0L6 10M6 0L0 10'],
  Z: [6, 'M0 0L6 0L0 10L6 10'],
  4: [6.4, 'M4.8 10L4.8 0L0 7L6.4 7'],
};
const GAP = 3.1;

/** The word centred on (cx, cy), at most `maxWidth` wide and `height` high. */
export function wordPath(word: string, cx: number, cy: number, maxWidth: number, height: number): string {
  const letters = [...word].map((c) => LETTERS[c]);
  const width = letters.reduce((sum, [w]) => sum + w, 0) + GAP * (letters.length - 1);
  const across = Math.min(maxWidth / width, (height / 10) * 1.15);
  const up = height / 10;
  let x = cx - (width * across) / 2;
  let out = '';
  for (const [w, strokes] of letters) {
    let isX = true;
    out += strokes.replace(/([MLC ])(-?[\d.]+)/g, (_all, before: string, value: string) => {
      const at = isX ? x + Number(value) * across : cy - height / 2 + Number(value) * up;
      isX = !isX;
      return `${before}${Math.round(at * 100) / 100}`;
    });
    x += (w + GAP) * across;
  }
  return out;
}
