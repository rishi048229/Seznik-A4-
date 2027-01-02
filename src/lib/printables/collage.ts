import { escapeHtml, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { mm, PHOTO_PAGE_CSS } from '@/lib/printables/image-data';
import { PAGE_H, PAGE_W } from '@/lib/printables/id-photos';

export type CollageLayout = '2' | '3' | '4' | '6' | '9' | '4x6' | 'strip';
export type CollageGap = 'none' | 'small' | 'large';

export const COLLAGE_LAYOUTS: { value: CollageLayout; label: string; hint: string; slots: number }[] = [
  { value: '2', label: '2 photos', hint: 'Stacked', slots: 2 },
  { value: '3', label: '3 photos', hint: '1 big, 2 small', slots: 3 },
  { value: '4', label: '4 photos', hint: '2 × 2', slots: 4 },
  { value: '6', label: '6 photos', hint: '2 × 3', slots: 6 },
  { value: '9', label: '9 photos', hint: '3 × 3', slots: 9 },
  { value: '4x6', label: '4×6 prints', hint: 'Two per sheet', slots: 2 },
  { value: 'strip', label: 'Photo strip', hint: '4 in a row, ×2', slots: 4 },
];

export const GAP_MM: Record<CollageGap, number> = { none: 0, small: 3, large: 8 };
/** Height of the caption band at the bottom of the page. */
export const CAPTION_MM = 16;

/** A photo slot, in mm from the printable area's top-left. */
export type CollageCell = { x: number; y: number; w: number; h: number; slot: number };

function grid(cols: number, rows: number, gap: number, height: number): CollageCell[] {
  const w = (PAGE_W - (cols - 1) * gap) / cols;
  const h = (height - (rows - 1) * gap) / rows;
  return Array.from({ length: cols * rows }, (_, index) => ({
    x: (index % cols) * (w + gap),
    y: Math.floor(index / cols) * (h + gap),
    w,
    h,
    slot: index,
  }));
}

export function collageCells(layout: CollageLayout, gapKey: CollageGap, caption: boolean): CollageCell[] {
  const gap = GAP_MM[gapKey];
  const height = PAGE_H - (caption ? CAPTION_MM : 0);
  switch (layout) {
    case '2':
      return grid(1, 2, gap, height);
    case '3': {
      const topH = (height - gap) / 2;
      const w = (PAGE_W - gap) / 2;
      return [
        { x: 0, y: 0, w: PAGE_W, h: topH, slot: 0 },
        { x: 0, y: topH + gap, w, h: topH, slot: 1 },
        { x: w + gap, y: topH + gap, w, h: topH, slot: 2 },
      ];
    }
    case '4':
      return grid(2, 2, gap, height);
    case '6':
      return grid(2, 3, gap, height);
    case '9':
      return grid(3, 3, gap, height);
    case '4x6': {
      // 6 × 4 inch landscape prints, true size.
      const w = 152.4;
      const h = 101.6;
      const x = (PAGE_W - w) / 2;
      // Cut apart after printing; "None" is one cut down the middle.
      const space = gap;
      return [
        { x, y: 0, w, h, slot: 0 },
        { x, y: h + space, w, h, slot: 1 },
      ];
    }
    case 'strip': {
      // Two identical photo-booth strips, 4 photos (4:3) each.
      const w = 60;
      const h = 45;
      const space = gap;
      const stripGap = 14;
      const x0 = (PAGE_W - (2 * w + stripGap)) / 2;
      const cells: CollageCell[] = [];
      for (let strip = 0; strip < 2; strip++) {
        for (let i = 0; i < 4; i++) {
          cells.push({ x: x0 + strip * (w + stripGap), y: i * (h + space), w, h, slot: i });
        }
      }
      return cells;
    }
  }
}

/** Layouts that repeat photos to fill their slots (the same picture twice is the point). */
export function repeatsPhotos(layout: CollageLayout) {
  return layout === '4x6' || layout === 'strip';
}

/** Which photo goes in a slot, or -1 for an empty slot. */
export function photoForSlot(layout: CollageLayout, slot: number, photoCount: number) {
  if (photoCount === 0) return -1;
  if (slot < photoCount) return slot;
  return repeatsPhotos(layout) ? slot % photoCount : -1;
}

export function collageHtml(input: {
  layout: CollageLayout;
  gap: CollageGap;
  border: boolean;
  caption: string;
  dataUris: string[];
}) {
  const caption = input.caption.trim();
  const cells = collageCells(input.layout, input.gap, Boolean(caption));
  // Each photo is embedded once; slots <use> it, scaled to cover the slot.
  const symbols = input.dataUris
    .map(
      (uri, index) =>
        `<symbol id="p${index}"><image href="${uri}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></symbol>`
    )
    .join('');
  const tiles = cells
    .map((cell) => {
      const photo = photoForSlot(input.layout, cell.slot, input.dataUris.length);
      if (photo < 0) return '';
      const border = input.border
        ? `<rect x="0" y="0" width="${mm(cell.w)}" height="${mm(cell.h)}" fill="none" stroke="#000" stroke-width="1" />`
        : '';
      return `<svg style="left:${mm(cell.x)}mm;top:${mm(cell.y)}mm" width="${mm(cell.w)}mm" height="${mm(cell.h)}mm" viewBox="0 0 ${mm(cell.w)} ${mm(cell.h)}"><use href="#p${photo}" x="0" y="0" width="${mm(cell.w)}" height="${mm(cell.h)}" />${border}</svg>`;
    })
    .join('');
  const height = Math.max(...cells.map((cell) => cell.y + cell.h));
  // PAGE_H already keeps the A4 page system's safety allowance.
  const pageH = caption ? PAGE_H : height;
  const captionHtml = caption
    ? `<div class="caption" style="left:0;top:${mm(pageH - CAPTION_MM)}mm">${escapeHtml(caption)}</div>`
    : '';
  return madeHere(wrapPrintHtml(
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${symbols}</defs></svg><div class="page" style="height:${mm(pageH)}mm">${tiles}${captionHtml}</div>`,
    `${PHOTO_PAGE_CSS}
     .caption { width: 194mm; height: ${CAPTION_MM}mm; line-height: ${CAPTION_MM}mm; text-align: center; font-size: 18pt; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`
  ));
}
