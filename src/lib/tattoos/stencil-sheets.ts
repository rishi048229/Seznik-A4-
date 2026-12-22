import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';

/**
 * Print pages for stencils at TRUE size, shared by the phone app and the website:
 *  - one sheet with the design (and copies) at its real width × height, a 5 cm check bar and a label;
 *  - big pieces split into equal tiles across several A4 sheets that overlap a little, with edge ticks and registration crosses
 *    printed on both sheets of every seam, so the artist lines the papers up on the skin.
 * The phone mirrors at the printer (print setting); the website passes `mirrored` to flip the page itself.
 */

/** Space for the design on one A4 inside the 8 mm margins, less a strip for the label. */
export const STENCIL_AREA_MM = { width: 194, height: 270 } as const;
/** Biggest single-sheet design; anything larger is tiled. */
export const SINGLE_SHEET_MAX_MM = STENCIL_AREA_MM;

export type StencilSheet = {
  /** Picture URL: data: URL (PNG or sanitized SVG) or a bundled URL on the web. */
  src: string;
  widthMm: number;
  heightMm: number;
  name: string;
  /** e.g. "Forearm". */
  placement?: string;
  /** Flip the page itself (website only; the phone flips at the printer). */
  mirrored?: boolean;
  /** Small text under the design (name, size, placement). */
  label?: boolean;
  /** A 5 cm bar to check the print size with a ruler. */
  scaleBar?: boolean;
  copies?: number;
  cutLines?: boolean;
};

const round1 = (mm: number) => Math.round(mm) / 10;

export function sizeLabel(widthMm: number, heightMm: number) {
  return `${round1(widthMm)} × ${round1(heightMm)} cm`;
}

export function fitsOneSheet(widthMm: number, heightMm: number) {
  return widthMm <= SINGLE_SHEET_MAX_MM.width && heightMm <= SINGLE_SHEET_MAX_MM.height;
}

/** How many copies of a design this size fit on one A4. */
export function copiesThatFit(widthMm: number, heightMm: number, gapMm = 6) {
  const cols = Math.max(1, Math.floor((STENCIL_AREA_MM.width + gapMm) / (widthMm + 4 + gapMm)));
  const rows = Math.max(1, Math.floor((STENCIL_AREA_MM.height + gapMm) / (heightMm + 10 + gapMm)));
  return cols * rows;
}

const SCALE_BAR = `
  <div class="scale" aria-label="5 cm check bar">
    <div class="bar"><i></i><i></i><i></i><i></i><i></i></div>
    <span>This bar is 5 cm. Check it with a ruler before you transfer.</span>
  </div>`;

const BASE_CSS = `
  @page { size: A4; margin: 8mm; }
  body { padding: 0; }
  .page { position: relative; width: 194mm; height: 280mm; overflow: hidden; break-after: page; }
  .page:last-child { break-after: auto; }
  .mirrored { transform: scaleX(-1); }
  .tag { font-size: 7.5pt; color: #000; text-align: center; margin-top: 1.5mm; }
  .scale { position: absolute; left: 0; bottom: 0; display: flex; align-items: center; gap: 3mm; font-size: 7pt; }
  .scale .bar { display: flex; width: 50mm; height: 2.5mm; border: 0.25mm solid #000; }
  .scale .bar i { flex: 1; border-right: 0.25mm solid #000; }
  .scale .bar i:nth-child(odd) { background: #000; }
  img.design { display: block; max-width: none; image-rendering: crisp-edges; }
`;

/** One A4 with the design (and copies) at true size. */
export function stencilSheetHtml(options: StencilSheet) {
  const { src, widthMm, heightMm } = options;
  const count = Math.max(1, Math.min(options.copies ?? 1, copiesThatFit(widthMm, heightMm)));
  const cell = (index: number) => `
    <div class="cell${options.cutLines ? ' cut' : ''}">
      <img class="design" src="${src}" style="width:${widthMm}mm;height:${heightMm}mm" alt="" />
      ${
        options.label
          ? `<div class="tag">${escapeHtml(options.name)} · ${sizeLabel(widthMm, heightMm)}${options.placement ? ` · ${escapeHtml(options.placement)}` : ''}${count > 1 ? ` · ${index + 1}/${count}` : ''}</div>`
          : ''
      }
    </div>`;
  const cells = Array.from({ length: count }, (_, index) => cell(index)).join('');
  return wrapPrintHtml(
    `<div class="page${options.mirrored ? ' mirrored' : ''}">
      <div class="grid">${cells}</div>
      ${options.scaleBar ? SCALE_BAR : ''}
    </div>`,
    `${BASE_CSS}
    .grid { display: flex; flex-wrap: wrap; justify-content: center; align-content: flex-start; gap: 6mm; }
    .cell { display: flex; flex-direction: column; align-items: center; padding: 2mm; break-inside: avoid; }
    .cut { border: 0.3mm dashed #000; }
    `
  );
}

export type TilePlan = {
  cols: number;
  rows: number;
  sheets: number;
  /** Size of the design part on each sheet. */
  tileWidthMm: number;
  tileHeightMm: number;
  /** Distance from one tile's start to the next. */
  stepXMm: number;
  stepYMm: number;
  overlapMm: number;
};

/** Room for a tile: the design area less 5 mm above and below for the overlap ticks. */
const TILE_AREA_MM = { width: STENCIL_AREA_MM.width - 10, height: STENCIL_AREA_MM.height - 12 } as const;

/** Splits a design into the fewest equal A4 tiles, each overlapping its neighbour by exactly `overlapMm`. */
export function tilePlan(widthMm: number, heightMm: number, overlapMm = 12): TilePlan {
  const along = (length: number, room: number) => (length <= room ? 1 : Math.ceil((length - overlapMm) / (room - overlapMm)));
  const cols = along(widthMm, TILE_AREA_MM.width);
  const rows = along(heightMm, TILE_AREA_MM.height);
  const tileWidthMm = cols > 1 ? (widthMm + (cols - 1) * overlapMm) / cols : widthMm;
  const tileHeightMm = rows > 1 ? (heightMm + (rows - 1) * overlapMm) / rows : heightMm;
  return {
    cols,
    rows,
    sheets: cols * rows,
    tileWidthMm,
    tileHeightMm,
    stepXMm: cols > 1 ? tileWidthMm - overlapMm : 0,
    stepYMm: rows > 1 ? tileHeightMm - overlapMm : 0,
    overlapMm,
  };
}

const LETTERS = 'ABCDEFGHIJKLMNOP';
const mm = (value: number) => `${value.toFixed(2)}mm`;

/**
 * Every tile on its own A4. Nothing is printed over the design except small + crosses in the overlap
 * (everything on stencil paper transfers to skin): the overlap is marked by ticks OUTSIDE the tile, and the
 * crosses sit at the same points of the whole design on both sheets of a seam, so the pieces line up.
 */
export function tiledStencilHtml(options: StencilSheet & { overlapMm?: number }) {
  const { src, widthMm, heightMm } = options;
  const plan = tilePlan(widthMm, heightMm, options.overlapMm ?? 12);
  const half = plan.overlapMm / 2;
  const seamsX = Array.from({ length: plan.cols - 1 }, (_, c) => (c + 1) * plan.stepXMm + half);
  const seamsY = Array.from({ length: plan.rows - 1 }, (_, r) => (r + 1) * plan.stepYMm + half);
  const at = (length: number) => [0.25, 0.75].map((f) => f * length);
  const crosses: { x: number; y: number }[] = [
    ...seamsX.flatMap((x) => at(heightMm).map((y) => ({ x, y }))),
    ...seamsY.flatMap((y) => at(widthMm).map((x) => ({ x, y }))),
  ];

  const pages: string[] = [];
  for (let r = 0; r < plan.rows; r += 1) {
    for (let c = 0; c < plan.cols; c += 1) {
      const x0 = c * plan.stepXMm;
      const y0 = r * plan.stepYMm;
      const name = `${LETTERS[r] ?? r + 1}${c + 1}`;
      const marks = crosses
        .filter((p) => p.x >= x0 && p.x <= x0 + plan.tileWidthMm && p.y >= y0 && p.y <= y0 + plan.tileHeightMm)
        .map((p) => `<span class="cross" style="left:${mm(p.x - x0)};top:${mm(p.y - y0)}"></span>`)
        .join('');
      // Where the overlap starts and ends on this sheet, as ticks just outside the tile.
      const xs = [...(c > 0 ? [plan.overlapMm] : []), ...(c < plan.cols - 1 ? [plan.tileWidthMm - plan.overlapMm] : [])];
      const ys = [...(r > 0 ? [plan.overlapMm] : []), ...(r < plan.rows - 1 ? [plan.tileHeightMm - plan.overlapMm] : [])];
      const ticks = [
        ...xs.flatMap((x) => [`<i class="tick v" style="left:${mm(x)};top:-4.5mm"></i>`, `<i class="tick v" style="left:${mm(x)};bottom:-4.5mm"></i>`]),
        ...ys.flatMap((y) => [`<i class="tick h" style="top:${mm(y)};left:-4.5mm"></i>`, `<i class="tick h" style="top:${mm(y)};right:-4.5mm"></i>`]),
      ].join('');
      const map = Array.from(
        { length: plan.rows },
        (_, rr) => `<div class="maprow">${Array.from({ length: plan.cols }, (_, cc) => `<i class="${rr === r && cc === c ? 'on' : ''}"></i>`).join('')}</div>`
      ).join('');
      pages.push(`
        <div class="page${options.mirrored ? ' mirrored' : ''}">
          <div class="tile" style="width:${mm(plan.tileWidthMm)};height:${mm(plan.tileHeightMm)}">
            <div class="clip"><img class="design" src="${src}" style="position:absolute;left:${mm(-x0)};top:${mm(-y0)};width:${widthMm}mm;height:${heightMm}mm" alt="" /></div>
            ${marks}${ticks}
          </div>
          <div class="foot">
            <div class="map">${map}</div>
            <div><b>Sheet ${name}</b> · ${r * plan.cols + c + 1} of ${plan.sheets} · ${escapeHtml(options.name)} · ${sizeLabel(widthMm, heightMm)}${options.placement ? ` · ${escapeHtml(options.placement)}` : ''}<br/>
            Sheets overlap by ${plan.overlapMm} mm between the edge ticks. Line up the + crosses with the next sheet, then wipe them off.</div>
          </div>
        </div>`);
    }
  }
  return wrapPrintHtml(
    pages.join(''),
    `${BASE_CSS}
    .tile { position: relative; margin: 6mm auto 0; }
    .clip { position: absolute; inset: 0; overflow: hidden; }
    .cross { position: absolute; width: 5mm; height: 5mm; margin: -2.5mm 0 0 -2.5mm; }
    .cross::before, .cross::after { content: ''; position: absolute; background: #000; }
    .cross::before { left: 2.375mm; top: 0; width: 0.25mm; height: 5mm; }
    .cross::after { top: 2.375mm; left: 0; height: 0.25mm; width: 5mm; }
    .tick { position: absolute; background: #000; }
    .tick.v { width: 0.3mm; height: 3.5mm; margin-left: -0.15mm; }
    .tick.h { height: 0.3mm; width: 3.5mm; margin-top: -0.15mm; }
    .foot { position: absolute; left: 0; right: 0; bottom: 0; display: flex; gap: 3mm; align-items: center; font-size: 7.5pt; line-height: 1.3; }
    .map { display: grid; gap: 0.6mm; }
    .maprow { display: flex; gap: 0.6mm; }
    .map i { display: block; width: 3mm; height: 4mm; border: 0.25mm solid #000; }
    .map i.on { background: #000; }
    `
  );
}

/** The right page for this size: one sheet when it fits, tiles otherwise. */
export function stencilPrintHtml(options: StencilSheet & { overlapMm?: number }) {
  return fitsOneSheet(options.widthMm, options.heightMm) ? stencilSheetHtml(options) : tiledStencilHtml(options);
}
