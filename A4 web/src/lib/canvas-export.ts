import switzerBold from '@/assets/fonts/Switzer-Bold.ttf?url';
import switzerRegular from '@/assets/fonts/Switzer-Regular.ttf?url';
import { DEFAULT_EXPORT, designHtml, fontsUsed, imageUris, type ExportAssets, type ExportOptions } from '@/lib/canvas/html';
import type { Doc } from '@/lib/canvas/types';

/** Switzer ships with the site; the other fonts are the computer's own, named in the design's CSS. */
const SWITZER = [
  { weight: 400, url: switzerRegular },
  { weight: 700, url: switzerBold },
];

function blobToDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function urlToDataUri(url: string) {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not read ${url}`);
  return blobToDataUri(await response.blob());
}

const fontData = new Map<string, Promise<string>>();

/** Everything the print HTML needs that the page itself holds: photos and the Switzer font as data. */
export async function collectAssets(doc: Doc): Promise<ExportAssets> {
  const images: Record<string, string> = {};
  await Promise.all(
    imageUris(doc).map(async (uri) => {
      try {
        images[uri] = await urlToDataUri(uri);
      } catch {
        // A picture that can no longer be read is left out rather than stopping the print.
      }
    })
  );
  let fontCss = '';
  const { keys, bold } = fontsUsed(doc);
  if (keys.has('switzer')) {
    for (const face of SWITZER) {
      if (face.weight === 700 && !bold.has('switzer')) continue;
      try {
        let data = fontData.get(face.url);
        if (!data) {
          data = urlToDataUri(face.url);
          fontData.set(face.url, data);
        }
        fontCss += `@font-face{font-family:'Switzer';font-weight:${face.weight};src:url(${await data}) format('truetype');}`;
      } catch {
        // Falls back to the system sans.
      }
    }
  }
  return { images, fontCss };
}

export async function designToHtml(doc: Doc, options: ExportOptions = DEFAULT_EXPORT) {
  return designHtml(doc, await collectAssets(doc), options);
}

/** A picked photo, shrunk so a design with several photos still fits in the browser's storage. */
export async function readPhoto(file: File, maxSide = 1800): Promise<{ uri: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot read pictures');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  // Keep transparency for PNG/WebP/GIF; photos go to JPEG, which is far smaller.
  const keepsAlpha = /png|webp|gif|svg/.test(file.type);
  return { uri: canvas.toDataURL(keepsAlpha ? 'image/png' : 'image/jpeg', 0.88), width, height };
}

export const isImageFile = (file: File) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
