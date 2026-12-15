import { customToDesign, getTattooById, getTattooCatalog } from '@/constants/tattoos/catalog';
import type { TattooDesign } from '@/constants/tattoos/types';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { createStore } from '~/lib/store';

/**
 * Tattoo studio on the web. The flash library is the phone app's own list (src/constants/tattoos),
 * with its PNGs bundled by Vite (see flashRequires in vite.config.ts), so `design.image` is a URL here.
 * Favourites and the artist's own designs live in this browser.
 */

export { getTattooCatalog, matchesQuery } from '@/constants/tattoos/catalog';

export type CustomTattoo = { id: string; name: string; uri: string; createdAt: number };

const favorites = createStore<{ ids: string[] }>('a4.tattoo.favorites', { ids: [] });
const custom = createStore<{ items: CustomTattoo[] }>('a4.tattoo.custom', { items: [] });

export const useFavorites = () => favorites.use().ids;
export const useCustomTattoos = () => custom.use().items;

export function toggleFavorite(id: string) {
  favorites.set((current) => ({ ids: current.ids.includes(id) ? current.ids.filter((item) => item !== id) : [id, ...current.ids] }));
}

/** Keeps the artist's design (a data: URL). Throws when the browser's storage is full. */
export function saveCustomTattoo(item: CustomTattoo) {
  const next = { items: [item, ...custom.get().items.filter((other) => other.id !== item.id)].slice(0, 24) };
  localStorage.setItem('a4.tattoo.custom', JSON.stringify(next));
  custom.set(next);
}

export function removeCustomTattoo(id: string) {
  custom.set((current) => ({ items: current.items.filter((item) => item.id !== id) }));
}

export function findTattoo(id: string | undefined, mine: CustomTattoo[]): TattooDesign | undefined {
  if (!id) return undefined;
  const own = mine.find((item) => item.id === id);
  return own ? customToDesign(own) : getTattooById(id);
}

export const customDesigns = (mine: CustomTattoo[]) => mine.map(customToDesign);

/** Where the picture is: a bundled URL for flash, a data: URL for the artist's own. */
export const tattooSrc = (design: TattooDesign) => String(design.image);

/** One design from each style, so a row shows the range of the library (the app's home row). */
export function featuredTattoos() {
  const seen = new Set<string>();
  return getTattooCatalog().filter((item) => !seen.has(item.category) && Boolean(seen.add(item.category)));
}

/* ---------- Printing (same layout as the app's src/lib/tattoos/print-html.ts) ---------- */

export type TattooPrintOptions = {
  widthCm: number;
  count: number;
  cutLines: boolean;
  label: boolean;
  /** The phone mirrors at the printer; the web mirrors the page itself. */
  mirrored: boolean;
};

/** Printable A4 area once the 8 mm margins are taken off. */
export const SHEET_MM = { width: 194, height: 281 } as const;

export function maxCopies(widthCm: number) {
  const side = widthCm * 10 + 6;
  const cols = Math.max(1, Math.floor(SHEET_MM.width / side));
  const rows = Math.max(1, Math.floor(SHEET_MM.height / (side + 6)));
  return cols * rows;
}

const dataUris = new Map<string, Promise<string>>();

/** The picture as a data: URL, so the print, the saved job and direct printing all carry it. */
export function imageDataUri(src: string) {
  if (src.startsWith('data:')) return Promise.resolve(src);
  let pending = dataUris.get(src);
  if (!pending) {
    pending = fetch(src)
      .then((response) => response.blob())
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          })
      );
    dataUris.set(src, pending);
  }
  return pending;
}

/** A4 with the design at its real size; mirrored as a whole when it goes on transfer paper. */
export function tattooSheetHtml(design: TattooDesign, src: string, options: TattooPrintOptions) {
  const mm = Math.round(options.widthCm * 10);
  const count = Math.max(1, Math.min(options.count, maxCopies(options.widthCm)));
  const cell = (index: number) => `
    <div class="cell${options.cutLines ? ' cut' : ''}">
      <img src="${src}" style="width:${mm}mm;height:${mm}mm" alt="" />
      ${options.label ? `<div class="tag">${escapeHtml(design.name)} · ${options.widthCm} cm${count > 1 ? ` · ${index + 1}/${count}` : ''}</div>` : ''}
    </div>`;
  const cells = Array.from({ length: count }, (_, index) => cell(index)).join('');
  return wrapPrintHtml(
    `<div class="sheet${options.mirrored ? ' mirrored' : ''}">${cells}</div>`,
    `
    @page { size: A4; margin: 8mm; }
    body { padding: 0; }
    .sheet { display: flex; flex-wrap: wrap; justify-content: center; align-content: flex-start; gap: 6mm; }
    .sheet.mirrored { transform: scaleX(-1); }
    .cell { display: flex; flex-direction: column; align-items: center; padding: 2mm; break-inside: avoid; }
    .cut { border: 0.3mm dashed #000; }
    .cell img { display: block; object-fit: contain; image-rendering: crisp-edges; }
    .tag { font-size: 7pt; margin-top: 1mm; color: #000; }
    `
  );
}
