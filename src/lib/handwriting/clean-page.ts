/**
 * Takes the handwriting off a photographed worksheet and keeps the print. Plain sums on RGBA bytes, so the website
 * (in a worker) and the phone (when the app has no native version) give the same page.
 * modules/thermal-printer/.../PageCleaner.java is the same code for the phone: change both together and run
 * scripts/handwriting/check.ts, which compares them.
 *
 *  1. The paper: its light is measured in small squares and divided out, so shadows go and paper is white.
 *  2. Coloured ink: black print has no colour, ink has. Each stroke gets one score. Where ink crosses print, the
 *     colour's own share is taken off the darkness; what is left over is print and stays.
 *  3. Pencil: grey strokes that are clearly lighter than the print on the same page. Long straight lines and rows of
 *     dots are print, however light.
 *  Black pen on black print cannot be told apart dependably, so it is left alone: that is what the brush is for.
 */

/** What made a dot: 0 is paper or print. */
export const KINDS = { blue: 1, red: 2, green: 3, pencil: 4 } as const;
export type InkKind = keyof typeof KINDS;

export type CleanPage = {
  width: number;
  height: number;
  /** The page in even light, RGBA. */
  page: Uint8ClampedArray;
  /**
   * RGBA, one dot for one dot of the page. R: the strength (1 to 100) from which the dot is rubbed out, 0 never.
   * G: 50 x its kind. B: the grey to put there instead. A: 255.
   */
  map: Uint8ClampedArray;
  /** How many dots of each kind were found at the middle strength, by kind number. */
  found: number[];
};

/** Longest side worked on: the printer has about 1700 dots across A4. */
export const CLEAN_MAX_PX = 2000;
export const MIDDLE = 50;

/** -100 ln(v / 255): ink laid over ink adds up in these numbers. */
const DENSITY = new Int32Array(256);
/** And back to light. */
const LIGHT = new Int32Array(1024);
for (let v = 0; v < 256; v++) DENSITY[v] = Math.round(-100 * Math.log(Math.max(v, 6) / 255));
for (let d = 0; d < 1024; d++) LIGHT[d] = Math.round(255 * Math.exp(-d / 100));

/** Nearly white paper to white. */
const WHITER = new Uint8Array(256);
for (let v = 0; v < 256; v++) WHITER[v] = v >= 236 ? 255 : Math.round((Math.max(0, v - 8) * 255) / 228);

/** Even light: returns the page with white paper. */
function evenLight(rgba: ArrayLike<number>, w: number, h: number, out: Uint8ClampedArray) {
  const cell = Math.max(6, Math.round(Math.max(w, h) / 125));
  const cw = Math.ceil(w / cell);
  const ch = Math.ceil(h / cell);
  const n = cw * ch;
  const paper = new Float64Array(n * 3);
  const lum = new Float64Array(n);
  const hist = new Int32Array(256);
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const x1 = Math.min(w, (cx + 1) * cell);
      const y1 = Math.min(h, (cy + 1) * cell);
      hist.fill(0);
      let count = 0;
      for (let y = cy * cell; y < y1; y++) {
        for (let x = cx * cell; x < x1; x++) {
          const p = (y * w + x) * 4;
          hist[(rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8]++;
          count++;
        }
      }
      // The lightest quarter of a square is paper.
      let cut = 255;
      for (let seen = 0; cut > 0; cut--) {
        seen += hist[cut];
        if (seen * 4 >= count) break;
      }
      let r = 0;
      let g = 0;
      let b = 0;
      let m = 0;
      for (let y = cy * cell; y < y1; y++) {
        for (let x = cx * cell; x < x1; x++) {
          const p = (y * w + x) * 4;
          if ((rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8 < cut) continue;
          r += rgba[p];
          g += rgba[p + 1];
          b += rgba[p + 2];
          m++;
        }
      }
      const i = cy * cw + cx;
      paper[i * 3] = r / m;
      paper[i * 3 + 1] = g / m;
      paper[i * 3 + 2] = b / m;
      lum[i] = (r * 77 + g * 150 + b * 29) / (256 * m);
    }
  }
  // Squares much darker than the paper around them are printing (a dark band, a picture): their paper is unknown.
  const known = new Uint8Array(n);
  const reach = 12;
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      let near = 0;
      for (let k = -reach; k <= reach; k++) {
        const x = cx + k;
        const y = cy + k;
        if (x >= 0 && x < cw) near = Math.max(near, lum[cy * cw + x]);
        if (y >= 0 && y < ch) near = Math.max(near, lum[y * cw + cx]);
      }
      known[cy * cw + cx] = lum[cy * cw + cx] > near * 0.74 ? 1 : 0;
    }
  }
  for (let pass = 0; pass < 60; pass++) {
    let left = 0;
    const next = known.slice();
    for (let cy = 0; cy < ch; cy++) {
      for (let cx = 0; cx < cw; cx++) {
        const i = cy * cw + cx;
        if (known[i]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let m = 0;
        for (let y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) {
          for (let x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) {
            const j = y * cw + x;
            if (!known[j]) continue;
            r += paper[j * 3];
            g += paper[j * 3 + 1];
            b += paper[j * 3 + 2];
            m++;
          }
        }
        if (!m) {
          left++;
          continue;
        }
        paper[i * 3] = r / m;
        paper[i * 3 + 1] = g / m;
        paper[i * 3 + 2] = b / m;
        next[i] = 1;
      }
    }
    known.set(next);
    if (!left) break;
  }
  // Smooth: 3 x 3, twice.
  for (let pass = 0; pass < 2; pass++) {
    const from = paper.slice();
    for (let cy = 0; cy < ch; cy++) {
      for (let cx = 0; cx < cw; cx++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          let m = 0;
          for (let y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) {
            for (let x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) {
              sum += from[(y * cw + x) * 3 + c];
              m++;
            }
          }
          paper[(cy * cw + cx) * 3 + c] = sum / m;
        }
      }
    }
  }
  const row = new Float64Array(cw * 3);
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, Math.min(ch - 1, (y + 0.5) / cell - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(ch - 1, y0 + 1);
    for (let j = 0; j < cw * 3; j++) row[j] = paper[y0 * cw * 3 + j] * (1 - (fy - y0)) + paper[y1 * cw * 3 + j] * (fy - y0);
    for (let x = 0; x < w; x++) {
      const fx = Math.max(0, Math.min(cw - 1, (x + 0.5) / cell - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(cw - 1, x0 + 1);
      const t = fx - x0;
      const p = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const white = row[x0 * 3 + c] * (1 - t) + row[x1 * 3 + c] * t;
        out[p + c] = Math.min(255, Math.floor((rgba[p + c] * 257) / Math.max(20, white)));
      }
      out[p + 3] = 255;
    }
  }
}

/** Joins touching dots (8 ways) into pieces numbered from 1. Returns how many. */
function pieces(on: Uint8Array, w: number, h: number, label: Int32Array, stack: Int32Array): number {
  label.fill(0);
  let count = 0;
  for (let start = 0; start < on.length; start++) {
    if (!on[start] || label[start]) continue;
    count++;
    let top = 0;
    stack[top++] = start;
    label[start] = count;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y0 = i >= w ? -w : 0;
      const y1 = i < w * (h - 1) ? w : 0;
      for (let dy = y0; dy <= y1; dy += w) {
        for (let dx = x ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
          const j = i + dy + dx;
          if (!on[j] || label[j]) continue;
          label[j] = count;
          stack[top++] = j;
        }
      }
    }
  }
  return count;
}

/** How deep each dot lies inside its stroke, in thirds of a dot. */
function depth(on: Uint8Array, w: number, h: number): Uint16Array {
  const d = new Uint16Array(on.length);
  for (let i = 0; i < d.length; i++) {
    if (!on[i]) continue;
    const x = i % w;
    d[i] = Math.min(x && i >= w ? d[i - w - 1] + 4 : 3, i >= w ? d[i - w] + 3 : 3, x < w - 1 && i >= w ? d[i - w + 1] + 4 : 3, x ? d[i - 1] + 3 : 3);
  }
  for (let i = d.length - 1; i >= 0; i--) {
    if (!on[i]) continue;
    const x = i % w;
    const low = i < w * (h - 1);
    d[i] = Math.min(d[i], x < w - 1 && low ? d[i + w + 1] + 4 : 3, low ? d[i + w] + 3 : 3, x && low ? d[i + w - 1] + 4 : 3, x < w - 1 ? d[i + 1] + 3 : 3);
  }
  return d;
}

/** Colour for darkness (percent) from which a mark can be coloured ink at all. */
const FAINT = 8;
/** Darkness from which a dot is part of a stroke and not paper. */
const MARK = 22;

/**
 * Colour for darkness of every mark, 0 to 100, over a few dots around: the red and blue edges a lens puts on black
 * letters cancel out there, an ink's colour does not.
 */
function colourOf(page: Uint8ClampedArray, w: number, h: number, sat: Uint8Array) {
  const reach = Math.max(1, Math.round(Math.max(w, h) / 660));
  const dark = new Int32Array(w);
  const red = new Int32Array(w);
  const blue = new Int32Array(w);
  const add = (y: number, sign: number) => {
    for (let x = 0, p = y * w * 4; x < w; x++, p += 4) {
      dark[x] += sign * (255 - Math.min(page[p], page[p + 1], page[p + 2]));
      red[x] += sign * (page[p] - page[p + 1]);
      blue[x] += sign * (page[p + 2] - page[p + 1]);
    }
  };
  for (let y = 0; y < Math.min(h, reach); y++) add(y, 1);
  for (let y = 0; y < h; y++) {
    if (y + reach < h) add(y + reach, 1);
    if (y - reach - 1 >= 0) add(y - reach - 1, -1);
    let d = 0;
    let r = 0;
    let b = 0;
    for (let x = 0; x < Math.min(w, reach); x++) {
      d += dark[x];
      r += red[x];
      b += blue[x];
    }
    for (let x = 0, p = y * w * 4; x < w; x++, p += 4) {
      if (x + reach < w) {
        d += dark[x + reach];
        r += red[x + reach];
        b += blue[x + reach];
      }
      if (x - reach - 1 >= 0) {
        d -= dark[x - reach - 1];
        r -= red[x - reach - 1];
        b -= blue[x - reach - 1];
      }
      if (255 - Math.min(page[p], page[p + 1], page[p + 2]) < MARK) sat[y * w + x] = 0;
      else sat[y * w + x] = Math.min(100, Math.floor((100 * (Math.max(0, r, b) - Math.min(0, r, b))) / Math.max(1, d)));
    }
  }
}

/** Rubbed out at the middle strength. What only a higher strength takes still counts as being there. */
function gone(map: Uint8ClampedArray, i: number): boolean {
  return map[i * 4] > 0 && map[i * 4] <= MIDDLE;
}

/** Marks coloured strokes in the map. */
function colouredInk(page: Uint8ClampedArray, map: Uint8ClampedArray, w: number, h: number, on: Uint8Array, label: Int32Array, stack: Int32Array) {
  const n = w * h;
  const unit = Math.max(w, h) / 297;
  const sat = new Uint8Array(n);
  colourOf(page, w, h, sat);
  for (let i = 0; i < n; i++) on[i] = sat[i] >= FAINT ? 1 : 0;
  const count = pieces(on, w, h, label, stack);
  const size = 6;
  const tally = new Int32Array((count + 1) * size);
  const deep = depth(on, w, h);
  // A pen line is never this wide: wider colour is a printed picture or band.
  const wide = Math.round(1.15 * unit * 3);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (!on[i]) {
      // Plain black right beside it: a letter whose edge the lens has coloured, or ink that crosses print.
      if (page[p + 1] >= 150) continue;
      const x = i % w;
      if (x && on[i - 1]) tally[label[i - 1] * size + 5]++;
      if (x < w - 1 && on[i + 1]) tally[label[i + 1] * size + 5]++;
      if (i >= w && on[i - w]) tally[label[i - w] * size + 5]++;
      if (i < n - w && on[i + w]) tally[label[i + w] * size + 5]++;
      continue;
    }
    const at = label[i] * size;
    tally[at]++;
    tally[at + 1] += sat[i];
    if (deep[i] > wide) tally[at + 2]++;
    const top = Math.max(page[p], page[p + 1], page[p + 2]);
    // The ink is the colour it lets through.
    if (page[p + 2] === top) tally[at + 3]++;
    else if (page[p] === top) tally[at + 4]++;
  }
  const level = new Uint8Array(count + 1);
  const kind = new Uint8Array(count + 1);
  const mean = new Int32Array(count + 1);
  // How coloured each ink of this page is: its palest strokes, leaving out the last fifth.
  const sizes = new Int32Array(4 * 101);
  for (let k = 1; k <= count; k++) {
    const at = k * size;
    if (tally[at + 2] * 12 > tally[at]) continue;
    mean[k] = Math.round(tally[at + 1] / tally[at]);
    // Small and leaning on black: the edge of a letter.
    if (tally[at + 5] * 7 > tally[at] && mean[k] < 32) mean[k] = 0;
    const blue = tally[at + 3];
    const red = tally[at + 4];
    const green = tally[at] - blue - red;
    kind[k] = blue >= red && blue >= green ? KINDS.blue : red >= green ? KINDS.red : KINDS.green;
    if (mean[k] >= 17) sizes[kind[k] * 101 + mean[k]] += tally[at];
  }
  const middle = [0, 20, 20, 20];
  for (let k = 1; k < 4; k++) {
    let all = 0;
    for (let v = 0; v <= 100; v++) all += sizes[k * 101 + v];
    if (all < 30 * unit * unit) continue;
    let v = 0;
    for (let seen = 0; v < 100; v++) {
      seen += sizes[k * 101 + v];
      if (seen * 5 >= all) break;
    }
    middle[k] = Math.max(14.5, Math.min(24, v * 0.76));
  }
  for (let k = 1; k <= count; k++) {
    const need = Math.ceil((1.7 - mean[k] / middle[kind[k]]) / 0.014);
    level[k] = mean[k] && need <= 100 ? Math.max(1, need) : 0;
  }
  // How much plain darkness goes with each ink's colour, in hundredths: the middle of its own strong dots.
  const share = new Int32Array(4);
  const spread = new Int32Array(4 * 400);
  for (let i = 0; i < n; i++) {
    const k = on[i] ? label[i] : 0;
    if (!k || !level[k]) continue;
    const p = i * 4;
    const least = DENSITY[Math.max(page[p], page[p + 1], page[p + 2])];
    const c = DENSITY[Math.min(page[p], page[p + 1], page[p + 2])] - least;
    if (c >= 45) spread[kind[k] * 400 + Math.min(399, Math.floor((least * 100) / c))]++;
  }
  for (let k = 1; k < 4; k++) {
    let all = 0;
    for (let v = 0; v < 400; v++) all += spread[k * 400 + v];
    let v = 0;
    for (let seen = 0; v < 399; v++) {
      seen += spread[k * 400 + v];
      if (seen * 100 >= all * 62) break;
    }
    share[k] = v;
  }
  // Ink dots: what is darker than the ink alone is print, if it joins print outside the stroke.
  let top = 0;
  const left = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const k = on[i] ? label[i] : 0;
    map[p + 2] = 255;
    map[p + 3] = 255;
    if (!k || !level[k]) continue;
    map[p] = level[k];
    map[p + 1] = kind[k] * 50;
    let c = 0;
    // JPEG spreads colour: take the most of the dots around.
    const x = i % w;
    for (let dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
      for (let dx = x ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
        const q = (i + dy + dx) * 4;
        c = Math.max(c, DENSITY[Math.min(page[q], page[q + 1], page[q + 2])] - DENSITY[Math.max(page[q], page[q + 1], page[q + 2])]);
      }
    }
    const rest = DENSITY[Math.max(page[p], page[p + 1], page[p + 2])] - Math.floor((c * share[kind[k]]) / 100);
    left[i] = rest > 0 ? LIGHT[Math.min(1023, rest)] : 255;
  }
  // Crumbs of a stroke that looked plain go with it; anything larger beside a stroke is print.
  for (let i = 0; i < n; i++) on[i] = !map[i * 4] && page[i * 4 + 1] < 200 ? 1 : 0;
  const plain = pieces(on, w, h, label, stack);
  const area = new Int32Array(plain + 1);
  const touch = new Int32Array(plain + 1);
  for (let i = 0; i < n; i++) {
    if (!on[i]) continue;
    area[label[i]]++;
    const x = i % w;
    const j = x && map[(i - 1) * 4] ? i - 1 : x < w - 1 && map[(i + 1) * 4] ? i + 1 : i >= w && map[(i - w) * 4] ? i - w : i < n - w && map[(i + w) * 4] ? i + w : -1;
    if (j >= 0) touch[label[i]] = j;
  }
  const crumb = Math.round(0.16 * unit * unit);
  for (let i = 0; i < n; i++) {
    if (!on[i]) continue;
    const k = label[i];
    if (touch[k] && area[k] < crumb) {
      map[i * 4] = map[touch[k] * 4];
      map[i * 4 + 1] = map[touch[k] * 4 + 1];
    } else stack[top++] = i;
  }
  while (top) {
    const i = stack[--top];
    const x = i % w;
    for (let dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
      for (let dx = x ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
        const j = i + dy + dx;
        if (!map[j * 4] || map[j * 4 + 2] < 255 || left[j] >= ((map[i * 4] ? left[i] : page[i * 4 + 1]) < 115 ? 210 : 170)) continue;
        map[j * 4 + 2] = left[j];
        // Only its dark part leads further on: the light rim ends there.
        if (left[j] < 170) stack[top++] = j;
      }
    }
  }
}

/**
 * Long straight printed lines, along x or along y (`sa` is the step along, `sb` the step across). Every one is marked
 * in `line`, and drawn again where ink was rubbed off it.
 */
function straightLines(grey: Uint8Array, map: Uint8ClampedArray, line: Uint8Array, along: number, across: number, sa: number, sb: number, unit: number) {
  const DARK = 20;
  const thick = Math.max(3, Math.round(0.95 * unit));
  const seed = Math.max(12, Math.round(3.2 * unit));
  const gapMax = Math.round(26 * unit);
  const need = Math.round(20 * unit);
  const keep = 1 - 1 / (45 * unit);
  const ys = new Float64Array(along);
  const ok = new Uint8Array(along);
  const shape = new Float64Array(9);
  let size = 0;
  let limit = thick;
  const dark = (a: number, b: number) => b >= 0 && b < across && grey[a * sa + b * sb] >= DARK && !gone(map, a * sa + b * sb);
  /** The middle of the thin dark run at a near b, or -1 paper, -2 unknown (ink, or something thick). */
  const middleAt = (a: number, b: number): number => {
    const r = Math.round(b);
    let at = -1;
    for (let k = 0; k <= 2 && at < 0; k++) at = dark(a, r - k) ? r - k : dark(a, r + k) ? r + k : -1;
    if (at < 0) {
      for (let k = -1; k <= 1; k++) if (r + k >= 0 && r + k < across && gone(map, a * sa + (r + k) * sb)) return -2;
      return -1;
    }
    let lo = at;
    let hi = at;
    while (at - lo <= thick && dark(a, lo - 1)) lo--;
    while (hi - at <= thick && dark(a, hi + 1)) hi++;
    size = hi - lo + 1;
    // Thicker than the line itself: a letter stands on it here.
    if (size > limit) return -2;
    let sum = 0;
    let mass = 0;
    for (let k = lo; k <= hi; k++) {
      sum += k * grey[a * sa + k * sb];
      mass += grey[a * sa + k * sb];
    }
    return sum / mass;
  };
  for (let b = 0; b < across; b++) {
    let run = 0;
    for (let a = 0; a <= along; a++) {
      if (a < along && dark(a, b) && !line[a * sa + b * sb]) {
        run++;
        continue;
      }
      const length = run;
      run = 0;
      if (length < seed) continue;
      // Follow it both ways from the middle of this run.
      let start = a - 1 - (length >> 1);
      limit = thick;
      let y0 = middleAt(start, b);
      // Another line may cross it right there.
      for (let k = 3; k <= 7 && y0 < 0; k += 2) {
        start = a - 1 - Math.floor(length / k);
        y0 = middleAt(start, b);
      }
      if (y0 < 0) continue;
      let wide = 0;
      let seen = 0;
      for (let x = a - length; x < a; x++) {
        if (middleAt(x, b) < 0) continue;
        wide += size;
        seen++;
      }
      limit = Math.min(thick, Math.floor(wide / seen + 1.6));
      if (line[start * sa + Math.round(y0) * sb]) continue;
      let from = start;
      let to = start;
      // Right, left, and both again: by then its slope is known from the other side. The line is a running straight
      // fit (weight, middle and spread of the points so far), so a letter standing on it does not pull it away.
      let weight = 0;
      let mx = start;
      let my = y0;
      let sxx = 0;
      let sxy = 0;
      for (let pass = 0; pass < 4; pass++) {
        const way = pass % 2 ? -1 : 1;
        let gap = 0;
        let paper = 0;
        let end = start;
        for (let x = start; x >= 0 && x < along; x += way) {
          const y = my + (sxy / (sxx + 300)) * (x - mx);
          if (y < 0 || y >= across) break;
          const m = middleAt(x, y);
          ys[x] = y;
          if (m >= 0 && Math.abs(m - y) < 1.5) {
            weight = weight * keep + 1;
            sxx *= keep;
            sxy *= keep;
            const dx = x - mx;
            mx += dx / weight;
            sxy += dx * (m - my);
            sxx += dx * (x - mx);
            my += (m - my) / weight;
            ok[x] = 1;
            end = x;
            gap = 0;
            paper = 0;
            continue;
          }
          ok[x] = gone(map, x * sa + Math.round(y) * sb) ? 2 : 0;
          gap++;
          if (m === -1) paper++;
          if (paper > 5 || gap > gapMax) break;
        }
        if (way < 0) from = end;
        else to = end;
      }
      let good = 0;
      let inked = 0;
      for (let x = from; x <= to; x++) {
        if (ok[x] === 1) good++;
        else if (ok[x] === 2) inked++;
      }
      const reach = to - from + 1;
      if (reach < need || good < need * 0.6 || good * 2 < reach - inked) continue;
      shape.fill(0);
      for (let x = from; x <= to; x++) {
        if (ok[x] !== 1) continue;
        const m = Math.round(ys[x]);
        for (let k = -4; k <= 4; k++) if (m + k >= 0 && m + k < across) shape[k + 4] += grey[x * sa + (m + k) * sb];
      }
      for (let x = from; x <= to; x++) {
        const m = Math.round(ys[x]);
        for (let k = -4; k <= 4; k++) {
          const g = Math.min(230, Math.round((shape[k + 4] * 1.15) / good));
          if (g < 12 || m + k < 0 || m + k >= across) continue;
          const i = x * sa + (m + k) * sb;
          line[i] = Math.max(line[i], g);
          if (map[i * 4]) map[i * 4 + 2] = Math.min(map[i * 4 + 2], 255 - g);
        }
      }
    }
  }
}

/**
 * Rows of printed dots (the writing line of many worksheets), marked in `line` like the solid ones. A dot hidden under
 * ink is drawn again at its place in the row.
 */
function dottedLines(grey: Uint8Array, map: Uint8ClampedArray, line: Uint8Array, w: number, h: number, on: Uint8Array, label: Int32Array, stack: Int32Array) {
  const n = w * h;
  const unit = Math.max(w, h) / 297;
  for (let i = 0; i < n; i++) on[i] = grey[i] >= 28 && !gone(map, i) && !line[i] ? 1 : 0;
  const count = pieces(on, w, h, label, stack);
  const box = new Int32Array((count + 1) * 4);
  const spot = new Float64Array((count + 1) * 3);
  for (let i = 0; i < n; i++) {
    const k = label[i];
    if (!k) continue;
    const x = i % w;
    const y = (i - x) / w;
    const at = k * 4;
    if (!spot[k * 3]) {
      box[at] = box[at + 1] = x;
      box[at + 2] = y;
    }
    box[at] = Math.min(box[at], x);
    box[at + 1] = Math.max(box[at + 1], x);
    box[at + 3] = y;
    spot[k * 3] += grey[i];
    spot[k * 3 + 1] += grey[i] * x;
    spot[k * 3 + 2] += grey[i] * y;
  }
  const dot = new Uint8Array(count + 1);
  const widest = Math.max(4, Math.round(0.85 * unit));
  for (let k = 1; k <= count; k++) {
    spot[k * 3 + 1] /= spot[k * 3];
    spot[k * 3 + 2] /= spot[k * 3];
    if (box[k * 4 + 1] - box[k * 4] < widest && box[k * 4 + 3] - box[k * 4 + 2] < widest) dot[k] = 1;
  }
  /** The dot nearest to a place, or 0. */
  const dotAt = (x: number, y: number, rx: number, ry: number): number => {
    let best = Infinity;
    let found = 0;
    for (let yy = Math.max(0, Math.round(y - ry)); yy <= Math.min(h - 1, y + ry); yy++) {
      for (let xx = Math.max(0, Math.round(x - rx)); xx <= Math.min(w - 1, x + rx); xx++) {
        const k = label[yy * w + xx];
        if (!k || dot[k] !== 1) continue;
        const far = Math.abs(spot[k * 3 + 1] - x) + Math.abs(spot[k * 3 + 2] - y);
        if (far < best) {
          best = far;
          found = k;
        }
      }
    }
    return found;
  };
  const near = Math.max(1.5, 0.3 * unit);
  const xs = new Float64Array(w + 1);
  const ys = new Float64Array(w + 1);
  const ids = new Int32Array(w + 1);
  for (let first = 1; first <= count; first++) {
    if (dot[first] !== 1) continue;
    const x0 = spot[first * 3 + 1];
    const y0 = spot[first * 3 + 2];
    let second = 0;
    for (let d = 0.6 * unit; d < 3.6 * unit && !second; d++) {
      second = dotAt(x0 + d, y0, 0.5, near);
      if (second === first) second = 0;
    }
    if (!second) continue;
    let pitch = spot[second * 3 + 1] - x0;
    let slope = 0;
    let size = 0;
    let real = 1;
    ids[size] = first;
    xs[size] = x0;
    ys[size++] = y0;
    let x = x0;
    let y = y0;
    let lastReal = 0;
    while (size < w) {
      const px = x + pitch;
      const py = y + slope * pitch;
      if (px >= w - 1 || py < 0 || py >= h - 1) break;
      const k = dotAt(px, py, near, near);
      if (k && k !== ids[size - 1]) {
        x = spot[k * 3 + 1];
        y = spot[k * 3 + 2];
        real++;
        const steps = size - lastReal;
        // Pitch and slope over the last dozen dots, steadier than from one to the next.
        const back = Math.max(0, size - 12);
        pitch = (x - xs[back]) / (size - back);
        if (size > 3) slope = (y - ys[back]) / (x - xs[back]);
        // Dots that were only guessed in between lie on the straight way to this one.
        for (let g = 1; g < steps; g++) {
          xs[lastReal + g] = xs[lastReal] + ((x - xs[lastReal]) * g) / steps;
          ys[lastReal + g] = ys[lastReal] + ((y - ys[lastReal]) * g) / steps;
        }
        lastReal = size;
      } else {
        // Nothing there: under ink or writing it may be hidden, on plain paper the row has ended.
        let covered = false;
        for (let yy = Math.max(0, Math.round(py) - 1); yy <= Math.min(h - 1, Math.round(py) + 1); yy++) {
          const i = yy * w + Math.round(px);
          if (grey[i] >= 28 || gone(map, i)) covered = true;
        }
        if (!covered || (size - lastReal) * pitch > 26 * unit) break;
        x = px;
        y = py;
      }
      ids[size] = k;
      xs[size] = x;
      ys[size++] = y;
    }
    if (real < 8) continue;
    size = lastReal + 1;
    // How dark this row's dots are.
    let dark = 0;
    for (let a = 0; a < size; a++) {
      const k = ids[a];
      if (!k) continue;
      dot[k] = 2;
      dark += spot[k * 3];
    }
    dark /= real;
    for (let a = 0; a < size; a++) {
      const k = ids[a];
      if (k) {
        for (let yy = box[k * 4 + 2]; yy <= box[k * 4 + 3]; yy++) {
          for (let xx = box[k * 4]; xx <= box[k * 4 + 1]; xx++) if (label[yy * w + xx] === k) line[yy * w + xx] = grey[yy * w + xx];
        }
        continue;
      }
      // A soft round dot of the same weight.
      const r = 0.19 * unit;
      const top = Math.min(215, dark / (Math.PI * (r + 0.5) * (r + 0.5)));
      for (let yy = Math.max(0, Math.floor(ys[a] - r - 1)); yy <= Math.min(h - 1, ys[a] + r + 1); yy++) {
        for (let xx = Math.max(0, Math.floor(xs[a] - r - 1)); xx <= Math.min(w - 1, xs[a] + r + 1); xx++) {
          const g = Math.round(top * Math.max(0, Math.min(1, r + 0.9 - Math.sqrt((xx - xs[a]) * (xx - xs[a]) + (yy - ys[a]) * (yy - ys[a])))));
          const i = yy * w + xx;
          if (g < 12 || line[i] >= g) continue;
          line[i] = g;
          if (map[i * 4]) map[i * 4 + 2] = Math.min(map[i * 4 + 2], 255 - g);
        }
      }
    }
  }
}

/** Pencil: grey writing, lighter than the print on this page. `line` keeps printed lines out of it. */
function pencil(grey: Uint8Array, map: Uint8ClampedArray, line: Uint8Array, w: number, h: number, on: Uint8Array, label: Int32Array, stack: Int32Array) {
  const n = w * h;
  const unit = Math.max(w, h) / 297;
  const DARK = 28;
  const mark = new Uint8Array(n);
  for (let i = 0; i < n; i++) mark[i] = grey[i] >= DARK && !gone(map, i) && !line[i] ? 1 : 0;
  // Words: marks with small gaps closed. One letter says little about how dark the writing is, a word says enough.
  const across = Math.round(1.65 * unit);
  const down = Math.round(0.6 * unit);
  on.set(mark);
  for (let y = 0; y < h; y++) {
    let last = -n;
    for (let x = 0; x < w; x++) {
      if (!mark[y * w + x]) continue;
      if (x - last <= across) for (let k = last + 1; k < x; k++) on[y * w + k] = 1;
      last = x;
    }
  }
  for (let x = 0; x < w; x++) {
    let last = -n;
    for (let y = 0; y < h; y++) {
      if (!on[y * w + x]) continue;
      if (y - last <= down) for (let k = last + 1; k < y; k++) on[k * w + x] = 2;
      last = y;
    }
  }
  const words = pieces(on, w, h, label, stack);
  const word = label.slice();
  const score = strokeDarkness(grey, mark, word, words, w, n);

  const small = 0.55 * unit * unit;
  const full = printDarkness(score, words, small, unit);
  const shareOf = (dark: number, wide: number) => Math.min(149, Math.round((100 * dark) / full[Math.min(WIDTHS - 1, Math.round(wide * 5))]));

  // Where this page's pencil ends and its print begins: the emptiest place between the two, the lighter one when they
  // are alike. There must be a good deal of light writing before any of it counts as pencil, and more of it the closer
  // it comes to the print: thin print in a bad photo looks light too.
  const spread = new Float64Array(160);
  for (let k = 1; k <= words; k++) if (score.area[k] >= small) spread[shareOf(score.dark[k], score.wide[k])] += score.area[k];
  const mm = unit * unit;
  let limit = 54;
  let best = Infinity;
  let below = 0;
  for (let v = 0; v <= 87; v++) {
    below += spread[v];
    if (v < 62 || below < (120 + Math.max(0, v - 66) * 25) * mm) continue;
    let sum = 30 * v * mm;
    for (let k = -4; k <= 4; k++) sum += spread[v + k] * (5 - Math.abs(k));
    if (sum < best) {
      best = sum;
      limit = v;
    }
  }
  const highest = Math.max(92, limit + 8);
  const levelOf = (share: number) => {
    const need = Math.ceil(share <= limit ? 50 * (share / limit - 0.5) * 2 : 50 + (50 * (share - limit)) / (highest - limit));
    return need > 100 ? 0 : Math.max(1, need);
  };

  const level = new Uint8Array(words + 1);
  const rows: number[] = [];
  for (let k = 1; k <= words; k++) {
    if (score.area[k] >= small) level[k] = levelOf(shareOf(score.dark[k], score.wide[k]));
    else if (score.area[k]) rows.push(k);
  }
  // Single dots: part of a dotted line, or of the writing beside them.
  for (let a = 0; a < rows.length; a++) {
    const k = rows[a];
    let like = 0;
    for (let way = -1; way <= 1; way += 2) {
      for (let b = a + way; b >= 0 && b < rows.length && like < 3; b += way) {
        const dy = Math.abs(score.y[rows[b]] - score.y[k]);
        if (dy > 1.2 * unit) break;
        if (dy <= 0.4 * unit && Math.abs(score.x[rows[b]] - score.x[k]) < 5 * unit) like++;
      }
    }
    if (like >= 3) continue;
    const near = Math.round(1.8 * unit);
    let best = near + 1;
    for (let y = Math.max(0, Math.round(score.y[k]) - near); y <= Math.min(h - 1, score.y[k] + near); y++) {
      for (let x = Math.max(0, Math.round(score.x[k]) - near); x <= Math.min(w - 1, score.x[k] + near); x++) {
        const other = word[y * w + x];
        if (!other || score.area[other] < small) continue;
        const far = Math.max(Math.abs(x - score.x[k]), Math.abs(y - score.y[k]));
        if (far < best) {
          best = far;
          level[k] = level[other];
        }
      }
    }
  }

  // Pencil that touches print: take the black cores away and judge what is left piece by piece.
  on.fill(0);
  const core = Math.min(250, Math.round((limit * 1.1 * full[WIDTHS - 1]) / 100));
  const round = Math.max(1, Math.round(0.3 * unit));
  for (let i = 0; i < n; i++) {
    if (!mark[i] || level[word[i]] === 0) on[i] = mark[i];
  }
  for (let i = 0; i < n; i++) {
    if (!mark[i] || grey[i] < core) continue;
    const x = i % w;
    const y = (i - x) / w;
    for (let yy = Math.max(0, y - round); yy <= Math.min(h - 1, y + round); yy++) {
      for (let xx = Math.max(0, x - round); xx <= Math.min(w - 1, x + round); xx++) on[yy * w + xx] = 0;
    }
  }
  const bits = pieces(on, w, h, label, stack);
  const bit = strokeDarkness(grey, on, label, bits, w, n);
  const bitLevel = new Uint8Array(bits + 1);
  for (let k = 1; k <= bits; k++) {
    if (bit.area[k] >= 2.2 * unit * unit && bit.wide[k] >= 2.2) bitLevel[k] = levelOf(shareOf(bit.dark[k], bit.wide[k]));
  }

  let top = 0;
  for (let i = 0; i < n; i++) {
    if (!mark[i]) continue;
    const lv = level[word[i]] || (on[i] ? bitLevel[label[i]] : 0);
    if (!lv || (map[i * 4] && map[i * 4] < lv)) continue;
    map[i * 4] = lv;
    map[i * 4 + 1] = KINDS.pencil * 50;
    map[i * 4 + 2] = 255;
    stack[top++] = i;
  }
  // The soft rim of a stroke, and the stroke where it runs over a printed line.
  for (let pass = 0, from = 0; pass < 3; pass++) {
    const until = top;
    for (; from < until; from++) {
      const i = stack[from];
      const x = i % w;
      for (let dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
        for (let dx = x ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
          const j = i + dy + dx;
          if (gone(map, j) || map[j * 4 + 1] === KINDS.pencil * 50 || mark[j] || (line[j] ? grey[j] < line[j] + 14 : pass > 1 || grey[j] < 6)) continue;
          map[j * 4] = map[i * 4];
          map[j * 4 + 1] = KINDS.pencil * 50;
          map[j * 4 + 2] = 255 - line[j];
          stack[top++] = j;
        }
      }
    }
  }
}

/** Specks left where a stroke was rubbed out, smaller than any printed dot and touching the stroke, go with it. */
function specks(page: Uint8ClampedArray, map: Uint8ClampedArray, line: Uint8Array, w: number, h: number, on: Uint8Array, label: Int32Array, stack: Int32Array) {
  const n = w * h;
  const unit = Math.max(w, h) / 297;
  for (let i = 0; i < n; i++) on[i] = !line[i] && (gone(map, i) ? map[i * 4 + 2] : page[i * 4 + 1]) < 225 ? 1 : 0;
  const count = pieces(on, w, h, label, stack);
  const area = new Int32Array(count + 1);
  const touch = new Int32Array(count + 1).fill(-1);
  for (let i = 0; i < n; i++) {
    const k = label[i];
    if (!k) continue;
    area[k]++;
    const x = i % w;
    for (let dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
      for (let dx = x ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
        const j = i + dy + dx;
        // Beside a printed line it may be part of that line.
        if (line[j]) area[k] = Math.max(area[k], n);
        else if (!on[j] && gone(map, j)) touch[k] = j;
      }
    }
  }
  const most = Math.round(0.36 * unit * unit);
  for (let i = 0; i < n; i++) {
    const k = label[i];
    if (!k || area[k] > most || touch[k] < 0) continue;
    map[i * 4] = map[touch[k] * 4];
    map[i * 4 + 1] = map[touch[k] * 4 + 1];
    map[i * 4 + 2] = 255;
  }
}

const WIDTHS = 24;
/**
 * How dark print comes out on this page for every stroke width (in fifths of a dot): thin letters look lighter than
 * thick ones in a photo, so pencil has to be lighter than print that is as thin as itself.
 */
function printDarkness(score: ReturnType<typeof strokeDarkness>, count: number, small: number, unit: number): Float64Array {
  const tally = new Float64Array(WIDTHS * 256);
  for (let k = 1; k <= count; k++) {
    if (score.area[k] >= small) tally[Math.min(WIDTHS - 1, Math.round(score.wide[k] * 5)) * 256 + score.dark[k]] += score.area[k];
  }
  const full = new Float64Array(WIDTHS).fill(60);
  for (let b = 1; b < WIDTHS; b++) {
    let all = 0;
    for (let v = 0; v < 256; v++) all += tally[b * 256 + v];
    if (all < 8 * unit * unit) continue;
    let dark = 255;
    for (let seen = 0; dark > 0; dark--) {
      seen += tally[b * 256 + dark];
      if (seen * 100 >= all * 15) break;
    }
    for (let j = 0; j < WIDTHS; j++) full[j] = Math.max(full[j], j >= b ? dark : dark * Math.pow(j / b, 1.7));
  }
  return full;
}

/** For every piece: its size, how dark its strokes are along their middle, how wide they are, and where it is. */
function strokeDarkness(grey: Uint8Array, mark: Uint8Array, label: Int32Array, count: number, w: number, n: number) {
  const area = new Int32Array(count + 1);
  const mass = new Float64Array(count + 1);
  const ridge = new Float64Array(count + 1);
  const middle = new Int32Array(count + 1);
  const x = new Float64Array(count + 1);
  const y = new Float64Array(count + 1);
  const steps = new Int32Array((count + 1) * 32);
  for (let i = w; i < n - w; i++) {
    if (!mark[i]) continue;
    const k = label[i];
    const g = grey[i];
    area[k]++;
    mass[k] += g;
    x[k] += i % w;
    y[k] += Math.floor(i / w);
    if ((g >= grey[i - 1] && g > grey[i + 1]) || (g >= grey[i - w] && g > grey[i + w])) {
      ridge[k] += g;
      middle[k]++;
      steps[k * 32 + (g >> 3)]++;
    }
  }
  const dark = new Int32Array(count + 1);
  const wide = new Float64Array(count + 1);
  for (let k = 1; k <= count; k++) {
    if (!area[k]) continue;
    x[k] /= area[k];
    y[k] /= area[k];
    wide[k] = mass[k] / Math.max(1, ridge[k]);
    // The darker part of a word's strokes (six in seven are lighter), to within a step of 8.
    let seen = 0;
    for (let s = 31; s >= 0; s--) {
      const here = steps[k * 32 + s];
      if ((seen + here) * 7 >= middle[k] && here) {
        dark[k] = Math.round(s * 8 + 8 - (8 * (middle[k] / 7 - seen)) / here);
        break;
      }
      seen += here;
    }
  }
  return { area, dark, wide, x, y };
}

export function cleanPage(rgba: ArrayLike<number>, w: number, h: number): CleanPage {
  const n = w * h;
  const page = new Uint8ClampedArray(n * 4);
  const map = new Uint8ClampedArray(n * 4);
  const on = new Uint8Array(n);
  const label = new Int32Array(n);
  const stack = new Int32Array(n);
  evenLight(rgba, w, h, page);
  colouredInk(page, map, w, h, on, label, stack);
  const grey = new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) grey[i] = 255 - (gone(map, i) ? map[p + 2] : (page[p] * 77 + page[p + 1] * 150 + page[p + 2] * 29) >> 8);
  const line = new Uint8Array(n);
  const unit = Math.max(w, h) / 297;
  straightLines(grey, map, line, w, h, 1, w, unit);
  straightLines(grey, map, line, h, w, w, 1, unit);
  dottedLines(grey, map, line, w, h, on, label, stack);
  pencil(grey, map, line, w, h, on, label, stack);
  specks(page, map, line, w, h, on, label, stack);
  const found = [0, 0, 0, 0, 0];
  for (let p = 0; p < map.length; p += 4) {
    if (map[p] && map[p] <= MIDDLE) found[map[p + 1] / 50]++;
    // Nearly white is white, and print a little firmer.
    for (let c = 0; c < 3; c++) page[p + c] = WHITER[page[p + c]];
    map[p + 2] = WHITER[map[p + 2]];
  }
  return { width: w, height: h, page, map, found };
}

/** The finished page: everything the map rubs out at this strength, for the inks that are on. */
export function composePage(clean: Pick<CleanPage, 'page' | 'map'>, strength: number, off: readonly number[] = []): Uint8ClampedArray {
  const { page, map } = clean;
  const out = new Uint8ClampedArray(page);
  for (let p = 0; p < out.length; p += 4) {
    if (!map[p] || map[p] > strength || off.includes(map[p + 1] / 50)) continue;
    out[p] = out[p + 1] = out[p + 2] = map[p + 2];
  }
  return out;
}
