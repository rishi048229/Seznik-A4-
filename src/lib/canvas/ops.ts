import { fixDocCodes } from './code';
import { aabb } from './geometry';
import { newPage } from './pages';
import { clamp, uid, type DocSummary, type Doc, type El, type ElType, type Page, type SketchBox } from './types';

/** Immutable document edits. Each returns a new Doc (or the same one when nothing changed). */

function mapPage(doc: Doc, index: number, fn: (page: Page) => Page): Doc {
  const page = doc.pages[index];
  if (!page) return doc;
  const next = fn(page);
  if (next === page) return doc;
  return { ...doc, pages: doc.pages.map((p, i) => (i === index ? next : p)) };
}

export function findEl(doc: Doc, pageIndex: number, id: string): El | undefined {
  return doc.pages[pageIndex]?.elements.find((el) => el.id === id);
}

export function addElement(doc: Doc, pageIndex: number, el: El): Doc {
  return mapPage(doc, pageIndex, (page) => ({ ...page, elements: [...page.elements, el] }));
}

/** Adds the element at a layer index (0 = behind everything; -1 or past the end = on top). */
export function insertElement(doc: Doc, pageIndex: number, el: El, index: number): Doc {
  return mapPage(doc, pageIndex, (page) => {
    const elements = page.elements.slice();
    elements.splice(index < 0 ? elements.length : Math.min(index, elements.length), 0, el);
    return { ...page, elements };
  });
}

export function patchElement(doc: Doc, pageIndex: number, id: string, patch: Partial<El>): Doc {
  return mapPage(doc, pageIndex, (page) => {
    let changed = false;
    const elements = page.elements.map((el) => {
      if (el.id !== id) return el;
      changed = true;
      return { ...el, ...patch } as El;
    });
    return changed ? { ...page, elements } : page;
  });
}

export function removeElement(doc: Doc, pageIndex: number, id: string): Doc {
  return mapPage(doc, pageIndex, (page) => ({ ...page, elements: page.elements.filter((el) => el.id !== id) }));
}

export function duplicateElement(doc: Doc, pageIndex: number, id: string, newId = uid()): { doc: Doc; id: string } {
  const el = findEl(doc, pageIndex, id);
  if (!el) return { doc, id: '' };
  const copy = { ...el, id: newId, x: el.x + 4, y: el.y + 4, locked: false } as El;
  return { doc: addElement(doc, pageIndex, copy), id: copy.id };
}

export type Order = 'front' | 'back' | 'forward' | 'backward';

export function reorder(doc: Doc, pageIndex: number, id: string, order: Order): Doc {
  return mapPage(doc, pageIndex, (page) => {
    const from = page.elements.findIndex((el) => el.id === id);
    if (from < 0) return page;
    const last = page.elements.length - 1;
    const to = order === 'front' ? last : order === 'back' ? 0 : clamp(from + (order === 'forward' ? 1 : -1), 0, last);
    if (to === from) return page;
    const elements = page.elements.slice();
    const [moved] = elements.splice(from, 1);
    elements.splice(to, 0, moved);
    return { ...page, elements };
  });
}

export type AlignTo = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export function alignToPage(doc: Doc, pageIndex: number, id: string, to: AlignTo): Doc {
  const el = findEl(doc, pageIndex, id);
  if (!el) return doc;
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  // Use the rotated bounding box so a turned element lines up by what you see.
  const a = (el.rot * Math.PI) / 180;
  const bw = el.w * Math.abs(Math.cos(a)) + el.h * Math.abs(Math.sin(a));
  const bh = el.w * Math.abs(Math.sin(a)) + el.h * Math.abs(Math.cos(a));
  let ncx = cx;
  let ncy = cy;
  if (to === 'left') ncx = bw / 2;
  if (to === 'center') ncx = doc.w / 2;
  if (to === 'right') ncx = doc.w - bw / 2;
  if (to === 'top') ncy = bh / 2;
  if (to === 'middle') ncy = doc.h / 2;
  if (to === 'bottom') ncy = doc.h - bh / 2;
  return patchElement(doc, pageIndex, id, { x: ncx - el.w / 2, y: ncy - el.h / 2 });
}

export function setPage(doc: Doc, pageIndex: number, patch: Partial<Page>): Doc {
  return mapPage(doc, pageIndex, (page) => ({ ...page, ...patch }));
}

export function addPage(doc: Doc, after: number): Doc {
  const pages = doc.pages.slice();
  pages.splice(after + 1, 0, newPage(doc.pages[after]?.bg ?? '#FFFFFF'));
  return { ...doc, pages };
}

export function duplicatePage(doc: Doc, index: number): Doc {
  const page = doc.pages[index];
  if (!page) return doc;
  const copy: Page = { ...page, id: uid('p'), elements: page.elements.map((el) => ({ ...el, id: uid() }) as El) };
  const pages = doc.pages.slice();
  pages.splice(index + 1, 0, copy);
  return { ...doc, pages };
}

export function deletePage(doc: Doc, index: number): Doc {
  if (doc.pages.length <= 1) return doc;
  return { ...doc, pages: doc.pages.filter((_, i) => i !== index) };
}

export function movePage(doc: Doc, from: number, to: number): Doc {
  if (to < 0 || to >= doc.pages.length || from === to) return doc;
  const pages = doc.pages.slice();
  const [page] = pages.splice(from, 1);
  pages.splice(to, 0, page);
  return { ...doc, pages };
}

/**
 * Scales every element when the page size changes, so the design keeps its look. QR codes and
 * barcodes never shrink below what the printer can draw and a phone can scan (fixDocCodes).
 * `keepSizes`: text, pictures and codes keep their real size and only move with the page.
 */
export function resizeDoc(doc: Doc, w: number, h: number, presetId: string, keepSizes = false): Doc {
  return fixDocCodes(scaleDoc(doc, w, h, presetId, keepSizes));
}

/** Text smaller than this is hard to read once printed on a thermal printer. */
export const MIN_READABLE_PT = 6;

/** Elements that came out too small to read or scan after a page-size change (for a warning). */
export function tooSmallAfterResize(doc: Doc): { page: number; id: string; what: string }[] {
  const out: { page: number; id: string; what: string }[] = [];
  doc.pages.forEach((page, index) => {
    for (const el of page.elements) {
      if (el.type === 'text' && el.text.trim() && el.size < MIN_READABLE_PT) out.push({ page: index + 1, id: el.id, what: `text "${el.text.trim().slice(0, 18)}" is ${el.size.toFixed(1)} pt` });
    }
  });
  return out;
}

function scaleDoc(doc: Doc, w: number, h: number, presetId: string, keepSizes: boolean): Doc {
  const sx = w / doc.w;
  const sy = h / doc.h;
  const fitted = Math.min(sx, sy);
  return {
    ...doc,
    w,
    h,
    presetId,
    pages: doc.pages.map((page) => ({
      ...page,
      elements: page.elements.map((el) => {
        // Backgrounds and frames as big as the page always follow the page.
        const s = keepSizes && !(el.w >= doc.w * 0.9 && el.h >= doc.h * 0.9) ? 1 : fitted;
        const nw = el.w * s;
        const nh = el.h * s;
        let cx = (el.x + el.w / 2) * sx;
        let cy = (el.y + el.h / 2) * sy;
        if (keepSizes) {
          // What was on the page stays on it, when it fits.
          const b = aabb({ x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh, rot: el.rot });
          if (b.w <= w) cx += Math.max(0, -b.x) - Math.max(0, b.x + b.w - w);
          if (b.h <= h) cy += Math.max(0, -b.y) - Math.max(0, b.y + b.h - h);
        }
        const base = { ...el, x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
        if (el.type === 'text') return { ...base, size: el.size * s } as El;
        if (el.type === 'shape') return { ...base, strokeW: el.strokeW * s, radius: el.radius * s } as El;
        if (el.type === 'draw') return { ...base, strokes: el.strokes.map((st) => st.map((v) => v * s)), width: el.width * s } as El;
        return base as El;
      }),
    })),
  };
}

const SKETCH_COLOR: Record<ElType, string> = {
  text: '#59625D',
  shape: '#00B451',
  image: '#8E9993',
  code: '#141B18',
  draw: '#141B18',
  svg: '#2B3A8C',
};

/** A light-weight stand-in for a page, drawn with plain Views in lists and the page strip. */
export function sketchOf(page: Page): SketchBox[] {
  return page.elements.slice(0, 40).map((el) => ({
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    kind: el.type,
    color: el.type === 'shape' && el.fill ? el.fill : el.type === 'text' ? el.color : SKETCH_COLOR[el.type],
  }));
}

export function summaryOf(doc: Doc): DocSummary {
  const first = doc.pages[0];
  return {
    id: doc.id,
    name: doc.name,
    w: doc.w,
    h: doc.h,
    pageCount: doc.pages.length,
    updatedAt: doc.updatedAt,
    sketch: first ? sketchOf(first) : [],
    bg: first?.bg ?? '#FFFFFF',
    ...(doc.createdBy ? { createdBy: doc.createdBy } : {}),
  };
}
