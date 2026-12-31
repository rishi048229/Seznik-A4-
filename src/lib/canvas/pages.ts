import { LABEL_PAPER } from '../paper-features';
import type { Doc, Page } from './types';
import { uid } from './types';

export type PagePreset = {
  id: string;
  label: string;
  group: 'Paper' | 'Social' | 'Cards' | 'Labels' | 'Other';
  w: number;
  h: number;
  note?: string;
};

/**
 * Page sizes the studio offers. All of them print: smaller ones are centred or repeated on an A4
 * sheet, larger ones are scaled to fit (see sheet-layout.ts).
 */
const ALL_PRESETS: PagePreset[] = [
  { id: 'a4', label: 'A4 portrait', group: 'Paper', w: 210, h: 297, note: 'Full sheet' },
  { id: 'a4-land', label: 'A4 landscape', group: 'Paper', w: 297, h: 210, note: 'Turned on the sheet' },
  { id: 'a5', label: 'A5', group: 'Paper', w: 148, h: 210, note: 'Half a sheet' },
  { id: 'a6', label: 'A6', group: 'Paper', w: 105, h: 148, note: '2 on a sheet' },
  { id: 'letter', label: 'Letter', group: 'Paper', w: 216, h: 279 },
  { id: 'square', label: 'Square', group: 'Social', w: 140, h: 140, note: 'Instagram post' },
  { id: 'story', label: 'Story', group: 'Social', w: 90, h: 160, note: '9:16' },
  { id: 'poster-4x5', label: 'Post 4:5', group: 'Social', w: 128, h: 160 },
  { id: 'banner', label: 'Banner', group: 'Other', w: 297, h: 90, note: 'Wide strip' },
  { id: 'card', label: 'Business card', group: 'Cards', w: 90, h: 55, note: '9 on a sheet' },
  { id: 'card-us', label: 'Card (US)', group: 'Cards', w: 89, h: 51 },
  { id: 'id-card', label: 'ID card', group: 'Cards', w: 86, h: 54 },
  { id: 'photo-4x6', label: 'Photo 4×6 in', group: 'Cards', w: 102, h: 152 },
  { id: 'greeting', label: 'Greeting card', group: 'Cards', w: 148, h: 105 },
  { id: 'label-50x25', label: 'Label 50×25', group: 'Labels', w: 50, h: 25, note: 'Small' },
  { id: 'label-70x25', label: 'Label 70×25', group: 'Labels', w: 70, h: 25, note: 'Book / name' },
  { id: 'label-75x50', label: 'Label 75×50', group: 'Labels', w: 75, h: 50 },
  { id: 'label-99x38', label: 'Label 99×38', group: 'Labels', w: 99, h: 38, note: 'Address / file' },
  { id: 'label-100x50', label: 'Label 100×50', group: 'Labels', w: 100, h: 50 },
  { id: 'label-100x150', label: 'Label 100×150', group: 'Labels', w: 100, h: 150, note: 'Shipping' },
  { id: 'tag', label: 'Hang tag', group: 'Labels', w: 40, h: 70 },
];

/** The sizes on offer. A saved design keeps its own size, offered or not. */
export const PAGE_PRESETS = ALL_PRESETS.filter((preset) => LABEL_PAPER || preset.group !== 'Labels');

export const CUSTOM_LIMITS = { min: 20, max: 420 } as const;

export function presetById(id: string) {
  return ALL_PRESETS.find((preset) => preset.id === id);
}

export function newPage(bg = '#FFFFFF'): Page {
  return { id: uid('p'), bg, pattern: 'none', patternColor: '#C3CAC6', patternGap: 5, elements: [] };
}

export function newDoc(preset: { id: string; w: number; h: number }, name = 'Untitled design'): Doc {
  const now = Date.now();
  return { id: uid('d'), name, w: preset.w, h: preset.h, presetId: preset.id, pages: [newPage()], createdAt: now, updatedAt: now };
}
