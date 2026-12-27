import { Asset } from 'expo-asset';

import type { TattooDesign } from '@/constants/tattoos/types';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { toDataUri } from '@/lib/printables/image-data';

export type TattooPrintOptions = {
  /** Width of each design on paper, in cm. */
  widthCm: number;
  count: number;
  /** Thin dashed box around each design, to cut along. */
  cutLines: boolean;
  /** Name and size under each design (stencils only). */
  label: boolean;
};

/** Printable A4 area once the 8 mm margins are taken off. */
export const SHEET_MM = { width: 194, height: 281 } as const;

/** How many designs of this width fit on one A4, never fewer than 1. */
export function maxCopies(widthCm: number) {
  const side = widthCm * 10 + 6;
  const cols = Math.max(1, Math.floor(SHEET_MM.width / side));
  const rows = Math.max(1, Math.floor(SHEET_MM.height / (side + 6)));
  return cols * rows;
}

/** A local file for the design (library flash is unpacked from the app bundle once). */
export async function tattooFileUri(design: TattooDesign): Promise<string> {
  if (typeof design.image === 'string') return design.image;
  const asset = Asset.fromModule(design.image);
  if (!asset.localUri) await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Could not open this design.');
  return asset.localUri;
}

async function dataUri(uri: string) {
  const lower = uri.toLowerCase();
  const mime = lower.endsWith('.jpg') || lower.endsWith('.jpeg') ? 'image/jpeg' : 'image/png';
  // Scaled to print resolution (a custom upload can be a full-size photo); PNGs stay PNG for transparency.
  return toDataUri(uri, mime);
}

/**
 * A4 sheet with the design at its real size. The page itself is never mirrored here:
 * the printer mirrors it (print setting), exactly once.
 */
export async function tattooSheetHtml(design: TattooDesign, options: TattooPrintOptions, imageUri?: string) {
  const src = await dataUri(imageUri ?? (await tattooFileUri(design)));
  const mm = Math.round(options.widthCm * 10);
  const count = Math.max(1, Math.min(options.count, maxCopies(options.widthCm)));
  const cell = (index: number) => `
    <div class="cell${options.cutLines ? ' cut' : ''}">
      <img src="${src}" style="width:${mm}mm;height:${mm}mm" alt="" />
      ${options.label ? `<div class="tag">${escapeHtml(design.name)} · ${options.widthCm} cm${count > 1 ? ` · ${index + 1}/${count}` : ''}</div>` : ''}
    </div>`;
  const cells = Array.from({ length: count }, (_, index) => cell(index)).join('');
  return wrapPrintHtml(
    `<div class="sheet">${cells}</div>`,
    `
    @page { size: A4; margin: 8mm; }
    body { padding: 0; }
    .sheet { display: flex; flex-wrap: wrap; justify-content: center; align-content: flex-start; gap: 6mm; }
    .cell { display: flex; flex-direction: column; align-items: center; padding: 2mm; break-inside: avoid; }
    .cut { border: 0.3mm dashed #000; }
    .cell img { display: block; object-fit: contain; image-rendering: crisp-edges; }
    .tag { font-size: 7pt; margin-top: 1mm; color: #000; }
    `
  );
}
