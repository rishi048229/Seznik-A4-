import type { ImageSourcePropType } from 'react-native';

import type { PrinterModel } from 'thermal-printer';

/**
 * Printer families as people know them. The SDK's 'A4 Lite' (A80) is the A4 Lite; its 'TEJ' (Y50) family, and any
 * printer whose Bluetooth name says HD, is sold as the A4 HD.
 */
export type PrinterFamily = 'a4-lite' | 'a4-hd' | 'label';

export function printerFamily(model?: PrinterModel | null, btName?: string | null): PrinterFamily | null {
  if (btName && /(^|[^a-z])hd([^a-z]|$)/i.test(btName)) return 'a4-hd';
  if (model === 'TEJ') return 'a4-hd';
  if (model === 'A4 Lite') return 'a4-lite';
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
