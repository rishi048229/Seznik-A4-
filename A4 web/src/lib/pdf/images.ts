import type { Recode } from '@/lib/convert/pdf-compress';
import type { PdfImage } from '@/lib/convert/pdf-tools';

/**
 * A picked image file → bytes pdf-lib can embed (JPEG or PNG), in the browser.
 * JPEG and PNG go in unchanged unless a phone photo is stored sideways (EXIF orientation) or huge; every other
 * format the browser can open (WebP, GIF, BMP, AVIF, and HEIC in Safari) is redrawn as JPEG, or PNG when it has
 * transparency. Formats the browser cannot open give a clear error.
 */

const MAX_SIDE = 4000;

export type PreparedImage = PdfImage & { name: string; url: string };

/** Where a JPEG keeps its EXIF orientation (byte offset of the value), or null. */
function orientationSpot(bytes: Uint8Array): { at: number; little: boolean; value: number } | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 262144));
  try {
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset);
      const size = view.getUint16(offset + 2);
      if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
        const tiff = offset + 10;
        const little = view.getUint16(tiff) === 0x4949;
        const ifd = tiff + view.getUint32(tiff + 4, little);
        const entries = view.getUint16(ifd, little);
        for (let i = 0; i < entries; i += 1) {
          const entry = ifd + 2 + i * 12;
          if (view.getUint16(entry, little) === 0x0112) return { at: entry + 8, little, value: view.getUint16(entry + 8, little) };
        }
        return null;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      offset += 2 + size;
    }
  } catch {
    // A damaged EXIF block: the photo is used as it is stored.
  }
  return null;
}

/** EXIF orientation of a JPEG (1 = upright). */
export const jpegOrientation = (bytes: Uint8Array) => orientationSpot(bytes)?.value || 1;

/** The JPEG with its turn note taken out: a PDF shows the stored pixels and ignores that note. */
function asStored(bytes: Uint8Array): Uint8Array {
  const spot = orientationSpot(bytes);
  if (!spot || spot.value <= 1) return bytes;
  const out = bytes.slice();
  new DataView(out.buffer).setUint16(spot.at, 1, spot.little);
  return out;
}

function pngSize(bytes: Uint8Array) {
  if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // Applies EXIF orientation.
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function hasAlpha(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const step = Math.max(1, Math.floor((w * h) / 40000));
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < data.length; i += 4 * step) if (data[i] < 250) return true;
  return false;
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const png = pngSize(bytes);
  const url = URL.createObjectURL(file);
  let bitmap: ImageBitmap | HTMLImageElement;
  try {
    bitmap = await decode(file);
  } catch {
    URL.revokeObjectURL(url);
    const heic = /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);
    throw new Error(
      heic
        ? `${file.name}: this browser cannot open HEIC photos. On iPhone, set Camera → Formats → Most Compatible, or open the photo and share it as JPEG.`
        : `${file.name} is not a picture this browser can open.`
    );
  }
  const width = 'naturalWidth' in bitmap ? bitmap.naturalWidth : bitmap.width;
  const height = 'naturalHeight' in bitmap ? bitmap.naturalHeight : bitmap.height;
  const big = Math.max(width, height) > MAX_SIDE;
  if (isJpeg && jpegOrientation(bytes) === 1 && !big) return { bytes, format: 'jpg', width, height, name: file.name, url };
  if (png && !big) return { bytes, format: 'png', width: png.width, height: png.height, name: file.name, url };

  const scale = big ? MAX_SIDE / Math.max(width, height) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if ('close' in bitmap) bitmap.close();
  const alpha = !isJpeg && hasAlpha(ctx, canvas.width, canvas.height);
  if (!alpha) {
    // A few see-through dots would turn black in a JPEG.
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const type = alpha ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  if (!blob) throw new Error(`Could not read ${file.name}.`);
  const out = { bytes: new Uint8Array(await blob.arrayBuffer()), format: alpha ? ('png' as const) : ('jpg' as const), width: canvas.width, height: canvas.height, name: file.name, url };
  canvas.width = canvas.height = 0;
  return out;
}

/** Compress PDF's picture re-encoder (src/lib/convert/pdf-compress.ts): scaled to `maxSide`, saved as JPEG. */
export const recodeImage: Recode = async (input, target) => {
  const bitmap = await createImageBitmap(new Blob([(input.type === 'image/jpeg' ? asStored(input.bytes) : input.bytes) as BlobPart], { type: input.type }));
  const scale = Math.min(1, target.maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  if (target.gray) ctx.filter = 'grayscale(1)';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', target.quality));
  const out = blob ? { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height, gray: false } : null;
  canvas.width = canvas.height = 0;
  return out;
};

/**
 * A picture no larger than it will print: scaled so its longest side is at most `maxSide` pixels (300 dpi for
 * the box it goes in), saved as JPEG (PNG kept for transparency). Smaller pictures are returned unchanged.
 */
export async function fitImage<T extends PdfImage>(img: T, maxSide: number, quality = 0.88): Promise<T> {
  if (Math.max(img.width, img.height) <= maxSide * 1.15) return img;
  const bitmap = await createImageBitmap(new Blob([img.bytes as BlobPart]));
  const scale = maxSide / Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const png = img.format === 'png';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, png ? 'image/png' : 'image/jpeg', quality));
  const out = blob ? { ...img, bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height } : img;
  canvas.width = canvas.height = 0;
  return out.bytes.length < img.bytes.length ? out : img;
}
