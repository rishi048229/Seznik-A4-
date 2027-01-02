import { MIN_SAFE_MARGIN_MM, PAGE_MARGIN_MM, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { codeSvg as buildCodeSvg } from './code';

import { fontDef } from './fonts';
import { furnitureEls } from './furniture';
import { ICON_BY_KEY, strokePath } from './icons';
import { imageMatrix, isPlain, matrixValues } from './image-matrix';
import { aabb as aabbOf } from './geometry';
import { cellTransform, layoutOnSheet, type SheetMode } from './sheet-layout';
import { svgMarkup } from './svg';
import type { Doc, El, ImageEl, Page, ShapeEl, SvgEl, TextEl } from './types';

export type ExportOptions = {
  mode: SheetMode;
  /** Corner marks (one per sheet) or dashed cut lines (repeats). */
  cutMarks: boolean;
  margin?: number;
  /** Which pages to print (all by default). */
  pages?: number[];
  /** mode 'copies': 2 or 4 per sheet. */
  copies?: number;
  /** A different page in each place of a sheet: the page numbers on every sheet, in order (bulk-fill.ts). Overrides `pages`. */
  sheets?: number[][];
};

/** Everything the print HTML needs that only the phone can fetch: photos and the Switzer font. */
export type ExportAssets = {
  /** Local uri → data URI. */
  images: Record<string, string>;
  /** @font-face rules for the fonts the design uses. */
  fontCss: string;
};

export const DEFAULT_EXPORT: ExportOptions = { mode: 'center', cutMarks: true };

/**
 * How far in from the page edge content should stay. A page printed at real size on A4 loses the
 * strip the print head cannot reach (the A4 Lite / HD head is 208 mm wide, so 1 mm a side, and
 * the paper may wander), so full-size pages keep MIN_SAFE_MARGIN_MM; smaller pages (labels,
 * cards) are cut out, so 2 mm keeps text off the cut.
 */
export function safeInset(doc: Pick<Doc, 'w' | 'h'>) {
  return isFullSheet(doc) ? MIN_SAFE_MARGIN_MM : 2;
}

/** The page is (about) as big as the sheet: printing it at real size leaves no margin. */
export function isFullSheet(doc: Pick<Doc, 'w' | 'h'>) {
  const box = printableBox(PAGE_MARGIN_MM);
  const fits = (w: number, h: number) => w <= box.width + 0.01 && h <= box.height + 0.01;
  return !fits(doc.w, doc.h) && !fits(doc.h, doc.w);
}

/** Elements (and pages) that reach outside the safe area, for the print dialog. */
export function outsideSafe(doc: Doc): { page: number; id: string }[] {
  const inset = safeInset(doc);
  const out: { page: number; id: string }[] = [];
  doc.pages.forEach((page, index) => {
    for (const el of page.elements) {
      if (el.type === 'text' && !el.text.trim()) continue;
      // Full-page backgrounds and frames are meant to run to the edge.
      if (el.type === 'shape' && el.w >= doc.w * 0.9 && el.h >= doc.h * 0.9) continue;
      if (el.type === 'svg' && el.w >= doc.w * 0.9 && el.h >= doc.h * 0.9) continue;
      const b = aabbOf(el);
      if (b.x < inset - 0.3 || b.y < inset - 0.3 || b.x + b.w > doc.w - inset + 0.3 || b.y + b.h > doc.h - inset + 0.3) out.push({ page: index + 1, id: el.id });
    }
  });
  return out;
}

/** Elements that run past the edge of the page: that part is cut off however the design is laid on the sheet. */
export function offPage(doc: Doc): { page: number; id: string }[] {
  const past = new Set<string>();
  doc.pages.forEach((page) => {
    for (const el of page.elements) {
      const b = aabbOf(el);
      if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > doc.w + 0.5 || b.y + b.h > doc.h + 0.5) past.add(el.id);
    }
  });
  return outsideSafe(doc).filter((item) => past.has(item.id));
}

/** What the print dialog starts with: real size when everything is inside the safe area. */
export function defaultPrintOptions(doc: Doc): ExportOptions {
  if (!isFullSheet(doc)) return { mode: 'center', cutMarks: true };
  return { mode: outsideSafe(doc).length === 0 ? 'actual' : 'center', cutMarks: false };
}

/** The @page margin a mode prints with. */
export function marginFor(options: Pick<ExportOptions, 'mode' | 'margin'>) {
  return options.mode === 'actual' ? 0 : (options.margin ?? PAGE_MARGIN_MM);
}

/** One line saying how the design lands on the sheet. */
export function sheetSummary(doc: Pick<Doc, 'w' | 'h'>, options: ExportOptions, sheets: number) {
  const layout = layoutOnSheet(doc.w, doc.h, { box: printableBox(marginFor(options)), mode: options.mode, gap: options.cutMarks ? 5 : 3, copies: options.copies });
  const count = `${sheets} sheet${sheets > 1 ? 's' : ''}`;
  if (options.mode === 'repeat' || options.mode === 'copies') {
    return `${layout.cells.length} per sheet at ${Math.round(layout.scale * 100)}%${layout.turned ? ', turned' : ''} · ${count}`;
  }
  if (options.mode === 'actual') {
    const [cell] = layout.cells;
    const cut = cell.x < -0.01 || cell.y < -0.01 ? ': the edges past A4 are cut' : '';
    return `Exactly real size (100%)${layout.turned ? ', turned on the sheet' : ''}${cut} · ${count}`;
  }
  return `${Math.round(layout.scale * 100)}% of real size${layout.turned ? ', turned on the sheet' : ''} · ${count}`;
}

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (value: number) => `${Math.round(value * 1000) / 1000}`;
const mm = (value: number) => `${n(value)}mm`;

type Ctx = { css: string[]; defs: string[]; imageClass: Map<string, string>; assets: ExportAssets };

function box(el: El) {
  return `left:${mm(el.x)};top:${mm(el.y)};width:${mm(el.w)};height:${mm(el.h)};${el.rot ? `transform:rotate(${n(el.rot)}deg);` : ''}${el.opacity < 1 ? `opacity:${n(el.opacity)};` : ''}`;
}

function textHtml(el: TextEl) {
  const font = fontDef(el.font);
  const style = [
    box(el),
    `font-family:${font.css}`,
    `font-size:${n(el.size)}pt`,
    `font-weight:${el.bold ? 700 : 400}`,
    `font-style:${el.italic ? 'italic' : 'normal'}`,
    `color:${el.color}`,
    `text-align:${el.align}`,
    `line-height:${n(el.lineHeight)}`,
    el.letterSpacing ? `letter-spacing:${n(el.letterSpacing)}em` : '',
    el.shadow ? `text-shadow:${n(el.size * 0.03 * 0.3528)}mm ${n(el.size * 0.03 * 0.3528)}mm 0 #8A8A8A` : '',
  ]
    .filter(Boolean)
    .join(';');
  return `<div class="el t" style="${style}">${esc(el.text)}</div>`;
}

function shapeHtml(el: ShapeEl) {
  const fill = el.fill || 'none';
  const stroke = el.stroke || 'none';
  const sw = el.strokeW > 0 ? Math.max(el.strokeW, MIN_STROKE_MM) : 0;
  let inner = '';
  let view = `0 0 ${n(el.w)} ${n(el.h)}`;
  let aspect = '';
  const dash = el.dash ? ` stroke-dasharray="${n(Math.max(1, sw * 3))} ${n(Math.max(1, sw * 2))}"` : '';
  if (el.kind === 'rect' || el.kind === 'round') {
    const r = el.kind === 'round' ? Math.min(el.radius, el.w / 2, el.h / 2) : 0;
    inner = `<rect x="${n(sw / 2)}" y="${n(sw / 2)}" width="${n(Math.max(0, el.w - sw))}" height="${n(Math.max(0, el.h - sw))}" rx="${n(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${n(sw)}"${dash}/>`;
  } else if (el.kind === 'ellipse') {
    inner = `<ellipse cx="${n(el.w / 2)}" cy="${n(el.h / 2)}" rx="${n(Math.max(0, el.w / 2 - sw / 2))}" ry="${n(Math.max(0, el.h / 2 - sw / 2))}" fill="${fill}" stroke="${stroke}" stroke-width="${n(sw)}"${dash}/>`;
  } else if (el.kind === 'line') {
    inner = `<line x1="0" y1="${n(el.h / 2)}" x2="${n(el.w)}" y2="${n(el.h / 2)}" stroke="${el.stroke || el.fill || '#000'}" stroke-width="${n(sw)}"${dash} stroke-linecap="butt"/>`;
  } else {
    const icon = ICON_BY_KEY[el.kind];
    if (!icon) return '';
    view = '0 0 100 100';
    aspect = ' preserveAspectRatio="none"';
    const k = 100 / Math.max(1, (el.w + el.h) / 2);
    const idash = el.dash ? ` stroke-dasharray="${n(Math.max(1, sw * 3) * k)} ${n(Math.max(1, sw * 2) * k)}"` : '';
    inner = `<path d="${icon.d}" fill="${fill}" fill-rule="${icon.evenOdd ? 'evenodd' : 'nonzero'}" stroke="${stroke}" stroke-width="${n(sw * k)}" stroke-linejoin="round"${idash}/>`;
  }
  return `<div class="el" style="${box(el)}"><svg viewBox="${view}"${aspect} width="100%" height="100%" style="overflow:visible;display:block">${inner}</svg></div>`;
}

function imageHtml(el: ImageEl, ctx: Ctx) {
  const data = ctx.assets.images[el.uri];
  if (!data) return '';
  let cls = ctx.imageClass.get(el.uri);
  if (!cls) {
    cls = `im${ctx.imageClass.size}`;
    ctx.imageClass.set(el.uri, cls);
    ctx.css.push(`.${cls}{background-image:url("${data}")}`);
  }
  if (isPlain(el)) return `<div class="el ph ${cls}" style="${box(el)}background-size:${el.fit}"></div>`;
  const fid = `f-${el.id}`;
  if (!ctx.defs.some((d) => d.includes(`id="${fid}"`))) {
    ctx.defs.push(
      `<filter id="${fid}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="${matrixValues(imageMatrix(el))}"/></filter>`
    );
  }
  return `<div class="el ph ${cls}" style="${box(el)}background-size:${el.fit};filter:url(#${fid})"></div>`;
}

/** The code as SVG, exactly the element's box (mm). Shared with the editor's canvas. */
export const codeSvg = buildCodeSvg;

function codeHtml(el: Extract<El, { type: 'code' }>) {
  const svg = buildCodeSvg(el, { print: true });
  if (!svg) return '';
  return `<div class="el cd" style="${box(el)}">${svg}</div>`;
}

function drawHtml(el: Extract<El, { type: 'draw' }>) {
  const paths = el.strokes
    .map((s) => `<path d="${strokePath(s)}" fill="none" stroke="${el.color}" stroke-width="${n(Math.max(el.width, MIN_STROKE_MM))}" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<div class="el" style="${box(el)}"><svg viewBox="0 0 ${n(el.w)} ${n(el.h)}" width="100%" height="100%" style="overflow:visible;display:block">${paths}</svg></div>`;
}

/** Imported SVG: drawn inline as vectors, so the printer gets sharp edges at any size. */
function svgHtml(el: SvgEl) {
  try {
    return `<div class="el sv" style="${box(el)}">${svgMarkup(el, { w: '100%', h: '100%' })}</div>`;
  } catch {
    return '';
  }
}

/** Thinner than ~3 dots and the printer drops the line altogether. */
const MIN_STROKE_MM = 0.35;

let patternSeq = 0;

function patternHtml(page: Page, w: number, h: number) {
  if (page.pattern === 'none') return '';
  const g = page.patternGap;
  const c = page.patternColor;
  const id = `pt${patternSeq++}`;
  let tile = '';
  if (page.pattern === 'dots') tile = `<circle cx="${n(g / 2)}" cy="${n(g / 2)}" r="${n(Math.max(0.2, g * 0.05))}" fill="${c}"/>`;
  if (page.pattern === 'grid') tile = `<path d="M${n(g)} 0 H0 V${n(g)}" fill="none" stroke="${c}" stroke-width="${n(MIN_STROKE_MM)}"/>`;
  if (page.pattern === 'lines') tile = `<path d="M0 ${n(g)} H${n(g)}" fill="none" stroke="${c}" stroke-width="${n(MIN_STROKE_MM)}"/>`;
  if (page.pattern === 'checks') tile = `<rect width="${n(g / 2)}" height="${n(g / 2)}" fill="${c}"/><rect x="${n(g / 2)}" y="${n(g / 2)}" width="${n(g / 2)}" height="${n(g / 2)}" fill="${c}"/>`;
  return `<svg class="pat" viewBox="0 0 ${n(w)} ${n(h)}" width="100%" height="100%"><defs><pattern id="${id}" width="${n(g)}" height="${n(g)}" patternUnits="userSpaceOnUse">${tile}</pattern></defs><rect width="${n(w)}" height="${n(h)}" fill="url(#${id})"/></svg>`;
}

function elementHtml(el: El, ctx: Ctx) {
  if (el.type === 'text') return el.text.trim() ? textHtml(el) : '';
  if (el.type === 'shape') return shapeHtml(el);
  if (el.type === 'image') return imageHtml(el, ctx);
  if (el.type === 'code') return codeHtml(el);
  if (el.type === 'svg') return svgHtml(el);
  if (el.type === 'draw') return drawHtml(el);
  return '';
}

function pageHtml(page: Page, doc: Doc, ctx: Ctx) {
  const index = doc.pages.indexOf(page);
  const extra = index >= 0 ? furnitureEls(doc, index) : [];
  const inner = [...page.elements, ...extra].map((el) => elementHtml(el, ctx)).join('');
  return `<div class="pg" style="width:${mm(doc.w)};height:${mm(doc.h)};background:${page.bg}">${patternHtml(page, doc.w, doc.h)}${inner}</div>`;
}

function marks(cell: { x: number; y: number; w: number; h: number }, repeat: boolean) {
  if (repeat) {
    return `<div class="cut" style="left:${mm(cell.x)};top:${mm(cell.y)};width:${mm(cell.w)};height:${mm(cell.h)}"></div>`;
  }
  const len = 3;
  const off = 1.2;
  const out: string[] = [];
  for (const [cx, cy, sx, sy] of [
    [cell.x, cell.y, -1, -1],
    [cell.x + cell.w, cell.y, 1, -1],
    [cell.x, cell.y + cell.h, -1, 1],
    [cell.x + cell.w, cell.y + cell.h, 1, 1],
  ] as const) {
    out.push(
      `<i class="mk" style="left:${mm(sx < 0 ? cx - off - len : cx + off)};top:${mm(cy)};width:${mm(len)};height:0;border-top-width:.2mm"></i>`,
      `<i class="mk" style="left:${mm(cx)};top:${mm(sy < 0 ? cy - off - len : cy + off)};width:0;height:${mm(len)};border-left-width:.2mm"></i>`
    );
  }
  return out.join('');
}

/**
 * The print document: one A4 sheet per page of the design (or several, when a page is bigger
 * than the sheet is tall — never: it is scaled). Smaller pages are centred or repeated.
 */
export function designHtml(doc: Doc, assets: ExportAssets, options: ExportOptions = DEFAULT_EXPORT) {
  const margin = marginFor(options);
  const sheetBox = printableBox(margin);
  const ctx: Ctx = { css: [], defs: [], imageClass: new Map(), assets };
  const indices = (options.pages ?? doc.pages.map((_, i) => i)).filter((i) => doc.pages[i]);
  const gap = options.cutMarks ? 5 : 3;

  const groups: { page: (place: number) => Page | undefined }[] = options.sheets
    ? options.sheets.map((list) => ({ page: (place) => doc.pages[list[place] ?? -1] }))
    : indices.map((index) => ({ page: () => doc.pages[index] }));
  const layout = layoutOnSheet(doc.w, doc.h, { box: sheetBox, mode: options.mode, gap, copies: options.copies });
  const repeat = (options.mode === 'repeat' || options.mode === 'copies') && layout.cells.length > 1;

  const sheets = groups.map((group) => {
    const cells = layout.cells
      .map((cell, place) => {
        const page = group.page(place);
        if (!page) return '';
        const body = pageHtml(page, doc, ctx);
        const t = cellTransform(cell, doc.w, doc.h);
        return `<div class="cell" style="width:${mm(doc.w)};height:${mm(doc.h)};transform:${t}">${body}</div>${options.cutMarks ? marks(cell, repeat) : ''}`;
      })
      .join('');
    return `<section class="sheet">${cells}</section>`;
  });

  // Court papers stay clean, and so does a sheet of small cards: it is cut up.
  const marked = doc.template?.category !== 'Legal' && layout.cells.length === 1;
  const defs = ctx.defs.length ? `<svg width="0" height="0" style="position:absolute"><defs>${ctx.defs.join('')}</defs></svg>` : '';
  const css = `
    ${pageCss(margin)}
    body { margin: 0; padding: 0; }
    ${assets.fontCss}
    /* contain: a landscape page is laid out before it is turned, and its width must not make the browser shrink the print. */
    .sheet { contain: strict; position: relative; width: ${mm(sheetBox.width)}; height: ${mm(sheetBox.height)}; overflow: hidden; }
    .sheet + .sheet { break-before: page; }
    .cell { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .pg { position: relative; overflow: hidden; }
    .pat { position: absolute; left: 0; top: 0; }
    .el { position: absolute; transform-origin: 50% 50%; }
    .el.t { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
    .el.ph { background-repeat: no-repeat; background-position: center; }
    .el.cd svg { width: 100%; height: 100%; display: block; }
    .el.sv svg { width: 100%; height: 100%; display: block; overflow: hidden; }
    .mk { position: absolute; border: 0 solid #000; }
    .cut { position: absolute; border: .15mm dashed #000; }
    ${ctx.css.join('\n')}
  `;
  return marked ? madeHere(wrapPrintHtml(`${defs}${sheets.join('')}`, css), layout.turned) : wrapPrintHtml(`${defs}${sheets.join('')}`, css);
}

/** CSS for a page rendered on its own (previews and thumbnails); scope it in a shadow root. */
const PAGE_CSS = `
  .pg { position: relative; overflow: hidden; }
  .pat { position: absolute; left: 0; top: 0; }
  .el { position: absolute; transform-origin: 50% 50%; }
  .el.t { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
  .el.ph { background-repeat: no-repeat; background-position: center; }
  .el.cd svg { width: 100%; height: 100%; display: block; }
  .el.sv svg { width: 100%; height: 100%; display: block; overflow: hidden; }
`;

/**
 * One page of the design as HTML (mm units) plus the CSS it needs, exactly as it prints but without
 * the A4 sheet around it. Used for template thumbnails and previews on the website.
 */
export function pageSnippet(doc: Doc, pageIndex: number, assets: ExportAssets = { images: {}, fontCss: '' }) {
  const ctx: Ctx = { css: [], defs: [], imageClass: new Map(), assets };
  const page = doc.pages[pageIndex] ?? doc.pages[0];
  const body = page ? pageHtml(page, doc, ctx) : '';
  const defs = ctx.defs.length ? `<svg width="0" height="0" style="position:absolute"><defs>${ctx.defs.join('')}</defs></svg>` : '';
  return { html: `${defs}${body}`, css: `${PAGE_CSS}${assets.fontCss}${ctx.css.join('\n')}` };
}

export function fontsUsed(doc: Doc) {
  const keys = new Set<string>();
  const bold = new Set<string>();
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'text') {
        keys.add(el.font);
        if (el.bold) bold.add(el.font);
      }
    }
  }
  return { keys, bold };
}

export function imageUris(doc: Doc) {
  const uris = new Set<string>();
  for (const page of doc.pages) for (const el of page.elements) if (el.type === 'image') uris.add(el.uri);
  return [...uris];
}
