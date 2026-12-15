import { printableBox, wrapPrintHtml } from '@/lib/documents/html';
import { mm, PHOTO_PAGE_CSS } from '@/lib/printables/image-data';

/** Printable area of A4 with 8 mm margins (PHOTO_PAGE_CSS), from the shared A4 page system. */
export const { width: PAGE_W, height: PAGE_H } = printableBox();
/** Space between photos, so each can be cut out cleanly. */
export const PHOTO_GAP = 2;

export type PhotoPresetKey = 'passport' | 'visa' | 'schengen' | 'stamp' | 'pan' | 'custom';

export type PhotoPreset = { key: PhotoPresetKey; label: string; hint: string; w: number; h: number };

export const PHOTO_PRESETS: PhotoPreset[] = [
  { key: 'passport', label: 'India passport', hint: '35 × 45 mm', w: 35, h: 45 },
  { key: 'visa', label: 'US / India visa', hint: '2 × 2 in (51 mm)', w: 51, h: 51 },
  { key: 'schengen', label: 'Schengen visa', hint: '35 × 45 mm', w: 35, h: 45 },
  { key: 'stamp', label: 'Stamp size', hint: '20 × 25 mm', w: 20, h: 25 },
  { key: 'pan', label: 'PAN / forms', hint: '25 × 35 mm', w: 25, h: 35 },
  { key: 'custom', label: 'Custom', hint: 'Set the size', w: 35, h: 45 },
];

/**
 * How the photo sits in its frame. At scale 1 the photo just covers the frame (like
 * object-fit: cover). x and y move the photo's centre, as fractions of the frame's
 * width and height. The same numbers drive the on-screen frame and the printed tiles.
 */
export type Crop = { scale: number; x: number; y: number };

export const DEFAULT_CROP: Crop = { scale: 1, x: 0, y: 0 };
export const MAX_ZOOM = 4;

/** Photo size relative to the frame at scale 1 (one of the two is always 1). */
export function coverFactors(imageAspect: number, frameAspect: number) {
  return {
    cw: Math.max(1, imageAspect / frameAspect),
    ch: Math.max(1, frameAspect / imageAspect),
  };
}

/** The photo's box inside the frame, as fractions of the frame (left/top may be negative). */
export function cropBox(crop: Crop, cw: number, ch: number) {
  const width = cw * crop.scale;
  const height = ch * crop.scale;
  return {
    left: (1 - width) / 2 + crop.x,
    top: (1 - height) / 2 + crop.y,
    width,
    height,
  };
}

export function clampCrop(crop: Crop, cw: number, ch: number): Crop {
  const scale = Math.min(MAX_ZOOM, Math.max(1, crop.scale));
  const mx = Math.max(0, (cw * scale - 1) / 2);
  const my = Math.max(0, (ch * scale - 1) / 2);
  return {
    scale,
    x: Math.min(mx, Math.max(-mx, crop.x)),
    y: Math.min(my, Math.max(-my, crop.y)),
  };
}

/** How many photos of this size fit on one A4. */
export function photoGrid(w: number, h: number) {
  const cols = Math.max(1, Math.floor((PAGE_W + PHOTO_GAP) / (w + PHOTO_GAP)));
  const rows = Math.max(1, Math.floor((PAGE_H + PHOTO_GAP) / (h + PHOTO_GAP)));
  return { cols, rows, max: cols * rows };
}

/** Top-left corner of each photo, in mm from the printable area's top-left. */
export function photoPlacements(w: number, h: number, count: number | 'fill') {
  const { cols, max } = photoGrid(w, h);
  const total = count === 'fill' ? max : Math.min(max, Math.max(1, count));
  const usedCols = Math.min(cols, total);
  const gridW = usedCols * w + (usedCols - 1) * PHOTO_GAP;
  const offsetX = (PAGE_W - gridW) / 2;
  const rows = Math.ceil(total / cols);
  return {
    total,
    height: rows * h + (rows - 1) * PHOTO_GAP,
    items: Array.from({ length: total }, (_, index) => ({
      x: offsetX + (index % cols) * (w + PHOTO_GAP),
      y: Math.floor(index / cols) * (h + PHOTO_GAP),
    })),
  };
}

export function passportHtml(input: {
  dataUri: string;
  w: number;
  h: number;
  crop: Crop;
  imageAspect: number;
  count: number | 'fill';
  cutLines: boolean;
}) {
  const { w, h } = input;
  const { cw, ch } = coverFactors(input.imageAspect, w / h);
  const box = cropBox(clampCrop(input.crop, cw, ch), cw, ch);
  const layout = photoPlacements(w, h, input.count);
  // The photo is embedded once as a symbol; every tile <use>s it.
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="photo" viewBox="0 0 ${mm(w)} ${mm(h)}" preserveAspectRatio="none">
      <image href="${input.dataUri}" x="${mm(box.left * w)}" y="${mm(box.top * h)}" width="${mm(box.width * w)}" height="${mm(box.height * h)}" preserveAspectRatio="none" />
    </symbol></defs></svg>`;
  const cut = input.cutLines
    ? `<rect x="0" y="0" width="${mm(w)}" height="${mm(h)}" fill="none" stroke="#000" stroke-width="0.3" />`
    : '';
  const tiles = layout.items
    .map(
      (item) =>
        `<svg style="left:${mm(item.x)}mm;top:${mm(item.y)}mm" width="${mm(w)}mm" height="${mm(h)}mm" viewBox="0 0 ${mm(w)} ${mm(h)}"><use href="#photo" width="${mm(w)}" height="${mm(h)}" />${cut}</svg>`
    )
    .join('');
  return wrapPrintHtml(`${defs}<div class="page" style="height:${mm(layout.height)}mm">${tiles}</div>`, PHOTO_PAGE_CSS);
}

/** ID-1 card size (Aadhaar, PAN, driving licence, bank cards). */
export const ID_CARD = { w: 85.6, h: 54 };
/** Space between the front and back on the sheet. */
export const ID_GAP = 10;

export type CardSide = { dataUri: string; rotation: number };

/** Card positions in mm from the printable area's top-left. Each set is a column: front above back. */
export function idCardPlacements(sides: number, sets: 1 | 2) {
  const colGap = 8;
  const totalW = sets * ID_CARD.w + (sets - 1) * colGap;
  const x0 = (PAGE_W - totalW) / 2;
  const items: { x: number; y: number; side: number }[] = [];
  for (let set = 0; set < sets; set++) {
    for (let side = 0; side < sides; side++) {
      items.push({ x: x0 + set * (ID_CARD.w + colGap), y: 6 + side * (ID_CARD.h + ID_GAP), side });
    }
  }
  return { items, height: 6 + sides * ID_CARD.h + (sides - 1) * ID_GAP + 2 };
}

export function idCardHtml(input: { sides: CardSide[]; sets: 1 | 2; guides: boolean }) {
  const { w, h } = ID_CARD;
  const symbols = input.sides
    .map((side, index) => {
      const turned = side.rotation % 180 !== 0;
      const bw = turned ? h : w;
      const bh = turned ? w : h;
      return `<symbol id="side${index}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <image href="${side.dataUri}" x="${mm((w - bw) / 2)}" y="${mm((h - bh) / 2)}" width="${mm(bw)}" height="${mm(bh)}" preserveAspectRatio="xMidYMid slice" transform="rotate(${side.rotation} ${w / 2} ${h / 2})" />
      </symbol>`;
    })
    .join('');
  const guide = input.guides
    ? `<rect x="0.15" y="0.15" width="${w - 0.3}" height="${h - 0.3}" rx="3" fill="none" stroke="#000" stroke-width="0.3" stroke-dasharray="2 1.5" />`
    : '';
  const layout = idCardPlacements(input.sides.length, input.sets);
  const cards = layout.items
    .map(
      (item) =>
        `<svg style="left:${mm(item.x)}mm;top:${mm(item.y)}mm" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><use href="#side${item.side}" width="${w}" height="${h}" />${guide}</svg>`
    )
    .join('');
  return wrapPrintHtml(
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${symbols}</defs></svg><div class="page" style="height:${mm(layout.height)}mm">${cards}</div>`,
    PHOTO_PAGE_CSS
  );
}
