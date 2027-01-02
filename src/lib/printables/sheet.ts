import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { CURSIVE_WOFF2 } from '@/lib/printables/cursive-font';

/**
 * Shared drawing kit for the Kids and Study printables.
 *
 * Every page is SVG in page millimetres (0–210 × 0–297), black only (the thermal printer cannot print
 * grey), with strokes of at least 0.3 mm so a line is at least two dots wide at 8 dots/mm. The same
 * markup drives the in-app preview and the print HTML, so what you see is exactly what prints.
 */

export const PW = 210;
export const PH = 297;
/** Content box. Always at least 12 mm from every edge, well inside the printer's 4 mm dead zone. */
export const ML = 14;
export const MR = 196;
export const MT = 14;
export const MB = 283;
export const CW = MR - ML;
export const CH = MB - MT;
const PRINT_MARGIN = 8;

export const e = escapeHtml;

export function n(value: number) {
  return Math.round(value * 100) / 100;
}

export const DEVA = /[ऀ-ॿ]/;
export const FONT = `system-ui, 'Segoe UI', 'Noto Sans Devanagari', 'Nirmala UI', Mangal, sans-serif`;
export const FONT_BOLD = `'Arial Black', 'Segoe UI Black', system-ui, 'Noto Sans Devanagari', 'Nirmala UI', Mangal, sans-serif`;

export type Values = Record<string, string | number | boolean>;

export function str(v: Values, key: string, fallback = '') {
  const value = v[key];
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : fallback;
}
export function num(v: Values, key: string, fallback: number, min = -Infinity, max = Infinity) {
  const value = Number(v[key]);
  const out = Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, out));
}
export function bool(v: Values, key: string, fallback = false) {
  const value = v[key];
  return typeof value === 'boolean' ? value : fallback;
}
/** Non-empty trimmed lines. */
export function lines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Random numbers: a seed makes every sheet repeatable, a new seed makes new problems.

export function rng(seed: number) {
  let a = (Math.floor(seed) || 1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = () => number;
export function ri(r: Rng, min: number, max: number) {
  return min + Math.floor(r() * (max - min + 1));
}
export function shuffle<T>(items: readonly T[], r: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function oneOf<T>(items: readonly T[], r: Rng): T {
  return items[Math.floor(r() * items.length)];
}

// ---------------------------------------------------------------------------
// SVG primitives

export type TextOpts = {
  weight?: number | string;
  anchor?: 'start' | 'middle' | 'end';
  fill?: string;
  stroke?: number;
  dash?: string;
  font?: string;
  italic?: boolean;
  spacing?: number;
  rotate?: number;
};

export function T(text: string, x: number, y: number, size: number, o: TextOpts = {}) {
  const font = o.font ?? FONT;
  const stroke = o.stroke ? ` stroke="#000" stroke-width="${n(o.stroke)}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}` : '';
  const rot = o.rotate ? ` transform="rotate(${o.rotate} ${n(x)} ${n(y)})"` : '';
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${o.anchor ?? 'start'}" font-weight="${o.weight ?? 400}" font-family="${font}" fill="${o.fill ?? '#000'}"${stroke}${o.italic ? ' font-style="italic"' : ''}${o.spacing ? ` letter-spacing="${n(o.spacing)}"` : ''}${rot}>${e(text)}</text>`;
}

export function Ln(x1: number, y1: number, x2: number, y2: number, sw = 0.35, dash?: string) {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="#000" stroke-width="${n(sw)}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}

export function Rc(x: number, y: number, w: number, h: number, o: { sw?: number; r?: number; fill?: string; dash?: string } = {}) {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${o.r ? ` rx="${n(o.r)}"` : ''} fill="${o.fill ?? 'none'}" stroke="${o.sw === 0 ? 'none' : '#000'}" stroke-width="${n(o.sw ?? 0.4)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} stroke-linejoin="round"/>`;
}

export function Ci(cx: number, cy: number, r: number, o: { sw?: number; fill?: string; dash?: string } = {}) {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${o.fill ?? 'none'}" stroke="${o.sw === 0 ? 'none' : '#000'}" stroke-width="${n(o.sw ?? 0.4)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
}

export function Pa(d: string, o: { sw?: number; fill?: string; dash?: string; join?: string } = {}) {
  return `<path d="${d}" fill="${o.fill ?? 'none'}" stroke="${o.sw === 0 ? 'none' : '#000'}" stroke-width="${n(o.sw ?? 0.4)}" stroke-linejoin="${o.join ?? 'round'}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
}

export function poly(points: [number, number][], o: { sw?: number; fill?: string; dash?: string; close?: boolean } = {}) {
  const d = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${n(x)} ${n(y)}`).join('') + (o.close === false ? '' : 'Z');
  return Pa(d, o);
}

export function starPoints(cx: number, cy: number, r: number, inner = 0.45, points = 5): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * inner;
    const a = ((-90 + (i * 180) / points) * Math.PI) / 180;
    out.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  return out;
}

export function heartPath(cx: number, cy: number, s: number) {
  // A heart roughly s wide and s tall, centred on (cx, cy).
  const k = s / 20;
  const x = cx - 10 * k;
  const y = cy - 9 * k;
  return `M${n(x + 10 * k)} ${n(y + 18 * k)}C${n(x - 4 * k)} ${n(y + 8 * k)} ${n(x + 1 * k)} ${n(y - 2 * k)} ${n(x + 6 * k)} ${n(y + 1 * k)}C${n(x + 8 * k)} ${n(y + 2 * k)} ${n(x + 10 * k)} ${n(y + 5 * k)} ${n(x + 10 * k)} ${n(y + 5 * k)}C${n(x + 10 * k)} ${n(y + 5 * k)} ${n(x + 12 * k)} ${n(y + 2 * k)} ${n(x + 14 * k)} ${n(y + 1 * k)}C${n(x + 19 * k)} ${n(y - 2 * k)} ${n(x + 24 * k)} ${n(y + 8 * k)} ${n(x + 10 * k)} ${n(y + 18 * k)}Z`;
}

// ---------------------------------------------------------------------------
// Text measuring and wrapping (SVG text does not wrap, so we count characters)

/** Estimated width of a string in mm at a font size, slightly generous so text never overruns. */
export function textWidth(text: string, size: number, bold = false) {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.3;
    else if (DEVA.test(ch)) w += /[ा-ौ्ँंः़]/.test(ch) ? 0.12 : 0.62;
    else if (/[A-Z]/.test(ch)) w += 0.68;
    else if (/[MW@%]/.test(ch)) w += 0.85;
    else if (/[il.,;:'!|]/.test(ch)) w += 0.3;
    else if (/[0-9]/.test(ch)) w += 0.58;
    else w += 0.54;
  }
  return w * size * (bold ? 1.08 : 1.02);
}

/** Wraps text into lines no wider than maxW mm. Very long words are split. */
export function wrapLines(text: string, maxW: number, size: number, maxLines = Infinity, bold = false): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = '';
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) out.push('');
    for (let word of words) {
      while (textWidth(word, size, bold) > maxW) {
        // Split an over-long word at the last character that fits.
        let cut = word.length;
        while (cut > 1 && textWidth(word.slice(0, cut), size, bold) > maxW) cut -= 1;
        if (line) {
          out.push(line);
          line = '';
        }
        out.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (textWidth(next, size, bold) > maxW && line) {
        out.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  if (out.length > maxLines) {
    const cut = out.slice(0, maxLines);
    cut[maxLines - 1] = `${cut[maxLines - 1].replace(/.{1}$/, '')}…`;
    return cut;
  }
  return out;
}

/** Text that is shrunk (down to minSize) until it fits one line of width maxW. */
export function fitText(text: string, x: number, y: number, maxW: number, size: number, o: TextOpts & { minSize?: number } = {}) {
  let s = size;
  const min = o.minSize ?? size * 0.45;
  while (s > min && textWidth(text, s, Number(o.weight) >= 600) > maxW) s -= 0.25;
  let out = text;
  if (textWidth(out, s, Number(o.weight) >= 600) > maxW) {
    while (out.length > 1 && textWidth(`${out}…`, s, Number(o.weight) >= 600) > maxW) out = out.slice(0, -1);
    out = `${out}…`;
  }
  return T(out, x, y, s, o);
}

/** A block of wrapped text. Returns the svg and the y below the last line. */
export function para(text: string, x: number, y: number, maxW: number, size: number, o: TextOpts & { lead?: number; maxLines?: number } = {}) {
  const lead = o.lead ?? size * 1.35;
  const rows = wrapLines(text, maxW, size, o.maxLines, Number(o.weight) >= 600);
  const svg = rows.map((row, i) => (row ? T(row, x, y + i * lead, size, o) : '')).join('');
  return { svg, y: y + rows.length * lead };
}

// ---------------------------------------------------------------------------
// Page furniture

/** Title across the top with an underline. Returns the y where content can start. */
export function pageTitle(title: string, subtitle?: string, y = MT + 7) {
  const size = textWidth(title, 8.5, true) > CW ? 6.5 : 8.5;
  let svg = fitText(title, PW / 2, y, CW, size, { anchor: 'middle', weight: 800, minSize: 4.5 });
  let next = y + 3;
  if (subtitle) {
    svg += fitText(subtitle, PW / 2, y + 6, CW, 3.6, { anchor: 'middle', weight: 500, minSize: 2.6 });
    next = y + 8.5;
  }
  svg += Ln(ML, next, MR, next, 0.6);
  return { svg, y: next + 4 };
}

/** "Name ____ Class ____ Date ____" row. */
export function nameRow(y: number, labels: [string, number][] = [['Name', 0.55], ['Class', 0.2], ['Date', 0.25]]) {
  let x = ML;
  let svg = '';
  for (const [label, share] of labels) {
    const w = CW * share;
    const lw = textWidth(label, 3.6, true) + 1.5;
    svg += T(label, x, y, 3.6, { weight: 700 });
    svg += Ln(x + lw, y + 0.8, x + w - 3, y + 0.8, 0.35);
    x += w;
  }
  return svg;
}

/** Footer line, kept small and inside the content box. */
export function footerNote(text: string) {
  return T(text, PW / 2, MB + 4, 2.6, { anchor: 'middle', weight: 500 });
}

/** A checkbox square. */
export function box(x: number, y: number, s = 4, sw = 0.4) {
  return Rc(x, y, s, s, { sw, r: 0.6 });
}

// ---------------------------------------------------------------------------
// Print HTML and previews

/** Print HTML: each page is an exact-size SVG of the area inside an 8 mm page margin. */
export function sheetHtml(pages: string[]): string {
  const { width: w, height: h } = printableBox(PRINT_MARGIN);
  const body = pages
    .map(
      (inner) =>
        `<div class="pg"><svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${PRINT_MARGIN} ${PRINT_MARGIN} ${w} ${h}">${inner}</svg></div>`
    )
    .join('');
  // The print page stands alone, so the font travels in it.
  const font = body.includes(`font-family="${CURSIVE}"`) ? `@font-face{font-family:'${CURSIVE}';src:url(data:font/woff2;base64,${CURSIVE_WOFF2}) format('woff2')}\n` : '';
  const css = `${font}${pageCss(PRINT_MARGIN)}
      body{padding:0;margin:0}
      .pg{width:${w}mm;height:${h}mm;overflow:hidden;page-break-after:always;break-after:page}
      .pg:last-child{page-break-after:auto;break-after:auto}
      .pg svg{display:block}`;
  return madeHere(wrapPrintHtml(body, css));
}

// ---------------------------------------------------------------------------
// Cursive (Playwrite IN, the joined writing taught in Indian schools)

/** The name the app and the website load the font under. No fallback: react-native-svg takes one name only. */
export const CURSIVE = 'PlaywriteIN-Regular';
/** Above and below the line, as parts of the letter size. */
const CURSIVE_UP = 1.04;
const CURSIVE_MID = 0.52;
const CURSIVE_DOWN = 0.54;
/** Hindi, Marathi and other scripts have no joined form here. */
export const canCursive = (text: string) => !/[^\u0000-\u017f\u2013\u2014\u2018\u2019\u201c\u201d\u2026]/.test(text);

function cursiveWidth(text: string, size: number) {
  let w = 0;
  for (const ch of text) w += ch === ' ' ? 0.3 : /[MWmw]/.test(ch) ? (ch < 'a' ? 1.59 : 0.98) : /[A-Z]/.test(ch) ? 1.08 : /[0-9]/.test(ch) ? 0.86 : /[iljt.,;:'!]/.test(ch) ? 0.42 : 0.63;
  return (w + 0.3) * size;
}

/** The largest letter whose four lines fit in a row this high. */
export const cursiveSize = (rowH: number) => (rowH - 3) / (CURSIVE_UP + CURSIVE_DOWN);

/**
 * One row of cursive between four school lines. The first item is black, the next `dotted` ones are small dots to
 * trace: outlines of such thin letters look like two lines. The caller adds CURSIVE_DOTS once a page.
 */
export function cursiveRow(items: { text: string; x: number; maxW: number; dotted?: boolean }[], y: number, rowH: number, anchor: 'start' | 'middle' = 'start') {
  const size = cursiveSize(rowH);
  const base = y + 1.5 + size * CURSIVE_UP;
  let svg = Ln(ML, base - size * CURSIVE_UP, MR, base - size * CURSIVE_UP, 0.25, '1.5 1.5') + Ln(ML, base - size * CURSIVE_MID, MR, base - size * CURSIVE_MID, 0.25, '1.5 1.5') + Ln(ML, base, MR, base, 0.5) + Ln(ML, base + size * CURSIVE_DOWN, MR, base + size * CURSIVE_DOWN, 0.25, '1.5 1.5');
  for (const { text, x, maxW, dotted } of items) {
    const s = Math.min(size, (size * maxW) / cursiveWidth(text, size));
    svg += T(text, x, base, s, { anchor, font: CURSIVE, fill: dotted ? 'url(#cursive-dots)' : undefined });
  }
  return svg;
}

export const CURSIVE_DOTS = `<defs><pattern id="cursive-dots" x="0" y="0" width="0.8" height="1.386" patternUnits="userSpaceOnUse"><circle cx="0.4" cy="0.346" r="0.24" fill="#000"/><circle cx="0" cy="1.039" r="0.24" fill="#000"/><circle cx="0.8" cy="1.039" r="0.24" fill="#000"/></pattern></defs>`;

/** Lines of words that fit the page in cursive. */
export function cursiveLines(text: string, size: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && cursiveWidth(next, size) > CW - 4) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

/** One page as a standalone SVG for the in-app preview. */
export function sheetPreview(page: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}">${page}</svg>`;
}

/** A page for an empty result, so the preview is never blank. */
export function emptyPage(message: string) {
  return T(message, PW / 2, PH / 2, 5, { anchor: 'middle', weight: 600 });
}
