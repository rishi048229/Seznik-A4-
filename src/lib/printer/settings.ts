import AsyncStorage from '@/lib/sync/synced-storage';

import type { AppIconName } from '@/components/app-icon';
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
  paper: 'roll' | 'tattoo' | 'label' | 'blackmark';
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
  photo: { content: 'photo', quality: 'best' },
  // Tattoo transfers: SDK tattoo-paper mode, mirrored so the design reads right on skin, darkest heat.
  tattoo: { paper: 'tattoo', mirrored: true, quality: 'best', content: 'text', contrast: 3 },
};

export function settingsGroup(kind: PrintKind, mimeType?: string): SettingsGroup {
  if (kind === 'tattoo') return 'tattoo';
  if (kind === 'image' || mimeType?.startsWith('image/')) return 'photo';
  return 'document';
}

const key = (group: SettingsGroup) => `a4.print.settings.v1.${group}`;

/** Last-used settings for this kind of print (copies and page range always start fresh). */
export async function loadPrintSettings(group: SettingsGroup, preset?: Partial<PrintSettings>): Promise<PrintSettings> {
  let saved: Partial<PrintSettings> = {};
  try {
    const raw = await AsyncStorage.getItem(key(group));
    if (raw) saved = JSON.parse(raw) as Partial<PrintSettings>;
  } catch {
    saved = {};
  }
  return { ...BASE, ...GROUP_DEFAULTS[group], ...saved, ...preset, copies: 1, pageRange: 'all' };
}

export async function savePrintSettings(group: SettingsGroup, settings: PrintSettings) {
  const { copies: _copies, pageRange: _range, ...rest } = settings;
  await AsyncStorage.setItem(key(group), JSON.stringify(rest));
}

/** Values handed to the native module. */
export function nativePrintOptions(settings: PrintSettings) {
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
    // PrinterConstantPool.PaperType: 0 gap (labels), 1 continuous, 2 black mark, 3 tattoo.
    paperType: { label: 0, roll: 1, blackmark: 2, tattoo: 3 }[settings.paper],
    dither: settings.content === 'photo',
    threshold: [96, 112, 128, 150, 172][settings.contrast - 1],
    // Paper pushed out after printing, in printer dots: 5, 10 and 25 mm at 8 dots/mm (A80 and Y50).
    // The SDK sends the count as one byte, so it must stay ≤ 255 (320 used to feed only 64).
    feedDots: FEED_DOTS[settings.feed],
  };
}

export type NativePrintOptions = ReturnType<typeof nativePrintOptions>;

/** Feed after printing, in dots (8 dots = 1 mm). Vendor demo: 10 mm after the last page on the A80. */
export const FEED_DOTS: Record<PrintSettings['feed'], number> = { short: 40, normal: 80, long: 200 };
/** Dots per mm of the A80 and Y50 (vendor demo YXSDK.dpi). */
export const PRINTER_DOTS_PER_MM = 8;

type Option<T> = { value: T; label: string; hint?: string; icon?: AppIconName };

export const QUALITY_OPTIONS: Option<PrintSettings['quality']>[] = [
  { value: 'draft', label: 'Draft', hint: 'Light, saves battery' },
  { value: 'standard', label: 'Standard', hint: 'Everyday documents' },
  { value: 'best', label: 'Best', hint: 'Darkest, crisp detail' },
];

export const CONTENT_OPTIONS: Option<PrintSettings['content']>[] = [
  { value: 'text', label: 'Text & lines', hint: 'Sharp black edges', icon: 'text' },
  { value: 'photo', label: 'Photo', hint: 'Shading with dots', icon: 'image' },
];

export const PAPER_OPTIONS: Option<PrintSettings['paper']>[] = [
  { value: 'roll', label: 'Plain roll', hint: '216 mm continuous' },
  { value: 'tattoo', label: 'Tattoo paper', hint: 'Transfer sheets' },
  { value: 'label', label: 'Labels', hint: 'Gap between labels' },
  { value: 'blackmark', label: 'Black mark', hint: 'Marked paper' },
];

export const FEED_OPTIONS: Option<PrintSettings['feed']>[] = [
  { value: 'short', label: 'Short' },
  { value: 'normal', label: 'Normal' },
  { value: 'long', label: 'Long' },
];
