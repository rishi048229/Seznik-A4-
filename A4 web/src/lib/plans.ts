import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { mm } from '@/lib/printables/image-data';
import { posterHtml, posterImageSvg, posterLayout } from '~/pages/personal/posterHtml';

/**
 * Site plans on the web: the phone's native Plans.kt (modules/thermal-printer) in HTML.
 * "tile" is true size across taped A4 sheets (reuses the poster tiling, which already ports Plans.kt);
 * "fit" shrinks the whole drawing onto one A4 with a title block, the new scale, a scale bar and north arrow.
 */

const SHEET_W = 208;
const SHEET_H = 296;
const FIT_TITLE = 36;

export type PlanInput = {
  dataUri: string;
  width: number;
  height: number;
  /** Real width of the drawing in mm, in its own (unturned) orientation. */
  sourceWidthMm: number;
  rotate: boolean;
  overlapMm: number;
  /** 100 for a 1:100 drawing; 0 when unknown. */
  scale: number;
  title: string;
  north: boolean;
};

export function planLayout(input: PlanInput) {
  const tiles = posterLayout(input);
  const areaH = SHEET_H - FIT_TITLE - 4;
  const fitRatio = Math.min(SHEET_W / tiles.planW, areaH / tiles.planH);
  return { ...tiles, fitRatio };
}

export function planTilesHtml(input: PlanInput) {
  const scaleText = input.scale > 0 ? `Scale 1:${input.scale} at 100%` : 'Plan';
  return posterHtml({ ...input, title: `${input.title.trim() || 'Plan'} · ${scaleText}` });
}

/** Largest "nice" real length whose bar fits in 60 mm on paper (Plans.kt drawScaleBar). */
function scaleBar(scale: number, left: number, top: number) {
  const nice = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  let metres = nice[0];
  for (const value of nice) if ((value * 1000) / scale <= 60) metres = value;
  const barMm = (metres * 1000) / scale;
  const segment = barMm / 4;
  const h = 2.2;
  const cells = Array.from({ length: 4 }, (_, i) =>
    i % 2 === 0
      ? `<rect x="${mm(left + i * segment)}" y="${top}" width="${mm(segment)}" height="${h}" fill="#000" />`
      : `<rect x="${mm(left + i * segment)}" y="${top}" width="${mm(segment)}" height="${h}" fill="none" stroke="#000" stroke-width="0.3" />`
  ).join('');
  const label = metres < 1 ? `${Math.round(metres * 100)} cm` : `${metres} m`;
  return `${cells}<text x="${mm(left - 0.8)}" y="${mm(top + h + 3.6)}" font-size="2.6">0</text><text x="${mm(left + barMm - 2)}" y="${mm(top + h + 3.6)}" font-size="2.6">${label}</text>`;
}

function northArrow(cx: number, cy: number) {
  return `<path d="M${cx} ${cy - 9} L${cx + 4} ${cy + 4} L${cx} ${cy + 1.5} L${cx - 4} ${cy + 4} Z" fill="#000" /><text x="${cx}" y="${cy + 10}" font-size="4" font-weight="700" text-anchor="middle">N</text>`;
}

export function planFitHtml(input: PlanInput) {
  const layout = planLayout(input);
  const ratio = layout.fitRatio;
  const printedW = layout.planW * ratio;
  const printedH = layout.planH * ratio;
  const areaH = SHEET_H - FIT_TITLE - 4;
  const offX = (SHEET_W - printedW) / 2;
  const offY = 2 + (areaH - printedH) / 2;
  const top = SHEET_H - FIT_TITLE;
  const box = { left: 2, top, right: SHEET_W - 2, bottom: SHEET_H - 3 };
  const printedScale = input.scale > 0 ? Math.round(input.scale / ratio) : 0;
  const scaleLine =
    printedScale > 0
      ? `Scale 1:${printedScale} on this A4 (drawing 1:${input.scale})`
      : `Not to scale · printed at ${Math.round(ratio * 100)}% of the original`;
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const svg = `<svg width="${SHEET_W}mm" height="${SHEET_H}mm" viewBox="0 0 ${SHEET_W} ${SHEET_H}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif">
    <g transform="translate(${mm(offX)} ${mm(offY)}) scale(${ratio})">${posterImageSvg(input)}</g>
    <rect x="${mm(offX)}" y="${mm(offY)}" width="${mm(printedW)}" height="${mm(printedH)}" fill="none" stroke="#000" stroke-width="0.2" />
    <rect x="${box.left}" y="${box.top}" width="${box.right - box.left}" height="${box.bottom - box.top}" fill="none" stroke="#000" stroke-width="0.35" />
    <text x="${box.left + 4}" y="${box.top + 9}" font-size="6" font-weight="700">${escapeHtml(input.title.trim() || 'Site plan')}</text>
    <text x="${box.left + 4}" y="${box.top + 16}" font-size="3">${escapeHtml(scaleLine)}</text>
    <text x="${box.left + 4}" y="${box.bottom - 4}" font-size="3">${escapeHtml(date)}</text>
    ${printedScale > 0 ? scaleBar(printedScale, box.left + 70, box.top + 22) : ''}
    ${input.north ? northArrow(box.right - 14, box.top + 18) : ''}
  </svg>`;

  return wrapPrintHtml(
    `<section class="sheet">${svg}</section>`,
    `@page { size: A4; margin: 0; }
     html, body { padding: 0; margin: 0; }
     * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
     .sheet { width: ${SHEET_W}mm; height: ${SHEET_H}mm; margin: 0 1mm; overflow: hidden; }
     .sheet svg { display: block; }
     @media screen { .sheet { box-shadow: 0 0 0 0.3mm #d0d0d0; } }`
  );
}
