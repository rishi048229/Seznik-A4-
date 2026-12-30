import type JSZip from 'jszip';

import { metafilePicture } from './metafile';

/**
 * Reading zipped office files (PowerPoint, OpenDocument, EPUB) with JSZip (MIT/GPLv3 dual, MIT used), loaded
 * only when a converter runs. Pure JavaScript: runs in Hermes and in browsers.
 */

export type ZipFiles = {
  zip: JSZip;
  text(path: string): Promise<string | null>;
  base64(path: string): Promise<string | null>;
  bytes(path: string): Promise<Uint8Array | null>;
  has(path: string): boolean;
};

/** `what` names the file in errors ("This e-book"); `oldFormat` is the pre-2007 extension worth mentioning, if any. */
export async function openZip(bytes: Uint8Array, what = 'This file', oldFormat?: string): Promise<ZipFiles> {
  const mod = await import('jszip');
  const Zip = ((mod as unknown as { default?: typeof JSZip }).default ?? mod) as unknown as typeof JSZip;
  let zip: JSZip;
  try {
    zip = await Zip.loadAsync(bytes);
  } catch {
    const old = oldFormat ? ` If it is an old ${oldFormat} file, open it and save it again in the new format.` : '';
    throw new Error(`${what} could not be opened. It may be damaged, or a different kind of file with the wrong name.${old}`);
  }
  const find = (path: string) => zip.file(path) ?? zip.file(decodeURIComponent(path)) ?? null;
  return {
    zip,
    has: (path) => !!find(path),
    async text(path) {
      const f = find(path);
      return f ? f.async('string') : null;
    },
    async base64(path) {
      const f = find(path);
      return f ? f.async('base64') : null;
    },
    async bytes(path) {
      const f = find(path);
      return f ? f.async('uint8array') : null;
    },
  };
}

/** "ppt/slides" + "../media/image1.png" → "ppt/media/image1.png" */
export function resolvePath(baseDir: string, target: string) {
  if (target.startsWith('/')) return target.slice(1);
  const parts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const piece of target.split('/')) {
    if (piece === '..') parts.pop();
    else if (piece !== '.' && piece !== '') parts.push(piece);
  }
  return parts.join('/');
}

export const dirOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1).replace(/\/$/, '');

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

/** MIME type for an image path a browser can show, or null (EMF, WMF, TIFF…). */
export function imageMime(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return MIME[ext] ?? null;
}

/** An image inside the zip as a data: URI, or null when missing or not a web format. */
export async function imageDataUri(files: ZipFiles, path: string): Promise<string | null> {
  const mime = imageMime(path);
  if (/\.(emf|wmf)$/i.test(path)) {
    const bytes = await files.bytes(path);
    return bytes ? metafilePicture(bytes) : null;
  }
  if (!mime) return null;
  const b64 = await files.base64(path);
  return b64 ? `data:${mime};base64,${b64}` : null;
}
