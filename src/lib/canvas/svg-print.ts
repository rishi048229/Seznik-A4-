/**
 * "Print an SVG": a new A4 design with one imported SVG placed at a chosen size, or tiled as
 * stickers. Shared by the phone and the website.
 */
import { makeSvg } from './factory';
import { addElement } from './ops';
import { newDoc, presetById } from './pages';
import { svgAspect, type ImportedSvg } from './svg';
import { tileElement } from './tile';
import type { Doc } from './types';

export type SvgPrintSize =
  /** The width and height written in the file (falls back to 80 mm wide). */
  | { kind: 'file' }
  /** This many mm wide (height follows the drawing). */
  | { kind: 'width'; mm: number }
  /** As big as fits inside the page's margins. */
  | { kind: 'fit' }
  /** Copies `mm` wide, as many as fit on the page. */
  | { kind: 'tile'; mm: number };

/** Space kept clear at the page edge, where the printer cannot reach. */
const MARGIN = 8;

export const SVG_PRINT_WIDTHS = [25, 50, 75, 100, 150] as const;

export function svgPrintDoc(imported: Pick<ImportedSvg, 'markup' | 'vb' | 'naturalMm'>, size: SvgPrintSize, name = 'SVG print', presetId = 'a4'): Doc {
  const preset = presetById(presetId) ?? { id: 'a4', w: 210, h: 297 };
  const doc = newDoc(preset, name);
  const maxW = doc.w - MARGIN * 2;
  const maxH = doc.h - MARGIN * 2;
  const aspect = svgAspect({ vb: imported.vb, crop: { l: 0, t: 0, r: 0, b: 0 } });
  let w: number;
  if (size.kind === 'file') w = imported.naturalMm?.w ?? 80;
  else if (size.kind === 'fit') w = Math.min(maxW, maxH * aspect);
  else w = size.mm;
  // Never bigger than the page.
  w = Math.max(3, Math.min(w, maxW, maxH * aspect));
  const h = w / aspect;
  const el = makeSvg({ imported, name, w, h, x: (doc.w - w) / 2, y: (doc.h - h) / 2 });
  const placed = addElement(doc, 0, el);
  if (size.kind !== 'tile') return placed;
  return tileElement(placed, 0, el.id, 0, 4, MARGIN).doc;
}

/** A label for the size picker: "48 × 30 mm". */
export function sizeLabel(w: number, h: number) {
  const r = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
  return `${r(w)} × ${r(h)} mm`;
}
