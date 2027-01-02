import { madePage } from '@/lib/documents/html';
import { MARK_MM, markSvg } from '@/lib/page-mark';
import { isPaid } from '@/lib/plan';

import { pageMargins } from '~/lib/printer/margins';
import { syncController } from '~/lib/sync/manager';

const ON = 'data-seznik-mark';
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** How the "Powered by" mark goes on this page's print, or null for none: Professional, or a page that was not made here. */
export function markFor(html: string): { turned: boolean } | null {
  return isPaid(syncController().getSnapshot().user?.plan) ? null : madePage(html);
}

/**
 * The document as it prints for this account: with the mark in the margin of every page when it should have one. The
 * print dialog draws it from the @page rule; our own page drawing (printer/render.ts) finds it with markOn().
 */
export function withMark(html: string): string {
  const mark = markFor(html);
  if (!mark || html.includes(ON)) return html;
  const from = MARK_MM.edge + MARK_MM.height;
  const box = mark.turned
    ? `@left-middle { content: url("${uri(markSvg(true))}"); text-align: left; vertical-align: middle; margin-left: ${MARK_MM.edge}mm; }`
    : `@bottom-center { content: url("${uri(markSvg())}"); text-align: center; vertical-align: top; margin-top: ${(pageMargins(html).bottom - from).toFixed(2)}mm; }`;
  return html.replace(/<\/head>/i, () => `<style ${ON}="${mark.turned ? 'turned' : 'upright'}">@page { ${box} }</style></head>`);
}

/** Does this document print with the mark? */
export function markOn(html: string): { turned: boolean } | null {
  const found = new RegExp(`${ON}="(turned|upright)"`).exec(html);
  return found ? { turned: found[1] === 'turned' } : null;
}
