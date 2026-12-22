import { importSvg, svgAspect, type ImportedSvg } from './svg';
import type { CodeEl, DrawEl, ImageEl, ShapeEl, SvgEl, TextEl } from './types';
import { uid } from './types';

export const INK = '#111111';

export const PALETTE = [
  '#000000', '#333333', '#666666', '#999999', '#CCCCCC', '#FFFFFF',
  '#C93D26', '#F26B21', '#F5B800', '#00B451', '#0B7A3B', '#00A5A5',
  '#1F6FEB', '#2B3A8C', '#7B3FE4', '#D63384', '#FFB7A4', '#8B5E3C',
];

export const BG_PALETTE = ['#FFFFFF', '#FFF7E0', '#FFE9E2', '#E6F6EC', '#E6F0FF', '#F1E8FF', '#ECECEC', '#111111'];

type Placed = { x?: number; y?: number; w?: number; h?: number };

export function makeText(p: Partial<TextEl> & Placed & { text: string }): TextEl {
  return {
    id: uid(),
    type: 'text',
    x: 0,
    y: 0,
    w: 80,
    h: 12,
    rot: 0,
    opacity: 1,
    font: 'switzer',
    size: 24,
    bold: false,
    italic: false,
    color: INK,
    align: 'left',
    lineHeight: 1.15,
    letterSpacing: 0,
    shadow: false,
    ...p,
  };
}

export function makeShape(p: Partial<ShapeEl> & Placed & { kind: string }): ShapeEl {
  return {
    id: uid(),
    type: 'shape',
    x: 0,
    y: 0,
    w: 40,
    h: 40,
    rot: 0,
    opacity: 1,
    fill: INK,
    stroke: '',
    strokeW: 0.8,
    radius: 4,
    dash: false,
    ...p,
  };
}

export function makeLine(p: Partial<ShapeEl> & Placed = {}): ShapeEl {
  return makeShape({ kind: 'line', w: 60, h: 4, fill: '', stroke: INK, strokeW: 0.8, ...p });
}

export function makeImage(p: Partial<ImageEl> & Placed & { uri: string }): ImageEl {
  return {
    id: uid(),
    type: 'image',
    x: 0,
    y: 0,
    w: 60,
    h: 60,
    rot: 0,
    opacity: 1,
    fit: 'cover',
    mode: 'color',
    brightness: 0,
    contrast: 1,
    threshold: 0.5,
    aspect: 1,
    ...p,
  };
}

export function makeCode(p: Partial<CodeEl> & Placed = {}): CodeEl {
  const kind = p.kind ?? 'qr';
  return {
    id: uid(),
    type: 'code',
    kind,
    value: kind === 'qr' ? 'https://' : 'A4PRINT',
    color: '#000000',
    x: 0,
    y: 0,
    w: kind === 'qr' ? 36 : 56,
    h: kind === 'qr' ? 36 : 22,
    rot: 0,
    opacity: 1,
    ...p,
  };
}

export function makeDraw(p: Partial<DrawEl> & Placed & { strokes: number[][] }): DrawEl {
  return { id: uid(), type: 'draw', x: 0, y: 0, w: 10, h: 10, rot: 0, opacity: 1, color: '#000000', width: 0.8, ...p };
}

/** An SVG element from imported (sanitised) markup, `w` mm wide unless a height is given too. */
export function makeSvg(p: Partial<SvgEl> & Placed & { imported: Pick<ImportedSvg, 'markup' | 'vb'>; name?: string }): SvgEl {
  const { imported, name, ...rest } = p;
  const base: SvgEl = {
    id: uid(),
    type: 'svg',
    name: name ?? 'SVG',
    markup: imported.markup,
    vb: imported.vb,
    x: 0,
    y: 0,
    w: 60,
    h: 60,
    rot: 0,
    opacity: 1,
    lockAspect: true,
    flipX: false,
    flipY: false,
    recolor: {},
    fillAll: '',
    strokeAll: '',
    strokeMm: 0,
    mono: false,
    invert: false,
    outline: false,
    crop: { l: 0, t: 0, r: 0, b: 0 },
    ...rest,
  };
  if (p.h === undefined) base.h = base.w / svgAspect(base);
  return base;
}

/** An SVG element straight from markup written in code (template ornaments). */
const artCache = new Map<string, ImportedSvg>();
export function svgArt(markup: string, x: number, y: number, w: number, h?: number, extra: Partial<SvgEl> = {}): SvgEl {
  let imported = artCache.get(markup);
  if (!imported) {
    imported = importSvg(markup);
    artCache.set(markup, imported);
  }
  return makeSvg({ imported, name: extra.name ?? 'Ornament', x, y, w, ...(h !== undefined ? { h } : {}), ...extra });
}

/** Where a new element goes: the middle of the page, nudged so repeats do not stack exactly. */
export function centred<T extends { w: number; h: number; x: number; y: number }>(el: T, pageW: number, pageH: number, count: number): T {
  const nudge = (count % 6) * 3;
  const max = (value: number, limit: number) => Math.max(0, Math.min(value, limit));
  const w = Math.min(el.w, pageW - 4);
  const h = Math.min(el.h, pageH - 4);
  const scale = Math.min(1, w / el.w, h / el.h);
  const nw = el.w * scale;
  const nh = el.h * scale;
  return {
    ...el,
    w: nw,
    h: nh,
    x: max((pageW - nw) / 2 + nudge, pageW - nw),
    y: max((pageH - nh) / 2 + nudge, pageH - nh),
  };
}

/** Fits a text box's height to its line count (a stand-in until the editor measures it). */
export function estimateTextHeight(el: Pick<TextEl, 'text' | 'size' | 'lineHeight' | 'w' | 'bold'>) {
  const mmSize = el.size * 0.3528;
  const charW = mmSize * (el.bold ? 0.58 : 0.52);
  const perLine = Math.max(1, Math.floor(el.w / charW));
  const lines = el.text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0);
  return Math.max(mmSize * 1.2, lines * mmSize * el.lineHeight * 1.18);
}
