export const TATTOO_CATEGORIES = [
  'All',
  'Yours',
  'Traditional',
  'Japanese',
  'Zodiac',
  'Mehndi',
  'Floral',
  'Animals',
  'Cute',
  'Celestial',
  'Love',
  'Dark',
  'Spiritual',
  'Mandala',
  'Geometric',
  'Fantasy',
  'Nature',
  'Tribal',
  'Minimal',
  'Lettering',
] as const;

export type TattooCategory = (typeof TATTOO_CATEGORIES)[number];

/** A design from the built-in flash library (black line art, square canvas). */
export type FlashDesign = {
  id: string;
  name: string;
  category: Exclude<TattooCategory, 'All' | 'Yours'>;
  /** Extra search words. */
  tags: string;
  /** require() of the PNG. */
  image: number;
};

/** Anything the studio can show and print: library flash or the artist's own design. */
export type TattooDesign = {
  id: string;
  name: string;
  category: Exclude<TattooCategory, 'All'>;
  tags?: string;
  /** require() for library flash, a file URI for the artist's own designs. */
  image: number | string;
  custom?: boolean;
};
