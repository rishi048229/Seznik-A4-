/**
 * Building blocks for the canvas templates: text, rules, frames, form fields, tables and
 * signature blocks, all in mm on the page. Templates are black on white so they print solid.
 */
import { estimateTextHeight, makeCode, makeLine, makeShape, makeText, svgArt } from './factory';
import { cornerArt, decoCornerArt, dividerArt, guillocheFrameArt } from './ornaments';
import { newDoc, newPage, presetById } from './pages';
import type { CodeEl, Doc, El, ShapeEl, SvgEl, TextEl } from './types';

export const BLACK = '#000000';
export const WHITE = '#FFFFFF';
export const INK2 = '#333333';
export const GREY = '#666666';

export type TemplateCategory =
  | 'Notices & orders'
  | 'Certificates'
  | 'Forms & registers'
  | 'Legal'
  | 'Study'
  | 'Kids'
  | 'Posters & invites'
  | 'Shop & offers'
  | 'Cards & labels'
  | 'Letterheads & office';

export type Audience = 'government' | 'advocate' | 'police' | 'student' | 'kids' | 'teacher' | 'shop' | 'everyday';

export type CanvasTemplate = {
  id: string;
  label: string;
  category: TemplateCategory;
  audience: Audience[];
  /** Plus and Business only; everyone can preview it. */
  premium?: boolean;
  presetId: string;
  blurb: string;
  /** Extra words for search. */
  tags?: string[];
  build: () => Doc;
};

type TextOpts = Partial<TextEl>;

export function t(text: string, x: number, y: number, w: number, size: number, o: TextOpts = {}): TextEl {
  const el = makeText({ text, x, y, w, size, ...o });
  return { ...el, h: o.h ?? estimateTextHeight(el) };
}

/** A one-page design. */
export function make(presetId: string, name: string, elements: El[], bg = WHITE): Doc {
  return makePages(presetId, name, [elements], bg);
}

/** A design with several pages. */
export function makePages(presetId: string, name: string, pages: El[][], bg = WHITE): Doc {
  const preset = presetById(presetId) ?? { id: presetId, w: 210, h: 297 };
  const doc = newDoc(preset, name);
  return { ...doc, pages: pages.map((elements) => ({ ...newPage(bg), elements })) };
}

export function pageSize(presetId: string) {
  const p = presetById(presetId);
  return { W: p?.w ?? 210, H: p?.h ?? 297 };
}

/** A horizontal rule whose line sits at y. */
export function hline(x: number, y: number, w: number, sw = 0.4, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeLine({ x, y: y - 1.5, w, h: 3, strokeW: sw, stroke: BLACK, ...o });
}

/** A vertical rule from (x, y) down `len` mm. */
export function vline(x: number, y: number, len: number, sw = 0.4, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeLine({ x: x - len / 2, y: y + len / 2 - 1.5, w: len, h: 3, rot: 90, strokeW: sw, stroke: BLACK, ...o });
}

export function box(x: number, y: number, w: number, h: number, sw = 0.5, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeShape({ kind: 'rect', x, y, w, h, fill: '', stroke: BLACK, strokeW: sw, ...o });
}

export function rbox(x: number, y: number, w: number, h: number, radius = 3, sw = 0.5, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeShape({ kind: 'round', x, y, w, h, radius, fill: '', stroke: BLACK, strokeW: sw, ...o });
}

export function fill(x: number, y: number, w: number, h: number, color = BLACK, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeShape({ kind: 'rect', x, y, w, h, fill: color, stroke: '', ...o });
}

export function icon(kind: string, x: number, y: number, w: number, h = w, o: Partial<ShapeEl> = {}): ShapeEl {
  return makeShape({ kind, x, y, w, h, fill: BLACK, ...o });
}

export function art(markup: string, x: number, y: number, w: number, h?: number, o: Partial<SvgEl> = {}): SvgEl {
  return svgArt(markup, x, y, w, h, o);
}

export function qr(value: string, x: number, y: number, side: number): CodeEl {
  return makeCode({ kind: 'qr', value, x, y, w: side, h: side });
}

/** "Label: ________" with the rule running to the end of `w`. */
export function field(label: string, x: number, y: number, w: number, size = 11, o: { bold?: boolean; labelW?: number; color?: string } = {}): El[] {
  const lw = o.labelW ?? Math.max(8, label.length * size * 0.3528 * (o.bold ? 0.6 : 0.54) + 2);
  const lineY = y + size * 0.3528 * 1.2;
  // The blank's rule is locked: a double-click on it types the answer onto it (cells.ts).
  return [t(label, x, y, lw + 4, size, { bold: o.bold, color: o.color ?? BLACK }), hline(x + lw, lineY, Math.max(4, w - lw), 0.3, { dash: false, locked: true })];
}

/** One label per table row, each centred in its row (tableY = the first body row's top). */
export function rowLabels(labels: string[], x: number, tableY: number, rowH: number, w: number, size = 11, o: TextOpts = {}): TextEl[] {
  const lineH = size * 0.3528 * 1.2;
  return labels.map((label, r) => t(label, x, tableY + r * rowH + (rowH - lineH) / 2, w, size, { bold: true, ...o }));
}

/** Rows of empty writing lines. */
export function writingLines(x: number, y: number, w: number, count: number, gap = 8, sw = 0.25): El[] {
  return Array.from({ length: count }, (_, i) => hline(x, y + i * gap, w, sw));
}

/**
 * A ruled table: outer box, column and row rules, a bold header row (optionally solid black with
 * white text), and optional serial numbers in the first column.
 */
export function table(
  x: number,
  y: number,
  cols: number[],
  rowH: number,
  rows: number,
  o: { header?: string[]; headerH?: number; size?: number; solid?: boolean; numbered?: boolean; sw?: number; align?: 'left' | 'center' } = {}
): El[] {
  const headerH = o.header ? (o.headerH ?? rowH + 2) : 0;
  const w = cols.reduce((a, b) => a + b, 0);
  const h = headerH + rows * rowH;
  const sw = o.sw ?? 0.35;
  const size = o.size ?? 10;
  const out: El[] = [];
  // The grid is locked, so a click in a cell picks its text (or, when empty, types into it: see
  // cells.ts) instead of grabbing and dragging a rule. Unlock from Layers to move the table.
  const grid = { locked: true };
  if (o.header && o.solid) out.push(fill(x, y, w, headerH, BLACK, grid));
  out.push(box(x, y, w, h, 0.7, grid));
  let cx = x;
  for (let c = 0; c < cols.length - 1; c += 1) {
    cx += cols[c];
    out.push(vline(cx, y, h, sw, grid));
  }
  for (let r = 0; r < rows; r += 1) {
    const ry = y + headerH + r * rowH;
    if (r > 0 || headerH > 0) out.push(hline(x, ry, w, r === 0 ? 0.6 : sw, grid));
  }
  if (o.header) {
    let hx = x;
    o.header.forEach((label, i) => {
      const cw = cols[i] ?? 20;
      const lines = label.split('\n').length;
      const th = size * 0.3528 * 1.2 * lines;
      out.push(t(label, hx + 1, y + Math.max(0.6, (headerH - th) / 2), cw - 2, size, { bold: true, align: o.align ?? 'center', color: o.solid ? WHITE : BLACK, lineHeight: 1.05 }));
      hx += cw;
    });
  }
  if (o.numbered) {
    for (let r = 0; r < rows; r += 1) {
      out.push(t(`${r + 1}.`, x + 1, y + headerH + r * rowH + (rowH - size * 0.3528 * 1.2) / 2, cols[0] - 2, size - 1, { align: 'center', color: INK2 }));
    }
  }
  return out;
}

/** A thick + thin double rule frame `inset` mm in from the page edge. */
export function doubleFrame(W: number, H: number, inset = 8, thick = 1.4, thin = 0.4, gap = 1.8): El[] {
  return [box(inset, inset, W - inset * 2, H - inset * 2, thick), box(inset + gap + thick / 2, inset + gap + thick / 2, W - 2 * (inset + gap + thick / 2), H - 2 * (inset + gap + thick / 2), thin)];
}

/** Double frame with curling corner ornaments. */
export function ornateFrame(W: number, H: number, inset = 8, corner = 26): El[] {
  const c = cornerArt();
  const o = inset + 3.4;
  return [
    ...doubleFrame(W, H, inset),
    art(c, o, o, corner, corner, { name: 'Corner' }),
    art(c, W - o - corner, o, corner, corner, { name: 'Corner', flipX: true }),
    art(c, o, H - o - corner, corner, corner, { name: 'Corner', flipY: true }),
    art(c, W - o - corner, H - o - corner, corner, corner, { name: 'Corner', flipX: true, flipY: true }),
  ];
}

/** Art-deco corners only (menus, invitations). */
export function decoCorners(W: number, H: number, inset = 7, size = 22): El[] {
  const c = decoCornerArt();
  return [
    art(c, inset, inset, size, size, { name: 'Corner' }),
    art(c, W - inset - size, inset, size, size, { name: 'Corner', flipX: true }),
    art(c, inset, H - inset - size, size, size, { name: 'Corner', flipY: true }),
    art(c, W - inset - size, H - inset - size, size, size, { name: 'Corner', flipX: true, flipY: true }),
  ];
}

/** Banknote-style guilloche border over the whole page. */
export function guilloche(W: number, H: number, inset = 9, band = 6): SvgEl {
  return art(guillocheFrameArt(W, H, inset, band), 0, 0, W, H, { name: 'Guilloche border', locked: true });
}

/** Ornamental divider centred at (cx, y). */
export function divider(cx: number, y: number, w = 70): SvgEl {
  return art(dividerArt(), cx - w / 2, y, w, undefined, { name: 'Divider' });
}

/** A signature line with a caption under it (and an optional second line). */
export function signature(x: number, y: number, w: number, label: string, sub?: string, size = 10): El[] {
  const out: El[] = [hline(x, y, w, 0.4), t(label, x, y + 1.5, w, size, { align: 'center', bold: true })];
  if (sub) out.push(t(sub, x, y + 1.5 + size * 0.3528 * 1.35, w, size - 1.5, { align: 'center', color: INK2 }));
  return out;
}

/** Centred heading with letter spacing, between two thin rules. */
export function ruledHeading(text: string, x: number, y: number, w: number, size = 16, o: TextOpts = {}): El[] {
  const hMm = size * 0.3528;
  return [hline(x, y, w, 0.35), t(text, x, y + 2, w, size, { bold: true, align: 'center', letterSpacing: 0.18, ...o }), hline(x, y + hMm * 1.35 + 4, w, 0.35)];
}
