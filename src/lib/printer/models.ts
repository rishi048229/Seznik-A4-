import type { ImageSourcePropType } from 'react-native';

import type { PrinterModel } from 'thermal-printer';

/**
 * Printer families as people know them, told apart by the printer's Bluetooth name:
 *   A4 Lite: names start with "seznik_A4lite_" (any capitalisation) or "C80" (C80_BA49), then a number.
 *   A4 HD:   names start with "A80" (A80…, A80H…).
 * All print with the same command set (the C80 through our own driver, DirectPrinter.java); only the name and photo differ. Only these two families are
 * listed on the Connect screen.
 */
export type PrinterFamily = 'a4-lite' | 'a4-hd' | 'label';

export type SeznikFamily = 'a4-lite' | 'a4-hd';

export const SEZNIK_FAMILIES: readonly SeznikFamily[] = ['a4-lite', 'a4-hd'];

/** Which Seznik printer a Bluetooth name belongs to, or null for any other device. */
export function seznikFamily(...names: (string | null | undefined)[]): SeznikFamily | null {
  for (const raw of names) {
    const name = (raw ?? '').trim();
    if (/^(seznik_a4lite_|c80)/i.test(name)) return 'a4-lite';
    if (/^a80/i.test(name)) return 'a4-hd';
  }
  return null;
}

/** Hint under each family button: how its Bluetooth names look. */
export const FAMILY_NAME_HINT: Record<SeznikFamily, string> = {
  'a4-lite': 'Seznik_A4lite_… / C80…',
  'a4-hd': 'A80… / A80H…',
};

export function printerFamily(model?: PrinterModel | null, ...names: (string | null | undefined)[]): PrinterFamily | null {
  const byName = seznikFamily(...names);
  if (byName) return byName;
  if (model === 'Label printer') return 'label';
  return null;
}

export function familyLabel(family: PrinterFamily | null): string | null {
  if (family === 'a4-lite') return 'A4 Lite';
  if (family === 'a4-hd') return 'A4 HD';
  if (family === 'label') return 'Label printer';
  return null;
}

/** Product photos (assets/printers, trimmed PNGs with transparent backgrounds). Label printers have none yet. */
const PHOTOS: Partial<Record<PrinterFamily, ImageSourcePropType>> = {
  'a4-lite': require('@/assets/printers/a4-lite.png'),
  'a4-hd': require('@/assets/printers/a4-hd.png'),
};

export function printerPhoto(family: PrinterFamily | null): ImageSourcePropType | null {
  return family ? (PHOTOS[family] ?? null) : null;
}

/** Width / height of each photo, so it can be sized by width without distortion. */
export const PHOTO_ASPECT: Record<'a4-lite' | 'a4-hd', number> = { 'a4-lite': 1200 / 275, 'a4-hd': 1200 / 393 };
