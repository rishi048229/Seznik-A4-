import { deflate } from 'pako';

import { clearText } from './clear-text';
import { CODECS, ESC, TSPL, concat, escImageHeader, type PaperType, type PrinterModel } from './protocol';

/** RGBA pixels, as ImageData has them. */
export type PixelSource = { width: number; height: number; data: Uint8ClampedArray | Uint8Array };

/** 1 bit per dot, rows padded to whole bytes, most significant bit first, 1 = black. */
export type Raster = { width: number; height: number; rowBytes: number; bits: Uint8Array };

export type RasterOptions = {
  /** Grey level (0–255) below which a dot prints black. Default 128. */
  threshold?: number;
  /** Floyd–Steinberg dithering for photos. The threshold then shifts how dark the result is. */
  dither?: boolean;
  /** Without dithering: print every stroke of the words in full (clear-text.ts). */
  clear?: boolean;
};

/**
 * Turns pixels into printer dots.
 * - Threshold: exactly the SDK's bmp2Gray (print model 1): transparent and pure white are paper,
 *   anything else is black when (int)(0.3 R + 0.59 G + 0.11 B) is below the threshold.
 * - Dither: the phone app's Dots.dither (Documents.kt), in 32-bit float like the Kotlin code.
 */
export function toRaster(image: PixelSource, options: RasterOptions = {}): Raster {
  const { width, height, data } = image;
  const threshold = Math.max(1, Math.min(254, Math.round(options.threshold ?? 128)));
  const rowBytes = (width + 7) >> 3;
  const bits = new Uint8Array(rowBytes * height);

  if (!options.dither) {
    if (options.clear) {
      const grey = new Uint8Array(width * height);
      for (let p = 0, i = 0; p < grey.length; p++, i += 4) {
        const a = data[i + 3] / 255;
        grey[p] = Math.min(255, (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * a + 255 * (1 - a) + 0.001);
      }
      const dots = clearText(grey, width, height, threshold);
      for (let y = 0, p = 0; y < height; y++) for (let x = 0; x < width; x++, p++) if (dots[p]) bits[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
      return { width, height, rowBytes, bits };
    }
    for (let y = 0; y < height; y++) {
      const row = y * rowBytes;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a === 0 || (a === 255 && r === 255 && g === 255 && b === 255)) continue;
        // Same order of double operations as the SDK, so borderline greys land the same way.
        const grey = Math.trunc(b * 0.11 + (g * 0.59 + r * 0.3));
        if (grey < threshold) bits[row + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
    return { width, height, rowBytes, bits };
  }

  const f = Math.fround;
  const R = f(0.299);
  const G = f(0.587);
  const B = f(0.114);
  const darker = threshold - 128;
  let current = new Float32Array(width + 2);
  let next = new Float32Array(width + 2);
  for (let y = 0; y < height; y++) {
    next.fill(0);
    const row = y * rowBytes;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = data[i + 3];
      const lum = f(f(f(R * data[i]) + f(G * data[i + 1])) + f(B * data[i + 2]));
      const alpha = f(a / 255);
      const paper = f(f(f(lum * a) / 255) + f(255 * f(1 - alpha)));
      // White paper gets no dots, however dark the photo prints.
      if (paper >= 250) continue;
      const value = f(f(paper - f(darker * Math.min(1, f(f(255 - paper) / 64)))) + current[x + 1]);
      const black = value < 128;
      const error = f(value - (black ? 0 : 255));
      if (black) bits[row + (x >> 3)] |= 0x80 >> (x & 7);
      current[x + 2] = f(current[x + 2] + f(f(error * 7) / 16));
      next[x] = f(next[x] + f(f(error * 3) / 16));
      next[x + 1] = f(next[x + 1] + f(f(error * 5) / 16));
      next[x + 2] = f(next[x + 2] + f(error / 16));
    }
    const swap = current;
    current = next;
    next = swap;
  }
  return { width, height, rowBytes, bits };
}

/**
 * The app's heat (0–15) in the steps an A4 HD takes: 0 to 3. Asked on a real A80H (firmware 2.0.1): it answers "ER" to 4
 * and above and keeps the heat it had, so every page used to print at its light standard setting. The phone app does the
 * same (heatStep in DirectProtocol.java).
 */
export const heatStep = (level: number) => (level <= 0 ? 0 : level <= 4 ? 1 : level <= 9 ? 2 : 3);

/**
 * Heat for a page, lowered where a lot of it is black: a wide black area at high heat can switch a printer off when its
 * battery is not full. Looks at the blackest 64 rows, as the phone app does (safeDensity in Documents.kt).
 */
export function safeDensity(raster: Raster, density: number): number {
  const most70 = 6;
  const most40 = 8;
  if (density <= most70) return density;
  const band = new Uint32Array(64);
  let sum = 0;
  let most = 0;
  for (let y = 0; y < raster.height; y++) {
    let black = 0;
    for (let i = y * raster.rowBytes, end = i + raster.rowBytes; i < end; i++) for (let v = raster.bits[i]; v; v &= v - 1) black++;
    sum += black - band[y % 64];
    band[y % 64] = black;
    if (sum > most) most = sum;
  }
  const share = most / (raster.width * 64);
  return share > 0.7 ? Math.min(density, most70) : share > 0.4 ? Math.min(density, most40) : density;
}

/**
 * The image payload for a model: the vendor's byte substitution (A80, labels), then zlib.
 * A80 and Y50 use a 1 KB zlib window (windowBits 10), as libPrinterNative does; their firmware
 * may not have room for a bigger one.
 */
export function compressRaster(model: PrinterModel, raster: Raster): Uint8Array {
  const codec = CODECS[model.id];
  let input = raster.bits;
  if (codec.table) {
    const table = codec.table;
    input = new Uint8Array(raster.bits.length);
    for (let i = 0; i < input.length; i++) input[i] = table[raster.bits[i]];
  }
  return deflate(input, { level: -1, windowBits: codec.windowBits, memLevel: 8, strategy: 0 });
}

export type PageJobOptions = {
  paper: PaperType;
  /** Heat 0–15, or null to keep the printer's own setting. */
  density: number | null;
  /** Paper pushed out after a copy on continuous paper, in dots. */
  feedDots: number;
  /** 1-based copy number of this page and how many copies there are. */
  copyIndex: number;
  copies: number;
  /** Pull back to the edge before this page although it is not the first: a new sheet was put in. */
  lineUp?: boolean;
  /** A blank page that looks for the edge: never pull back first. */
  search?: boolean;
};

/**
 * One copy of one page for the A80 / Y50, in the order A80Printer.printNext builds it
 * (vendor Printer_A80 / Printer_Y50).
 */
export function escPageJob(model: PrinterModel, raster: Raster, data: Uint8Array, options: PageJobOptions): Uint8Array {
  const { paper, copyIndex, copies } = options;
  const marked = paper !== 'continuous';
  const lineUp = marked && !options.search && (copyIndex === 1 || Boolean(options.lineUp));
  const parts: Uint8Array[] = [ESC.enable, ESC.setPaperType(paper)];
  if (options.density !== null && options.density >= 0) {
    parts.push(ESC.setDensity(heatStep(options.density)));
    // The A4 HD takes only 0 to 3. For the others the finer level follows; one that refuses it keeps the step.
    if (model.dotsPerMm !== 12) parts.push(ESC.setDensity(options.density));
  }
  if (model.id === 'A80') {
    parts.push(ESC.setPaperWidth(model.paperWidthMm));
    // Gap and black-mark paper: pull back to the mark before the first copy; black mark every copy. Never on tattoo paper.
    if (paper !== 'tattoo' && (lineUp || (paper === 'blackmark' && !options.search))) parts.push(ESC.backoff);
  } else if (lineUp) {
    parts.push(ESC.backoff);
  }
  parts.push(escImageHeader(raster.rowBytes, raster.height, data.length), data);
  if (marked) {
    parts.push(ESC.fixedPoint);
    if (copyIndex >= copies) parts.push(ESC.forward);
  } else if (options.feedDots > 0) {
    parts.push(ESC.feed(options.feedDots));
  }
  parts.push(ESC.disable);
  return concat(parts);
}

/** One label for a TSPL printer, as A80Printer's tsplNext (vendor Printer_TSPL) builds it. */
export function tsplLabelJob(
  model: PrinterModel,
  raster: Raster,
  data: Uint8Array,
  options: { paper: PaperType; density: number | null; speed?: number }
): Uint8Array {
  const heightMm = Math.max(1, Math.ceil(raster.height / model.dotsPerMm));
  const parts: Uint8Array[] = [
    TSPL.size(model.paperWidthMm, heightMm),
    TSPL.paper(options.paper),
    TSPL.density(options.density !== null && options.density >= 0 ? options.density : 8),
    TSPL.speed(options.speed ?? 3),
    TSPL.cls,
    TSPL.bitmapHeader(raster.rowBytes, raster.height, data.length),
    data,
    TSPL.print(1),
  ];
  if (options.paper === 'gap') parts.push(TSPL.gapOn);
  return concat(parts);
}

/** Label height in mm, for pacing: TSPL printers send no "done". */
export function labelHeightMm(model: PrinterModel, raster: Raster) {
  return Math.max(1, Math.ceil(raster.height / model.dotsPerMm));
}
