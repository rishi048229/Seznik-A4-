/**
 * QR codes and barcodes as Canvas elements: what they say, how big they must be to scan, and the
 * SVG that draws them. The SVG is built for the element's exact box (in mm), so the symbol fills
 * the frame on the canvas, in the black-and-white preview and on the printed page alike.
 * Pure (no React, Skia or DOM): shared by the phone, the website and the print export.
 */
import qrcodeGenerator from 'qrcode-generator';

import { encodeBars, SYMBOLOGIES, sampleValue, type Bars, type Symbology } from '@/lib/printables/barcodes';

import type { CodeEl, QrLevel } from './types';

/** The printer draws 8 dots to the mm. A bar narrower than 2 dots (or a QR module under 3) is lost. */
export const DOTS_PER_MM = 8;
/** 2 dots, plus room for the page being scaled to fit the sheet (about 0.92) and for rounding. */
export const MIN_BAR_MM = 2.5 / DOTS_PER_MM;
export const MIN_QR_MODULE_MM = 3.4 / DOTS_PER_MM;
/** Smallest barcode height that still scans, with and without the number under it. */
export const MIN_BARCODE_H_MM = 8;

export type CodeLike = Pick<CodeEl, 'kind' | 'value' | 'color' | 'w' | 'h'> & Partial<Pick<CodeEl, 'symbology' | 'ec' | 'showText' | 'quiet'>>;

export const QR_LEVELS: { key: QrLevel; label: string; hint: string }[] = [
  { key: 'L', label: 'Low', hint: 'Smallest code' },
  { key: 'M', label: 'Medium', hint: 'Best for most' },
  { key: 'Q', label: 'High', hint: 'Survives smudges' },
  { key: 'H', label: 'Highest', hint: 'Biggest code' },
];

export const QUIET_OPTIONS: { key: 0 | 1 | 2; label: string }[] = [
  { key: 0, label: 'None' },
  { key: 1, label: 'Small' },
  { key: 2, label: 'Normal' },
];

export function symbologyOf(el: Pick<CodeEl, 'symbology'>): Symbology {
  return el.symbology ?? 'code39';
}

function quietLevel(el: Pick<CodeEl, 'quiet'>) {
  return el.quiet ?? 1;
}
/** Margin in modules: QR codes want 4 (2 is plenty on plain paper), barcodes 10 (6 is plenty). */
function quietModules(el: Pick<CodeEl, 'kind' | 'quiet'>) {
  const q = quietLevel(el);
  if (el.kind === 'qr') return q === 0 ? 0 : q === 1 ? 2 : 4;
  return q === 0 ? 0 : q === 1 ? 6 : 10;
}

export type QrModel = { ok: true; kind: 'qr'; n: number; quiet: number; total: number; dark: (row: number, col: number) => boolean };
export type BarModel = { ok: true; kind: 'barcode'; bars: Bars; quiet: number; total: number };
export type CodeModel = QrModel | BarModel | { ok: false; error: string };

function qrBytes(value: string) {
  // The library reads one byte per character: hand it the UTF-8 bytes (₹, Hindi) as such.
  const utf8 = new TextEncoder().encode(value || ' ');
  let bytes = '';
  for (const byte of utf8) bytes += String.fromCharCode(byte);
  return bytes;
}

export function codeModel(el: Pick<CodeEl, 'kind' | 'value' | 'quiet' | 'ec' | 'symbology'>): CodeModel {
  const quiet = quietModules(el);
  if (el.kind === 'qr') {
    try {
      const qr = qrcodeGenerator(0, el.ec ?? 'M');
      qr.addData(qrBytes(el.value), 'Byte');
      qr.make();
      const n = qr.getModuleCount();
      return { ok: true, kind: 'qr', n, quiet, total: n + 2 * quiet, dark: (r, c) => qr.isDark(r, c) };
    } catch {
      return { ok: false, error: 'That is too much text for a QR code. Shorten it or choose a lower error correction.' };
    }
  }
  const result = encodeBars(symbologyOf(el), el.value);
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, kind: 'barcode', bars: result.bars, quiet, total: result.bars.modules + 2 * quiet };
}

/** The smallest box (mm) this code can have and still print and scan. */
export function codeMinSize(el: Pick<CodeEl, 'kind' | 'value' | 'quiet' | 'ec' | 'symbology' | 'showText'>) {
  const model = codeModel(el);
  if (!model.ok) return { w: 10, h: el.kind === 'qr' ? 10 : MIN_BARCODE_H_MM };
  if (model.kind === 'qr') {
    const side = Math.ceil(model.total * MIN_QR_MODULE_MM * 10) / 10;
    return { w: side, h: side };
  }
  return { w: Math.ceil(model.total * MIN_BAR_MM * 10) / 10, h: MIN_BARCODE_H_MM };
}

/** Why this code cannot be drawn or will not scan, or null when it is fine. */
export function codeIssue(el: CodeLike): string | null {
  const model = codeModel(el);
  if (!model.ok) return model.error;
  const min = codeMinSize(el);
  if (el.kind === 'qr') {
    if (Math.min(el.w, el.h) < min.w - 0.05) return `Too small to print clearly: make it at least ${Math.ceil(min.w)} mm wide, or shorten the text.`;
  } else if (el.w < min.w - 0.05) {
    return `Too narrow to print clearly: make it at least ${Math.ceil(min.w)} mm wide, or shorten the text.`;
  }
  return null;
}

/**
 * The box the code should have after an edit: a QR code stays square, nothing is smaller than the
 * printer can draw, and the code keeps its centre. Returns null when the box is already right.
 */
export function normalizeCode(el: CodeLike & { x: number; y: number }): { x: number; y: number; w: number; h: number } | null {
  const min = codeMinSize(el);
  let w = el.w;
  let h = el.h;
  if (el.kind === 'qr') {
    const side = Math.max(w, h, min.w);
    w = side;
    h = side;
  } else {
    w = Math.max(w, min.w);
    h = Math.max(h, min.h);
  }
  if (Math.abs(w - el.w) < 0.001 && Math.abs(h - el.h) < 0.001) return null;
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** What a new code of this kind starts as, when the user switches type. */
export function switchKind(el: CodeEl, kind: CodeEl['kind']): Partial<CodeEl> {
  if (kind === el.kind) return {};
  if (kind === 'qr') {
    const side = Math.max(24, Math.min(el.w, 60));
    return { kind, w: side, h: side, value: el.value && el.value !== sampleValue(symbologyOf(el)) ? el.value : 'https://' };
  }
  return { kind, symbology: el.symbology ?? 'code128', w: Math.max(el.w, 50), h: 22, value: el.value === 'https://' ? sampleValue('code128') : el.value };
}

export function symbologyLabel(symbology: Symbology) {
  return SYMBOLOGIES.find((s) => s.key === symbology)?.label ?? symbology;
}

const num = (value: number) => `${Math.round(value * 1000) / 1000}`;
const esc = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function luminance(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const v = parseInt(m[1], 16);
  return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
}

/** The thermal printer prints black or nothing: a code in a light colour would vanish, so it is printed black. */
export function printInk(color: string) {
  return luminance(color) < 0.5 ? color : '#000000';
}

export type CodeSvgOptions = {
  /** Print output: darkest ink, so a light colour cannot disappear when the printer thresholds it. */
  print?: boolean;
  /** Paper behind the symbol (the quiet margin). */
  paper?: string;
  /** Pixels per mm for the svg's own width/height (browsers rasterise at that size). Default 1. */
  scale?: number;
};

/**
 * The code as an SVG exactly `el.w × el.h` mm (1 unit = 1 mm), or '' when it cannot be encoded.
 * The symbol fills the box: nothing is letterboxed.
 */
export function codeSvg(el: CodeLike, options: CodeSvgOptions = {}): string {
  const model = codeModel(el);
  if (!model.ok) return '';
  const ink = options.print ? printInk(el.color) : el.color;
  const paper = options.paper ?? '#ffffff';
  const W = Math.max(0.1, el.w);
  const H = Math.max(0.1, el.h);
  const k = options.scale ?? 1;
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="${num(W * k)}" height="${num(H * k)}" viewBox="0 0 ${num(W)} ${num(H)}" shape-rendering="crispEdges"><rect width="${num(W)}" height="${num(H)}" fill="${paper}"/>`;

  if (model.kind === 'qr') {
    const side = Math.min(W, H);
    const cell = side / model.total;
    const ox = (W - side) / 2;
    const oy = (H - side) / 2;
    let d = '';
    for (let row = 0; row < model.n; row += 1) {
      let col = 0;
      while (col < model.n) {
        if (!model.dark(row, col)) {
          col += 1;
          continue;
        }
        let run = 1;
        while (col + run < model.n && model.dark(row, col + run)) run += 1;
        d += `M${num(ox + (col + model.quiet) * cell)} ${num(oy + (row + model.quiet) * cell)}h${num(run * cell)}v${num(cell)}h${num(-run * cell)}z`;
        col += run;
      }
    }
    return `${head}<path d="${d}" fill="${ink}"/></svg>`;
  }

  const unit = W / model.total;
  const wantText = el.showText !== false && H >= 12;
  const textH = wantText ? Math.min(5, Math.max(2.6, H * 0.24)) : 0;
  const barH = H - (wantText ? textH + 0.3 : 0);
  let x = model.quiet * unit;
  let rects = '';
  model.bars.widths.forEach((w, i) => {
    if (i % 2 === 0) rects += `M${num(x)} 0h${num(w * unit)}v${num(barH)}h${num(-w * unit)}z`;
    x += w * unit;
  });
  let text = '';
  if (wantText && model.bars.text) {
    const room = W - 2 * model.quiet * unit;
    const fs = Math.min(textH * 0.85, room / (model.bars.text.length * 0.62));
    text = `<text x="${num(W / 2)}" y="${num(H - textH * 0.2)}" text-anchor="middle" font-size="${num(fs)}" font-family="Arial, Helvetica, sans-serif" fill="${ink}">${esc(model.bars.text)}</text>`;
  }
  return `${head}<path d="${rects}" fill="${ink}"/>${text}</svg>`;
}

type DocLike = { pages: { elements: { id: string; type: string }[] }[] };

/** Every code in a design that will not print clearly, with the page it is on. Empty when all is well. */
export function codeProblems(doc: DocLike): { page: number; id: string; message: string }[] {
  const out: { page: number; id: string; message: string }[] = [];
  doc.pages.forEach((page, index) => {
    for (const el of page.elements) {
      if (el.type !== 'code') continue;
      const message = codeIssue(el as unknown as CodeEl);
      if (message) out.push({ page: index + 1, id: el.id, message });
    }
  });
  return out;
}

/** Older designs may hold codes that are too small or a stretched QR: give them a box that prints. */
export function fixDocCodes<T extends { pages: { elements: { type: string }[] }[] }>(doc: T): T {
  let changed = false;
  const pages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (el.type !== 'code') return el;
      const code = el as unknown as CodeEl;
      const box = normalizeCode(code);
      if (!box) return el;
      changed = true;
      return { ...code, ...box };
    }),
  }));
  return changed ? ({ ...doc, pages } as T) : doc;
}
