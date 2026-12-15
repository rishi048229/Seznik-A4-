import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { mm } from '@/lib/printables/image-data';
import { SHEET_CONTENT_H_MM, SHEET_W_MM, sheetName } from '@/lib/printables/poster';

/**
 * Web version of the phone's native poster tiling (modules/thermal-printer Plans.kt, "tile" mode):
 * the picture at a real width across overlapping A4 sheets, with dashed glue lines,
 * registration crosses and a label strip (sheet name, position, mini map) on each sheet.
 */

export type PosterLayout = { planW: number; planH: number; cols: number; rows: number; sheets: number };

function count(total: number, sheet: number, overlap: number) {
  if (total <= sheet) return 1;
  return Math.max(1, Math.ceil((total - overlap) / (sheet - overlap)));
}

export function posterLayout(input: { width: number; height: number; sourceWidthMm: number; rotate: boolean; overlapMm: number }): PosterLayout {
  const s = input.sourceWidthMm / input.width;
  const planW = (input.rotate ? input.height : input.width) * s;
  const planH = (input.rotate ? input.width : input.height) * s;
  const overlap = Math.min(40, Math.max(0, input.overlapMm));
  const cols = count(planW, SHEET_W_MM, overlap);
  const rows = count(planH, SHEET_CONTENT_H_MM, overlap);
  return { planW, planH, cols, rows, sheets: cols * rows };
}

/** The picture in poster millimetres, turned 90° clockwise when asked (same as Plans.kt). */
export function posterImageSvg(input: { dataUri: string; width: number; height: number; sourceWidthMm: number; rotate: boolean }) {
  const s = input.sourceWidthMm / input.width;
  const w = mm(input.width * s);
  const h = mm(input.height * s);
  const image = `<image href="${input.dataUri}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" />`;
  return input.rotate ? `<g transform="translate(${h} 0) rotate(90)">${image}</g>` : image;
}

function rowLetter(row: number) {
  return sheetName(row, 1).replace(/\d+$/, '');
}

export function posterHtml(input: {
  dataUri: string;
  width: number;
  height: number;
  sourceWidthMm: number;
  rotate: boolean;
  overlapMm: number;
  title: string;
}) {
  const layout = posterLayout(input);
  const overlap = Math.min(40, Math.max(0, input.overlapMm));
  const W = SHEET_W_MM;
  const H = SHEET_CONTENT_H_MM;
  const title = escapeHtml(input.title.trim() || 'Poster');

  // The picture is embedded once; every sheet shows its own window onto it.
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="poster">${posterImageSvg(input)}</g></defs></svg>`;

  const crosses = [
    [4, 4],
    [W - 4, 4],
    [4, H - 4],
    [W - 4, H - 4],
  ]
    .map(([cx, cy]) => `<path d="M${cx - 2.5} ${cy}H${cx + 2.5}M${cx} ${cy - 2.5}V${cy + 2.5}" />`)
    .join('');

  const sheets = Array.from({ length: layout.sheets }, (_, index) => {
    const row = Math.floor(index / layout.cols);
    const col = index % layout.cols;
    const x0 = col * (W - overlap);
    const y0 = row * (H - overlap);
    const guides = [
      col < layout.cols - 1 ? `<line x1="${W - overlap}" y1="0" x2="${W - overlap}" y2="${H}" class="dash" />` : '',
      row < layout.rows - 1 ? `<line x1="0" y1="${H - overlap}" x2="${W}" y2="${H - overlap}" class="dash" />` : '',
    ].join('');
    const cell = Math.min(23 / layout.cols, 8.5 / layout.rows);
    const map = Array.from({ length: layout.sheets }, (_, other) => {
      const r = Math.floor(other / layout.cols);
      const c = other % layout.cols;
      const on = other === index;
      return `<rect x="${mm(c * cell)}" y="${mm(r * cell)}" width="${mm(cell)}" height="${mm(cell)}" fill="${on ? '#000' : 'none'}" stroke="#000" stroke-width="0.2" />`;
    }).join('');
    return `<section class="sheet">
      <svg class="content" width="${W}mm" height="${H}mm" viewBox="${mm(x0)} ${mm(y0)} ${W} ${H}"><use href="#poster" /></svg>
      <svg class="marks" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">${guides}<g class="ink">${crosses}<line x1="0" y1="${H}" x2="${W}" y2="${H}" /></g></svg>
      <div class="strip">
        <div class="name">${sheetName(index, layout.cols)}</div>
        <div class="info">Row ${rowLetter(row)} · Column ${col + 1} · sheet ${index + 1} of ${layout.sheets}<br />${title} · printed at true size · overlap ${Math.round(overlap)} mm</div>
        <svg class="map" width="${mm(layout.cols * cell)}mm" height="${mm(layout.rows * cell)}mm" viewBox="-0.2 -0.2 ${mm(layout.cols * cell + 0.4)} ${mm(layout.rows * cell + 0.4)}">${map}</svg>
      </div>
    </section>`;
  }).join('');

  return wrapPrintHtml(
    `${defs}${sheets}`,
    `@page { size: A4; margin: 0; }
     html, body { padding: 0; margin: 0; }
     * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
     .sheet { position: relative; width: ${W}mm; height: 296mm; margin: 0 1mm; overflow: hidden; break-after: page; page-break-after: always; }
     .sheet:last-child { break-after: auto; page-break-after: auto; }
     .sheet > svg { position: absolute; left: 0; top: 0; display: block; overflow: hidden; }
     .marks .dash { stroke: #000; stroke-width: 0.3; stroke-dasharray: 3 2; fill: none; }
     .marks .ink { stroke: #000; stroke-width: 0.25; fill: none; }
     .strip { position: absolute; left: 0; right: 0; top: ${H + 1.5}mm; height: 9mm; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #000; }
     .strip .name { position: absolute; left: 3mm; top: 0; font-size: 6.5mm; line-height: 7.5mm; font-weight: 800; }
     .strip .info { position: absolute; left: 22mm; top: 0.6mm; font-size: 2.6mm; line-height: 3.8mm; white-space: nowrap; }
     .strip .map { position: absolute; right: 3mm; top: 0; display: block; }
     @media screen { .sheet { margin-bottom: 2mm; box-shadow: 0 0 0 0.3mm #d0d0d0; } }`
  );
}
