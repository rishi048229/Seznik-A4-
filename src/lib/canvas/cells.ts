/**
 * Typing into forms and tables. Template tables are drawn with loose rules (see template-kit.ts),
 * so an empty cell is just the space between four lines. These helpers find that space under a
 * point, so a double-click (or double-tap) on an empty cell or on a blank "Name: ______" line
 * can drop a text box that fits it.
 */
import { makeText } from './factory';
import type { El, Page, TextEl } from './types';

type Seg = { a: number; b: number; at: number };
export type Cell = { x: number; y: number; w: number; h: number; kind: 'cell' | 'line' };

const PT_MM = 0.3528;

function norm(rot: number) {
  const r = ((rot % 180) + 180) % 180;
  return r;
}

/** Horizontal and vertical rules on the page: lines, and the sides of outlined boxes. */
function rules(elements: readonly El[]) {
  const hs: Seg[] = [];
  const vs: Seg[] = [];
  for (const el of elements) {
    if (el.type !== 'shape') continue;
    const r = norm(el.rot);
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    if (el.kind === 'line') {
      if (r < 1 || r > 179) hs.push({ a: el.x, b: el.x + el.w, at: cy });
      else if (Math.abs(r - 90) < 1) vs.push({ a: cy - el.w / 2, b: cy + el.w / 2, at: cx });
    } else if ((el.kind === 'rect' || el.kind === 'round') && !el.fill && el.stroke && (r < 1 || r > 179)) {
      hs.push({ a: el.x, b: el.x + el.w, at: el.y }, { a: el.x, b: el.x + el.w, at: el.y + el.h });
      vs.push({ a: el.y, b: el.y + el.h, at: el.x }, { a: el.y, b: el.y + el.h, at: el.x + el.w });
    }
  }
  return { hs, vs };
}

const EPS = 0.6;

/** The empty table cell or blank form line under the point, or null. */
export function cellAt(page: Page, px: number, py: number): Cell | null {
  const { hs, vs } = rules(page.elements);
  let top = -Infinity;
  let bottom = Infinity;
  let left = -Infinity;
  let right = Infinity;
  for (const s of hs) {
    if (px < s.a - EPS || px > s.b + EPS) continue;
    if (s.at <= py && s.at > top) top = s.at;
    if (s.at > py && s.at < bottom) bottom = s.at;
  }
  for (const s of vs) {
    if (py < s.a - EPS || py > s.b + EPS) continue;
    if (s.at <= px && s.at > left) left = s.at;
    if (s.at > px && s.at < right) right = s.at;
  }
  const h = bottom - top;
  const w = right - left;
  if (Number.isFinite(h) && Number.isFinite(w) && h >= 3 && h <= 60 && w >= 4 && w <= 220) {
    return { x: left, y: top, w, h, kind: 'cell' };
  }
  // A blank on a form: a rule just under the point ("Name: ________").
  let line: Seg | null = null;
  for (const s of hs) {
    if (px < s.a - EPS || px > s.b + EPS) continue;
    const below = s.at - py;
    if (below >= -1 && below <= 9 && (!line || s.at < line.at)) line = s;
  }
  if (line && line.b - line.a >= 8) {
    const above = Number.isFinite(top) && top < line.at - 0.5 ? Math.min(9, line.at - top) : 9;
    return { x: line.a, y: line.at - above, w: line.b - line.a, h: above, kind: 'line' };
  }
  return null;
}

/** Text already sitting in the cell (so a double-click edits it instead of stacking another). */
export function textInCell(page: Page, cell: Cell): TextEl | null {
  for (const el of page.elements) {
    if (el.type !== 'text' || el.locked) continue;
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    if (cx > cell.x && cx < cell.x + cell.w && cy > cell.y && cy < cell.y + cell.h) return el;
  }
  return null;
}

/** A text box that fits the cell (or sits on the blank line), ready to type into. */
export function textForCell(cell: Cell, size = 11): TextEl {
  const pad = Math.min(1.5, cell.w * 0.08);
  const fit = Math.max(6, Math.min(size, (cell.h - 1) / (PT_MM * 1.25)));
  const th = fit * PT_MM * 1.25;
  const y = cell.kind === 'line' ? cell.y + cell.h - th - 0.6 : cell.y + Math.max(0.3, (cell.h - th) / 2);
  return makeText({ text: '', x: cell.x + pad, y, w: Math.max(4, cell.w - pad * 2), h: th, size: fit, lineHeight: 1.1 });
}

/**
 * The size for typing into a cell: what the table already uses in that column (or row), so a new
 * entry matches the ones printed with the template; `fallback` when the table is still empty.
 */
export function cellTextSize(page: Page, cell: Cell, fallback = 11): number {
  const sizes: number[] = [];
  for (const el of page.elements) {
    if (el.type !== 'text' || !el.text.trim()) continue;
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    const sameColumn = cx > cell.x && cx < cell.x + cell.w;
    const sameRow = cy > cell.y && cy < cell.y + cell.h;
    if (sameColumn || sameRow) sizes.push(el.size);
  }
  if (sizes.length === 0) return fallback;
  sizes.sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)];
}
