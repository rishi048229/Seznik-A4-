/*
 * The A4 page system every printable uses (phone app and web, shared).
 *
 * The sheet is A4, 210 × 297 mm. A document:
 *   1. declares exactly one page rule, `pageCss(margin)` → `@page { size: A4; margin: …mm }`.
 *      wrapPrintHtml adds a 14 mm default only when the document has none of its own;
 *   2. lays out inside `printableBox(margin)`, never against the whole sheet. The box is the
 *      space inside the margins minus PAGE_SAFETY_MM of height, because the phone renders A4
 *      as 595 × 842 pt (a hair off 210 × 297 mm) and a box that fills the page exactly can
 *      spill a sliver onto a blank extra page;
 *   3. gets A4_BASE_CSS (from wrapPrintHtml): border-box sizing everywhere, words too long for
 *      their line wrap instead of running off the page, images stay inside their box, and
 *      table rows and headings do not split across pages.
 *
 * Fixed one-page designs use `height` = printableBox().height. Designs that hold free text
 * (resume, biodata, salary slip, bills) use it as a `min-height` and let longer content flow
 * onto the next page instead of clipping it.
 *
 * The printers draw each A4 page edge to edge across their print width, so keep margins of
 * at least MIN_SAFE_MARGIN_MM: the 1 mm a side the print head cannot reach stays blank.
 */

/** The sheet. */
export const A4_MM = { width: 210, height: 297 } as const;
/** Margin of the printables (photos, cards, kids, office, shop, bills, biodata). */
export const PAGE_MARGIN_MM = 8;
/** Margin of plain documents (files, web pages, notes) when they declare none. */
export const DOCUMENT_MARGIN_MM = 14;
/** Height kept free at the foot of a fixed page so rounding never spills onto another page. */
export const PAGE_SAFETY_MM = 1;
/** Content closer than this to the sheet's edge may not print. */
export const MIN_SAFE_MARGIN_MM = 4;

/** The box a page's content may fill, in mm, for a given @page margin. */
export function printableBox(margin = PAGE_MARGIN_MM) {
  return {
    width: A4_MM.width - 2 * margin,
    height: A4_MM.height - 2 * margin - PAGE_SAFETY_MM,
  };
}

/** The one page rule of a document. */
export function pageCss(margin = PAGE_MARGIN_MM) {
  return `@page { size: A4; margin: ${margin}mm; }`;
}

/** Sizing and wrapping rules that keep content inside the page. Included by wrapPrintHtml. */
export const A4_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  body { overflow-wrap: break-word; }
  img, video, canvas { max-width: 100%; }
  pre { white-space: pre-wrap; overflow-wrap: anywhere; }
  tr, img, svg, figure { break-inside: avoid; }
  h1, h2, h3, h4 { break-after: avoid; }
`;

/** Extra rules for plain documents (files, spreadsheets, web pages): wide tables wrap their cells. */
const DOCUMENT_CSS = `
  td, th { overflow-wrap: anywhere; }
  body { overflow-wrap: anywhere; }
`;

/**
 * A printable HTML document on A4. `extraCss` may declare the page with `pageCss(margin)`;
 * without a page rule the document gets 14 mm margins and plain-document wrapping.
 */
export function wrapPrintHtml(body: string, extraCss = '') {
  const ownPage = /@page\b/.test(extraCss);
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      ${ownPage ? '' : pageCss(DOCUMENT_MARGIN_MM)}
      html, body {
        margin: 0;
        padding: 0;
        background: #fff;
        color: #000;
        font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      }
      body { padding: 16px; font-size: 14px; line-height: 1.45; }
      table { border-collapse: collapse; width: 100%; }
      td, th { border: 1px solid #555; padding: 6px; text-align: left; }
      h1, h2 { color: #000; }
      pre { word-break: break-word; }
      .sheet { display: grid; gap: 12px; align-items: center; justify-items: center; }
      ${A4_BASE_CSS}
      ${ownPage ? '' : DOCUMENT_CSS}
      ${extraCss}
    </style>
  </head>
  <body>${body}</body>
</html>`;
}

/* ------------------------------------------------------------------ pages made here */

const MADE = /<meta name="seznik-page" content="made( turned)?" \/?>/;

/**
 * Says that this page was made in Seznik A4, so a Starter account's print carries the small "Powered by" mark
 * (lib/page-mark.ts). Never for people's own files, court papers, ID photos, or anything cut out, stuck on or folded.
 * `turned`: a landscape page lying sideways on the sheet.
 */
export function madeHere(html: string, turned = /class="turn"/.test(html)) {
  return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" /><meta name="seznik-page" content="made${turned ? ' turned' : ''}" />`);
}

/** Was this page made here, and does it lie sideways? Null when it was not. The website's page picker may rewrite the tag without its slash. */
export function madePage(html: string): { turned: boolean } | null {
  const found = MADE.exec(html.slice(0, 4000));
  return found ? { turned: Boolean(found[1]) } : null;
}

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function withMirroredHtml(html: string) {
  return html.replace('<body>', '<body style="transform:scaleX(-1)">');
}
