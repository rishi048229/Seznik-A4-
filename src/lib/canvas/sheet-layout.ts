/**
 * Where a design goes on the A4 sheet. A page the size of the sheet fills it; smaller pages are
 * centred or repeated (business cards: 10 up); bigger ones are scaled to fit. Landscape designs
 * are turned a quarter on the sheet when that lets them print larger.
 *
 * - center: one copy, never larger than real size; a full-size page shrinks to fit inside the margins.
 * - actual: one copy at exactly real size, centred (landscape is turned); whatever falls past the sheet is cut.
 * - repeat: as many copies as fit at real size (labels, cards).
 * - copies: the sheet is split into `copies` equal parts (2 = halves, 4 = quarters), one copy each.
 * - fit: one copy, as big as the sheet allows.
 */
export type SheetMode = 'center' | 'repeat' | 'fit' | 'actual' | 'copies';

export type Cell = {
  /** Where the cell's top-left falls on the sheet, mm. */
  x: number;
  y: number;
  /** Size of the cell on the sheet (after turning and scaling), mm. */
  w: number;
  h: number;
  scale: number;
  turned: boolean;
};

export type SheetLayout = { cells: Cell[]; scale: number; turned: boolean; cols: number; rows: number };

export type LayoutOptions = {
  box: { width: number; height: number };
  mode: SheetMode;
  /** mm between repeats; leaves room to cut. */
  gap?: number;
  /** Allow a quarter turn when it helps. */
  turn?: boolean;
  /** For 'copies': how many per sheet (2 or 4). */
  copies?: number;
};

const SCALE_UP_CAP = 6;

function orientations(pw: number, ph: number, turn: boolean) {
  return turn ? [{ w: pw, h: ph, turned: false }, { w: ph, h: pw, turned: true }] : [{ w: pw, h: ph, turned: false }];
}

export function layoutOnSheet(pw: number, ph: number, options: LayoutOptions): SheetLayout {
  const { box, mode, gap = 4, turn = true } = options;
  const ors = orientations(pw, ph, turn);

  if (mode === 'actual') {
    // A landscape page is wider than the sheet: turn it a quarter when less of it is cut that way.
    const cut = (o: (typeof ors)[number]) => Math.max(0, o.w - box.width) + Math.max(0, o.h - box.height);
    const o = ors.reduce((a, b) => (cut(b) < cut(a) - 0.01 ? b : a));
    return { cells: [{ x: (box.width - o.w) / 2, y: (box.height - o.h) / 2, w: o.w, h: o.h, scale: 1, turned: o.turned }], scale: 1, turned: o.turned, cols: 1, rows: 1 };
  }

  if (mode === 'copies') {
    const n = options.copies && options.copies >= 4 ? 4 : 2;
    const cols = n === 4 ? 2 : 1;
    const rows = 2;
    const slotW = (box.width - gap * (cols - 1)) / cols;
    const slotH = (box.height - gap * (rows - 1)) / rows;
    let best: { o: (typeof ors)[number]; scale: number } | null = null;
    for (const o of ors) {
      const scale = Math.min(1, slotW / o.w, slotH / o.h);
      if (!best || scale > best.scale + 1e-6) best = { o, scale };
    }
    const { o, scale } = best as { o: (typeof ors)[number]; scale: number };
    const cw = o.w * scale;
    const ch = o.h * scale;
    const cells: Cell[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        cells.push({ x: c * (slotW + gap) + (slotW - cw) / 2, y: r * (slotH + gap) + (slotH - ch) / 2, w: cw, h: ch, scale, turned: o.turned });
      }
    }
    return { cells, scale, turned: o.turned, cols, rows };
  }

  if (mode === 'repeat') {
    let best: SheetLayout | null = null;
    for (const o of ors) {
      const scale = Math.min(1, box.width / o.w, box.height / o.h);
      const cw = o.w * scale;
      const ch = o.h * scale;
      const cols = Math.max(1, Math.floor((box.width + gap) / (cw + gap)));
      const rows = Math.max(1, Math.floor((box.height + gap) / (ch + gap)));
      const totalW = cols * cw + (cols - 1) * gap;
      const totalH = rows * ch + (rows - 1) * gap;
      const x0 = (box.width - totalW) / 2;
      const y0 = (box.height - totalH) / 2;
      const cells: Cell[] = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          cells.push({ x: x0 + c * (cw + gap), y: y0 + r * (ch + gap), w: cw, h: ch, scale, turned: o.turned });
        }
      }
      const layout = { cells, scale, turned: o.turned, cols, rows };
      if (!best || cells.length > best.cells.length || (cells.length === best.cells.length && scale > best.scale)) best = layout;
    }
    return best as SheetLayout;
  }

  let best: { o: (typeof ors)[number]; scale: number } | null = null;
  for (const o of ors) {
    const fit = Math.min(box.width / o.w, box.height / o.h);
    const scale = mode === 'fit' ? Math.min(fit, SCALE_UP_CAP) : Math.min(1, fit);
    if (!best || scale > best.scale + 1e-6) best = { o, scale };
  }
  const { o, scale } = best as { o: (typeof ors)[number]; scale: number };
  const cw = o.w * scale;
  const ch = o.h * scale;
  return {
    cells: [{ x: (box.width - cw) / 2, y: (box.height - ch) / 2, w: cw, h: ch, scale, turned: o.turned }],
    scale,
    turned: o.turned,
    cols: 1,
    rows: 1,
  };
}

/** CSS transform that puts a pw × ph page (origin top-left) into the cell. */
export function cellTransform(cell: Cell, pw: number, ph: number) {
  void pw;
  void ph;
  if (!cell.turned) return `translate(${cell.x.toFixed(3)}mm,${cell.y.toFixed(3)}mm) scale(${cell.scale.toFixed(5)})`;
  // A quarter turn clockwise maps the page's left edge onto the cell's top edge.
  return `translate(${(cell.x + cell.w).toFixed(3)}mm,${cell.y.toFixed(3)}mm) rotate(90deg) scale(${cell.scale.toFixed(5)})`;
}
