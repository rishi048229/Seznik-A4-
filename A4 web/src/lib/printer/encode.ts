import { deflate } from 'pako';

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
  /** Without dithering: keep grey and gold words on white paper (keepFaintText). */
  faint?: boolean;
};

const FAINT_BLOCK = 16;

/**
 * Grey and gold words on white paper are lighter than the threshold and would vanish: this says which dots to print
 * anyway. A tinted area is left alone, or the words on it would drown, so only marks with mostly white paper around them
 * count. The soft grey edge of a black letter is not a faint word: blackened too, every letter came out fat and smudged,
 * so nothing is added beside a dot that prints anyway. The phone app does the same (keepFaintText in Documents.kt).
 */
function openAreas({ width, height, data }: PixelSource) {
  const cols = Math.ceil(width / FAINT_BLOCK);
  const rows = Math.ceil(height / FAINT_BLOCK);
  const sums = new Float64Array(cols * rows);
  for (let y = 0; y < height; y++) {
    const at = ((y / FAINT_BLOCK) | 0) * cols;
    for (let x = 0, i = y * width * 4; x < width; x++, i += 4) {
      const a = data[i + 3] / 255;
      sums[at + ((x / FAINT_BLOCK) | 0)] += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * a + 255 * (1 - a);
    }
  }
  const open = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let count = 0;
      for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
        for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
          sum += sums[rr * cols + cc];
          count += Math.min(FAINT_BLOCK, width - cc * FAINT_BLOCK) * Math.min(FAINT_BLOCK, height - rr * FAINT_BLOCK);
        }
      }
      open[r * cols + c] = sum / count > 222 ? 1 : 0;
    }
  }
  return { open, cols };
}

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
    const areas = options.faint ? openAreas(image) : null;
    const limit = Math.min(threshold + 72, 215);
    const reach = width > 2000 ? 3 : 2;
    const besideBlack = (x: number, y: number) => {
      for (let yy = Math.max(0, y - reach); yy <= Math.min(height - 1, y + reach); yy++) {
        for (let xx = Math.max(0, x - reach); xx <= Math.min(width - 1, x + reach); xx++) {
          const i = (yy * width + xx) * 4;
          if (data[i + 3] > 127 && data[i + 2] * 0.11 + data[i + 1] * 0.59 + data[i] * 0.3 < threshold) return true;
        }
      }
      return false;
    };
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
        if (grey < threshold || (areas && a > 127 && grey < limit && areas.open[((y / FAINT_BLOCK) | 0) * areas.cols + ((x / FAINT_BLOCK) | 0)] && !besideBlack(x, y))) bits[row + (x >> 3)] |= 0x80 >> (x & 7);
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
 * Heat for a page, lowered where a lot of it is black: a wide black area at high heat can switch a printer off when its
 * battery is not full. Looks at the blackest 64 rows, as the phone app does (safeDensity in Documents.kt).
 */
export function safeDensity(raster: Raster, density: number): number {
  if (density <= 6) return density;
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
  return share > 0.7 ? Math.min(density, 6) : share > 0.4 ? Math.min(density, 8) : density;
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
  /** SDK density 0–15, or null to keep the printer's own setting. */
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
  if (options.density !== null && options.density >= 0) parts.push(ESC.setDensity(options.density));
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
