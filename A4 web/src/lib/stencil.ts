/**
 * Photo → black-on-white tattoo stencil. A line-for-line port of the phone app's native
 * `Stencil.make` (modules/thermal-printer/android/.../VisionModule.kt), which is plain pixel maths:
 *  - lines:   pencil sketch (colour-dodge the image with its blurred negative, then threshold)
 *  - outline: Sobel edges, keeping the strongest 3–15 % by detail
 *  - solid:   blur + Otsu threshold (blackwork)
 * then optional speck removal and dilation for thickness. Runs on a canvas in the browser.
 */

export type StencilMode = 'lines' | 'outline' | 'solid';
export type StencilOptions = { mode: StencilMode; detail: number; thickness: number; clean: boolean };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Draws the picture at most `maxSide` px on its long side (the app uses 1800). */
export function toCanvas(image: CanvasImageSource & { width: number; height: number }, maxSide = 1800) {
  const long = Math.max(image.width, image.height);
  const scale = long > maxSide ? maxSide / long : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function makeStencil(source: HTMLCanvasElement, options: StencilOptions): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const pixels = source.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);
  const data = pixels.data;
  const gray = new Int32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const a = data[i * 4 + 3];
    const lum = Math.floor((r * 299 + g * 587 + b * 114) / 1000);
    // Transparent pixels count as white paper.
    gray[i] = Math.floor((lum * a + 255 * (255 - a)) / 255);
  }
  const d = clamp(Math.round(options.detail), 1, 5);
  const unit = Math.max(1, Math.floor(Math.max(w, h) / 400));
  let ink = new Uint8Array(w * h);

  if (options.mode === 'solid') {
    const soft = blur(gray, w, h, unit);
    const cut = otsu(soft) + (d - 3) * 12;
    for (let i = 0; i < soft.length; i += 1) ink[i] = soft[i] < cut ? 1 : 0;
  } else if (options.mode === 'outline') {
    const soft = blur(gray, w, h, Math.floor((unit * (7 - d)) / 2) + 1);
    const mag = new Int32Array(w * h);
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const i = y * w + x;
        const gx = -soft[i - w - 1] - 2 * soft[i - 1] - soft[i + w - 1] + soft[i - w + 1] + 2 * soft[i + 1] + soft[i + w + 1];
        const gy = -soft[i - w - 1] - 2 * soft[i - w] - soft[i - w + 1] + soft[i + w - 1] + 2 * soft[i + w] + soft[i + w + 1];
        mag[i] = Math.min(2040, Math.abs(gx) + Math.abs(gy));
      }
    }
    // Keep the strongest edges: 3 % of the picture at detail 1 up to 15 % at detail 5.
    const cut = Math.max(percentile(mag, 1 - 0.03 * d), 40);
    for (let i = 0; i < mag.length; i += 1) ink[i] = mag[i] > cut ? 1 : 0;
  } else {
    // Pencil sketch: colour-dodge the image with its blurred negative, then threshold.
    const negative = new Int32Array(w * h);
    for (let i = 0; i < negative.length; i += 1) negative[i] = 255 - gray[i];
    const soft = blur(negative, w, h, unit * 3);
    const cut = 236 + d * 3;
    for (let i = 0; i < gray.length; i += 1) {
      const dodge = Math.min(255, Math.floor((gray[i] * 255) / Math.max(1, 255 - soft[i])));
      ink[i] = dodge < cut ? 1 : 0;
    }
  }

  if (options.clean) removeSpecks(ink, w, h, unit * unit * (8 - d) * 3);
  for (let pass = 1; pass < clamp(Math.round(options.thickness), 1, 5); pass += 1) ink = dilate(ink, w, h);

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const context = out.getContext('2d')!;
  const result = context.createImageData(w, h);
  for (let i = 0; i < w * h; i += 1) {
    const value = ink[i] ? 0 : 255;
    result.data[i * 4] = value;
    result.data[i * 4 + 1] = value;
    result.data[i * 4 + 2] = value;
    result.data[i * 4 + 3] = 255;
  }
  context.putImageData(result, 0, 0);
  return out;
}

/** Three box blurs ≈ a Gaussian blur. */
function blur(input: Int32Array, w: number, h: number, radius: number) {
  if (radius < 1) return input.slice();
  const a = input.slice();
  const b = new Int32Array(input.length);
  for (let pass = 0; pass < 3; pass += 1) {
    boxH(a, b, w, h, radius);
    boxV(b, a, w, h, radius);
  }
  return a;
}

function boxH(src: Int32Array, dst: Int32Array, w: number, h: number, r: number) {
  const span = 2 * r + 1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    let sum = 0;
    for (let k = -r; k <= r; k += 1) sum += src[row + clamp(k, 0, w - 1)];
    for (let x = 0; x < w; x += 1) {
      dst[row + x] = Math.floor(sum / span);
      sum += src[row + Math.min(x + r + 1, w - 1)] - src[row + Math.max(x - r, 0)];
    }
  }
}

function boxV(src: Int32Array, dst: Int32Array, w: number, h: number, r: number) {
  const span = 2 * r + 1;
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    for (let k = -r; k <= r; k += 1) sum += src[clamp(k, 0, h - 1) * w + x];
    for (let y = 0; y < h; y += 1) {
      dst[y * w + x] = Math.floor(sum / span);
      sum += src[Math.min(y + r + 1, h - 1) * w + x] - src[Math.max(y - r, 0) * w + x];
    }
  }
}

function otsu(values: Int32Array) {
  const hist = new Float64Array(256);
  for (const value of values) hist[clamp(value, 0, 255)] += 1;
  const total = values.length;
  let sumAll = 0;
  for (let i = 0; i < 256; i += 1) sumAll += i * hist[i];
  let sumB = 0;
  let weightB = 0;
  let best = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t += 1) {
    weightB += hist[t];
    if (weightB === 0) continue;
    const weightF = total - weightB;
    if (weightF === 0) break;
    sumB += t * hist[t];
    const meanB = sumB / weightB;
    const meanF = (sumAll - sumB) / weightF;
    const between = weightB * weightF * (meanB - meanF) * (meanB - meanF);
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

function percentile(values: Int32Array, fraction: number) {
  const hist = new Float64Array(2041);
  for (const value of values) hist[clamp(value, 0, 2040)] += 1;
  const target = Math.floor(values.length * fraction);
  let seen = 0;
  for (let i = 0; i < hist.length; i += 1) {
    seen += hist[i];
    if (seen >= target) return i;
  }
  return 2040;
}

function dilate(src: Uint8Array, w: number, h: number) {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      out[i] =
        src[i] || (x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w]) ? 1 : 0;
    }
  }
  return out;
}

/** Clears ink islands smaller than `minArea` pixels. */
function removeSpecks(ink: Uint8Array, w: number, h: number, minArea: number) {
  if (minArea <= 1) return;
  const seen = new Uint8Array(ink.length);
  const stack = new Int32Array(ink.length);
  const island = new Int32Array(ink.length);
  for (let start = 0; start < ink.length; start += 1) {
    if (!ink[start] || seen[start]) continue;
    let top = 0;
    let count = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const i = stack[--top];
      island[count++] = i;
      const x = i % w;
      if (x > 0 && ink[i - 1] && !seen[i - 1]) {
        seen[i - 1] = 1;
        stack[top++] = i - 1;
      }
      if (x < w - 1 && ink[i + 1] && !seen[i + 1]) {
        seen[i + 1] = 1;
        stack[top++] = i + 1;
      }
      if (i >= w && ink[i - w] && !seen[i - w]) {
        seen[i - w] = 1;
        stack[top++] = i - w;
      }
      if (i + w < ink.length && ink[i + w] && !seen[i + w]) {
        seen[i + w] = 1;
        stack[top++] = i + w;
      }
    }
    if (count < minArea) for (let k = 0; k < count; k += 1) ink[island[k]] = 0;
  }
}

/** Loads a picture (URL or data: URL) for drawing on a canvas. */
export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open that picture.'));
    image.src = src;
  });
}
