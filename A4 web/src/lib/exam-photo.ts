import { clampExamCrop, cleanSignature, fitJpeg, zoomLimits, type ExamKind, type ExamSpec, type FitResult } from '@/lib/exam-photo';
import { coverFactors, cropBox, type Crop } from '@/lib/printables/id-photos';

/**
 * The browser's side of the exam photo tool: opening the photo, drawing the chosen part at the exact pixels and
 * encoding it (canvas). The sizes and the KB search are in src/lib/exam-photo.ts. Nothing is uploaded.
 */

/** `url` is a blob address: call `closeExamImage` when the photo is no longer shown. */
export type ExamImage = { url: string; width: number; height: number };

const WORK_SIDE = 3000;

const toBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

/** The photo upright (the camera's turn note applied), on white, at working size. `turn` is a quarter clockwise. */
export async function openExamImage(source: Blob | string, turn = false): Promise<ExamImage> {
  const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This browser cannot open that picture. Save it as a JPG or PNG and try again.');
  }
  const scale = Math.min(1, WORK_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = turn ? h : w;
  canvas.height = turn ? w : h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('There is not enough memory for this picture. Try a smaller one.');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  if (turn) {
    ctx.translate(h, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const out = await toBlob(canvas, 0.95);
  const size = { width: canvas.width, height: canvas.height };
  canvas.width = canvas.height = 0;
  if (!out) throw new Error('This picture could not be opened. Try another one.');
  return { url: URL.createObjectURL(out), ...size };
}

export const closeExamImage = (image: ExamImage | null) => {
  if (image) URL.revokeObjectURL(image.url);
};

/** Draws the chosen part at the form's pixels, then finds the JPEG that fits its KB range. */
export async function makeExamJpeg(image: ExamImage, crop: Crop, kind: ExamKind, spec: ExamSpec, clean: boolean): Promise<{ result: FitResult; /** Clean-up was asked for but no ink was seen. */ noInk: boolean }> {
  const bitmap = await createImageBitmap(await (await fetch(image.url)).blob());
  const canvas = document.createElement('canvas');
  canvas.width = spec.w;
  canvas.height = spec.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('There is not enough memory for this picture. Try a smaller one.');
  const aspect = bitmap.width / bitmap.height;
  const { cw, ch } = coverFactors(aspect, spec.w / spec.h);
  const box = cropBox(clampExamCrop(crop, cw, ch, zoomLimits(kind, aspect, spec.w / spec.h)), cw, ch);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, spec.w, spec.h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, box.left * spec.w, box.top * spec.h, box.width * spec.w, box.height * spec.h);
  bitmap.close();
  let noInk = false;
  if (clean) {
    const pixels = ctx.getImageData(0, 0, spec.w, spec.h);
    noInk = !cleanSignature(pixels.data, spec.w, spec.h, box);
    if (!noInk) ctx.putImageData(pixels, 0, 0);
  }
  const result = await fitJpeg(spec, async (quality) => {
    const blob = await toBlob(canvas, quality / 100);
    if (!blob || blob.type !== 'image/jpeg') throw new Error('This browser could not save a JPEG. Try Chrome or Edge.');
    return new Uint8Array(await blob.arrayBuffer());
  });
  canvas.width = canvas.height = 0;
  return { result, noInk };
}
