import type { FontKey } from './types';

export type FontDef = {
  key: FontKey;
  label: string;
  /** Skia family names, tried in order, then the system's own fallback (Hindi etc.). */
  skia: string[];
  css: string;
  /** Sample for the font picker. */
  sample: string;
};

export const FONTS: FontDef[] = [
  { key: 'switzer', label: 'Switzer', skia: ['Switzer', 'sans-serif'], css: "'Switzer','Noto Sans Devanagari','Noto Sans',Roboto,Arial,sans-serif", sample: 'Aa' },
  { key: 'roboto', label: 'Roboto', skia: ['sans-serif'], css: "Roboto,'Noto Sans Devanagari','Noto Sans',Arial,sans-serif", sample: 'Aa' },
  { key: 'condensed', label: 'Condensed', skia: ['sans-serif-condensed', 'sans-serif'], css: "'Roboto Condensed','Arial Narrow','Noto Sans Devanagari',sans-serif", sample: 'Aa' },
  { key: 'serif', label: 'Serif', skia: ['serif'], css: "'Noto Serif','Noto Serif Devanagari',Georgia,serif", sample: 'Aa' },
  { key: 'mono', label: 'Mono', skia: ['monospace'], css: "'Roboto Mono','Courier New',monospace", sample: 'Aa' },
  { key: 'casual', label: 'Casual', skia: ['casual', 'cursive'], css: "'Comic Sans MS','Coming Soon',cursive", sample: 'Aa' },
];

export function fontDef(key: FontKey) {
  return FONTS.find((font) => font.key === key) ?? FONTS[0];
}

/** Points to mm. */
export const PT_MM = 25.4 / 72;
