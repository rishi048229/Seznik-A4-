import { analyzeLayout } from './layout';
import type { BBox, OcrLine, OcrPage } from './types';

/*
 * Engine output → OcrPage. The input types are structural copies of each engine's shape,
 * so this file never imports the native module or tesseract.js.
 */

/** ML Kit result as returned by the app's `vision.recognizeText` (boxes are [x, y, w, h]). */
export type MlKitBox = readonly [number, number, number, number] | readonly number[];
export type MlKitResultLike = {
  width: number;
  height: number;
  blocks: readonly {
    text: string;
    box: MlKitBox;
    lines: readonly {
      text: string;
      box: MlKitBox;
      confidence?: number;
      words: readonly { text: string; box: MlKitBox }[];
    }[];
  }[];
};

const fromBox = (box: MlKitBox): BBox => ({ x: box[0] ?? 0, y: box[1] ?? 0, w: box[2] ?? 0, h: box[3] ?? 0 });

export function linesFromMlKit(result: MlKitResultLike): OcrLine[] {
  const lines: OcrLine[] = [];
  result.blocks.forEach((block, group) => {
    for (const line of block.lines) {
      // Older ML Kit builds report 0 when they have no score: treat that as unknown (fairly sure).
      const confidence = line.confidence && line.confidence > 0 ? Math.min(1, line.confidence) : 0.9;
      lines.push({
        text: line.text,
        bbox: fromBox(line.box),
        confidence,
        group,
        words: line.words.map((word) => ({ text: word.text, bbox: fromBox(word.box), confidence })),
      });
    }
  });
  return lines;
}

export function fromMlKit(result: MlKitResultLike, pageIndex = 0): OcrPage {
  return analyzeLayout(linesFromMlKit(result), result.width, result.height, { engine: 'mlkit', pageIndex });
}

/** Tesseract.js `recognize(…, {}, { blocks: true })` data (bboxes are x0,y0,x1,y1; confidence 0–100). */
type TessBox = { x0: number; y0: number; x1: number; y1: number };
export type TesseractPageLike = {
  blocks:
    | readonly {
        paragraphs: readonly {
          lines: readonly {
            text: string;
            confidence: number;
            bbox: TessBox;
            rowAttributes?: { rowHeight?: number; ascenders?: number; descenders?: number };
            words: readonly { text: string; confidence: number; bbox: TessBox }[];
          }[];
        }[];
      }[]
    | null;
};

const fromTess = (box: TessBox): BBox => ({ x: box.x0, y: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0 });

export function linesFromTesseract(page: TesseractPageLike): OcrLine[] {
  const lines: OcrLine[] = [];
  let group = 0;
  for (const block of page.blocks ?? []) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        const words = line.words
          .filter((word) => word.text.trim() !== '')
          .map((word) => ({ text: word.text, bbox: fromTess(word.bbox), confidence: clamp(word.confidence / 100) }));
        const text = line.text.replace(/\s+$/, '');
        // Tesseract turns specks and lines into junk words like "|" or "—" with very low confidence.
        if (!text.trim() || (line.confidence < 25 && text.replace(/[\W_]/g, '').length < 2)) continue;
        const bbox = fromTess(line.bbox);
        // Row height (ascender to descender) is the same for every line set in one size; the box is not.
        const row = line.rowAttributes?.rowHeight;
        const size = row && row > 0 && row < bbox.h * 2.5 ? row : bbox.h;
        lines.push({ text, bbox, confidence: clamp(line.confidence / 100), words, group, size });
      }
      group += 1;
    }
  }
  return lines;
}

export function fromTesseract(page: TesseractPageLike, size: { width: number; height: number }, pageIndex = 0): OcrPage {
  return analyzeLayout(linesFromTesseract(page), size.width, size.height, { engine: 'tesseract', pageIndex });
}

function clamp(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}
