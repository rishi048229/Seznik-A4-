import { CLEAN_MAX_PX, composePage, type CleanPage } from '@/lib/handwriting/clean-page';
import type { HandEdit } from '@/lib/handwriting/edit';
import { canvasPixels, loadImage, toCanvas } from '~/lib/stencil';

/** "Remove handwriting" in the browser: pixels to and from the shared clean-page maths, and the brushes. */

let worker: Worker | null = null;
let last = 0;
const asked = new Map<number, { done: (clean: CleanPage) => void; failed: (error: Error) => void }>();

function helper(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./clean-worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<{ id: number; clean: CleanPage | null }>) => {
    const ask = asked.get(data.id);
    asked.delete(data.id);
    if (data.clean) ask?.done(data.clean);
    else ask?.failed(new Error('This page could not be read. Try another photo.'));
  };
  worker.onerror = () => {
    for (const ask of asked.values()) ask.failed(new Error('This browser could not clean the page. Try Chrome or Edge.'));
    asked.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

/** Cleaning can only be asked for one page after another: the worker takes them in turn. */
function clean(data: Uint8ClampedArray<ArrayBuffer>, width: number, height: number): Promise<CleanPage> {
  last += 1;
  const id = last;
  return new Promise((done, failed) => {
    asked.set(id, { done, failed });
    helper().postMessage({ id, data, width, height }, [data.buffer]);
  });
}

export type Worksheet = { width: number; height: number; clean: CleanPage; /** The page in even light with the handwriting still on it. */ before: HTMLCanvasElement };

export async function openWorksheet(src: string): Promise<Worksheet> {
  const pixels = canvasPixels(toCanvas(await loadImage(src), CLEAN_MAX_PX, '#fff'));
  const done = await clean(pixels.data as Uint8ClampedArray<ArrayBuffer>, pixels.width, pixels.height);
  const before = document.createElement('canvas');
  before.width = done.width;
  before.height = done.height;
  put(before, done.page);
  return { width: done.width, height: done.height, clean: done, before };
}

function put(canvas: HTMLCanvasElement, data: Uint8ClampedArray) {
  canvas.getContext('2d')!.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, canvas.width, canvas.height), 0, 0);
}

/** The page without its handwriting, before any brush. */
export function rubbedOut(sheet: Worksheet, edit: Pick<HandEdit, 'strength' | 'off'>): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  put(canvas, composePage(sheet.clean, edit.strength, edit.off));
  return canvas;
}

/** Draws the cleaned page and the brush strokes, in page dots. */
export function paint(canvas: HTMLCanvasElement, sheet: Worksheet, base: HTMLCanvasElement, strokes: HandEdit['strokes']) {
  if (canvas.width !== sheet.width || canvas.height !== sheet.height) {
    canvas.width = sheet.width;
    canvas.height = sheet.height;
  }
  const context = canvas.getContext('2d')!;
  context.drawImage(base, 0, 0);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const stroke of strokes) {
    context.strokeStyle = stroke.kind === 'rub' ? '#fff' : context.createPattern(sheet.before, 'no-repeat')!;
    context.lineWidth = stroke.width;
    context.beginPath();
    context.moveTo(stroke.points[0], stroke.points[1]);
    // A tap is a very short line.
    if (stroke.points.length === 2) context.lineTo(stroke.points[0] + 0.1, stroke.points[1]);
    for (let i = 2; i < stroke.points.length; i += 2) context.lineTo(stroke.points[i], stroke.points[i + 1]);
    context.stroke();
  }
}

/** The finished page as a picture to print. */
export function finished(sheet: Worksheet, edit: HandEdit): string {
  const canvas = document.createElement('canvas');
  paint(canvas, sheet, rubbedOut(sheet, edit), edit.strokes);
  return canvas.toDataURL('image/jpeg', 0.92);
}
