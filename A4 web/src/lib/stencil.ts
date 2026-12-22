import { makeStencilMask, maskToRgba, type InkMask, type StencilOptions } from '@/lib/tattoos/stencil-core';

/**
 * Photo → black-on-white tattoo stencil in the browser. The pixel maths is the shared stencil-core
 * (src/lib/tattoos/stencil-core.ts, also used by the phone app); this file moves pixels between it and <canvas>.
 */

export type { StencilMode, StencilOptions, InkMask } from '@/lib/tattoos/stencil-core';

/** Draws the picture at most `maxSide` px on its long side (the app uses 1800), on white paper. */
export function toCanvas(image: CanvasImageSource & { width: number; height: number }, maxSide = 1800, background: string | null = null) {
  const long = Math.max(image.width, image.height);
  const scale = long > maxSide ? maxSide / long : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d')!;
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function canvasPixels(source: HTMLCanvasElement) {
  const data = source.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, source.width, source.height);
  return { width: data.width, height: data.height, data: data.data };
}

export function maskToCanvas(mask: InkMask) {
  const out = document.createElement('canvas');
  out.width = mask.width;
  out.height = mask.height;
  const context = out.getContext('2d')!;
  const image = context.createImageData(mask.width, mask.height);
  image.data.set(maskToRgba(mask));
  context.putImageData(image, 0, 0);
  return out;
}

export function makeStencil(source: HTMLCanvasElement, options: StencilOptions): HTMLCanvasElement {
  return maskToCanvas(makeStencilMask(canvasPixels(source), options));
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
