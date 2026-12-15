import { domToForeignObjectSvg } from 'modern-screenshot';

import { A4_MM, MIN_SAFE_MARGIN_MM } from '@/lib/documents/html';

import type { PrinterModel } from './protocol';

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

export type Margins = { top: number; right: number; bottom: number; left: number };

const UNIT_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, px: 25.4 / 96, pt: 25.4 / 72, pc: 25.4 / 6, q: 0.25 };

function lengthMm(token: string): number | null {
  const match = /^(-?\d*\.?\d+)([a-z]*)$/i.exec(token.trim());
  if (!match) return null;
  const value = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (!unit) return value === 0 ? 0 : null;
  const factor = UNIT_MM[unit];
  return factor === undefined ? null : value * factor;
}

/**
 * The page margins the document asks for, in mm, as the cascade resolves them: every plain
 * `@page` rule in order, later declarations winning. Printables use one `@page { size: A4;
 * margin: 8mm }` (pageCss in src/lib/documents/html.ts). Without one, 10 mm all round (close
 * to Chrome's default).
 */
export function pageMargins(html: string): Margins {
  const margins = { top: 10, right: 10, bottom: 10, left: 10 };
  for (const rule of html.matchAll(/@page\s*\{([^}]*)\}/gi)) {
    for (const declaration of rule[1].split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      const property = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration.slice(colon + 1).replace(/!important/i, '').trim();
      if (property === 'margin') {
        const values = value.split(/\s+/).map(lengthMm);
        if (values.length >= 1 && values.length <= 4 && values.every((v): v is number => v !== null)) {
          const [t, r = t, b = t, l = r] = values;
          Object.assign(margins, { top: t, right: r, bottom: b, left: l });
        }
      } else if (/^margin-(top|right|bottom|left)$/.test(property)) {
        const length = lengthMm(value);
        if (length !== null) margins[property.slice(7) as keyof Margins] = length;
      }
    }
  }
  for (const side of ['top', 'right', 'bottom', 'left'] as const) margins[side] = Math.max(0, Math.min(margins[side], 80));
  return margins;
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
  await new Promise<void>((resolve) => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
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
 * an image or a table row. As in print, table headers and footers repeat on each page a
 * table runs across, and `position: fixed` elements appear on every page.
 */
export async function htmlPages(html: string, model: PrinterModel): Promise<PageSet> {
  const margins = pageMargins(html);
  const contentWidth = (A4_MM.width - margins.left - margins.right) * PX_PER_MM;
  const pageHeight = (A4_MM.height - margins.top - margins.bottom) * PX_PER_MM;

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-100000px;top:0;width:${contentWidth}px;height:${pageHeight}px;border:0;pointer-events:none`;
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
    noScrollbar.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}';
    (doc.head ?? doc.documentElement).appendChild(noScrollbar);
    await settle(doc);

    const body = doc.body;
    const bodyBox = body.getBoundingClientRect();
    const scrollY = view.scrollY;
    const total = Math.max(doc.documentElement.scrollHeight, body.scrollHeight, bodyBox.bottom + scrollY);

    // Forced breaks, fixed elements and repeating table headers.
    const cuts = new Set<number>();
    const fixed: Element[] = [];
    const repeating: Repeating[] = [];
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
        .filter((r) => r.foot && r.table.top < y - 0.5 && r.foot.top > y + 0.5)
        .map((r) => r.foot as Band)
        .reverse();
    const height = (bands: Band[]) => bands.reduce((sum, band) => sum + band.bottom - band.top, 0);
    /** Whether any text or picture shows between y0 and y1 (spacers and empty rows do not count). */
    let ink: Band[] | null = null;
    const hasContent = (y0: number, y1: number) => {
      if (!ink) {
        const rects: Band[] = [];
        const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        const range = doc.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.nodeValue || !node.nodeValue.trim()) continue;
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

    // Two snapshots of the laid-out document: everything except fixed elements, and the fixed
    // elements alone (drawn on every page).
    for (const element of fixed) element.setAttribute(FIXED_ATTR, '');
    const hide = doc.createElement('style');
    (doc.head ?? doc.documentElement).appendChild(hide);
    const snapshot = async (width: number, height: number, backgroundColor?: string) => {
      const svg = await domToForeignObjectSvg(body, { width, height, backgroundColor });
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
      }
      return serialize(svg);
    };
    const fullWidth = Math.ceil(bodyBox.width);
    const fullHeight = Math.ceil(Math.max(bodyBox.height, total - (bodyBox.top + scrollY)));
    hide.textContent = `[${FIXED_ATTR}] { visibility: hidden !important; }`;
    const main = await snapshot(fullWidth, fullHeight, '#ffffff');
    let fixedLayer: string | null = null;
    if (fixed.length) {
      hide.textContent = `html, body { background: transparent !important; } body * { visibility: hidden !important; } [${FIXED_ATTR}], [${FIXED_ATTR}] * { visibility: visible !important; }`;
      fixedLayer = await snapshot(fullWidth, Math.ceil(pageHeight));
    }
    hide.remove();

    const sheet = a4Geometry(model);
    /** Dots per CSS pixel. */
    const scale = sheet.dotsPerMm / PX_PER_MM;
    const bodyTop = bodyBox.top + scrollY;
    const bodyLeft = bodyBox.left + view.scrollX;
    const left = (margins.left * PX_PER_MM + bodyLeft) * scale - sheet.cropLeft;
    const top = margins.top * PX_PER_MM * scale;
    // Rounded once so stacked bands meet without gaps; content stays inside the page box.
    const maxBottom = Math.floor((A4_MM.height - margins.bottom) * sheet.dotsPerMm);

    return {
      count: pages.length,
      widthDots: sheet.width,
      async render(index) {
        const page = pages[index];
        const canvas = whiteCanvas(sheet.width, sheet.height);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available.');
        let y = top;
        for (const band of [...page.heads, { top: page.top, bottom: page.bottom }, ...page.feet]) {
          const bottom = Math.min(maxBottom, Math.round(y + (band.bottom - band.top) * scale));
          await drawSlice(context, main, { top: band.top - bodyTop, bottom: band.top - bodyTop + (bottom - Math.round(y)) / scale }, Math.round(left), Math.round(y), fullWidth, scale, bottom);
          y = bottom;
        }
        // Fixed elements sit where the viewport (one page) puts them, on every page.
        if (fixedLayer) await drawSlice(context, fixedLayer, { top: -bodyTop, bottom: pageHeight - bodyTop }, Math.round(left), Math.round(top), fullWidth, scale, maxBottom);
        return canvas;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

/** The snapshot as text, with the root's viewBox and size left as placeholders for each draw. */
function serialize(svg: SVGElement) {
  svg.setAttribute('viewBox', '__VIEWBOX__');
  svg.setAttribute('width', '__WIDTH__');
  svg.setAttribute('height', '__HEIGHT__');
  return new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF￾￿]/gu, '');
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
  const context = canvas.getContext('2d');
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
