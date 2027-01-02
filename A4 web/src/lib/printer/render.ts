import { domToForeignObjectSvg } from 'modern-screenshot';

import { A4_MM, MIN_SAFE_MARGIN_MM } from '@/lib/documents/html';

import { markOn } from '~/lib/page-mark';

import { drawMark } from './draw-mark';
import { pageMargins } from './margins';
import type { PrinterModel } from './protocol';

// The @page margin parser lives in its own small file so the on-screen A4 preview can use it without loading
// this renderer (and modern-screenshot).
export { pageMargins, type Margins } from './margins';

/**
 * Pages to print, rendered one at a time so only one page-size canvas is alive at once.
 * Every page is `widthDots` wide (the model's print width).
 */
export type PageSet = {
  count: number;
  widthDots: number;
  render(index: number): Promise<HTMLCanvasElement>;
  dispose(): void;
};

/** A word of real text on a laid-out page (htmlPages with `vector`), in mm from the sheet's top-left corner. */
export type TextRun = {
  text: string;
  /** Left edge and width of the word. */
  x: number;
  width: number;
  /** The text baseline. */
  baseline: number;
  /** Font size. */
  size: number;
  family: 'sans' | 'serif' | 'mono';
  bold: boolean;
  italic: boolean;
  /** sRGB, 0–255. */
  color: [number, number, number];
  /** In a font the PDF does not have: the picture shows the word, this only makes it selectable and searchable. */
  unseen: boolean;
};

/** htmlPages for a PDF: each sheet upright in its own orientation, with its words as text. */
export type SheetSet = PageSet & {
  /** The sheet, in mm: 210 × 297, or 297 × 210 for a document that asks for `@page { size: A4 landscape }`. */
  paper: { width: number; height: number };
  /** The page drawn upright at `dotsPerMm`, without the words returned by textRuns (when `vector` was set). */
  renderSheet(index: number, dotsPerMm: number): Promise<HTMLCanvasElement>;
  textRuns(index: number): TextRun[];
};

export type HtmlPagesOptions = {
  /**
   * Leave the words that `vector` accepts out of the pictures and return them from textRuns, so a PDF can
   * draw them as real (selectable, sharp, small) text. Words it refuses stay in the picture.
   */
  vector?: (text: string) => boolean;
};

const PX_PER_MM = 96 / 25.4;

/**
 * How an A4 page maps onto a model's print head. The page prints at true size, dotsPerMm
 * dots per millimetre, centred on the head: a 210 mm sheet is a little wider than the
 * A80/Y50 head (208 mm), so the 1 mm each side that falls outside it is cropped. That strip
 * is always blank, because every document keeps margins of at least MIN_SAFE_MARGIN_MM
 * (src/lib/documents/html.ts). The page is exactly 297 mm long, never more.
 * A head much narrower than A4 (label printers) gets the whole width scaled down instead.
 */
export function a4Geometry(model: PrinterModel) {
  const width = model.pageWidthDots;
  const trueScale = A4_MM.width * model.dotsPerMm - width <= 2 * MIN_SAFE_MARGIN_MM * model.dotsPerMm;
  /** Dots per mm of the sheet. */
  const dotsPerMm = trueScale ? model.dotsPerMm : width / A4_MM.width;
  return {
    width,
    height: Math.round(A4_MM.height * dotsPerMm),
    dotsPerMm,
    /** Dots of the sheet cut off at the left (negative: white added). */
    cropLeft: (A4_MM.width * dotsPerMm - width) / 2,
  };
}

/** A4 page height in dots for a model: what one sheet of a document (or one piece of a long image) may use. */
export const a4HeightDots = (model: PrinterModel) => a4Geometry(model).height;

const SIZE_UNIT_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, px: 25.4 / 96, pt: 25.4 / 72, pc: 25.4 / 6, q: 0.25 };

function sizeMm(token: string): number | null {
  const match = /^(\d*\.?\d+)([a-z]+)$/i.exec(token.trim());
  const factor = match ? SIZE_UNIT_MM[match[2].toLowerCase()] : undefined;
  return match && factor !== undefined ? parseFloat(match[1]) * factor : null;
}

/**
 * The sheet the document asks for: A4, turned sideways when its `@page` says `size: A4 landscape` (or
 * `landscape`, or a width larger than the height). Seznik prints A4 only, so other sizes are A4.
 */
export function paperSize(html: string): { width: number; height: number; landscape: boolean } {
  let landscape = false;
  for (const rule of html.matchAll(/@page\s*\{([^}]*)\}/gi)) {
    const size = /(?:^|;)\s*size\s*:\s*([^;]+)/i.exec(rule[1]);
    if (!size) continue;
    const value = size[1].replace(/!important/i, '').trim().toLowerCase();
    if (/\blandscape\b/.test(value)) landscape = true;
    else if (/\bportrait\b/.test(value)) landscape = false;
    else {
      const [w, h] = value.split(/\s+/).map(sizeMm);
      if (w !== null && h !== null && w !== undefined && h !== undefined) landscape = w > h;
      else landscape = false;
    }
  }
  return landscape ? { width: A4_MM.height, height: A4_MM.width, landscape } : { width: A4_MM.width, height: A4_MM.height, landscape };
}

/** Print styles apply, screen-only styles do not: the page lays out as the print dialog would. */
function asPrintMedia(html: string) {
  return html.replace(/@media\s+print\b/gi, '@media all').replace(/@media\s+screen\b/gi, '@media not all');
}

const FORCED = new Set(['page', 'always', 'left', 'right', 'recto', 'verso']);
/** Elements a page cut should not go through. */
const SOLID = 'img,svg,canvas,video,picture,tr,figure,hr';
/** Marks the iframe's position: fixed elements, which print on every page. */
const FIXED_ATTR = 'data-a4-fixed';

async function settle(doc: Document) {
  const images = Array.from(doc.images);
  await Promise.all(
    images.map((image) =>
      image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener('load', () => resolve(), { once: true });
            image.addEventListener('error', () => resolve(), { once: true });
          })
    )
  );
  await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  await doc.fonts?.ready;
  const view = doc.defaultView ?? window;
  // A hidden tab draws no frames: do not wait for one for ever.
  await new Promise<void>((resolve) => {
    view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve()));
    if (document.hidden) setTimeout(resolve, 300);
  });
}

type Band = { top: number; bottom: number };
/** A table whose header and footer rows repeat on every page it runs across (as print does). */
type Repeating = { table: Band; head: Band | null; foot: Band | null };
/** One printed page: a slice of the document, plus the table headers and footers repeated on it. */
type Slice = { top: number; bottom: number; heads: Band[]; feet: Band[] };

/**
 * Lays the HTML out on A4 the way the print dialog and the phone app do (HTML → A4 pages with
 * the document's @page margins), and returns its pages, each exactly one A4 sheet tall
 * (a4Geometry). Page breaks follow `break-before/after: page` (and `page-break-*`); content
 * longer than a page is cut, moving the cut up so it does not slice through a line of text,
 * an image or a table row, or leave a heading alone at the foot of a page. As in print, table
 * headers and footers repeat on each page a table runs across, and `position: fixed` elements
 * appear on every page.
 *
 * A document that asks for `@page { size: A4 landscape }` is laid out sideways (297 mm wide);
 * render() turns those sheets a quarter for the upright print head. Content wider than the
 * page (a wide table or a long unbroken line) is scaled down to fit the width, as the print
 * dialog's "fit to page width" does, instead of being cut off.
 */
export function htmlPages(html: string, model: PrinterModel): Promise<PageSet>;
export function htmlPages(html: string, model: PrinterModel, options: HtmlPagesOptions): Promise<SheetSet>;
export async function htmlPages(html: string, model: PrinterModel, options: HtmlPagesOptions = {}): Promise<SheetSet> {
  const margins = pageMargins(html);
  const paper = paperSize(html);
  const mark = markOn(html);
  /** Page content box in CSS px of the paper. */
  const contentWidth = (paper.width - margins.left - margins.right) * PX_PER_MM;
  const pageHeightPaper = (paper.height - margins.top - margins.bottom) * PX_PER_MM;

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  const place = (width: number, height: number) => (frame.style.cssText = `position:fixed;left:-100000px;top:0;width:${width}px;height:${height}px;border:0;pointer-events:none`);
  place(contentWidth, pageHeightPaper);
  document.body.appendChild(frame);
  const dispose = () => frame.remove();

  try {
    const doc = frame.contentDocument;
    const view = frame.contentWindow;
    if (!doc || !view) throw new Error('Could not lay the page out.');
    doc.open();
    doc.write(asPrintMedia(html));
    doc.close();
    // A scrollbar would take ~15 px off the content width; paper has none.
    const noScrollbar = doc.createElement('style');
    // body is its own block formatting context, as the snapshot's cloned <body> is: otherwise a first
    // child's top margin (an h1's) collapses through the body here but not in the snapshot, and the
    // picture would sit lower than the measured text and the page cuts.
    noScrollbar.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}body{display:flow-root}';
    (doc.head ?? doc.documentElement).appendChild(noScrollbar);
    await settle(doc);

    // Too wide for the page: lay it out wider and scale the whole page down (fit to width).
    /** Paper px per layout px (1, or less when the content was scaled down to fit). */
    let fit = 1;
    for (let round = 0; round < 3; round++) {
      const needed = Math.max(doc.documentElement.scrollWidth, doc.body?.scrollWidth ?? 0);
      const width = contentWidth / fit;
      if (needed <= width + 1) break;
      fit = Math.max(0.4, contentWidth / needed);
      place(contentWidth / fit, pageHeightPaper / fit);
      await settle(doc);
      if (fit === 0.4) break;
    }
    /** One page of content, in layout px. */
    const pageHeight = pageHeightPaper / fit;

    // Word files place pictures by page: here the pages lie under each other without their headers and footers.
    doc.documentElement.style.setProperty('--hf', '0pt');
    doc.documentElement.style.setProperty('--flat', '1');
    const body = doc.body;
    liftBottomMargins(view, body);
    const bodyBox = body.getBoundingClientRect();
    const scrollY = view.scrollY;
    const total = Math.max(doc.documentElement.scrollHeight, body.scrollHeight, bodyBox.bottom + scrollY);

    // Forced breaks, fixed elements and repeating table headers.
    const cuts = new Set<number>();
    const fixed: Element[] = [];
    const repeating: Repeating[] = [];
    /** Things a page should not end with: headings (break-after: avoid) and table headers with no row under them. */
    const keepWithNext: Band[] = [];
    const bandOf = (element: Element | null): Band | null => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return box.height > 0 ? { top: box.top + scrollY, bottom: box.bottom + scrollY } : null;
    };
    for (const element of Array.from(body.querySelectorAll<HTMLElement>('*'))) {
      const style = view.getComputedStyle(element);
      if (style.display === 'none') continue;
      if (style.position === 'fixed') fixed.push(element);
      if (element.tagName === 'TABLE') {
        const table = element as HTMLTableElement;
        const head = bandOf(table.tHead);
        const foot = bandOf(table.tFoot);
        const box = bandOf(table);
        if (box && (head || foot)) repeating.push({ table: box, head, foot });
        if (head) keepWithNext.push(head);
      }
      if (style.breakAfter === 'avoid' || style.breakAfter === 'avoid-page' || style.pageBreakAfter === 'avoid' || /^H[1-6]$/.test(element.tagName)) {
        const band = bandOf(element);
        if (band && band.bottom - band.top < pageHeight * 0.3) keepWithNext.push(band);
      }
      const before = FORCED.has(style.breakBefore) || style.pageBreakBefore === 'always';
      const after = FORCED.has(style.breakAfter) || style.pageBreakAfter === 'always';
      if (!before && !after) continue;
      const box = element.getBoundingClientRect();
      if (before) cuts.add(box.top + scrollY);
      if (after) cuts.add(box.bottom + scrollY);
    }
    repeating.sort((a, b) => a.table.top - b.table.top);
    const bounds = [0, ...Array.from(cuts).filter((y) => y > 1 && y < total - 1), total].sort((a, b) => a - b);

    // Things a cut should avoid, collected only if some stretch is longer than a page.
    let solid: Band[] | null = null;
    const solidRects = () => {
      if (solid) return solid;
      const rects: Band[] = [];
      const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      const range = doc.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        range.selectNodeContents(node);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.height > 0) rects.push({ top: rect.top + scrollY, bottom: rect.bottom + scrollY });
        }
      }
      for (const element of Array.from(body.querySelectorAll<Element>('*'))) {
        const style = view.getComputedStyle(element);
        const avoid = style.breakInside === 'avoid' || style.breakInside === 'avoid-page' || style.pageBreakInside === 'avoid';
        if (!avoid && !element.matches(SOLID)) continue;
        const box = element.getBoundingClientRect();
        if (box.height > 0) rects.push({ top: box.top + scrollY, bottom: box.bottom + scrollY });
      }
      solid = rects.filter((rect) => rect.bottom - rect.top < pageHeight * 0.75);
      return solid;
    };
    /** Whether any text or picture shows between y0 and y1 (spacers and empty rows do not count). */
    let ink: Band[] | null = null;
    const hasContent = (y0: number, y1: number) => {
      if (!ink) {
        const rects: Band[] = [];
        const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        const range = doc.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.nodeValue || !node.nodeValue.trim() || (node.parentElement && view.getComputedStyle(node.parentElement).visibility === 'hidden')) continue;
          range.selectNodeContents(node);
          for (const rect of Array.from(range.getClientRects())) if (rect.height > 0) rects.push({ top: rect.top + scrollY, bottom: rect.bottom + scrollY });
        }
        for (const element of Array.from(body.querySelectorAll('img,svg,canvas,video,hr'))) {
          const box = element.getBoundingClientRect();
          if (box.height > 0 && box.width > 0) rects.push({ top: box.top + scrollY, bottom: box.bottom + scrollY });
        }
        ink = rects;
      }
      return ink.some((rect) => rect.bottom > y0 + 0.5 && rect.top < y1 - 0.5);
    };
    const cutBefore = (top: number, limit: number, room: number) => {
      let cut = limit;
      for (let moved = true; moved; ) {
        moved = false;
        for (const rect of solidRects()) {
          if (rect.top < cut - 0.5 && rect.bottom > cut + 0.5 && rect.top > top) {
            cut = rect.top;
            moved = true;
          }
        }
        // A heading (or a table's header row) with nothing of its own under it moves to the next page.
        for (const band of keepWithNext) {
          if (band.top > top + 0.5 && band.bottom <= cut + 0.5 && band.top < cut - 0.5 && !hasContent(band.bottom, cut)) {
            cut = band.top;
            moved = true;
          }
        }
      }
      // Never give up more than a quarter of the page to keep something whole.
      return cut < top + room * 0.75 ? limit : cut;
    };
    /** Headers of the tables a page starting at y continues (outermost first). */
    const headsAt = (y: number) =>
      repeating.filter((r) => r.head && r.table.top < y - 0.5 && r.table.bottom > y + 0.5 && r.head.bottom <= y + 0.5).map((r) => r.head as Band);
    /** Footers of the tables a page ending at y leaves unfinished (innermost first). */
    const feetAt = (y: number) =>
      repeating
        .filter((r) => r.foot && r.table.top < y - 0.5 && r.foot.bottom > y + 0.5)
        .map((r) => r.foot as Band)
        .reverse();
    const height = (bands: Band[]) => bands.reduce((sum, band) => sum + band.bottom - band.top, 0);

    const pages: Slice[] = [];
    const tolerance = 2;
    for (let i = 0; i + 1 < bounds.length; i++) {
      let y = bounds[i];
      const end = bounds[i + 1];
      for (let guard = 0; guard < 10_000; guard++) {
        const heads = headsAt(y);
        let room = pageHeight - height(heads);
        if (end - y <= room + tolerance) {
          // A sliver under a line high, or a stretch with nothing printed in it (a spacer, the
          // bottom margin), is not a page of its own.
          if (pages.length === 0 || (end - y >= 12 && hasContent(y, end))) pages.push({ top: y, bottom: Math.min(end, y + room), heads, feet: [] });
          break;
        }
        let feet = feetAt(y + room);
        room -= height(feet);
        if (room < pageHeight * 0.25) {
          // Headers that leave no room for rows are dropped, as print does.
          feet = [];
          room = pageHeight;
        }
        const cut = cutBefore(y, y + room, room);
        feet = feetAt(cut).filter((band) => feet.includes(band));
        pages.push({ top: y, bottom: cut, heads: room === pageHeight ? [] : heads, feet });
        y = cut;
      }
    }

    for (const element of fixed) element.setAttribute(FIXED_ATTR, '');
    const bodyTop = bodyBox.top + scrollY;
    const bodyLeft = bodyBox.left + view.scrollX;

    /** Where each band of a page sits: [band, y of its top on the sheet, in layout px below the top margin]. */
    const layoutOf = (page: Slice) => {
      const out: { band: Band; at: number }[] = [];
      let at = 0;
      for (const band of [...page.heads, { top: page.top, bottom: page.bottom }, ...page.feet]) {
        out.push({ band, at });
        at += band.bottom - band.top;
      }
      return out;
    };
    const bottomLimit = pageHeight + 0.5;

    // Words drawn as real text (PDF output): measured here, left out of the pictures below.
    type Word = { text: string; left: number; width: number; top: number; bottom: number; baseline: number; size: number; family: TextRun['family']; bold: boolean; italic: boolean; color: [number, number, number]; unseen: boolean };
    const words: Word[] = [];
    /** Element id → its text children (by position among text nodes) → the [start, end) of the hidden words. */
    const hidden = new Map<string, Map<number, [number, number][]>>();
    if (options.vector) await collectWords(doc, view, body, scrollY, options.vector, pages, layoutOf, bottomLimit, words, hidden);

    // Long documents: what lies outside a page is left out of the snapshot it is drawn from (see pruned).
    const parts = pages.length > LONG_PAGES ? markParts(view, body, scrollY, pageHeight) : null;

    // Two snapshots of the laid-out document: everything except fixed elements, and the fixed
    // elements alone (drawn on every page).
    const hide = doc.createElement('style');
    (doc.head ?? doc.documentElement).appendChild(hide);
    const onCloneEachNode = hidden.size ? (cloned: Node) => hideWords(cloned, hidden) : undefined;
    const snapshot = async (width: number, height: number, backgroundColor?: string, filter?: (node: Node) => boolean) => {
      const svg = await domToForeignObjectSvg(body, { width, height, backgroundColor, onCloneEachNode, ...(filter ? { filter } : {}) });
      // modern-screenshot sizes the foreignObject at 100%, which would follow each page's viewBox
      // and clip everything below the first page. Pin it to the whole document.
      const foreign = svg.querySelector('foreignObject');
      if (foreign) {
        foreign.setAttribute('x', '0');
        foreign.setAttribute('y', '0');
        foreign.setAttribute('width', String(width));
        foreign.setAttribute('height', String(height));
        // The clone is a <body>, so the browser's default 8px body margin would shift it.
        const root = foreign.firstElementChild;
        // (It belongs to the iframe's realm, so test for .style rather than instanceof HTMLElement.)
        const rootStyle = root && 'style' in root ? (root as HTMLElement).style : null;
        rootStyle?.setProperty('margin', '0', 'important');
        if (root && hidden.size) {
          const rule = root.ownerDocument.createElementNS('http://www.w3.org/1999/xhtml', 'style');
          rule.textContent = HIDDEN_CSS;
          root.insertBefore(rule, root.firstChild);
        }
      }
      return svg;
    };
    const fullWidth = Math.ceil(bodyBox.width);
    const fullHeight = Math.ceil(Math.max(bodyBox.height, total - bodyTop));
    const withoutFixed = `[${FIXED_ATTR}] { visibility: hidden !important; }`;
    hide.textContent = withoutFixed;
    /** A picture that can no longer be read would print as a blank page: stop there and say so. */
    const pictures = Array.from(body.querySelectorAll('img'))
      .filter((image) => image.src.startsWith('blob:'))
      .map((image) => ({ src: image.src, band: bandOf(image) }));
    const needPictures = async (on: Slice[]) => {
      for (const { src, band } of pictures) {
        if (!band || !on.some((page) => band.bottom > page.top + 1 && band.top < page.bottom - 1)) continue;
        const there = await view.fetch(src).then((answer) => answer.ok, () => false);
        if (!there) throw new Error(PICTURE_GONE);
      }
    };
    /**
     * Pages that are one picture (a PDF: pdfToPrintHtml) are drawn straight from that picture. Copying each through a
     * snapshot took gigabytes, and the tab closed at about page 80 of a long print.
     */
    const sheets = fixed.length || options.vector ? [] : Array.from(body.querySelectorAll<HTMLElement>('[data-a4-sheet]')).map((element) => ({ image: element.querySelector('img'), band: bandOf(element) }));
    const pictureOf = pages.map((page) =>
      page.heads.length || page.feet.length ? null : (sheets.find(({ image, band }) => image && band && Math.abs(band.top - page.top) < 1.5 && Math.abs(band.bottom - page.bottom) < 3)?.image ?? null)
    );
    const allPictures = pictureOf.length > 0 && pictureOf.every(Boolean);
    if (!parts && !allPictures) await needPictures(pages);
    const main = parts || allPictures ? '' : serialize(await snapshot(fullWidth, fullHeight, '#ffffff'));
    /**
     * A long document is copied a few pages at a time and only the last copy is kept: one copy of thousands of
     * rows, each with all its styles, takes more memory than a browser tab has.
     */
    let block: { index: number; svg: SVGElement } | null = null;
    const blockFor = async (pageIndex: number, marked: Part[]) => {
      const index = Math.floor(pageIndex / BLOCK_PAGES);
      if (block?.index === index) return block.svg;
      block = null;
      await needPictures(pages.slice(index * BLOCK_PAGES, (index + 1) * BLOCK_PAGES));
      const bands = pages.slice(index * BLOCK_PAGES, (index + 1) * BLOCK_PAGES).flatMap((page) => [...page.heads, { top: page.top, bottom: page.bottom }, ...page.feet]);
      const needed = marked.map((part) => bands.some((band) => reaches(part, band)));
      const svg = await snapshot(fullWidth, fullHeight, '#ffffff', (node) => {
        const mark = node.parentElement?.getAttribute(PART_ATTR);
        return mark === null || mark === undefined || needed[+mark];
      });
      block = { index, svg };
      return svg;
    };
    /** Repeated headers and footers are drawn on many pages: each is cut out once. */
    const repeatedXml = new Map<Band, string>();
    const xmlFor = async (band: Band, page: Slice, pageIndex: number) => {
      if (!parts) return main;
      const own = band.top === page.top && band.bottom === page.bottom;
      let xml = own ? undefined : repeatedXml.get(band);
      if (!xml) {
        xml = serialize(pruned(await blockFor(pageIndex, parts), parts, band) as SVGElement);
        if (!own) repeatedXml.set(band, xml);
      }
      return xml;
    };
    let fixedLayer: string | null = null;
    if (fixed.length) {
      hide.textContent = `html, body { background: transparent !important; } body * { visibility: hidden !important; } [${FIXED_ATTR}], [${FIXED_ATTR}] * { visibility: visible !important; }`;
      fixedLayer = serialize(await snapshot(fullWidth, Math.ceil(pageHeight)));
    }
    // Later copies of a long document need the fixed elements hidden too.
    if (parts) hide.textContent = withoutFixed;
    else hide.remove();

    /** The page upright on its own sheet (paper.width × paper.height mm) at dotsPerMm. */
    const renderSheet = async (index: number, dotsPerMm: number) => {
      const page = pages[index];
      const canvas = whiteCanvas(Math.round(paper.width * dotsPerMm), Math.round(paper.height * dotsPerMm));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available.');
      /** Dots per layout px. */
      const scale = (dotsPerMm / PX_PER_MM) * fit;
      const left = Math.round(margins.left * dotsPerMm + bodyLeft * scale);
      const top = margins.top * dotsPerMm;
      // Rounded once so stacked bands meet without gaps; content stays inside the page box.
      const maxBottom = Math.floor((paper.height - margins.bottom) * dotsPerMm);
      const picture = pictureOf[index];
      if (picture) {
        const image = await loadImage(picture.src).catch(() => {
          throw new Error(PICTURE_GONE);
        });
        const wide = fullWidth * scale;
        const high = (page.bottom - page.top) * scale;
        const turned = picture.classList.contains('land');
        const [boxWidth, boxHeight] = turned ? [high, wide] : [wide, high];
        const size = Math.min(boxWidth / image.naturalWidth, boxHeight / image.naturalHeight);
        context.imageSmoothingQuality = 'high';
        context.save();
        context.translate(left + wide / 2, top + high / 2);
        if (turned) context.rotate(Math.PI / 2);
        context.drawImage(image, (-image.naturalWidth * size) / 2, (-image.naturalHeight * size) / 2, image.naturalWidth * size, image.naturalHeight * size);
        context.restore();
        image.src = '';
        return canvas;
      }
      for (const { band, at } of layoutOf(page)) {
        const y = Math.round(top + at * scale);
        const bottom = Math.min(maxBottom, Math.round(top + (at + band.bottom - band.top) * scale));
        await drawSlice(context, await xmlFor(band, page, index), { top: band.top - bodyTop, bottom: band.top - bodyTop + (bottom - y) / scale }, left, y, fullWidth, scale, bottom);
      }
      // Fixed elements sit where the viewport (one page) puts them, on every page.
      if (fixedLayer) await drawSlice(context, fixedLayer, { top: -bodyTop, bottom: pageHeight - bodyTop }, left, Math.round(top), fullWidth, scale, maxBottom);
      if (mark) drawMark(context, paper, dotsPerMm, mark.turned);
      return canvas;
    };

    const sheet = a4Geometry(model);
    return {
      count: pages.length,
      widthDots: sheet.width,
      paper: { width: paper.width, height: paper.height },
      renderSheet,
      async render(index) {
        const drawn = await renderSheet(index, sheet.dotsPerMm);
        // The print head is A4-wide and upright: sideways sheets are turned a quarter clockwise, then
        // the sheet is centred on the head (cropLeft).
        const canvas = whiteCanvas(sheet.width, sheet.height);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available.');
        if (paper.landscape) {
          context.translate(drawn.height - Math.round(sheet.cropLeft), 0);
          context.rotate(Math.PI / 2);
          context.drawImage(drawn, 0, 0);
        } else {
          context.drawImage(drawn, -Math.round(sheet.cropLeft), 0);
        }
        drawn.width = drawn.height = 0;
        return canvas;
      },
      textRuns(index) {
        const page = pages[index];
        const k = fit / PX_PER_MM;
        const out: TextRun[] = [];
        for (const { band, at } of layoutOf(page)) {
          // A repeated header's words count by their middle: a tall line box may stick out of its row.
          const repeated = band.top !== page.top || band.bottom !== page.bottom;
          for (const w of words) {
            if (repeated ? (w.top + w.bottom) / 2 < band.top || (w.top + w.bottom) / 2 > band.bottom : w.top < band.top - 0.5 || w.bottom > band.bottom + 0.5) continue;
            if (at + w.bottom - band.top > bottomLimit) continue;
            out.push({
              text: w.text,
              x: margins.left + w.left * k,
              width: w.width * k,
              baseline: margins.top + (at + w.baseline - band.top) * k,
              size: w.size * k,
              family: w.family,
              bold: w.bold,
              italic: w.italic,
              color: w.color,
              unseen: w.unseen,
            });
          }
        }
        return out;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

/* ------------------------------------------------------------------ words as text (PDF output) */

const VEC_ATTR = 'data-a4-v';
/** Characters that change shape or vanish at a line end; such words stay in the picture. */
const AWKWARD = /[\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/;

function familyOf(fontFamily: string): TextRun['family'] {
  const f = fontFamily.toLowerCase();
  if (/mono|courier|consolas|menlo|monaco/.test(f)) return 'mono';
  const first = f.split(',')[0] ?? '';
  if (/sans/.test(first)) return 'sans';
  if (/serif|georgia|times|cambria|garamond|book|palatino|baskerville/.test(first)) return 'serif';
  return 'sans';
}

function parseColor(value: string): [number, number, number, number] | null {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/.exec(value);
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3]), alpha];
}

function transformText(text: string, transform: string) {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') return text.replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  return text;
}

/**
 * Measures the words that can be drawn as PDF text: plain horizontal text, fully visible, inside one
 * page band, in a font size, weight and colour a standard PDF font can stand in for. The rest (pictures
 * of words: other scripts, rotated, faded, clipped, fixed or split across lines) stays in the snapshot.
 */
/**
 * A last child's bottom margin that sticks out below its parent (margin collapsing) is moved onto the parent,
 * which looks the same. The snapshot gives every box its measured height, and a box with a set height loses that
 * margin: everything under it would sit higher in the picture than the measured text and page cuts.
 */
function liftBottomMargins(view: Window, body: HTMLElement) {
  const px = (value: string) => Number.parseFloat(value) || 0;
  // Children come after their parent in document order, so backwards means innermost first.
  for (const child of Array.from(body.querySelectorAll<HTMLElement>('*')).reverse()) {
    const parent = child.parentElement;
    if (!parent || parent === body || !child.style || !parent.style) continue;
    const style = view.getComputedStyle(child);
    const margin = px(style.marginBottom);
    if (!margin || style.float !== 'none' || style.position === 'absolute' || style.position === 'fixed') continue;
    if (!/^(block|list-item|table|flex|grid|flow-root)$/.test(style.display)) continue;
    const outer = view.getComputedStyle(parent);
    if (!/^(block|list-item)$/.test(outer.display) || outer.overflowY !== 'visible') continue;
    if (outer.float !== 'none' || outer.position === 'absolute' || outer.position === 'fixed') continue;
    if (px(outer.paddingBottom) || px(outer.borderBottomWidth)) continue;
    if (Math.abs(child.getBoundingClientRect().bottom - parent.getBoundingClientRect().bottom) > 0.5) continue;
    const own = px(outer.marginBottom);
    const joined = Math.max(margin, own, 0) + Math.min(margin, own, 0);
    child.style.setProperty('margin-bottom', '0', 'important');
    parent.style.setProperty('margin-bottom', `${joined}px`, 'important');
  }
}

async function collectWords(
  doc: Document,
  view: Window,
  body: HTMLElement,
  scrollY: number,
  accept: (text: string) => boolean,
  pages: Slice[],
  layoutOf: (page: Slice) => { band: Band; at: number }[],
  bottomLimit: number,
  words: {
    text: string;
    left: number;
    width: number;
    top: number;
    bottom: number;
    baseline: number;
    size: number;
    family: TextRun['family'];
    bold: boolean;
    italic: boolean;
    color: [number, number, number];
    unseen: boolean;
  }[],
  hidden: Map<string, Map<number, [number, number][]>>
) {
  const scrollX = view.scrollX;
  const ctx = doc.createElement('canvas').getContext('2d');
  const metrics = new Map<string, { ascent: number; descent: number; standard: boolean }>();
  /** Whether the font is one a PDF viewer always has (Arial, Times, Courier or a copy with the same widths). */
  const isStandard = (fontKey: string, style: CSSStyleDeclaration) => {
    if (!ctx) return true;
    const sample = 'Hamburgefonstiv RQWM 0123456789 &%';
    ctx.font = fontKey;
    const width = ctx.measureText(sample).width;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${{ sans: 'Arial', serif: '"Times New Roman"', mono: '"Courier New"' }[familyOf(style.fontFamily)]}`;
    return Math.abs(ctx.measureText(sample).width - width) < width * 0.004;
  };
  const okElement = new Map<Element, boolean>();
  const clipOf = new Map<Element, DOMRect | null>();
  /** Whether text in this element is drawn plainly (no transform, fade, filter or vertical writing). */
  const plain = (el: Element | null): boolean => {
    if (!el || el === body.parentElement) return true;
    const known = okElement.get(el);
    if (known !== undefined) return known;
    const style = view.getComputedStyle(el);
    const ok =
      !el.hasAttribute(FIXED_ATTR) &&
      !/^(svg|math|select|textarea|input|button|option|canvas|video|iframe|object)$/i.test(el.tagName) &&
      style.transform === 'none' &&
      style.filter === 'none' &&
      style.opacity === '1' &&
      style.mixBlendMode === 'normal' &&
      style.writingMode === 'horizontal-tb' &&
      style.visibility === 'visible' &&
      plain(el.parentElement);
    okElement.set(el, ok);
    return ok;
  };
  /** The box an element's content is clipped to (overflow hidden/clip/scroll on it or an ancestor). */
  const clipRect = (el: Element | null): DOMRect | null => {
    if (!el || el === body.parentElement) return null;
    if (clipOf.has(el)) return clipOf.get(el)!;
    const parent = clipRect(el.parentElement);
    const style = view.getComputedStyle(el);
    let rect = parent;
    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
      const own = el.getBoundingClientRect();
      rect = parent
        ? new DOMRect(Math.max(own.left, parent.left), Math.max(own.top, parent.top), Math.max(0, Math.min(own.right, parent.right) - Math.max(own.left, parent.left)), Math.max(0, Math.min(own.bottom, parent.bottom) - Math.max(own.top, parent.top)))
        : own;
    }
    clipOf.set(el, rect);
    return rect;
  };
  /** Page band ends: a word must sit inside one page. */
  const ends = pages.map((p) => ({ top: p.top, bottom: p.bottom, page: p }));
  const layouts = new Map<Slice, { band: Band; at: number }[]>();
  let hint = 0;
  const range = doc.createRange();
  let nextId = 0;
  const ids = new Map<Element, string>();
  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let slice = performance.now();
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    // Long documents take seconds to measure: let the page breathe (progress, clicks) every ~40 ms.
    if (performance.now() - slice > 40) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      slice = performance.now();
    }
    const data = node.data;
    if (!data.trim()) continue;
    const el = node.parentElement;
    if (!el || !plain(el)) continue;
    const style = view.getComputedStyle(el);
    if (style.textShadow !== 'none' || (style.webkitTextStrokeWidth && parseFloat(style.webkitTextStrokeWidth) > 0)) continue;
    if (style.backgroundClip === 'text' || style.webkitTextFillColor !== style.color) continue;
    const color = parseColor(style.color);
    if (!color || color[3] < 0.99) continue;
    const size = parseFloat(style.fontSize);
    if (!(size >= 3)) continue;
    const weight = parseInt(style.fontWeight, 10) || 400;
    const italic = style.fontStyle !== 'normal';
    const fontKey = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    let metric = metrics.get(fontKey);
    if (!metric) {
      const standard = isStandard(fontKey, style);
      metric = { ascent: size * 0.8, descent: size * 0.2, standard };
      if (ctx) {
        ctx.font = fontKey;
        const m = ctx.measureText('Hxg');
        if (m.fontBoundingBoxAscent > 0) metric = { ascent: m.fontBoundingBoxAscent, descent: m.fontBoundingBoxDescent, standard };
      }
      metrics.set(fontKey, metric);
    }
    const clip = clipRect(el);
    let ordinal = -1;
    for (let child = el.firstChild, n = 0; child; child = child.nextSibling) {
      if (child.nodeType !== 3) continue;
      if (child === node) {
        ordinal = n;
        break;
      }
      n++;
    }
    if (ordinal < 0) continue;
    const ranges: [number, number][] = [];
    for (const match of data.matchAll(/\S+/g)) {
      if (performance.now() - slice > 40) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        slice = performance.now();
      }
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const raw = match[0];
      if (AWKWARD.test(raw)) continue;
      const text = transformText(raw, style.textTransform);
      if (!accept(text)) continue;
      range.setStart(node, start);
      range.setEnd(node, end);
      const rects = range.getClientRects();
      if (rects.length !== 1) continue;
      const r = rects[0];
      if (r.width < 0.5 || r.height < 1) continue;
      if (clip && (r.left < clip.left - 0.5 || r.right > clip.right + 0.5 || r.top < clip.top - 0.5 || r.bottom > clip.bottom + 0.5)) continue;
      const top = r.top + scrollY;
      const bottom = r.bottom + scrollY;
      // Inside one page, and not cut off at its foot.
      // Words come in reading order, so the page is almost always the last one found or the next.
      const fits = (p: (typeof ends)[number]) => top >= p.top - 0.5 && bottom <= p.bottom + 0.5;
      if (!ends[hint] || !fits(ends[hint])) {
        const next = ends.findIndex(fits);
        if (next < 0) continue;
        hint = next;
      }
      const home = ends[hint];
      let placedList = layouts.get(home.page);
      if (!placedList) layouts.set(home.page, (placedList = layoutOf(home.page)));
      const placed = placedList.find((l) => l.band.top === home.top);
      if (placed && placed.at + bottom - home.top > bottomLimit) continue;
      const scaleY = r.height / Math.max(1, metric.ascent + metric.descent);
      words.push({
        text,
        left: r.left + scrollX,
        width: r.width,
        top,
        bottom,
        baseline: top + metric.ascent * scaleY,
        size,
        family: familyOf(style.fontFamily),
        bold: weight >= 600,
        italic,
        color: [color[0], color[1], color[2]],
        unseen: !metric.standard,
      });
      if (!metric.standard) continue;
      // Neighbouring words (only spaces between them) are hidden as one run: far fewer spans in the snapshot.
      const last = ranges[ranges.length - 1];
      if (last && !data.slice(last[1], start).trim()) last[1] = end;
      else ranges.push([start, end]);
    }
    if (!ranges.length) continue;
    let id = ids.get(el);
    if (id === undefined) ids.set(el, (id = String(nextId++)));
    let byText = hidden.get(id);
    if (!byText) hidden.set(id, (byText = new Map()));
    byText.set(ordinal, ranges);
  }
  // Marked only now: changing attributes during the walk would make every measurement lay the page out again.
  for (const [el, id] of ids) el.setAttribute(VEC_ATTR, id);
}

const HIDDEN_CLASS = 'a4-v';
/** Added to the snapshot when words are hidden: one short rule instead of a style on every span. */
const HIDDEN_CSS = `.${HIDDEN_CLASS}{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}`;

/** In the snapshot's copy, the words drawn as text become invisible (same layout, no ink). */
function hideWords(cloned: Node, hidden: Map<string, Map<number, [number, number][]>>) {
  if (cloned.nodeType !== 1) return;
  const el = cloned as Element;
  const id = el.getAttribute(VEC_ATTR);
  if (id === null) return;
  el.removeAttribute(VEC_ATTR);
  const byText = hidden.get(id);
  if (!byText) return;
  const texts: Text[] = [];
  for (let child = el.firstChild; child; child = child.nextSibling) if (child.nodeType === 3) texts.push(child as Text);
  const doc = el.ownerDocument;
  for (const [ordinal, ranges] of byText) {
    const node = texts[ordinal];
    if (!node) continue;
    const data = node.data;
    const fragment = doc.createDocumentFragment();
    let at = 0;
    for (const [start, end] of ranges) {
      if (start > at) fragment.appendChild(doc.createTextNode(data.slice(at, start)));
      const span = doc.createElement('span');
      span.setAttribute('class', HIDDEN_CLASS);
      span.textContent = data.slice(start, end);
      fragment.appendChild(span);
      at = end;
    }
    if (at < data.length) fragment.appendChild(doc.createTextNode(data.slice(at)));
    node.replaceWith(fragment);
  }
}

const PICTURE_GONE = 'The rest of this file is not open any more. Open it again and choose the pages that are left.';
/** Documents longer than this are drawn page by page from only what is on the page. */
const LONG_PAGES = 6;
/** How many pages of a long document are copied at once. */
const BLOCK_PAGES = 6;
const PART_ATTR = 'data-a4-part';
/** A block or table row, how far it and everything in it reaches, and whether neighbours like it can be joined. */
type Part = Band & { row: Band | null };

/**
 * Marks the blocks and table rows that can be emptied when a page elsewhere is drawn. Each keeps its measured
 * height in the snapshot, so nothing on the page moves. Without this, every page would parse the whole document
 * again, and a sheet of thousands of rows would never finish.
 */
function markParts(view: Window, body: HTMLElement, scrollY: number, pageHeight: number): Part[] {
  const elements = Array.from(body.querySelectorAll<HTMLElement>('*'));
  const boxes = new Map<Element, Band>();
  const reach = new Map<Element, Band>();
  for (const element of elements) {
    const box = element.getBoundingClientRect();
    boxes.set(element, { top: box.top + scrollY, bottom: box.bottom + scrollY });
  }
  // Innermost first: a block reaches as far as anything in it does (a picture hanging out of its paragraph).
  for (let i = elements.length - 1; i >= 0; i--) {
    const element = elements[i];
    const own = boxes.get(element)!;
    const all = reach.get(element);
    const full = all ? { top: Math.min(all.top, own.top), bottom: Math.max(all.bottom, own.bottom) } : { ...own };
    reach.set(element, full);
    const parent = element.parentElement;
    if (!parent) continue;
    const up = reach.get(parent);
    if (!up) reach.set(parent, { ...full });
    else {
      up.top = Math.min(up.top, full.top);
      up.bottom = Math.max(up.bottom, full.bottom);
    }
  }
  const parts: Part[] = [];
  const marks: [Element, number][] = [];
  /** Inside something small that is marked already: nothing more to gain. */
  const closed = new Set<Element>();
  const joinable = new Map<Element, boolean>();
  for (const element of elements) {
    if (element.parentElement && closed.has(element.parentElement)) {
      closed.add(element);
      continue;
    }
    const own = boxes.get(element)!;
    if (own.bottom - own.top <= 0) continue;
    const style = view.getComputedStyle(element);
    let row: Band | null = null;
    if (element.tagName === 'TR' && style.display === 'table-row') {
      const group = element.parentElement;
      const table = element.closest('table');
      if (!table || group?.tagName !== 'TBODY') continue;
      // The columns take their widths from the first row that is there.
      if (!table.tHead && element === table.rows[0]) continue;
      let plain = joinable.get(table);
      if (plain === undefined) joinable.set(table, (plain = !table.querySelector('[rowspan]')));
      if (plain) row = own;
    } else if (!(style.display === 'block' || style.display === 'list-item') || style.float !== 'none' || !(style.position === 'static' || style.position === 'relative') || element.closest('svg')) continue;
    marks.push([element, parts.length]);
    parts.push({ ...reach.get(element)!, row });
    if (own.bottom - own.top <= pageHeight) closed.add(element);
  }
  for (const [element, index] of marks) element.setAttribute(PART_ATTR, String(index));
  return parts;
}

/** Whether any of a part shows between the edges of `band` (with a little to spare). */
const reaches = (part: Part, band: Band) => part.bottom >= band.top - 4 && part.top <= band.bottom + 4;

/** A copy of the snapshot in which the marked parts outside `band` are empty boxes of the same size. */
function pruned(root: Node, parts: Part[], band: Band): Node {
  const outside = (part: Part) => !reaches(part, band);
  const copy = (node: Node): Node => {
    const out = node.cloneNode(false);
    if (node.nodeType !== 1) return out;
    const mark = (node as Element).getAttribute(PART_ATTR);
    if (mark !== null) {
      (out as Element).removeAttribute(PART_ATTR);
      if (outside(parts[+mark])) return out;
    }
    /** Rows off the page, one after the other, become one tall row. */
    let run: { row: HTMLElement; top: number } | null = null;
    for (let child = node.firstChild; child; child = child.nextSibling) {
      const at = child.nodeType === 1 ? (child as Element).getAttribute(PART_ATTR) : null;
      const part = at === null ? null : parts[+at];
      if (part?.row && outside(part)) {
        if (run) {
          run.row.style.setProperty('height', `${part.row.bottom - run.top}px`, 'important');
          continue;
        }
        const row = copy(child) as HTMLElement;
        run = { row, top: part.row.top };
        out.appendChild(row);
        continue;
      }
      if (child.nodeType === 1) run = null;
      out.appendChild(copy(child));
    }
    return out;
  };
  return copy(root);
}

/** The snapshot as text, with the root's viewBox and size left as placeholders for each draw. */
function serialize(svg: SVGElement) {
  // Valid numbers (an invalid viewBox logs a console error); swapped for each draw in drawSlice.
  svg.setAttribute('viewBox', '0 0 1 1');
  svg.setAttribute('width', '1');
  svg.setAttribute('height', '1');
  const text = new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF￾￿]/gu, '');
  // Only the root <svg>'s own attributes become placeholders.
  return text.replace(/^<svg\b[^>]*>/, (open) => open.replace(' viewBox="0 0 1 1"', ' viewBox="__VIEWBOX__"').replace(' width="1"', ' width="__WIDTH__"').replace(' height="1"', ' height="__HEIGHT__"'));
}

/** Draws rows [band.top, band.bottom) of a snapshot (CSS px from the body's top) at (x, y) dots, never below maxY. */
async function drawSlice(context: CanvasRenderingContext2D, xml: string, band: Band, x: number, y: number, width: number, scale: number, maxY: number) {
  const height = band.bottom - band.top;
  const w = Math.round(width * scale);
  const h = Math.min(Math.round(height * scale), maxY - y);
  if (height <= 0 || h <= 0) return;
  const text = xml
    .replace('__VIEWBOX__', `0 ${band.top} ${width} ${h / scale}`)
    .replace('__WIDTH__', String(w))
    .replace('__HEIGHT__', String(h));
  const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
  context.drawImage(image, x, y, w, h);
}

/** Anything that can be drawn onto a canvas, or raw pixels. */
export type ImageInput = HTMLCanvasElement | HTMLImageElement | ImageBitmap | ImageData | OffscreenCanvas;

/**
 * An image scaled to the print width (the phone app's fitWidth, on white). A80/Y50 split it into
 * A4-high pages; label printers print it as one label, or labels of `labelLengthMm`.
 */
export async function imagePages(input: ImageInput, model: PrinterModel, options: { labelLengthMm?: number } = {}): Promise<PageSet> {
  let source: CanvasImageSource;
  let sourceWidth: number;
  let sourceHeight: number;
  if (input instanceof ImageData) {
    const canvas = document.createElement('canvas');
    canvas.width = input.width;
    canvas.height = input.height;
    canvas.getContext('2d')?.putImageData(input, 0, 0);
    source = canvas;
    sourceWidth = input.width;
    sourceHeight = input.height;
  } else if (input instanceof HTMLImageElement) {
    if (!input.complete) await new Promise<void>((resolve) => input.addEventListener('load', () => resolve(), { once: true }));
    await input.decode().catch(() => undefined);
    source = input;
    sourceWidth = input.naturalWidth;
    sourceHeight = input.naturalHeight;
  } else {
    source = input;
    sourceWidth = input.width;
    sourceHeight = input.height;
  }
  if (!sourceWidth || !sourceHeight) throw new Error('The image is empty.');

  const width = model.pageWidthDots;
  const fullHeight = Math.max(1, Math.round((sourceHeight * width) / sourceWidth));
  const piece =
    model.language === 'tspl'
      ? options.labelLengthMm && options.labelLengthMm > 0
        ? Math.round(options.labelLengthMm * model.dotsPerMm)
        : fullHeight
      : a4HeightDots(model);
  const count = Math.max(1, Math.ceil(fullHeight / piece));
  const ratio = sourceHeight / fullHeight;

  return {
    count,
    widthDots: width,
    async render(index) {
      const top = index * piece;
      const height = Math.min(piece, fullHeight - top);
      const canvas = whiteCanvas(width, height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available.');
      context.imageSmoothingQuality = 'high';
      context.drawImage(source, 0, top * ratio, sourceWidth, height * ratio, 0, 0, width, height);
      return canvas;
    },
    dispose() {},
  };
}

function whiteCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Opaque: the browser then encodes it as an RGB PNG, which a PDF can take as it is (see pdf/render.ts).
  const context = canvas.getContext('2d', { alpha: false });
  if (context) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  return canvas;
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'sync';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not draw the page.'));
    image.src = url;
  });
}
