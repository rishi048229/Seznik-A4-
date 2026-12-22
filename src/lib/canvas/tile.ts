import { addElement, findEl, patchElement } from './ops';
import { uid, type Doc, type El } from './types';

export type TileResult = { doc: Doc; placed: number; fits: number };

/** How many copies of a w × h box fit on the page in a grid with this gap and margin. */
export function tileCapacity(pageW: number, pageH: number, w: number, h: number, gap: number, margin: number) {
  const cols = Math.max(0, Math.floor((pageW - 2 * margin + gap) / (w + gap)));
  const rows = Math.max(0, Math.floor((pageH - 2 * margin + gap) / (h + gap)));
  return { cols, rows, count: cols * rows };
}

/**
 * Lays the element and copies of it out in a grid on its page, top-left first (stickers, labels):
 * `count` in all (0 = as many as fit). The grid is centred on the page. Rotation is taken from the
 * element's turned bounding box, so turned copies do not overlap.
 */
export function tileElement(doc: Doc, pageIndex: number, id: string, count: number, gap = 4, margin = 6): TileResult {
  const el = findEl(doc, pageIndex, id);
  if (!el) return { doc, placed: 0, fits: 0 };
  const a = (el.rot * Math.PI) / 180;
  const bw = el.w * Math.abs(Math.cos(a)) + el.h * Math.abs(Math.sin(a));
  const bh = el.w * Math.abs(Math.sin(a)) + el.h * Math.abs(Math.cos(a));
  const cap = tileCapacity(doc.w, doc.h, bw, bh, gap, margin);
  const fits = cap.count;
  if (fits === 0) return { doc, placed: 0, fits };
  const total = Math.max(1, Math.min(count > 0 ? count : fits, fits));
  const cols = Math.min(cap.cols, total);
  const rows = Math.ceil(total / cols);
  const gridW = cols * bw + (cols - 1) * gap;
  const gridH = rows * bh + (rows - 1) * gap;
  const x0 = (doc.w - gridW) / 2;
  const y0 = Math.max(margin, (doc.h - gridH) / 2);
  let next = doc;
  for (let i = 0; i < total; i += 1) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const cx = x0 + c * (bw + gap) + bw / 2;
    const cy = y0 + r * (bh + gap) + bh / 2;
    const pos = { x: cx - el.w / 2, y: cy - el.h / 2 };
    if (i === 0) next = patchElement(next, pageIndex, id, pos);
    else next = addElement(next, pageIndex, { ...el, ...pos, id: uid(), locked: false } as El);
  }
  return { doc: next, placed: total, fits };
}
