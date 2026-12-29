/** Which pages of a file to print, as text: "all", "2", "1-3, 5". Pure, shared by the phone app and the website. */

/** Nothing chosen. Empty text means every page, so it needs a word of its own. */
export const NO_PAGES = '0';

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

/** The shortest text for these page numbers: [1, 2, 3, 5] is "1-3, 5". */
export function rangeOf(pages: number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let end = i;
    while (sorted[end + 1] === sorted[end] + 1) end += 1;
    parts.push(end === i ? String(sorted[i]) : `${sorted[i]}-${sorted[end]}`);
    i = end + 1;
  }
  return parts.join(', ') || NO_PAGES;
}

/** Adds the page to the choice, or takes it out. */
export function togglePage(count: number, range: string, page: number): string {
  const chosen = pagesInRange(count, range);
  return rangeOf(chosen.includes(page) ? chosen.filter((n) => n !== page) : [...chosen, page]);
}

/** Up to here every page gets its own button; longer files are typed. */
export const MAX_PAGE_BUTTONS = 60;
