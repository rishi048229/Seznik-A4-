/* Canvas pre-processing before OCR: decode (EXIF-rotated), fit, rotate, crop, grey, contrast, black & white. */

export type Enhance = 'none' | 'contrast' | 'bw';
/** Fractions (0–1) of the rotated image. */
export type Crop = { x: number; y: number; w: number; h: number };
export type Prep = { rotate: 0 | 90 | 180 | 270; gray: boolean; enhance: Enhance; crop: Crop | null };

export const DEFAULT_PREP: Prep = { rotate: 0, gray: true, enhance: 'contrast', crop: null };

const MAX_SIDE = 2400;

function blank(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** Scales down big photos (and up small ones, which Tesseract reads badly). */
export function fitCanvas(source: CanvasImageSource, width: number, height: number) {
  const longest = Math.max(width, height);
  const scale = longest > MAX_SIDE ? MAX_SIDE / longest : longest < 1100 ? Math.min(2, 1600 / longest) : 1;
  const canvas = blank(width * scale, height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Decodes an image file, applying its EXIF orientation (phone photos taken sideways). */
export async function fileToCanvas(file: Blob) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = fitCanvas(bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    return canvas;
  } catch {
    // Older Safari: fall back to an <img>, which also honours EXIF.
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      return fitCanvas(image, image.naturalWidth, image.naturalHeight);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open that picture.'));
    image.src = src;
  });
}

export async function dataUrlToCanvas(url: string) {
  const image = await loadImage(url);
  const canvas = blank(image.naturalWidth, image.naturalHeight);
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  return canvas;
}

export function toDataUrl(canvas: HTMLCanvasElement, quality = 0.88) {
  return canvas.toDataURL('image/jpeg', quality);
}

/** A smaller JPEG copy, for autosave. */
export function shrinkDataUrl(canvas: HTMLCanvasElement, maxSide = 1100, quality = 0.62) {
  const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
  const small = blank(canvas.width * scale, canvas.height * scale);
  small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL('image/jpeg', quality);
}

/** Rotated, cropped and cleaned copy of the page, ready to read. */
export function prepare(source: HTMLCanvasElement, prep: Prep) {
  const sw = source.width;
  const sh = source.height;
  const sideways = prep.rotate % 180 !== 0;
  const rw = sideways ? sh : sw;
  const rh = sideways ? sw : sh;
  const crop = prep.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const cx = Math.round(crop.x * rw);
  const cy = Math.round(crop.y * rh);
  const canvas = blank(Math.max(8, crop.w * rw), Math.max(8, crop.h * rh));
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(-cx, -cy);
  context.translate(rw / 2, rh / 2);
  context.rotate((prep.rotate * Math.PI) / 180);
  context.drawImage(source, -sw / 2, -sh / 2);
  context.setTransform(1, 0, 0, 1, 0, 0);
  if (prep.gray || prep.enhance !== 'none') clean(context, canvas.width, canvas.height, prep);
  return canvas;
}

function clean(context: CanvasRenderingContext2D, width: number, height: number, prep: Prep) {
  const image = context.getImageData(0, 0, width, height);
  const data = image.data;
  const count = width * height;
  const lum = new Uint8ClampedArray(count);
  for (let i = 0, p = 0; i < count; i += 1, p += 4) lum[i] = (data[p] * 299 + data[p + 1] * 587 + data[p + 2] * 114) / 1000;

  if (prep.enhance === 'bw') {
    // Adaptive threshold (Bradley): ink is darker than its neighbourhood, so uneven light and shadows drop out.
    const integral = new Float64Array((width + 1) * (height + 1));
    for (let y = 0; y < height; y += 1) {
      let row = 0;
      for (let x = 0; x < width; x += 1) {
        row += lum[y * width + x];
        integral[(y + 1) * (width + 1) + x + 1] = integral[y * (width + 1) + x + 1] + row;
      }
    }
    const half = Math.max(8, Math.round(Math.max(width, height) / 48));
    for (let y = 0; y < height; y += 1) {
      const y0 = Math.max(0, y - half);
      const y1 = Math.min(height - 1, y + half);
      for (let x = 0; x < width; x += 1) {
        const x0 = Math.max(0, x - half);
        const x1 = Math.min(width - 1, x + half);
        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum =
          integral[(y1 + 1) * (width + 1) + x1 + 1] - integral[y0 * (width + 1) + x1 + 1] - integral[(y1 + 1) * (width + 1) + x0] + integral[y0 * (width + 1) + x0];
        const value = lum[y * width + x] * area < sum * 0.85 ? 0 : 255;
        const p = (y * width + x) * 4;
        data[p] = data[p + 1] = data[p + 2] = value;
      }
    }
    context.putImageData(image, 0, 0);
    return;
  }

  let lo = 0;
  let hi = 255;
  if (prep.enhance === 'contrast') {
    const histogram = new Uint32Array(256);
    for (let i = 0; i < count; i += 1) histogram[lum[i]] += 1;
    let seen = 0;
    lo = -1;
    for (let v = 0; v < 256; v += 1) {
      seen += histogram[v];
      if (lo < 0 && seen >= count * 0.02) lo = v;
      if (seen >= count * 0.98) {
        hi = v;
        break;
      }
    }
    if (hi - lo < 24) {
      lo = 0;
      hi = 255;
    }
  }
  const stretch = (value: number) => ((value - lo) * 255) / Math.max(1, hi - lo);
  for (let i = 0, p = 0; i < count; i += 1, p += 4) {
    if (prep.gray) {
      data[p] = data[p + 1] = data[p + 2] = stretch(lum[i]);
    } else {
      data[p] = stretch(data[p]);
      data[p + 1] = stretch(data[p + 1]);
      data[p + 2] = stretch(data[p + 2]);
    }
  }
  context.putImageData(image, 0, 0);
}

/** The same small straightening Tesseract applied, so boxes line up with the picture shown. */
export function straighten(canvas: HTMLCanvasElement, radians: number) {
  if (Math.abs(radians) < 0.005) return canvas;
  const out = blank(canvas.width, canvas.height);
  const context = out.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, out.width, out.height);
  context.translate(out.width / 2, out.height / 2);
  // Tesseract reports +θ for a page turned anticlockwise and straightens it clockwise (canvas +θ).
  context.rotate(radians);
  context.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
  return out;
}
