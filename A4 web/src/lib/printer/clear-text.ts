/**
 * Turns a page of text into dots so that every stroke survives. One grey level for the whole page lost the thin parts of
 * letters, broke up coloured words and left almost nothing of a scan. Here each small area is judged between its own
 * paper and its own ink. Areas filled with one grey (table headings) stay paper, or the words on them would drown.
 * The phone app does exactly the same (ClearText.java in modules/thermal-printer): change both together, then run
 * scripts/printer-sdk/clear-text/check.ts, which compares them.
 */
/** Ink and paper must differ by this much before an area counts as having words in it. */
const LEAST_CONTRAST = 50;
/** Darker "paper" than this is a picture or a dark background, not paper. */
const DARKEST_PAPER = 140;
const FLAT = 12;
/** A thin stroke must be this much darker than the dots on both sides of it. */
const RIDGE = 30;

/** `grey` has one byte per dot, 0 black to 255 white. The result has 1 where a dot prints. */
export function clearText(grey: Uint8Array, w: number, h: number, threshold: number): Uint8Array {
  const out = new Uint8Array(w * h);
  const block = Math.max(4, Math.round(w * 2 / 208));
  const cols = Math.ceil(w / block);
  const rows = Math.ceil(h / block);
  const sums = new Float64Array(cols * rows);
  const counts = new Int32Array(cols * rows);
  const darkest = new Int32Array(cols * rows);
  darkest.fill(255);
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const v = grey[i];
      const b = at + ((x / block) | 0);
      sums[b] += v;
      counts[b]++;
      if (v < darkest[b]) darkest[b] = v;
    }
  }
  // Paper: the average of the dots that are lighter than the block's own average.
  const lightSums = new Float64Array(cols * rows);
  const lightCounts = new Int32Array(cols * rows);
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const v = grey[i];
      const b = at + ((x / block) | 0);
      if (v * counts[b] >= sums[b]) {
        lightSums[b] += v;
        lightCounts[b]++;
      }
    }
  }
  const share = Math.max(500, Math.min(680, 580 + (threshold - 128) * 2));
  const limits = new Int32Array(cols * rows);
  const papers = new Int32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let count = 0;
      let ink = 255;
      for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
        for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
          const b = rr * cols + cc;
          sum += lightSums[b];
          count += lightCounts[b];
          ink = Math.min(ink, darkest[b]);
        }
      }
      const paper = Math.floor(sum / count);
      papers[r * cols + c] = paper;
      if (paper >= DARKEST_PAPER && paper - ink >= LEAST_CONTRAST) limits[r * cols + c] = ink + Math.floor(((paper - ink) * share) / 1000);
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const v = grey[i];
      if (v < limits[at + ((x / block) | 0)]) out[i] = 2;
    }
  }
  const fill = fills(grey, w, h);
  for (let i = 0; i < out.length; i++) out[i] = grey[i] < threshold || (out[i] === 2 && fill[i] === 0) ? 1 : 0;
  // Strokes thinner than a dot are only pale grey. Beside black words the limit above is too strict for them, and the
  // lines of a table vanished under the words: whatever is darker than both its sides is a stroke.
  const thin = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const paper = papers[at + ((x / block) | 0)];
      if (out[i] === 1 || fill[i] !== 0 || paper < DARKEST_PAPER || paper - grey[i] < LEAST_CONTRAST) continue;
      if (ridge(grey, out, i, w, y, h)) thin[i] |= 1;
      if (ridge(grey, out, i, 1, x, w)) thin[i] |= 2;
    }
  }
  for (let i = 0; i < out.length; i++) if (thin[i] !== 0) out[i] = 1;
  // The small dots of a 300 dpi head print pale when they fire only once or twice: a flat stroke is made at least three
  // dots high (each row is a cold start), an upright one at least two dots wide.
  if (w > 2000) {
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        for (let x = 0, i = y * w; x < w; x++, i++) {
          if (out[i] === 1) thicken(grey, out, i, w, y, h, 2);
        }
      }
      for (let i = 0; i < out.length; i++) if (out[i] === 3) out[i] = 1;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0, i = y * w; x < w; x++, i++) {
        if (out[i] === 1) thicken(grey, out, i, 1, x, w, 1);
      }
    }
    for (let i = 0; i < out.length; i++) if (out[i] === 3) out[i] = 1;
  }
  pictures(grey, out, fill, w, h, block, cols, rows, counts);
  return out;
}

/** Whether this dot is the darkest across a thin stroke. `step` goes across it, `pos` of `length` is where it stands. */
function ridge(grey: Uint8Array, out: Uint8Array, i: number, step: number, pos: number, length: number) {
  if (pos < 1 || pos + 1 >= length || out[i - step] === 1 || out[i + step] === 1) return false;
  const v = grey[i];
  if (grey[i - step] < v || grey[i + step] <= v) return false;
  let before = 0;
  let after = 0;
  for (let n = 1; n <= 3; n++) {
    if (pos - n >= 0) before = Math.max(before, grey[i - n * step]);
    if (pos + n < length) after = Math.max(after, grey[i + n * step]);
  }
  return before - v >= RIDGE && after - v >= RIDGE;
}

/** Gives a stroke of at most `most` dots one more (3), on its darker side, where at least two white dots stay beyond it. */
function thicken(grey: Uint8Array, out: Uint8Array, i: number, step: number, pos: number, length: number, most: number) {
  if (pos < 3 || pos + most + 2 >= length || out[i - step] !== 0) return;
  let last = i;
  let size = 1;
  while (size <= most && out[last + step] === 1) {
    last += step;
    size++;
  }
  if (size > most || out[last + step] !== 0) return;
  const back = out[i - 2 * step] === 0 && out[i - 3 * step] === 0;
  const on = out[last + 2 * step] === 0 && (pos + size + 2 >= length || out[last + 3 * step] === 0);
  if (back && (!on || grey[i - step] < grey[last + step])) out[i - step] = 3;
  else if (on) out[last + step] = 3;
}

/** Photos on a page of text become fine dots instead of black blots. Only on clean white pages: a scan is all greys. */
function pictures(grey: Uint8Array, out: Uint8Array, fill: Uint8Array, w: number, h: number, block: number, cols: number, rows: number, counts: Int32Array) {
  let white = 0;
  const inked = new Int32Array(cols * rows);
  const middle = new Int32Array(cols * rows);
  const levels = new Int32Array(cols * rows * 32);
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const v = grey[i];
      if (v >= 250) white++;
      else inked[at + ((x / block) | 0)]++;
      levels[(at + ((x / block) | 0)) * 32 + (v >> 3)]++;
      if (v > 30 && v < 225 && fill[i] === 0) middle[at + ((x / block) | 0)]++;
    }
  }
  if (white < Math.floor(out.length / 100) * 40) return;
  // One even colour over much of the area: a coloured box, maybe with words on it. 1 = dark, 2 = light.
  const box = new Uint8Array(cols * rows);
  const near = new Int32Array(32);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      near.fill(0);
      let all = 0;
      for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
        for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
          const b = rr * cols + cc;
          all += counts[b];
          for (let k = 0; k < 31; k++) near[k] += levels[b * 32 + k];
        }
      }
      for (let k = 0; k < 30; k++) {
        if ((near[k] + near[k + 1]) * 100 > all * 35) box[r * cols + c] = k >= 17 ? 2 : Math.max(1, box[r * cols + c]);
      }
    }
  }
  // Starts where greys fill 10 mm, and takes in everything next to it that has no paper in it. Light boxes stay out.
  const photo = new Uint8Array(cols * rows);
  let queue = new Int32Array(cols * rows);
  let size = 0;
  for (let r = 2; r + 2 < rows; r++) {
    for (let c = 2; c + 2 < cols; c++) {
      let sum = 0;
      for (let rr = r - 2; rr <= r + 2; rr++) for (let cc = c - 2; cc <= c + 2; cc++) sum += middle[rr * cols + cc];
      if (sum < Math.floor((25 * block * block) / 100) * 65 || box[r * cols + c] !== 0) continue;
      photo[r * cols + c] = 1;
      queue[size++] = r * cols + c;
    }
  }
  if (size === 0) return;
  for (let done = 0; done < size; done++) {
    const r = Math.floor(queue[done] / cols);
    const c = queue[done] % cols;
    for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
      for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
        const b = rr * cols + cc;
        if (photo[b] || box[b] === 2 || inked[b] * 10 < counts[b] * 9) continue;
        photo[b] = 1;
        queue[size++] = b;
      }
    }
  }
  // Its edge blocks are partly paper.
  for (let k = 0, full = size; k < full; k++) {
    const r = Math.floor(queue[k] / cols);
    const c = queue[k] % cols;
    for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
      for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) if (box[rr * cols + cc] !== 2) photo[rr * cols + cc] = 1;
    }
  }
  let now = new Int32Array(w + 2);
  let next = new Int32Array(w + 2);
  for (let y = 0; y < h; y++) {
    next.fill(0);
    for (let x = 0, i = y * w, at = ((y / block) | 0) * cols; x < w; x++, i++) {
      const v = grey[i];
      if (!photo[at + ((x / block) | 0)]) continue;
      out[i] = 0;
      if (v >= 250) continue;
      // Lighter than it looks on a screen: dots grow on thermal paper.
      const value = (v + ((255 - v) >> 2)) * 16 + now[x + 1];
      const black = value < 2048;
      if (black) out[i] = 1;
      const error = (value - (black ? 0 : 4080)) >> 4;
      now[x + 2] += error * 7;
      next[x] += error * 3;
      next[x + 1] += error * 5;
      next[x + 2] += error;
    }
    const swap = now;
    now = next;
    next = swap;
  }
}

/** The grey of evenly filled areas (3 mm or more both ways) for every dot in them, 0 for all other dots. */
function fills(grey: Uint8Array, w: number, h: number): Uint8Array {
  const fill = new Uint8Array(w * h);
  const tile = Math.max(3, Math.round(w * 1.5 / 208));
  const cols = Math.floor(w / tile);
  const rows = Math.floor(h / tile);
  if (cols < 2 || rows < 2) return fill;
  const low = new Int32Array(cols * rows);
  const high = new Int32Array(cols * rows);
  low.fill(255);
  for (let y = 0; y < rows * tile; y++) {
    for (let x = 0, i = y * w, at = ((y / tile) | 0) * cols; x < cols * tile; x++, i++) {
      const v = grey[i];
      const t = at + ((x / tile) | 0);
      if (v < low[t]) low[t] = v;
      if (v > high[t]) high[t] = v;
    }
  }
  const flat = new Uint8Array(cols * rows);
  for (let r = 0; r + 1 < rows; r++) {
    for (let c = 0; c + 1 < cols; c++) {
      const t = r * cols + c;
      const min = Math.min(Math.min(low[t], low[t + 1]), Math.min(low[t + cols], low[t + cols + 1]));
      const max = Math.max(Math.max(high[t], high[t + 1]), Math.max(high[t + cols], high[t + cols + 1]));
      if (max - min <= FLAT) flat[t] = flat[t + 1] = flat[t + cols] = flat[t + cols + 1] = 1;
    }
  }
  // The even grey of each filled area, carried on over the dots around it (0 = none): along the rows, along the
  // columns, and along the rows again for the corners.
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w; x < w; x++, i++) {
      if (isFlat(flat, cols, rows, tile, x, y)) fill[i] = Math.max(1, grey[i]);
    }
  }
  const far = tile + 2;
  for (let pass = 0; pass < 3; pass++) {
    const across = pass !== 1;
    const lines = across ? h : w;
    const length = across ? w : h;
    const step = across ? 1 : w;
    for (let n = 0; n < lines; n++) {
      const start = across ? n * w : n;
      carry(grey, fill, start, step, length, far);
      carry(grey, fill, start + (length - 1) * step, -step, length, far);
    }
  }
  return fill;
}

function carry(grey: Uint8Array, fill: Uint8Array, start: number, step: number, length: number, far: number) {
  let level = 0;
  let left = 0;
  for (let n = 0, i = start; n < length; n++, i += step) {
    const here = fill[i];
    if (here !== 0) {
      level = here;
      left = far;
    } else if (left > 0 && Math.abs(grey[i] - level) <= FLAT) {
      fill[i] = level;
      left--;
    } else {
      left = 0;
    }
  }
}

function isFlat(flat: Uint8Array, cols: number, rows: number, tile: number, x: number, y: number) {
  const c = (x / tile) | 0;
  const r = (y / tile) | 0;
  return c < cols && r < rows && flat[r * cols + c] === 1;
}
