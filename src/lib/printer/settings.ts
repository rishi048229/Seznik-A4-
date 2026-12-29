import AsyncStorage from '@/lib/sync/synced-storage';

import type { AppIconName } from '@/components/app-icon';
import { NO_CALIBRATION, placeOptions, type PaperSetup } from '@/lib/printer/paper';
import { getPaperSetup, loadPaperSetup } from '@/lib/printer/paper-store';
import type { PrintKind } from '@/lib/printer/types';

/**
 * Pre-print settings. "quality" and "paper" are sent to the A80 through its SDK
 * (density and paper-type commands). "content", "contrast", "mirrored", "orientation"
 * and "feed" are applied by the app when it turns each page into printer dots.
 * The A80 has no print-speed control: the SDK's speed command does nothing on it.
 */
export type PrintSettings = {
  quality: 'draft' | 'standard' | 'best';
  content: 'text' | 'photo';
  contrast: 1 | 2 | 3 | 4 | 5;
  /** 'roll' is the normal paper: the roll, sheets or black mark paper chosen in paper-store.ts. */
  paper: 'roll' | 'tattoo' | 'label';
  copies: number;
  pageRange: string;
  orientation: 'portrait' | 'landscape';
  mirrored: boolean;
  feed: 'short' | 'normal' | 'long';
  /** Exact SDK density 0–15, overriding `quality` (tattoo stencil paper presets). */
  heat?: number;
};

export type SettingsGroup = 'document' | 'photo' | 'tattoo';

const BASE: PrintSettings = {
  quality: 'standard',
  content: 'text',
  contrast: 3,
  paper: 'roll',
  copies: 1,
  pageRange: 'all',
  orientation: 'portrait',
  mirrored: false,
  feed: 'normal',
};

const GROUP_DEFAULTS: Record<SettingsGroup, Partial<PrintSettings>> = {
  document: {},
  // Not 'best': full heat turns photo shading into black, and drains the printer's battery the fastest.
  photo: { content: 'photo', quality: 'standard' },
  // Tattoo transfers: SDK tattoo-paper mode, mirrored so the design reads right on skin, darkest heat.
  tattoo: { paper: 'tattoo', mirrored: true, quality: 'best', content: 'text', contrast: 3 },
};

export function settingsGroup(kind: PrintKind, mimeType?: string): SettingsGroup {
  if (kind === 'tattoo') return 'tattoo';
  if (kind === 'image' || mimeType?.startsWith('image/')) return 'photo';
  return 'document';
}

const key = (group: SettingsGroup) => `a4.print.settings.v1.${group}`;

/**
 * The saved choices that are safe to reuse. Mirroring and orientation belong to one item, never to the next one
 * (a mirrored bill is a wasted print), and synced or damaged values must not reach the printer.
 */
export function readSavedSettings(raw: string | null): Partial<PrintSettings> {
  if (!raw) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof value !== 'object' || value === null) return {};
  const saved = value as Partial<Record<keyof PrintSettings, unknown>>;
  const out: Partial<PrintSettings> = {};
  if (saved.quality === 'draft' || saved.quality === 'standard' || saved.quality === 'best') out.quality = saved.quality;
  if (saved.content === 'text' || saved.content === 'photo') out.content = saved.content;
  if (saved.contrast === 1 || saved.contrast === 2 || saved.contrast === 3 || saved.contrast === 4 || saved.contrast === 5) out.contrast = saved.contrast;
  if (saved.paper === 'roll' || saved.paper === 'tattoo' || saved.paper === 'label') out.paper = saved.paper;
  if (saved.feed === 'short' || saved.feed === 'normal' || saved.feed === 'long') out.feed = saved.feed;
  if (typeof saved.heat === 'number' && Number.isFinite(saved.heat)) out.heat = saved.heat;
  return out;
}

/** Last-used settings for this kind of print (copies, page range, mirroring and orientation always start fresh). */
export async function loadPrintSettings(group: SettingsGroup, preset?: Partial<PrintSettings>): Promise<PrintSettings> {
  // nativePrintOptions needs to know which paper is in the printer.
  await loadPaperSetup();
  const saved = readSavedSettings(await AsyncStorage.getItem(key(group)).catch(() => null));
  // Older versions saved tattoo choices under the document or photo they were made on.
  if (group !== 'tattoo' && saved.paper === 'tattoo') {
    delete saved.paper;
    delete saved.heat;
  }
  return { ...BASE, ...GROUP_DEFAULTS[group], ...saved, ...preset, copies: 1, pageRange: 'all' };
}

export async function savePrintSettings(group: SettingsGroup, settings: PrintSettings) {
  const { copies: _copies, pageRange: _range, mirrored: _mirrored, orientation: _orientation, ...rest } = settings;
  await AsyncStorage.setItem(key(group), JSON.stringify(rest));
}

/** Values handed to the native module. */
export function nativePrintOptions(settings: PrintSettings, setup: PaperSetup = getPaperSetup()) {
  // Labels, tattoo and marked paper have their own rules; the roll / sheet setup is for normal paper.
  const normal = settings.paper === 'roll';
  const sheets = normal && setup.kind !== 'roll';
  const place = placeOptions(setup);
  const calibration = normal ? setup.calibration[setup.kind] : NO_CALIBRATION;
  return {
    copies: Math.min(9, Math.max(1, settings.copies)),
    pageRange: settings.pageRange.trim() || 'all',
    mirrored: settings.mirrored,
    landscape: settings.orientation === 'landscape',
    // SDK density for the A80: 0–4 light, 5–9 normal, 10–15 dark.
    density:
      typeof settings.heat === 'number'
        ? Math.min(15, Math.max(0, Math.round(settings.heat)))
        : settings.quality === 'draft' ? 2 : settings.quality === 'standard' ? 7 : 12,
    // PrinterConstantPool.PaperType: 0 gap (labels, sheets), 1 continuous, 2 black mark, 3 tattoo.
    paperType: sheets ? (setup.kind === 'mark' ? 2 : 0) : { label: 0, roll: 1, tattoo: 3 }[settings.paper],
    dither: settings.content === 'photo',
    threshold: [96, 112, 128, 150, 172][settings.contrast - 1],
    // Paper pushed out after printing, in printer dots: 10, 20 and 35 mm at 8 dots/mm (A80 and Y50).
    // The SDK sends the count as one byte, so the native module sends long feeds in steps of 255.
    feedDots: FEED_DOTS[settings.feed],
    sheets,
    sheetMm: place.sheetMm,
    rollLength: normal ? place.rollLength : 'a4',
    rollMm: place.rollMm,
    topMm: calibration.topMm,
    leftMm: calibration.leftMm,
    lengthPct: calibration.lengthPct,
  };
}

export type NativePrintOptions = ReturnType<typeof nativePrintOptions>;

/**
 * Page numbers (from 1, in order) for "all", "2", "1-3, 5" or "4-" (to the end).
 * Same rules as pageIndexes in the native module (Documents.kt).
 */
export function pagesInRange(count: number, range: string): number[] {
  const text = range.trim().toLowerCase();
  if (!text || text === 'all') return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set<number>();
  for (const part of text.split(',')) {
    const match = /^\s*(\d*)\s*(-?)\s*(\d*)\s*$/.exec(part);
    if (!match || (!match[1] && !match[3])) continue;
    const [, from, dash, to] = match;
    if (!dash) {
      const n = Number(from || to);
      if (n >= 1 && n <= count) pages.add(n);
      continue;
    }
    const a = from ? Number(from) : 1;
    const b = to ? Number(to) : count;
    // Clamped to the file first, so "1-999999999" does not count to a billion.
    for (let n = Math.max(1, Math.min(a, b)); n <= Math.min(count, Math.max(a, b)); n += 1) pages.add(n);
  }
  return [...pages];
}

const A4_MM = { width: 210, height: 297 };

/**
 * How long one page comes out, in mm, on the A4 printers (renderPage in Documents.kt): PDFs up to A4 width keep their
 * real size, the rest fit the 208 mm head, and nothing is longer than A4 except strips over two sheets long.
 */
export function printedPageMm(
  page: { width: number; height: number; widthMm: number | null; heightMm: number | null },
  landscape: boolean
) {
  const across = landscape ? page.height : page.width;
  const along = landscape ? page.width : page.height;
  if (!(across > 0) || !(along > 0)) return 0;
  const acrossMm = landscape ? page.heightMm : page.widthMm;
  const alongMm = landscape ? page.widthMm : page.heightMm;
  const length = acrossMm && alongMm && acrossMm <= 216 ? alongMm : (208 * along) / across;
  return length > A4_MM.height && length <= A4_MM.height * 2 ? A4_MM.height : length;
}

/** Feed after printing, in dots (8 dots = 1 mm). The vendor demo feeds 10 mm, which left the end of the page inside the printer. */
export const FEED_DOTS: Record<PrintSettings['feed'], number> = { short: 80, normal: 160, long: 280 };
/** Dots per mm of the A80 and Y50 (vendor demo YXSDK.dpi). */
export const PRINTER_DOTS_PER_MM = 8;

type Option<T> = { value: T; label: string; hint?: string; icon?: AppIconName; art?: AppIconName };

export const QUALITY_OPTIONS: Option<PrintSettings['quality']>[] = [
  { value: 'draft', label: 'Draft', hint: 'Light, saves battery' },
  { value: 'standard', label: 'Standard', hint: 'Everyday documents' },
  { value: 'best', label: 'Best', hint: 'Darkest, crisp detail' },
];

export const CONTENT_OPTIONS: Option<PrintSettings['content']>[] = [
  { value: 'text', label: 'Text & lines', hint: 'Sharp black edges', art: 'text' },
  { value: 'photo', label: 'Photo', hint: 'Shading with dots', art: 'photo' },
];

export const PAPER_OPTIONS: Option<PrintSettings['paper']>[] = [
  { value: 'roll', label: 'Normal', hint: 'Roll, sheets or black mark', art: 'sheetA4' },
  { value: 'tattoo', label: 'Tattoo', hint: 'Transfer sheets', art: 'stencil' },
  { value: 'label', label: 'Labels', hint: 'Gap between labels', art: 'tag' },
];

export const FEED_OPTIONS: Option<PrintSettings['feed']>[] = [
  { value: 'short', label: 'Short' },
  { value: 'normal', label: 'Normal' },
  { value: 'long', label: 'Long' },
];
