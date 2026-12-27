/**
 * Header, footer and page numbers: set once for the whole design and drawn on every page, both in
 * the editors and in print. They are made into ordinary text and line elements on the fly, so the
 * canvas renderers and the print HTML draw them exactly like everything else; they are never saved
 * into the pages, so they cannot be dragged off by accident and always say the right page number.
 */
import { makeLine, makeText } from './factory';
import type { Align, Doc, El } from './types';

export type PageNumberStyle = 'none' | 'n' | 'n-of-m' | 'page-n' | 'page-n-of-m';

export type PageFurniture = {
  header: string;
  footer: string;
  numbers: PageNumberStyle;
  /** Where the page number sits in the footer line. */
  numbersAt: Align;
  /** Header / footer text alignment. */
  align: Align;
  /** Points. */
  size: number;
  /** A thin rule under the header and over the footer. */
  rule: boolean;
  /** Leave the first page (a cover) plain. */
  skipFirst: boolean;
};

export const NO_FURNITURE: PageFurniture = { header: '', footer: '', numbers: 'none', numbersAt: 'center', align: 'center', size: 9, rule: false, skipFirst: false };

export const PAGE_NUMBER_STYLES: { key: PageNumberStyle; label: string }[] = [
  { key: 'none', label: 'None' },
  { key: 'n', label: '1' },
  { key: 'n-of-m', label: '1 / 3' },
  { key: 'page-n', label: 'Page 1' },
  { key: 'page-n-of-m', label: 'Page 1 of 3' },
];

export function furnitureOf(doc: Pick<Doc, 'furniture'>): PageFurniture {
  return { ...NO_FURNITURE, ...(doc.furniture ?? {}) };
}

export function hasFurniture(f: PageFurniture) {
  return f.header.trim() !== '' || f.footer.trim() !== '' || f.numbers !== 'none';
}

export function pageNumberText(style: PageNumberStyle, n: number, total: number) {
  if (style === 'n') return `${n}`;
  if (style === 'n-of-m') return `${n} / ${total}`;
  if (style === 'page-n') return `Page ${n}`;
  if (style === 'page-n-of-m') return `Page ${n} of ${total}`;
  return '';
}

/** Distance of the header / footer from the page edge: inside the printer's safe area. */
export function furnitureInset(doc: Pick<Doc, 'w' | 'h'>) {
  return Math.min(Math.max(doc.w, doc.h) > 150 ? 7 : 3, Math.min(doc.w, doc.h) * 0.08);
}

/** The header, footer and page number of one page as elements (ids are stable per page). */
export function furnitureEls(doc: Doc, pageIndex: number): El[] {
  const f = furnitureOf(doc);
  if (!hasFurniture(f) || (f.skipFirst && pageIndex === 0)) return [];
  const inset = furnitureInset(doc);
  const lineH = f.size * 0.3528 * 1.2;
  const w = doc.w - inset * 2;
  const out: El[] = [];
  const base = { size: f.size, color: '#000000', lineHeight: 1.2 };
  const id = (part: string) => `furniture-${part}-${pageIndex}`;
  if (f.header.trim()) {
    out.push({ ...makeText({ ...base, text: f.header, x: inset, y: inset, w, h: lineH, align: f.align }), id: id('h') });
    if (f.rule) out.push({ ...makeLine({ x: inset, y: inset + lineH + 0.2, w, h: 2, strokeW: 0.3, stroke: '#000000' }), id: id('hr') });
  }
  const number = pageNumberText(f.numbers, pageIndex + 1, doc.pages.length);
  const footY = doc.h - inset - lineH;
  const footer = f.footer.trim();
  if (footer || number) {
    if (f.rule) out.push({ ...makeLine({ x: inset, y: footY - 2.2, w, h: 2, strokeW: 0.3, stroke: '#000000' }), id: id('fr') });
    if (footer && number && f.numbersAt === f.align) {
      out.push({ ...makeText({ ...base, text: `${footer}  ·  ${number}`, x: inset, y: footY, w, h: lineH, align: f.align }), id: id('f') });
    } else {
      if (footer) out.push({ ...makeText({ ...base, text: footer, x: inset, y: footY, w, h: lineH, align: f.align }), id: id('f') });
      if (number) out.push({ ...makeText({ ...base, text: number, x: inset, y: footY, w, h: lineH, align: f.numbersAt }), id: id('n') });
    }
  }
  return out;
}
