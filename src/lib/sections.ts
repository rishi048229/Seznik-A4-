/**
 * The sections with lettering of their own, on the phone (constants/section-fonts.ts) and on the website
 * (components/section-fonts.css). Everything else keeps Switzer, and so does all small text.
 */
export type SectionId = 'kids' | 'study' | 'legal' | 'shop' | 'tattoo';

const PAGES: Record<string, SectionId> = {
  kids: 'kids',
  study: 'study',
  paper: 'study',
  notes: 'study',
  'remove-handwriting': 'study',
  agreements: 'legal',
  shop: 'shop',
  'shop-kit': 'shop',
  bills: 'shop',
  tattoos: 'tattoo',
  tattoo: 'tattoo',
};

/** The section of a website path ("/kids/maze") or an app route ("kids/[id]", "(tabs)/tattoos"). */
export function sectionOf(path: string | undefined): SectionId | undefined {
  return path === undefined ? undefined : PAGES[path.replace(/^\/?(\([^)]*\)\/)?/, '').split(/[/?#]/)[0]];
}
