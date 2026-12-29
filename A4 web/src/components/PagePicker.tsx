import { useMemo, useState } from 'react';

import { MAX_PAGE_BUTTONS, NO_PAGES, pagesInRange, togglePage } from '@/lib/printer/page-range';
import './page-picker.css';

const PAGE = /<div class="pg"/g;

/** The print document with only these pages (its sheets are `<div class="pg">`: PDFs and photo sheets). */
function onlyPages(html: string, pages: number[]) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('.pg').forEach((sheet, i) => {
    if (!pages.includes(i + 1)) sheet.remove();
  });
  return `<!DOCTYPE html>${doc.documentElement.outerHTML}`;
}

/** Page choice for a print document: `html` holds only the chosen pages, `none` is true when nothing is chosen. */
export function usePageChoice(html: string, known?: number) {
  const count = useMemo(() => known ?? html.match(PAGE)?.length ?? 1, [html, known]);
  // A choice belongs to a file with this many pages.
  const [saved, setSaved] = useState({ count, range: 'all' });
  const range = saved.count === count ? saved.range : 'all';
  const pick = (document: string) => {
    const pages = pagesInRange(count, range);
    return pages.length === count ? document : onlyPages(document, pages);
  };
  const none = count > 1 && pagesInRange(count, range).length === 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const picked = useMemo(() => (count > 1 && html && !none ? pick(html) : html), [html, count, range, none]);
  return { count, range, setRange: (next: string) => setSaved({ count, range: next }), none, html: picked, pick };
}

/** "All pages" or the ones clicked or typed. Nothing for a single page. */
export function PagePicker({ count, range, onChange }: { count: number; range: string; onChange: (range: string) => void }) {
  if (count < 2) return null;
  const some = range.trim().toLowerCase() !== 'all';
  const chosen = pagesInRange(count, range);
  return (
    <div className="page-pick">
      <div className="page-pick-head">
        <span>
          <b>Pages to print</b>
          <small role="status">{some ? (chosen.length ? `${chosen.length} of ${count} pages` : 'Choose at least one page') : `All ${count} pages`}</small>
        </span>
        <div className="segmented" role="group" aria-label="Pages to print">
          <button type="button" aria-pressed={!some} onClick={() => onChange('all')}>
            All pages
          </button>
          <button type="button" aria-pressed={some} onClick={() => (some ? undefined : onChange('1'))}>
            Choose pages
          </button>
        </div>
      </div>
      {some ? (
        <>
          {count <= MAX_PAGE_BUTTONS ? (
            <div className="page-pick-grid" role="group" aria-label="Page numbers">
              {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-label={`Page ${n}`} aria-pressed={chosen.includes(n)} onClick={() => onChange(togglePage(count, range, n))}>
                  {n}
                </button>
              ))}
            </div>
          ) : null}
          <input className="input" aria-label="Type the pages to print" placeholder="Or type them: 1-3, 5" value={range === NO_PAGES ? '' : range} onChange={(e) => onChange(e.target.value.trim() ? e.target.value : NO_PAGES)} />
        </>
      ) : null}
    </div>
  );
}
