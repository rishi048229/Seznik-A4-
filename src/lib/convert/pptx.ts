import { escapeHtml } from '@/lib/documents/html';

import { croppedImage, fraction, shapePath, shapeSvg, shapeTextRect, type LineEnd, type Stroke, type TextRect } from './shapes';
import { attr, child, children, descendants, elements, local, parseXml, path, textOf, type XmlElement } from './xml';
import { dirOf, imageDataUri, openZip, resolvePath, type ZipFiles } from './zip';

/**
 * PowerPoint (.pptx) → A4 landscape HTML, one slide per page, on the phone and the website. Reads the slide
 * XML directly (no PowerPoint needed): text with its sizes, colours, bullets and alignment, pictures with their
 * crop, shapes, lines and arrows, groups, tables with their styles, SmartArt (from the drawing PowerPoint saves
 * next to it), everyday charts, theme colours, backgrounds, and the layout's and master's own shapes (logos,
 * bands). Shadows, 3-D effects and animations are left out.
 */

export type PptxResult = { html: string; /** Whether the pages are sideways (most decks). */ landscape: boolean; slides: number; title: string; notes: string[]; slideWidthPt: number; slideHeightPt: number };

const EMU_PER_PT = 12700;
const PAGE = { width: 841.89, height: 595.28 };

const yes = (v: string | undefined) => v === '1' || v === 'true' || v === 'on';
const no = (v: string | undefined) => v === '0' || v === 'false' || v === 'off';

type Rels = Record<string, { target: string; type: string }>;
type Part = { path: string; xml: XmlElement; rels: Rels };
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
/** A shape's place on the slide: its unturned box, then mirrored and rotated about its centre. In points of the slide. */
type Box = { x: number; y: number; w: number; h: number; rot: number; flipH: boolean; flipV: boolean };
type Theme = { colors: Record<string, string>; fonts: { major: string; minor: string }; fills: XmlElement[]; lines: XmlElement[]; bgFills: XmlElement[]; part: Part | null };
type Ctx = {
  files: ZipFiles;
  theme: Record<string, string>;
  look: Theme;
  fonts: { major: string; minor: string };
  clrMap: Record<string, string>;
  scale: number;
  notes: Set<string>;
  master: Part;
  layout: Part | null;
  images: Map<string, string | null>;
  /** The presentation's own default text style: what plain text boxes and tables start from. */
  defaults: XmlElement | undefined;
  tableStyles: Map<string, XmlElement>;
  slideNumber: number;
};

async function readPart(files: ZipFiles, partPath: string): Promise<Part | null> {
  const text = await files.text(partPath);
  if (text === null) return null;
  const relsPath = `${dirOf(partPath)}/_rels/${partPath.split('/').pop()}.rels`;
  return { path: partPath, xml: parseXml(text), rels: await readRels(files, relsPath, dirOf(partPath)) };
}

async function readRels(files: ZipFiles, relsPath: string, baseDir: string): Promise<Rels> {
  const text = await files.text(relsPath);
  const rels: Rels = {};
  if (!text) return rels;
  for (const rel of descendants(parseXml(text), 'Relationship')) {
    const id = rel.attrs.Id;
    const target = rel.attrs.Target ?? '';
    if (!id) continue;
    rels[id] = { target: rel.attrs.TargetMode === 'External' ? target : resolvePath(baseDir, target), type: (rel.attrs.Type ?? '').split('/').pop() ?? '' };
  }
  return rels;
}

/** The common slide data of a slide, layout or master part. */
const cSld = (part: Part | null) => (part ? descendants(part.xml, 'cSld')[0] : undefined);

const relOfType = (rels: Rels, type: string) => Object.values(rels).find((r) => r.type === type)?.target;

/* ------------------------------------------------------------------ colours */

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]: number[]) {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb([h, s, l]: number[]) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
/** Named colours Office files really use; the rest of the list falls back to grey. */
const PRESET: Record<string, string> = {
  black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', cyan: '00FFFF', aqua: '00FFFF',
  magenta: 'FF00FF', fuchsia: 'FF00FF', lime: '00FF00', maroon: '800000', navy: '000080', olive: '808000', purple: '800080', silver: 'C0C0C0', teal: '008080', orange: 'FFA500',
  gold: 'FFD700', pink: 'FFC0CB', brown: 'A52A2A', beige: 'F5F5DC', ivory: 'FFFFF0', khaki: 'F0E68C', violet: 'EE82EE', indigo: '4B0082', crimson: 'DC143C', coral: 'FF7F50',
  tomato: 'FF6347', salmon: 'FA8072', turquoise: '40E0D0', tan: 'D2B48C', chocolate: 'D2691E', lavender: 'E6E6FA', orangeRed: 'FF4500', skyBlue: '87CEEB', steelBlue: '4682B4', royalBlue: '4169E1',
  dkBlue: '00008B', dkGreen: '006400', dkRed: '8B0000', dkGray: 'A9A9A9', dkGrey: 'A9A9A9', dkOrange: 'FF8C00', ltGray: 'D3D3D3', ltGrey: 'D3D3D3', ltBlue: 'ADD8E6', ltGreen: '90EE90', ltYellow: 'FFFFE0',
  whiteSmoke: 'F5F5F5', forestGreen: '228B22', limeGreen: '32CD32', dodgerBlue: '1E90FF', midnightBlue: '191970', slateGray: '708090', dimGray: '696969', firebrick: 'B22222', hotPink: 'FF69B4',
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** A colour element's parent (solidFill, fontRef…) → CSS colour, or null. */
export function colorOf(holder: XmlElement | undefined, ctx: Pick<Ctx, 'theme' | 'clrMap'>): string | null {
  if (!holder) return null;
  const el = elements(holder).find((c) => /^(srgbClr|schemeClr|sysClr|prstClr|scrgbClr|hslClr)$/.test(local(c.name)));
  if (!el) return null;
  let hex: string | undefined;
  let own: number[] | null = null;
  switch (local(el.name)) {
    case 'srgbClr':
      hex = el.attrs.val;
      break;
    case 'sysClr':
      hex = el.attrs.lastClr ?? (el.attrs.val === 'window' ? 'FFFFFF' : '000000');
      break;
    case 'prstClr': {
      const name = (el.attrs.val ?? '').replace(/^dark/, 'dk').replace(/^light/, 'lt');
      hex = PRESET[name] ?? '808080';
      break;
    }
    case 'schemeClr': {
      const name = el.attrs.val ?? 'tx1';
      const mapped = ctx.clrMap[name] ?? ({ tx1: 'dk1', tx2: 'dk2', bg1: 'lt1', bg2: 'lt2' } as Record<string, string>)[name] ?? name;
      hex = ctx.theme[mapped] ?? ctx.theme[name];
      break;
    }
    case 'scrgbClr':
      own = ['r', 'g', 'b'].map((k) => toSrgb(Math.max(0, Math.min(1, share(el.attrs[k])))) * 255);
      break;
    case 'hslClr':
      own = hslToRgb([Number(el.attrs.hue ?? 0) / 21600000, share(el.attrs.sat), share(el.attrs.lum)]);
      break;
  }
  if (!own && (!hex || !/^[0-9a-f]{6}/i.test(hex))) return null;
  let rgb = own ?? hexToRgb(hex ?? '');
  let alpha = 1;
  const hsl = (change: (c: number[]) => void) => {
    const c = rgbToHsl(rgb);
    change(c);
    rgb = hslToRgb([((c[0] % 1) + 1) % 1, Math.max(0, Math.min(1, c[1])), Math.max(0, Math.min(1, c[2]))]);
  };
  for (const mod of elements(el)) {
    const v = share(mod.attrs.val);
    switch (local(mod.name)) {
      case 'lumMod': hsl((c) => (c[2] *= v)); break;
      case 'lumOff': hsl((c) => (c[2] += v)); break;
      case 'lum': hsl((c) => (c[2] = v)); break;
      case 'satMod': hsl((c) => (c[1] *= v)); break;
      case 'satOff': hsl((c) => (c[1] += v)); break;
      case 'sat': hsl((c) => (c[1] = v)); break;
      case 'hueMod': hsl((c) => (c[0] *= v)); break;
      case 'hueOff': hsl((c) => (c[0] += Number(mod.attrs.val ?? 0) / 21600000)); break;
      case 'comp': hsl((c) => (c[0] += 0.5)); break;
      case 'inv': rgb = rgb.map((c) => 255 - c); break;
      case 'gray': rgb = rgb.map(() => rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11); break;
      // Office mixes with white or black in linear light, not in the sRGB numbers.
      case 'tint': rgb = rgb.map((c) => toSrgb(toLinear(c / 255) * v + 1 - v) * 255); break;
      case 'shade': rgb = rgb.map((c) => toSrgb(toLinear(c / 255) * v) * 255); break;
      case 'alpha': alpha = v; break;
      case 'alphaMod': alpha *= v; break;
      case 'alphaOff': alpha += v; break;
    }
  }
  const [r, g, b] = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))));
  return alpha < 1 ? `rgba(${r},${g},${b},${Math.max(0, alpha).toFixed(2)})` : `rgb(${r},${g},${b})`;
}

/** "50000" or "50%" → 0.5. */
function share(v: string | undefined) {
  if (!v) return 0;
  return (v.endsWith('%') ? parseFloat(v) / 100 : Number(v) / 100000) || 0;
}

/** The context for a theme style, whose "phClr" stands for the colour the shape asked for. */
function withColor(ctx: Ctx, color: string | null): Ctx {
  const m = /(\d+),(\d+),(\d+)/.exec(color ?? '');
  if (!m) return ctx;
  return { ...ctx, theme: { ...ctx.theme, phClr: m.slice(1, 4).map((v) => Number(v).toString(16).padStart(2, '0')).join('') } };
}

/* ------------------------------------------------------------------ fills and lines */

/** A fill as SVG paint with the gradient or pattern it points to, or as a picture. */
type Paint = { color: string; defs: string; picture?: { el: XmlElement; uri: string; target: string } };

/** Gradient ids must not repeat inside one HTML document. */
let nextId = 0;

const stopsOf = (grad: XmlElement, ctx: Ctx) =>
  children(child(grad, 'gsLst'), 'gs')
    .map((gs) => ({ pos: share(gs.attrs.pos), color: colorOf(gs, ctx) }))
    .filter((s): s is { pos: number; color: string } => !!s.color)
    .sort((a, b) => a.pos - b.pos);

/** Office blends gradient colours in linear light, browsers do not: steps in between make them look the same. */
function blend(stops: { pos: number; color: string }[]) {
  const parts = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  return stops.flatMap((s, i) => {
    const next = stops[i + 1];
    if (!next || next.pos - s.pos < 0.02) return [s];
    const [a, b] = [parts(s.color), parts(next.color)];
    const out = [s];
    for (let k = 1; k < 8; k += 1) {
      const t = k / 8;
      const rgb = [0, 1, 2].map((c) => Math.round(toSrgb(toLinear(a[c] / 255) * (1 - t) + toLinear(b[c] / 255) * t) * 255));
      out.push({ pos: s.pos + (next.pos - s.pos) * t, color: `rgba(${rgb.join(',')},${((a[3] ?? 1) * (1 - t) + (b[3] ?? 1) * t).toFixed(2)})` });
    }
    return out;
  });
}

/** Lines of the hatch patterns, on an 8 × 8 tile. */
const HATCH: [RegExp, string][] = [
  [/^(cross|smGrid|lgGrid|dotGrid)$/, 'M0 4H8M4 0V8'],
  [/^(diagCross|openDmnd|dotDmnd|solidDmnd|trellis|smCheck|lgCheck|weave|plaid|shingle|sphere)$/, 'M0 0L8 8M8 0L0 8'],
  [/dnDiag/i, 'M-2 -2L10 10M-2 6L2 10M6 -2L10 2'],
  [/upDiag|zigZag|wave|divot|diagBrick/i, 'M-2 10L10 -2M-2 2L2 -2M6 10L10 6'],
  [/horz|brick/i, 'M0 4H8'],
  [/vert/i, 'M4 0V8'],
];

/** Fill of a spPr, bgPr, tcPr, line or text for a w × h box: SVG paint, 'none', or null when it says nothing. */
async function paintOf(holder: XmlElement | undefined, part: Part, ctx: Ctx, w: number, h: number, group?: XmlElement): Promise<Paint | 'none' | null> {
  if (!holder) return null;
  const el = elements(holder).find((c) => /^(noFill|solidFill|gradFill|blipFill|pattFill|grpFill)$/.test(local(c.name)));
  if (!el) return null;
  switch (local(el.name)) {
    case 'noFill':
      return 'none';
    case 'grpFill':
      return group ? paintOf(group, part, ctx, w, h) : null;
    case 'solidFill': {
      const color = colorOf(el, ctx);
      return color ? { color, defs: '' } : null;
    }
    case 'gradFill': {
      const stops = stopsOf(el, ctx);
      if (!stops.length) return null;
      if (stops.length === 1) return { color: stops[0].color, defs: '' };
      const id = `g${(nextId += 1)}`;
      const round = child(el, 'path');
      const n = (v: number) => (Math.round(v * 100) / 100).toString();
      const list = (all: typeof stops) => blend(all).map((s) => `<stop offset="${n(s.pos * 100)}%" stop-color="${s.color}"/>`).join('');
      if (round) {
        const to = child(round, 'fillToRect');
        const cx = (w * (fraction(to, 'l') + 1 - fraction(to, 'r'))) / 2;
        const cy = (h * (fraction(to, 't') + 1 - fraction(to, 'b'))) / 2;
        const r = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
        return { color: `url(#${id})`, defs: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}">${list(stops)}</radialGradient>` };
      }
      const lin = child(el, 'lin');
      const a = (Number(lin?.attrs.ang ?? 0) / 60000) * (Math.PI / 180);
      if (yes(lin?.attrs.scaled)) {
        // A "scaled" angle is set on a square and stretched with it to the shape.
        const half = (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) / 2;
        const [ux, uy] = [Math.cos(a) * half, Math.sin(a) * half];
        const f = (v: number) => v.toFixed(4);
        return {
          color: `url(#${id})`,
          defs: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(0.5 - ux)}" y1="${f(0.5 - uy)}" x2="${f(0.5 + ux)}" y2="${f(0.5 + uy)}" gradientTransform="scale(${n(w)} ${n(h)})">${list(stops)}</linearGradient>`,
        };
      }
      const half = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
      const [dx, dy] = [Math.cos(a) * half, Math.sin(a) * half];
      return {
        color: `url(#${id})`,
        defs: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(w / 2 - dx)}" y1="${n(h / 2 - dy)}" x2="${n(w / 2 + dx)}" y2="${n(h / 2 + dy)}">${list(stops)}</linearGradient>`,
      };
    }
    case 'pattFill': {
      const fg = colorOf(child(el, 'fgClr'), ctx) ?? '#000';
      const bg = colorOf(child(el, 'bgClr'), ctx) ?? '#fff';
      const name = el.attrs.prst ?? '';
      const id = `g${(nextId += 1)}`;
      const size = 6 * ctx.scale;
      const pct = /^pct(\d+)$/.exec(name);
      const lines = HATCH.find(([re]) => re.test(name))?.[1] ?? 'M0 0L8 8';
      const mark = pct
        ? `<path d="M0 0H8V8H0Z" fill="${fg}" fill-opacity="${Number(pct[1]) / 100}"/>`
        : `<path d="${lines}" stroke="${fg}" stroke-width="${/^(dk|wd)/.test(name) ? 3 : 1.2}" fill="none"/>`;
      return { color: `url(#${id})`, defs: `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" viewBox="0 0 8 8"><path d="M0 0H8V8H0Z" fill="${bg}"/>${mark}</pattern>` };
    }
    default: {
      const blip = child(el, 'blip');
      const pic = await imageFor(blip, part, ctx);
      return pic ? { color: 'none', defs: '', picture: { el, ...pic } } : null;
    }
  }
}

/** The theme's own fill for a style reference (fillRef, bgRef): 1–999 are shape fills, from 1001 backgrounds. */
async function styleFill(ref: XmlElement | undefined, ctx: Ctx, w: number, h: number): Promise<Paint | null> {
  const idx = Number(ref?.attrs.idx ?? 0);
  if (!ref || !idx || idx === 1000) return null;
  const color = colorOf(ref, ctx);
  const fill = idx > 1000 ? ctx.look.bgFills[idx - 1001] : ctx.look.fills[idx - 1];
  const paint = fill && ctx.look.part ? await paintOf({ name: 'fill', attrs: {}, children: [fill] }, ctx.look.part, withColor(ctx, color), w, h) : null;
  if (paint === 'none') return null;
  return paint ?? (color ? { color, defs: '' } : null);
}

const END_SIZE: Record<string, number> = { sm: 2, med: 3, lg: 5 };

function lineEnd(ln: XmlElement | undefined, name: string): LineEnd | undefined {
  const e = child(ln, name);
  if (!e?.attrs.type || e.attrs.type === 'none') return undefined;
  return { type: e.attrs.type, w: END_SIZE[e.attrs.w ?? 'med'] ?? 3, len: END_SIZE[e.attrs.len ?? 'med'] ?? 3 };
}

/** The outline of a shape or picture: its own a:ln over the theme line its style points to. */
function strokeOf(lines: (XmlElement | undefined)[], style: XmlElement | undefined, ctx: Ctx): Stroke {
  const ref = child(style, 'lnRef');
  const idx = Number(ref?.attrs.idx ?? 0);
  const refColor = ref && idx ? colorOf(ref, ctx) : null;
  const themed = idx ? ctx.look.lines[idx - 1] : undefined;
  const color = (ln: XmlElement | undefined, c: Ctx): string | null | 'none' => {
    if (!ln) return null;
    if (child(ln, 'noFill')) return 'none';
    const grad = child(ln, 'gradFill');
    if (grad) return stopsOf(grad, c)[0]?.color ?? null;
    return colorOf(child(ln, 'solidFill') ?? child(child(ln, 'pattFill'), 'fgClr'), c);
  };
  const own = lines.filter((l): l is XmlElement => !!l);
  const paint = own.map((l) => color(l, ctx)).find((c) => c) ?? (themed ? color(themed, withColor(ctx, refColor)) : refColor);
  if (!paint || paint === 'none') return null;
  const all = themed ? [...own, themed] : own;
  const first = <T>(read: (l: XmlElement) => T | undefined) => all.map(read).find((v) => v !== undefined);
  const width = first((l) => (l.attrs.w ? Number(l.attrs.w) / EMU_PER_PT : undefined)) ?? 0.75;
  const cap = first((l) => l.attrs.cap);
  return {
    color: paint,
    width: Math.max(0.4, width * ctx.scale),
    dash: first((l) => child(l, 'prstDash')?.attrs.val ?? (child(l, 'custDash') ? 'dash' : undefined)),
    head: first((l) => lineEnd(l, 'headEnd')),
    tail: first((l) => lineEnd(l, 'tailEnd')),
    cap: cap === 'rnd' ? 'round' : cap === 'sq' ? 'square' : undefined,
    join: first((l) => (child(l, 'miter') ? 'miter' : child(l, 'bevel') ? 'bevel' : child(l, 'round') ? 'round' : undefined)),
  };
}

/* ------------------------------------------------------------------ pictures */

async function imageFor(blip: XmlElement | undefined, part: Part, ctx: Ctx): Promise<{ uri: string; target: string } | null> {
  const rid = attr(blip, 'r:embed') ?? attr(blip, 'embed');
  const target = rid ? part.rels[rid]?.target : undefined;
  if (!target) return null;
  if (!ctx.images.has(target)) {
    const uri = await imageDataUri(ctx.files, target);
    if (!uri) ctx.notes.add('Some pictures are in a format browsers cannot show (vector EMF/WMF or TIFF) and were left out.');
    ctx.images.set(target, uri);
  }
  const uri = ctx.images.get(target);
  return uri ? { uri, target } : null;
}

/** Recolouring a browser can repeat: see-through, greyscale, brightness and contrast. */
function blipEffects(blip: XmlElement | undefined) {
  const filters: string[] = [];
  let out = '';
  for (const e of elements(blip)) {
    const name = local(e.name);
    if (name === 'alphaModFix') out += `opacity:${share(e.attrs.amt ?? '100000')};`;
    else if (name === 'grayscl') filters.push('grayscale(1)');
    else if (name === 'biLevel') filters.push('grayscale(1) contrast(100)');
    else if (name === 'lum') {
      if (e.attrs.bright) filters.push(`brightness(${(1 + share(e.attrs.bright)).toFixed(2)})`);
      if (e.attrs.contrast) filters.push(`contrast(${(1 + share(e.attrs.contrast)).toFixed(2)})`);
    }
  }
  return out + (filters.length ? `filter:${filters.join(' ')};` : '');
}

/** Pixel size and dots per inch of a PNG or JPEG, for pictures that repeat at their own size. */
function pictureSize(b: Uint8Array): { w: number; h: number } | null {
  const be = (o: number, n: number) => {
    let v = 0;
    for (let i = 0; i < n; i += 1) v = v * 256 + (b[o + i] ?? 0);
    return v;
  };
  let dpi = 96;
  if (b[0] === 0x89 && b[1] === 0x50) {
    for (let o = 8; o + 12 < b.length; o += 12 + be(o, 4)) {
      const kind = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
      if (kind === 'pHYs' && b[o + 16] === 1) dpi = be(o + 8, 4) * 0.0254;
      if (kind === 'IDAT') break;
    }
    return { w: (be(16, 4) * 72) / dpi, h: (be(20, 4) * 72) / dpi };
  }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let o = 2; o + 9 < b.length && b[o] === 0xff; o += 2 + be(o + 2, 2)) {
    if (b[o + 1] === 0xe0 && b[o + 11] === 1 && be(o + 12, 2) > 1) dpi = be(o + 12, 2);
    if (b[o + 1] >= 0xc0 && b[o + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[o + 1])) return { w: (be(o + 7, 2) * 72) / dpi, h: (be(o + 5, 2) * 72) / dpi };
  }
  return null;
}

/** A picture in a w × h box: cut to its crop, then to the shape's outline. */
async function pictureHtml(pic: NonNullable<Paint['picture']>, spPr: XmlElement | undefined, w: number, h: number, ctx: Ctx): Promise<string> {
  const blip = child(pic.el, 'blip');
  let inner = '';
  const tile = child(pic.el, 'tile');
  if (tile) {
    const bytes = await ctx.files.bytes(pic.target);
    const size = bytes && pictureSize(bytes);
    if (size) {
      const s = ctx.scale;
      const tw = size.w * (tile.attrs.sx ? share(tile.attrs.sx) : 1) * s;
      const th = size.h * (tile.attrs.sy ? share(tile.attrs.sy) : 1) * s;
      const x = /r$/.test(tile.attrs.algn ?? 'tl') ? w - tw : /^(t|ctr|b)$/.test(tile.attrs.algn ?? 'tl') ? (w - tw) / 2 : 0;
      const y = /^b/.test(tile.attrs.algn ?? 'tl') ? h - th : /^(l|ctr|r)$/.test(tile.attrs.algn ?? 'tl') ? (h - th) / 2 : 0;
      inner = `<div style="position:absolute;left:0;top:0;width:${css(w)};height:${css(h)};background:url('${pic.uri}') ${css(x + (Number(tile.attrs.tx ?? 0) / EMU_PER_PT) * s)} ${css(y + (Number(tile.attrs.ty ?? 0) / EMU_PER_PT) * s)} / ${css(tw)} ${css(th)} repeat"></div>`;
    }
  }
  if (!inner) {
    // a:fillRect moves the picture's edges in from (or, below 0, out past) the shape's.
    const to = path(pic.el, 'stretch', 'fillRect');
    const [l, t] = [w * fraction(to, 'l'), h * fraction(to, 't')];
    const [iw, ih] = [w - l - w * fraction(to, 'r'), h - t - h * fraction(to, 'b')];
    const img = croppedImage(pic.uri, iw, ih, child(pic.el, 'srcRect'));
    inner = l || t || iw !== w || ih !== h ? `<div style="position:absolute;left:${css(l)};top:${css(t)};width:${css(iw)};height:${css(ih)}">${img}</div>` : img;
  }
  const prst = path(spPr, 'prstGeom')?.attrs.prst;
  // clip-path only knows pixels.
  const outline = prst === 'ellipse' ? null : shapePath(spPr, w, h, 96 / 72);
  const clip = prst === 'ellipse' ? 'border-radius:50%;' : outline ? `clip-path:path(evenodd,'${outline}');` : '';
  return `<div style="position:absolute;left:0;top:0;width:${css(w)};height:${css(h)};overflow:hidden;${clip}${blipEffects(blip)}">${inner}</div>`;
}

/* ------------------------------------------------------------------ placeholders and text styles */

type Ph = { type: string; idx: string } | null;

function placeholderOf(shape: XmlElement | undefined): Ph {
  const nv = elements(shape).find((c) => /^nv(Sp|Pic|GraphicFrame|GrpSp|CxnSp)Pr$/.test(local(c.name)));
  const ph = path(nv, 'nvPr', 'ph');
  if (!ph) return null;
  return { type: ph.attrs.type ?? 'obj', idx: ph.attrs.idx ?? '' };
}

/** What a placeholder is on the master: every kind of content follows the body, every title the title. */
const kindOf = (type: string) => (/title/i.test(type) && type !== 'subTitle' ? 'title' : /^(dt|ftr|sldNum|hdr)$/.test(type) ? type : 'body');

function findPlaceholder(part: Part | null, ph: Ph, byKind: boolean): XmlElement | undefined {
  if (!part || !ph) return undefined;
  const shapes = elements(path(cSld(part), 'spTree')).filter((s) => placeholderOf(s));
  const exact = shapes.find((s) => placeholderOf(s)?.type === ph.type);
  if (byKind) return exact ?? shapes.find((s) => kindOf(placeholderOf(s)?.type ?? '') === kindOf(ph.type));
  return (ph.idx ? shapes.find((s) => placeholderOf(s)?.idx === ph.idx) : undefined) ?? exact ?? (kindOf(ph.type) === 'title' ? shapes.find((s) => kindOf(placeholderOf(s)?.type ?? '') === 'title') : undefined);
}

const propsOf = (shape: XmlElement | undefined) => elements(shape).find((c) => /^(spPr|grpSpPr)$/.test(local(c.name)));

function boxOf(x: XmlElement | undefined): Box | null {
  const off = child(x, 'off');
  const ext = child(x, 'ext');
  if (!x || !off || !ext) return null;
  const pt = (v: string | undefined) => Number(v ?? 0) / EMU_PER_PT || 0;
  return { x: pt(off.attrs.x), y: pt(off.attrs.y), w: pt(ext.attrs.cx), h: pt(ext.attrs.cy), rot: Number(x.attrs.rot ?? 0) / 60000 || 0, flipH: yes(x.attrs.flipH), flipV: yes(x.attrs.flipV) };
}

const xfrmOf = (shape: XmlElement | undefined): Box | null => boxOf(child(propsOf(shape), 'xfrm') ?? child(shape, 'xfrm'));

type Bullet = { char?: string; auto?: string; start?: number; picture?: { blip: XmlElement; part: Part } } | 'none';
type LevelStyle = {
  sizePt?: number; bold?: boolean; italic?: boolean; color?: string | null; font?: string; align?: string; bullet?: Bullet; marL?: number; indent?: number; rtl?: boolean;
  /** Spacing in points, or (as text ending in %) in lines. */
  spcBef?: number | string; spcAft?: number | string; lnSpc?: number; lnExact?: number;
  buColor?: string; buFont?: string; buSize?: number | string;
  underline?: boolean; strike?: boolean; caps?: string; spacing?: number; baseline?: number; highlight?: string; tab?: number;
};

type Lst = { el: XmlElement | undefined; part: Part };

function levelStyleOf(lst: Lst, level: number, ctx: Ctx): LevelStyle {
  const all = child(lst.el, 'defPPr');
  const lvl = child(lst.el, `lvl${level + 1}pPr`);
  return merge(all ? pPrStyle(all, lst.part, ctx) : {}, lvl ? pPrStyle(lvl, lst.part, ctx) : {});
}

function pPrStyle(pPr: XmlElement, part: Part, ctx: Ctx): LevelStyle {
  const out: LevelStyle = {};
  if (pPr.attrs.algn) out.align = pPr.attrs.algn;
  if (pPr.attrs.marL) out.marL = Number(pPr.attrs.marL) / EMU_PER_PT;
  if (pPr.attrs.indent) out.indent = Number(pPr.attrs.indent) / EMU_PER_PT;
  if (pPr.attrs.rtl) out.rtl = yes(pPr.attrs.rtl);
  if (pPr.attrs.defTabSz) out.tab = Number(pPr.attrs.defTabSz) / EMU_PER_PT;
  for (const e of elements(pPr)) {
    switch (local(e.name)) {
      case 'buNone': out.bullet = 'none'; break;
      case 'buChar': out.bullet = { char: e.attrs.char ?? '•' }; break;
      case 'buAutoNum': out.bullet = { auto: e.attrs.type ?? 'arabicPeriod', start: Number(e.attrs.startAt ?? 1) }; break;
      case 'buBlip': {
        const blip = child(e, 'blip');
        out.bullet = blip ? { picture: { blip, part } } : { char: '•' };
        break;
      }
      case 'buClr': out.buColor = colorOf(e, ctx) ?? undefined; break;
      case 'buClrTx': out.buColor = ''; break;
      case 'buFont': out.buFont = e.attrs.typeface; break;
      case 'buFontTx': out.buFont = ''; break;
      case 'buSzPct': out.buSize = `${share(e.attrs.val)}%`; break;
      case 'buSzPts': out.buSize = Number(e.attrs.val ?? 0) / 100; break;
      case 'buSzTx': out.buSize = '1%'; break;
      case 'spcBef': out.spcBef = spacing(e); break;
      case 'spcAft': out.spcAft = spacing(e); break;
      case 'lnSpc': {
        const v = spacing(e);
        out.lnSpc = typeof v === 'string' ? parseFloat(v) : undefined;
        out.lnExact = typeof v === 'number' ? v : 0;
        break;
      }
      case 'tabLst': {
        const first = children(e, 'tab')[0];
        if (first) out.tab = Number(first.attrs.pos ?? 0) / EMU_PER_PT - (out.marL ?? 0) || out.tab;
        break;
      }
    }
  }
  const def = child(pPr, 'defRPr');
  return def ? { ...out, ...rPrStyle(def, ctx) } : out;
}

function spacing(e: XmlElement): number | string | undefined {
  const pts = child(e, 'spcPts');
  if (pts) return Number(pts.attrs.val ?? 0) / 100;
  const pct = child(e, 'spcPct');
  return pct ? `${share(pct.attrs.val)}%` : undefined;
}

const themeFont = (name: string, ctx: Ctx) => (/^\+mj/.test(name) ? ctx.fonts.major : /^\+mn/.test(name) ? ctx.fonts.minor : name);

function rPrStyle(rPr: XmlElement, ctx: Ctx): LevelStyle {
  const out: LevelStyle = {};
  const a = rPr.attrs;
  if (a.sz) out.sizePt = Number(a.sz) / 100;
  if (a.b !== undefined) out.bold = yes(a.b);
  if (a.i !== undefined) out.italic = yes(a.i);
  if (a.u !== undefined) out.underline = a.u !== 'none';
  if (a.strike !== undefined) out.strike = a.strike !== 'noStrike';
  if (a.cap !== undefined) out.caps = a.cap;
  if (a.spc !== undefined) out.spacing = Number(a.spc) / 100;
  if (a.baseline !== undefined) out.baseline = share(a.baseline);
  for (const e of elements(rPr)) {
    switch (local(e.name)) {
      case 'solidFill': out.color = colorOf(e, ctx); break;
      // Letters filled with a gradient or pattern print in its first colour.
      case 'gradFill': out.color = stopsOf(e, ctx)[0]?.color; break;
      case 'pattFill': out.color = colorOf(child(e, 'fgClr'), ctx); break;
      case 'highlight': out.highlight = colorOf(e, ctx) ?? undefined; break;
      case 'latin': if (e.attrs.typeface) out.font = themeFont(e.attrs.typeface, ctx); break;
    }
  }
  return out;
}

const merge = (...styles: LevelStyle[]): LevelStyle => {
  const out: LevelStyle = {};
  for (const s of styles) for (const [k, v] of Object.entries(s)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  return out;
};

/* ------------------------------------------------------------------ text → HTML */

const css = (n: number) => `${(Math.round(n * 100) / 100 || 0).toString()}pt`;

function autoNumber(type: string, n: number) {
  const [, kind, tail] = /^(arabic|alphaLc|alphaUc|romanLc|romanUc|circleNum)?(.*)$/.exec(type) ?? [];
  const letters = (first: number) => String.fromCharCode(first + ((n - 1) % 26)).repeat(Math.floor((n - 1) / 26) + 1);
  if (kind === 'circleNum' && n <= 20) return String.fromCharCode(0x2460 + n - 1);
  const v = kind === 'alphaLc' ? letters(97) : kind === 'alphaUc' ? letters(65) : kind === 'romanLc' ? roman(n).toLowerCase() : kind === 'romanUc' ? roman(n) : String(n);
  if (/ParenBoth/.test(tail)) return `(${v})`;
  if (/ParenR/.test(tail)) return `${v})`;
  return /Plain/.test(tail) ? v : `${v}.`;
}

function roman(n: number) {
  const map: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  let left = n;
  for (const [v, s] of map) {
    while (left >= v) {
      out += s;
      left -= v;
    }
  }
  return out;
}

/** Wingdings and Symbol characters as the Unicode signs every system has. */
const SIGNS: Record<string, string> = {
  '§': '▪', 'Ø': '➢', 'ü': '✓', 'û': '✗', 'v': '❖', 'q': '❑', 'n': '■', 'o': '□', 'l': '●', 'u': '◆', 'à': '➔', 'è': '➔', 'ð': '⇨', 'Ü': '➲', 'w': '◆', '¨': '◻', 'þ': '☑', 'ý': '☒', 'F': '☞', 'J': '☺', 'L': '☹',
  '(': '☎', '*': '✉', 'm': '❍', 'r': '❒', 'p': '❐', 's': '⬧', 't': '⧫', '«': '★', '¡': '○', '¤': '◉', 'á': '↑', 'â': '↓', 'ß': '←', '6': '⌛', '!': '✎', '?': '✍', 'A': '✌', 'C': '👍', '·': '•', 'Ÿ': '•',
};
const isSignFont = (font: string | undefined) => /^(wingdings( [23])?|webdings|symbol)$/i.test(font ?? '');
const signs = (text: string, font: string) =>
  Array.from(text)
    .map((c) => {
      const code = c.charCodeAt(0);
      const plain = code >= 0xf000 && code <= 0xf0ff ? String.fromCharCode(code - 0xf000) : c;
      if (/^symbol$/i.test(font)) return plain === '·' ? '•' : plain;
      return SIGNS[plain] ?? (plain === ' ' ? ' ' : '•');
    })
    .join('');

/** Calibri's widths from a font phones have, so lines break where PowerPoint breaks them. */
const STAND_IN = 'SlideSans';
const FONT_FALLBACK = `Calibri,Carlito,${STAND_IN},'Segoe UI','Noto Sans','Noto Sans Devanagari',Arial,sans-serif`;
const SERIF_FALLBACK = `'Times New Roman',Tinos,'Noto Serif','Noto Serif Devanagari',serif`;
const WIDE_FALLBACK = `Arial,Arimo,Roboto,'Noto Sans','Noto Sans Devanagari',sans-serif`;

function fontStack(font: string | undefined) {
  if (!font || /^calibri$/i.test(font)) return '';
  const name = `'${font.replace(/['"<>;]/g, '')}'`;
  const rest = /times|georgia|garamond|cambria|book|palatino|serif|baskerville|bodoni|didot|constantia|rockwell/i.test(font) && !/sans/i.test(font)
    ? SERIF_FALLBACK
    : /courier|consol|mono|lucida console/i.test(font) ? `'Courier New',monospace` : /calibri|candara|corbel|carlito|gill sans/i.test(font) ? FONT_FALLBACK : WIDE_FALLBACK;
  // "Calibri Light" is a weight of Calibri to a browser, not a family.
  const thin = / light$/i.test(font);
  return `font-family:${name},${thin ? `'${font.slice(0, -6).replace(/['"<>;]/g, '')}',` : ''}${rest};${thin ? 'font-weight:300;' : ''}`;
}

/** PowerPoint's single line spacing, in font sizes, whatever the font. */
const LINE = 1.2;

type TextLook = {
  /** Text styles from the most general to the shape's own. */
  lists: Lst[];
  /** bodyPr of the master's and layout's placeholder and the shape itself, in that order. */
  bodies: (XmlElement | undefined)[];
  color?: string | null;
  bold?: boolean;
  font?: string;
};

/** A text body laid out in `rect` (scaled points, from the shape's corner). */
async function textHtml(txBody: XmlElement, look: TextLook, part: Part, ctx: Ctx, rect: TextRect | null): Promise<string> {
  const s = ctx.scale;
  const prop = (k: string) => look.bodies.reduce<string | undefined>((v, b) => b?.attrs[k] ?? v, undefined);
  const fit = child(look.bodies[look.bodies.length - 1], 'normAutofit');
  const fontScale = fit?.attrs.fontScale ? share(fit.attrs.fontScale) : 1;
  // Shrunk text is set in whole points; the space between paragraphs is not shrunk.
  const sized = (pt: number | undefined) => Math.max(1, fontScale === 1 ? (pt ?? 18) : Math.round((pt ?? 18) * fontScale)) * s;
  const lnReduce = share(fit?.attrs.lnSpcReduction);
  const counters: ({ n: number; type: string } | undefined)[] = [];
  const parts: string[] = [];
  const paragraphs = children(txBody, 'p');
  const noWrap = prop('wrap') === 'none';
  let boxAlign = 'l';
  for (const [index, p] of paragraphs.entries()) {
    const pPr = child(p, 'pPr');
    const level = Math.min(8, Number(pPr?.attrs.lvl ?? 0) || 0);
    const defaults = look.lists.map((l) => levelStyleOf(l, level, ctx));
    // A shape's own style (white text on a filled shape) goes over the deck's defaults, under the text's own settings.
    const own: LevelStyle = { color: look.color ?? undefined, bold: look.bold, font: look.font };
    const style = merge(...defaults.slice(0, 2), own, ...defaults.slice(2), pPr ? pPrStyle(pPr, part, ctx) : {});
    const runs: { text: string; css: string; size: number; style: LevelStyle }[] = [];
    for (const node of elements(p)) {
      const name = local(node.name);
      if (name !== 'br' && name !== 'r' && name !== 'fld') continue;
      const rPr = child(node, 'rPr');
      const r = merge(style, rPr ? rPrStyle(rPr, ctx) : {});
      const raw = name === 'br' ? '\n' : name === 'fld' && node.attrs.type === 'slidenum' ? String(ctx.slideNumber) : textOf(child(node, 't')).replace(/[\v\r]/g, '\n');
      if (!raw) continue;
      if (child(rPr, 'hlinkClick') && !child(rPr, 'solidFill')) {
        r.color = colorOf({ name: 'c', attrs: {}, children: [{ name: 'schemeClr', attrs: { val: 'hlink' }, children: [] }] }, ctx) ?? r.color;
        r.underline = true;
      }
      const size = sized(r.sizePt);
      const k = r.baseline ? 2 / 3 : 1;
      const symbol = r.font && isSignFont(r.font);
      const deco = [r.underline ? 'underline' : '', r.strike ? 'line-through' : ''].filter(Boolean).join(' ');
      runs.push({
        text: symbol ? signs(raw, r.font ?? '') : raw,
        size,
        style: r,
        css:
          `font-size:${css(size * k)};${symbol ? '' : fontStack(r.font)}${r.bold ? 'font-weight:700;' : ''}${r.italic ? 'font-style:italic;' : ''}${r.color ? `color:${r.color};` : ''}` +
          `${deco ? `text-decoration:${deco};` : ''}${r.caps === 'all' ? 'text-transform:uppercase;' : r.caps === 'small' ? 'font-variant:small-caps;' : ''}${r.spacing ? `letter-spacing:${css(r.spacing * s)};` : ''}` +
          `${r.highlight ? `background:${r.highlight};` : ''}${r.baseline ? `position:relative;top:${css(-r.baseline * size)};line-height:0;` : ''}`,
      });
    }
    const end = child(p, 'endParaRPr');
    const blank = !runs.some((r) => r.text !== '\n');
    const endStyle = merge(style, end ? rPrStyle(end, ctx) : {});
    // A line break at the very end opens one more line, which HTML would swallow.
    if (blank || runs[runs.length - 1].text.endsWith('\n')) {
      const size = sized(endStyle.sizePt);
      runs.push({ text: '\u200b', size, style: endStyle, css: `font-size:${css(size)};${fontStack(endStyle.font)}` });
    }
    const first = runs.find((r) => r.text !== '\n') ?? runs[0];
    const largest = Math.max(...runs.map((r) => r.size));

    // An empty paragraph shows no bullet and does not restart the numbers.
    let mark = '';
    const bullet = style.bullet && style.bullet !== 'none' ? style.bullet : null;
    const indent = (style.indent ?? 0) * s;
    if (!blank) {
      counters.length = Math.min(counters.length, level + 1);
      if (!bullet?.auto) counters[level] = undefined;
      if (bullet) {
        const buSize = typeof style.buSize === 'string' ? first.size * parseFloat(style.buSize) : style.buSize ? style.buSize * fontScale * s : first.size;
        let inner = '';
        const buFont = style.buFont ? themeFont(style.buFont, ctx) : first.style.font;
        if (bullet.auto) {
          const last = counters[level];
          const n = last && last.type === bullet.auto ? last.n + 1 : (bullet.start ?? 1);
          counters[level] = { n, type: bullet.auto };
          inner = escapeHtml(autoNumber(bullet.auto, n));
        } else if (bullet.picture) {
          const pic = await imageFor(bullet.picture.blip, bullet.picture.part, ctx);
          inner = pic ? `<img src="${pic.uri}" alt="" style="height:${css(buSize * 0.8)};width:auto;max-width:none;vertical-align:baseline">` : '•';
        } else inner = escapeHtml(isSignFont(buFont) ? signs(bullet.char ?? '•', buFont ?? '') : (bullet.char ?? '•'));
        const color = style.buColor || first.style.color;
        mark = `<span class="bu" style="font-size:${css(buSize)};${indent < 0 ? `min-width:${css(-indent)};` : ''}${color ? `color:${color};` : ''}${bullet.auto ? fontStack(first.style.font) : isSignFont(buFont) ? '' : fontStack(buFont)}${bullet.auto && first.style.bold ? 'font-weight:700;' : ''}">${inner}</span>`;
      }
    }

    const align = style.align ?? 'l';
    if (index === 0) boxAlign = align;
    const pct = style.lnExact ? 0 : Math.max(0.1, (style.lnSpc ?? 1) - lnReduce);
    const gap = (v: number | string | undefined) => (typeof v === 'string' ? parseFloat(v) * largest * LINE : (v ?? 0) * s);
    // PowerPoint leaves out the space above the first line of a box and below the last one.
    const before = index ? gap(style.spcBef) : 0;
    const after = index < paragraphs.length - 1 ? gap(style.spcAft) : 0;
    const height = style.lnExact ? css(style.lnExact * s) : (LINE * pct).toFixed(3);
    // Tight or loose lines change the space above the letters in PowerPoint, but above and below in a browser.
    const lead = style.lnExact ? style.lnExact * s : LINE * pct * largest;
    const shift = style.lnExact || Math.abs(pct - 1) > 0.001 ? lead / 4 - largest * 0.337 : 0;
    const textAlign = { ctr: 'center', r: 'right', just: 'justify', justLow: 'justify', dist: 'justify', l: 'left' }[align] ?? 'left';
    const side = style.rtl ? 'right' : 'left';
    const inner = runs.map((r) => `<span style="${r.css}${r.style.baseline ? '' : `line-height:${height};`}">${escapeHtml(r.text)}</span>`).join('');
    // The paragraph itself takes the smallest size in it, so it never makes a line taller than its text.
    const base = Math.min(...runs.map((r) => r.size));
    parts.push(
      `<p style="${fontStack(isSignFont(first.style.font) ? undefined : first.style.font)}font-size:${css(base)};${shift ? `position:relative;top:${css(shift)};` : ''}line-height:${height};padding:${css(before)} 0 ${css(after)};padding-${side}:${css(Math.max(0, (style.marL ?? 0) * s))};text-indent:${css(indent)};text-align:${textAlign};${style.rtl ? 'direction:rtl;' : ''}${inner.includes('\t') ? `tab-size:${css(Math.max(1, style.tab ?? 72) * s)};` : ''}">${mark}${inner}</p>`
    );
  }
  if (!rect) return parts.join('');

  const ins = (k: string, d: number) => (prop(k) !== undefined ? Number(prop(k)) / EMU_PER_PT : d) * s;
  const [t, r, b, l] = [ins('tIns', 3.6), ins('rIns', 7.2), ins('bIns', 3.6), ins('lIns', 7.2)];
  const vert = prop('vert');
  const turned = vert === 'vert' || vert === 'eaVert' || vert === 'mongolianVert' ? 90 : vert === 'vert270' ? 270 : 0;
  const [w, h] = [rect.r - rect.l, rect.b - rect.t];
  // Sideways text is laid out in a box lying down, then turned into place.
  const [bw, bh] = turned ? [h, w] : [w, h];
  const pad = turned === 90 ? [r, b, l, t] : turned === 270 ? [l, t, r, b] : [t, r, b, l];
  const rot = turned + (Number(prop('rot') ?? 0) / 60000 || 0);
  const anchor = prop('anchor') ?? 't';
  const cols = Math.max(1, Number(prop('numCol') ?? 1) || 1);
  const middle = yes(prop('anchorCtr'));
  // Text that does not wrap hangs from its margin, its middle or its right edge; the box does not limit it.
  const loose = noWrap || middle;
  const place = middle ? 'center' : boxAlign === 'ctr' ? 'center' : boxAlign === 'r' ? 'flex-end' : 'flex-start';
  const flow = loose ? `align-self:${place};${noWrap ? 'white-space:pre;' : 'max-width:100%;'}` : 'width:100%;';
  const columns = cols > 1 ? `column-count:${cols};column-gap:${css((Number(prop('spcCol') ?? 0) / EMU_PER_PT) * s)};column-fill:auto;height:100%;` : '';
  return `<div class="tx" style="left:${css(rect.l + (w - bw) / 2)};top:${css(rect.t + (h - bh) / 2)};width:${css(bw)};height:${css(bh)};padding:${pad.map(css).join(' ')};justify-content:${/^(ctr|just|dist)$/.test(anchor) ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start'};${rot % 360 ? `transform:rotate(${rot}deg);` : ''}"><div class="ti" style="${flow}${columns}">${parts.join('')}</div></div>`;
}

const hasText = (txBody: XmlElement | undefined) => !!txBody && (descendants(txBody, 't').some((t) => textOf(t).trim()) || descendants(txBody, 'fld').length > 0);

/* ------------------------------------------------------------------ shapes → HTML */

type Mapper = (b: Box) => Box;

/**
 * Where a group puts its children: moved and stretched from the group's inner space to its box, then mirrored
 * and turned with it. Done with numbers, not nested boxes, so text inside a mirrored group stays readable and
 * keeps its size, as in PowerPoint.
 */
function groupMapper(x: XmlElement | undefined, map: Mapper): Mapper {
  // The group itself is one box to its own parent; its children then only follow the group.
  const own = boxOf(x);
  const g = own && map(own);
  const from = child(x, 'chOff');
  const size = child(x, 'chExt');
  if (!g || !from || !size) return map;
  const [cx, cy] = [Number(from.attrs.x ?? 0) / EMU_PER_PT, Number(from.attrs.y ?? 0) / EMU_PER_PT];
  const kx = Number(size.attrs.cx) ? (g.w * EMU_PER_PT) / Number(size.attrs.cx) : 1;
  const ky = Number(size.attrs.cy) ? (g.h * EMU_PER_PT) / Number(size.attrs.cy) : 1;
  const [mx, my] = [g.x + g.w / 2, g.y + g.h / 2];
  const a = (g.rot * Math.PI) / 180;
  return (b) => {
    // A child lying on its side is stretched along the page's directions, not its own.
    const side = Math.abs(((b.rot % 180) + 180) % 180 - 90) < 45;
    const w = b.w * (side ? ky : kx);
    const h = b.h * (side ? kx : ky);
    let dx = g.x + (b.x + b.w / 2 - cx) * kx - mx;
    let dy = g.y + (b.y + b.h / 2 - cy) * ky - my;
    if (g.flipH) dx = -dx;
    if (g.flipV) dy = -dy;
    const x2 = mx + dx * Math.cos(a) - dy * Math.sin(a);
    const y2 = my + dx * Math.sin(a) + dy * Math.cos(a);
    const rot = (g.flipH !== g.flipV ? -b.rot : b.rot) + g.rot;
    return { x: x2 - w / 2, y: y2 - h / 2, w, h, rot, flipH: b.flipH !== g.flipH, flipV: b.flipV !== g.flipV };
  };
}

const DRAWN = /^(sp|pic|graphicFrame|cxnSp|grpSp)$/;

/** Shapes of a tree in drawing order. Newer kinds of object come with a plain picture for older programs: use that. */
function shapesIn(tree: XmlElement | undefined): XmlElement[] {
  return elements(tree).flatMap((e) => {
    if (local(e.name) !== 'AlternateContent') return DRAWN.test(local(e.name)) ? [e] : [];
    const plain = shapesIn(child(e, 'Fallback'));
    return plain.length ? plain : shapesIn(child(e, 'Choice'));
  });
}

type Place = { part: Part; ctx: Ctx; map: Mapper; fromMaster: boolean; group?: XmlElement };

/** The positioned box of a shape, turned about its centre. */
function frame(b: Box, inner: string, s: number, cls = 'sp') {
  const rot = ((b.rot % 360) + 360) % 360;
  return `<div class="${cls}" style="left:${css(b.x * s)};top:${css(b.y * s)};width:${css(b.w * s)};height:${css(b.h * s)};${rot ? `transform:rotate(${Math.round(rot * 100) / 100}deg);` : ''}">${inner}</div>`;
}

/** The drawn part of a shape, mirrored; its text is not. */
const mirrored = (b: Box, inner: string) =>
  inner && (b.flipH || b.flipV) ? `<div style="position:absolute;left:0;top:0;width:100%;height:100%;transform:scale(${b.flipH ? -1 : 1},${b.flipV ? -1 : 1})">${inner}</div>` : inner;

async function shapeHtml(shape: XmlElement, at: Place): Promise<string> {
  const { part, ctx, map, fromMaster } = at;
  const name = local(shape.name);
  const nv = elements(shape).find((c) => /^nv\w+Pr$/.test(local(c.name)));
  if (yes(child(nv, 'cNvPr')?.attrs.hidden)) return '';
  if (name === 'grpSp') {
    const props = child(shape, 'grpSpPr');
    const inner = groupMapper(child(props, 'xfrm'), map);
    const fills = elements(props).some((c) => /Fill$/.test(local(c.name)) && local(c.name) !== 'grpFill');
    const out: string[] = [];
    for (const c of shapesIn(shape)) out.push(await shapeHtml(c, { ...at, map: inner, group: fills ? props : at.group }));
    return out.join('');
  }
  const ph = placeholderOf(shape);
  // Placeholders on layouts and masters are empty prompts ("Click to add title"); skip them.
  if (fromMaster && ph) return '';
  const layoutPh = findPlaceholder(ctx.layout, ph, false);
  const masterPh = findPlaceholder(ctx.master, layoutPh ? placeholderOf(layoutPh) : ph, true);
  const raw = xfrmOf(shape) ?? xfrmOf(layoutPh) ?? xfrmOf(masterPh);
  if (!raw) return '';
  const b = map(raw);
  const s = ctx.scale;
  const [w, h] = [b.w * s, b.h * s];
  const own = child(shape, 'spPr');

  if (name === 'graphicFrame') return frameHtml(shape, b, at);

  // Outline, fill and line come from the shape, else from its placeholder on the layout or master.
  const chain = [own, child(layoutPh, 'spPr'), child(masterPh, 'spPr')].filter((e): e is XmlElement => !!e);
  const spPr = chain.find((e) => child(e, 'prstGeom') || child(e, 'custGeom')) ?? own;
  const style = child(shape, 'style');
  const stroke = strokeOf(chain.map((e) => child(e, 'ln')), style, ctx);

  if (name === 'pic') {
    const fill = child(shape, 'blipFill');
    const pic = await imageFor(child(fill, 'blip'), part, ctx);
    if (!pic || !fill) return frame(b, '<span>Picture</span>', s, 'sp ph-box');
    const under = await paintOf(own, part, ctx, w, h);
    const back = under && under !== 'none' ? shapeSvg(spPr, w, h, under.color, null, under.defs) : '';
    return frame(b, mirrored(b, back + (await pictureHtml({ el: fill, ...pic }, spPr, w, h, ctx)) + shapeSvg(spPr, w, h, null, stroke)), s);
  }

  let paint: Paint | 'none' | null = null;
  for (const e of chain) paint ??= await paintOf(e, part, ctx, w, h, at.group);
  paint ??= await styleFill(child(style, 'fillRef'), ctx, w, h);
  if (paint === 'none') paint = null;
  const picture = paint?.picture ? await pictureHtml(paint.picture, spPr, w, h, ctx) : '';
  const drawn = mirrored(b, picture + shapeSvg(spPr, w, h, picture ? null : (paint?.color ?? null), stroke, paint?.defs));

  const txBody = child(shape, 'txBody');
  let text = '';
  if (txBody && hasText(txBody)) {
    const isTitle = !!ph && kindOf(ph.type) === 'title';
    const masterStyles = path(ctx.master.xml, 'sldMaster', 'txStyles');
    const base = !ph ? undefined : child(masterStyles, isTitle ? 'titleStyle' : kindOf(ph.type) === 'body' ? 'bodyStyle' : 'otherStyle');
    const list = (el: XmlElement | undefined, p: Part): Lst => ({ el: child(child(el, 'txBody'), 'lstStyle'), part: p });
    const fontRef = child(style, 'fontRef');
    const look: TextLook = {
      // The first two are the deck's defaults (see TextLook); then the placeholders', then the shape's own.
      lists: [{ el: ctx.defaults, part: ctx.master }, { el: base, part: ctx.master }, list(masterPh, ctx.master), list(layoutPh, ctx.layout ?? ctx.master), list(shape, part)],
      bodies: [masterPh, layoutPh, shape].map((e) => child(child(e, 'txBody'), 'bodyPr')),
      color: colorOf(fontRef, ctx),
      font: fontRef && fontRef.attrs.idx !== 'none' ? (fontRef.attrs.idx === 'major' ? ctx.fonts.major : ctx.fonts.minor) : undefined,
    };
    const apart = boxOf(child(shape, 'txXfrm'));
    if (apart) {
      // SmartArt keeps its text in a box of its own, beside the shape's.
      const tb = map(apart);
      return (drawn ? frame(b, drawn, s) : '') + frame(tb, await textHtml(txBody, look, part, ctx, { l: 0, t: 0, r: tb.w * s, b: tb.h * s }), s);
    }
    const r = shapeTextRect(spPr, w, h);
    const rect = { l: b.flipH ? w - r.r : r.l, r: b.flipH ? w - r.l : r.r, t: b.flipV ? h - r.b : r.t, b: b.flipV ? h - r.t : r.b };
    text = await textHtml(txBody, look, part, ctx, rect);
    // Office turns the text of an upside-down shape with it.
    if (b.flipV) text = `<div style="position:absolute;left:0;top:0;width:100%;height:100%;transform:rotate(180deg)">${await textHtml(txBody, look, part, ctx, { l: w - rect.r, r: w - rect.l, t: h - rect.b, b: h - rect.t })}</div>`;
  }
  return drawn || text ? frame(b, drawn + text, s) : '';
}

/** Tables, SmartArt, charts and embedded objects. */
async function frameHtml(shape: XmlElement, b: Box, at: Place): Promise<string> {
  const { part, ctx, map } = at;
  const data = path(shape, 'graphic', 'graphicData');
  const tbl = child(data, 'tbl');
  if (tbl) return frame(b, await tableHtml(tbl, part, ctx), ctx.scale);
  const uri = data?.attrs.uri ?? '';
  if (/diagram/i.test(uri)) {
    const drawing = await diagramDrawing(child(data, 'relIds'), part, ctx);
    const tree = path(drawing?.xml, 'drawing', 'spTree');
    if (drawing && tree) {
      const inner: Mapper = (c) => map({ ...c, x: c.x + b.x, y: c.y + b.y });
      const out: string[] = [];
      for (const c of shapesIn(tree)) out.push(await shapeHtml(c, { part: drawing, ctx, map: inner, fromMaster: false }));
      if (out.length) return out.join('');
    }
  }
  if (/\/chart$/i.test(uri)) {
    const svg = await chartHtml(attr(child(data, 'chart'), 'r:id'), b, part, ctx);
    if (svg) return frame(b, svg, ctx.scale);
  }
  // An embedded sheet or document carries a picture of itself.
  const pic = descendants(data, 'pic')[0];
  if (pic) {
    const fill = child(pic, 'blipFill');
    const image = await imageFor(child(fill, 'blip'), part, ctx);
    if (fill && image) return frame(b, await pictureHtml({ el: fill, ...image }, undefined, b.w * ctx.scale, b.h * ctx.scale, ctx), ctx.scale);
  }
  const label = /chart/i.test(uri) ? 'Chart' : /diagram/i.test(uri) ? 'SmartArt' : 'Object';
  ctx.notes.add('Some charts and objects show as a labelled box. In PowerPoint, copy them and paste as a picture to print them.');
  return frame(b, `<span>${label}</span>`, ctx.scale, 'sp ph-box');
}

/** An everyday chart redrawn from the numbers saved with it, by the same code as Excel charts. */
async function chartHtml(rid: string | undefined, b: Box, part: Part, ctx: Ctx): Promise<string | null> {
  const target = rid ? part.rels[rid]?.target : undefined;
  const xml = target ? await ctx.files.text(target) : null;
  if (!xml) return null;
  // Loaded here because the chart code itself uses this file's colours.
  const { chartSvg } = await import('./xlsx-chart');
  const label = (v: number, code: string) => (/%/.test(code) ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 100) / 100));
  const draw = chartSvg(parseXml(xml), ctx.theme, () => null, label);
  if (!draw) return null;
  ctx.notes.add('Charts are redrawn in a simple form from their numbers. For the exact look, copy the chart in PowerPoint and paste it as a picture.');
  return draw(b.w * ctx.scale, b.h * ctx.scale, 1.33 * ctx.scale);
}

/** The finished drawing PowerPoint 2010 and later save beside SmartArt. */
async function diagramDrawing(ids: XmlElement | undefined, part: Part, ctx: Ctx): Promise<Part | null> {
  const dataPath = part.rels[attr(ids, 'r:dm') ?? '']?.target;
  const model = dataPath ? await ctx.files.text(dataPath) : null;
  const rid = model ? attr(descendants(parseXml(model), 'dataModelExt')[0], 'relId') : undefined;
  const drawings = Object.values(part.rels).filter((r) => r.type === 'diagramDrawing');
  const target = (rid ? part.rels[rid]?.target : undefined) ?? (drawings.length === 1 ? drawings[0].target : undefined);
  return target ? readPart(ctx.files, target) : null;
}

/* ------------------------------------------------------------------ tables */

const MEDIUM_2 = ['073A0DAA-6AF3-43AB-8588-CEC1D06C72B9', '5C22544A-7EE6-4342-B048-85BDC9FD1C3A', '21E4AEA4-8DFA-4A89-87EB-49C32662AFE0', 'F5AB1C69-6EDB-4FF4-983F-18BD219EF322', '00A15C55-8517-42AA-B614-E9B94910E393', '7DF18680-E054-41AD-8BC1-D1AEF772440D', '93296810-A885-4BE3-A3E7-6D5BEEA58F35'];

/** Built-in table styles that files name without describing: Medium Style 2 (what PowerPoint starts with) and the plain grid. */
function builtInTableStyle(id: string): XmlElement | undefined {
  const line = (side: string, color: string, w = 12700) => `<${side}><ln w="${w}"><solidFill><schemeClr val="${color}"/></solidFill></ln></${side}>`;
  const all = (color: string) => ['left', 'right', 'top', 'bottom', 'insideH', 'insideV'].map((v) => line(v, color)).join('');
  if (/5940675A-B579-460E-94D1-54222C63F5DA/i.test(id)) return child(parseXml(`<s><wholeTbl><tcTxStyle><schemeClr val="tx1"/></tcTxStyle><tcStyle><tcBdr>${all('tx1')}</tcBdr></tcStyle></wholeTbl></s>`), 's');
  const accent = MEDIUM_2.findIndex((g) => id.toUpperCase().includes(g));
  if (accent < 0) return undefined;
  const c = accent ? `accent${accent}` : 'dk1';
  const fill = (tint = '') => `<fill><solidFill><schemeClr val="${c}">${tint}</schemeClr></solidFill></fill>`;
  const strong = (extra = '') => `<tcTxStyle b="on"><schemeClr val="lt1"/></tcTxStyle><tcStyle><tcBdr>${extra}</tcBdr>${fill()}</tcStyle>`;
  return child(
    parseXml(
      `<s><wholeTbl><tcTxStyle><schemeClr val="dk1"/></tcTxStyle><tcStyle><tcBdr>${all('lt1')}</tcBdr>${fill('<tint val="20000"/>')}</tcStyle></wholeTbl>` +
        `<band1H><tcStyle>${fill('<tint val="40000"/>')}</tcStyle></band1H><band1V><tcStyle>${fill('<tint val="40000"/>')}</tcStyle></band1V>` +
        `<lastCol>${strong()}</lastCol><firstCol>${strong()}</firstCol><lastRow>${strong(line('top', 'lt1', 38100))}</lastRow><firstRow>${strong(line('bottom', 'lt1', 38100))}</firstRow></s>`
    ),
    's'
  );
}

async function tableHtml(tbl: XmlElement, part: Part, ctx: Ctx) {
  const s = ctx.scale;
  const tblPr = child(tbl, 'tblPr');
  const id = textOf(child(tblPr, 'tableStyleId')).trim();
  const look = ctx.tableStyles.get(id) ?? builtInTableStyle(id);
  const flag = (k: string) => yes(tblPr?.attrs[k]);
  const cols = children(child(tbl, 'tblGrid'), 'gridCol').map((c) => Number(c.attrs.w ?? 0) / EMU_PER_PT);
  const trs = children(tbl, 'tr');
  const [nr, nc] = [trs.length, cols.length];
  const background = await cssFill(child(child(look, 'tblBg'), 'fill'), part, ctx);

  /** Parts of the table style a cell belongs to, the strongest last, each with the block of cells it covers. */
  const sections = (r: number, c: number) => {
    const out: { el: XmlElement; top: number; bottom: number; left: number; right: number }[] = [];
    const add = (name: string, top: number, bottom: number, left: number, right: number) => {
      const el = child(look, name);
      if (el) out.push({ el, top, bottom, left, right });
    };
    const r0 = flag('firstRow') ? 1 : 0;
    const c0 = flag('firstCol') ? 1 : 0;
    add('wholeTbl', 0, nr - 1, 0, nc - 1);
    if (flag('bandCol') && c >= c0) add((c - c0) % 2 ? 'band2V' : 'band1V', 0, nr - 1, c, c);
    if (flag('bandRow') && r >= r0) add((r - r0) % 2 ? 'band2H' : 'band1H', r, r, 0, nc - 1);
    if (flag('lastCol') && c === nc - 1) add('lastCol', 0, nr - 1, c, c);
    if (flag('firstCol') && c === 0) add('firstCol', 0, nr - 1, 0, 0);
    if (flag('lastRow') && r === nr - 1) add('lastRow', r, r, 0, nc - 1);
    if (flag('firstRow') && r === 0) add('firstRow', 0, 0, 0, nc - 1);
    return out;
  };
  const borderCss = (ln: XmlElement | undefined): string | null => {
    if (!ln) return null;
    if (child(ln, 'noFill')) return 'none';
    const color = colorOf(child(ln, 'solidFill'), ctx);
    if (!color) return null;
    const dash = child(ln, 'prstDash')?.attrs.val ?? 'solid';
    return `${css(Math.max(0.4, (Number(ln.attrs.w ?? 12700) / EMU_PER_PT) * s))} ${dash === 'solid' ? (ln.attrs.cmpd === 'dbl' ? 'double' : 'solid') : /dot$/i.test(dash) && !/dash/i.test(dash) ? 'dotted' : 'dashed'} ${color}`;
  };

  const rows: string[] = [];
  for (const [r, tr] of trs.entries()) {
    const cells: string[] = [];
    for (const [c, tc] of children(tr, 'tc').entries()) {
      if (yes(tc.attrs.hMerge) || yes(tc.attrs.vMerge)) continue;
      const tcPr = child(tc, 'tcPr');
      const right = c + (Number(tc.attrs.gridSpan ?? 1) || 1) - 1;
      const bottom = r + (Number(tc.attrs.rowSpan ?? 1) || 1) - 1;
      const within = sections(r, c);
      let fill = await cssFill(tcPr, part, ctx);
      let color: string | null = null;
      let bold: boolean | undefined;
      let font: string | undefined;
      const edges: Record<string, string | null> = { left: null, right: null, top: null, bottom: null };
      let styled = '';
      for (const sec of within) {
        const tcStyle = child(sec.el, 'tcStyle');
        const f = child(tcStyle, 'fill');
        if (f) styled = (await cssFill(f, part, ctx)) ?? '';
        else if (child(tcStyle, 'fillRef')) styled = `background-color:${colorOf(child(tcStyle, 'fillRef'), ctx) ?? 'transparent'};`;
        const tx = child(sec.el, 'tcTxStyle');
        color = colorOf(tx, ctx) ?? colorOf(child(tx, 'fontRef'), ctx) ?? color;
        if (tx?.attrs.b === 'on') bold = true;
        else if (tx?.attrs.b === 'off') bold = false;
        const idx = child(tx, 'fontRef')?.attrs.idx;
        if (idx === 'major' || idx === 'minor') font = ctx.fonts[idx];
        const bdr = child(tcStyle, 'tcBdr');
        const read = (k: string) => {
          const e = child(bdr, k);
          const ref = child(e, 'lnRef');
          return borderCss(child(e, 'ln')) ?? (ref && Number(ref.attrs.idx ?? 0) ? `${css(s * 0.75)} solid ${colorOf(ref, ctx) ?? '#000'}` : null);
        };
        edges.left = read(c === sec.left ? 'left' : 'insideV') ?? edges.left;
        edges.right = read(right === sec.right ? 'right' : 'insideV') ?? edges.right;
        edges.top = read(r === sec.top ? 'top' : 'insideH') ?? edges.top;
        edges.bottom = read(bottom === sec.bottom ? 'bottom' : 'insideH') ?? edges.bottom;
      }
      fill ??= styled;
      for (const [side, k] of [['left', 'lnL'], ['right', 'lnR'], ['top', 'lnT'], ['bottom', 'lnB']]) edges[side] = borderCss(child(tcPr, k)) ?? edges[side];
      // A browser adds half of each border to the cell; PowerPoint draws it over the margin.
      const pad = (k: string, d: number, side: string) => css(Math.max(0, (tcPr?.attrs[k] !== undefined ? Number(tcPr.attrs[k]) / EMU_PER_PT : d) * s - (parseFloat(edges[side] ?? '') || 0) / 2));
      const body = child(tc, 'txBody');
      const lists = [{ el: ctx.defaults, part: ctx.master }, { el: undefined, part: ctx.master }, { el: child(body, 'lstStyle'), part }];
      let html = body ? await textHtml(body, { lists, bodies: [], color, bold, font }, part, ctx, null) : '';
      const vert = tcPr?.attrs.vert;
      if (vert === 'vert270' || vert === 'vert') html = `<div style="writing-mode:vertical-rl;${vert === 'vert270' ? 'transform:rotate(180deg);' : ''}margin:0 auto">${html}</div>`;
      const anchor = tcPr?.attrs.anchor;
      const span = `${right > c ? ` colspan="${right - c + 1}"` : ''}${bottom > r ? ` rowspan="${bottom - r + 1}"` : ''}`;
      const borders = Object.entries(edges).map(([side, v]) => (v && v !== 'none' ? `border-${side}:${v};` : '')).join('');
      cells.push(`<td${span} style="padding:${pad('marT', 3.6, 'top')} ${pad('marR', 7.2, 'right')} ${pad('marB', 3.6, 'bottom')} ${pad('marL', 7.2, 'left')};vertical-align:${anchor === 'ctr' ? 'middle' : anchor === 'b' ? 'bottom' : 'top'};${fill}${borders}">${html}</td>`);
    }
    rows.push(`<tr style="height:${css((Number(tr.attrs.h ?? 0) / EMU_PER_PT) * s)}">${cells.join('')}</tr>`);
  }
  const colgroup = `<colgroup>${cols.map((w) => `<col style="width:${css(w * s)}">`).join('')}</colgroup>`;
  return `<table class="tbl" style="width:${css(cols.reduce((a, b) => a + b, 0) * s)};${background ?? ''}">${colgroup}${rows.join('')}</table>`;
}

/** Fill of a table cell as CSS, '' for none, null when it says nothing. */
async function cssFill(holder: XmlElement | undefined, part: Part, ctx: Ctx): Promise<string | null> {
  const grad = child(holder, 'gradFill');
  if (grad) {
    const stops = stopsOf(grad, ctx);
    const angle = Number(child(grad, 'lin')?.attrs.ang ?? 5400000) / 60000 + 90;
    return stops.length > 1 ? `background:linear-gradient(${angle}deg,${blend(stops).map((v) => `${v.color} ${v.pos * 100}%`).join(',')});` : stops.length ? `background-color:${stops[0].color};` : null;
  }
  const patt = child(holder, 'pattFill');
  if (patt) return `background-color:${colorOf(child(patt, 'bgClr'), ctx) ?? '#fff'};`;
  const paint = await paintOf(holder, part, ctx, 0, 0);
  if (!paint) return null;
  if (paint === 'none') return '';
  return paint.picture ? `background:url('${paint.picture.uri}') center / 100% 100% no-repeat;` : `background-color:${paint.color};`;
}

/* ------------------------------------------------------------------ the deck */

/** The first background set by the slide, its layout or its master, drawn as a full-size layer. */
async function backgroundHtml(parts: (Part | null)[], ctx: Ctx, w: number, h: number): Promise<string> {
  for (const part of parts) {
    const bg = path(cSld(part), 'bg');
    if (!bg || !part) continue;
    const own = await paintOf(child(bg, 'bgPr'), part, ctx, w, h);
    const paint = own && own !== 'none' ? own : await styleFill(child(bg, 'bgRef'), ctx, w, h);
    if (!paint) continue;
    return paint.picture ? pictureHtml(paint.picture, undefined, w, h, ctx) : shapeSvg(undefined, w, h, paint.color, null, paint.defs);
  }
  return '';
}

async function readTheme(files: ZipFiles, themePath: string): Promise<Theme> {
  const theme: Theme = { colors: {}, fonts: { major: 'Calibri Light', minor: 'Calibri' }, fills: [], lines: [], bgFills: [], part: null };
  const part = themePath ? await readPart(files, themePath) : null;
  if (!part) return theme;
  theme.part = part;
  for (const c of elements(descendants(part.xml, 'clrScheme')[0])) {
    const v = elements(c)[0];
    if (v) theme.colors[local(c.name)] = v.attrs.val && local(v.name) === 'srgbClr' ? v.attrs.val : (v.attrs.lastClr ?? v.attrs.val ?? '000000');
  }
  const major = path(descendants(part.xml, 'majorFont')[0], 'latin')?.attrs.typeface;
  const minor = path(descendants(part.xml, 'minorFont')[0], 'latin')?.attrs.typeface;
  if (major) theme.fonts.major = major;
  if (minor) theme.fonts.minor = minor;
  const format = descendants(part.xml, 'fmtScheme')[0];
  theme.fills = elements(child(format, 'fillStyleLst'));
  theme.lines = elements(child(format, 'lnStyleLst'));
  theme.bgFills = elements(child(format, 'bgFillStyleLst'));
  return theme;
}

export async function pptxToHtml(bytes: Uint8Array): Promise<PptxResult> {
  const files = await openZip(bytes, 'This PowerPoint file', '.ppt');
  const pres = await readPart(files, 'ppt/presentation.xml');
  if (!pres) throw new Error('This is not a PowerPoint (.pptx) file. Old .ppt files must be saved as .pptx first.');
  const root = path(pres.xml, 'presentation');
  const size = child(root, 'sldSz');
  const slideW = Number(size?.attrs.cx ?? 12192000) / EMU_PER_PT;
  const slideH = Number(size?.attrs.cy ?? 6858000) / EMU_PER_PT;
  // Portrait decks (posters, certificates) go on portrait pages.
  const landscape = slideW >= slideH;
  const page = landscape ? PAGE : { width: PAGE.height, height: PAGE.width };
  const scale = Math.min(page.width / slideW, page.height / slideH);
  const offX = (page.width - slideW * scale) / 2;
  const offY = (page.height - slideH * scale) / 2;
  const ids = children(child(root, 'sldIdLst'), 'sldId');
  const slidePaths = ids.map((id) => pres.rels[attr(id, 'r:id') ?? attr(id, 'id') ?? '']?.target).filter((p): p is string => !!p);
  const core = await files.text('docProps/core.xml');
  const title = core ? textOf(descendants(parseXml(core), 'title')[0]).trim() : '';
  const tableStyles = new Map<string, XmlElement>();
  const stylesXml = await files.text(relOfType(pres.rels, 'tableStyles') ?? 'ppt/tableStyles.xml');
  if (stylesXml) for (const t of descendants(parseXml(stylesXml), 'tblStyle')) if (t.attrs.styleId) tableStyles.set(t.attrs.styleId, t);

  const notes = new Set<string>();
  const images = new Map<string, string | null>();
  const themes = new Map<string, Theme>();
  // Layouts and masters are shared by many slides: read each once.
  const shared = new Map<string, Part | null>();
  const readShared = async (p: string | undefined) => {
    if (!p) return null;
    if (!shared.has(p)) shared.set(p, await readPart(files, p));
    return shared.get(p) ?? null;
  };
  const sections: string[] = [];
  const firstNumber = Number(root?.attrs.firstSlideNum ?? 1) || 1;
  nextId = 0;

  for (const [index, slidePath] of slidePaths.entries()) {
    const slide = await readPart(files, slidePath);
    if (!slide) continue;
    if (no(path(slide.xml, 'sld')?.attrs.show)) continue;
    const layout = await readShared(relOfType(slide.rels, 'slideLayout'));
    const master = (await readShared(layout ? relOfType(layout.rels, 'slideMaster') : undefined)) ?? { path: '', xml: parseXml('<p:sldMaster/>'), rels: {} };
    const themePath = relOfType(master.rels, 'theme') ?? '';
    const theme = themes.get(themePath) ?? (await readTheme(files, themePath));
    themes.set(themePath, theme);
    const clrMap: Record<string, string> = { ...(path(master.xml, 'sldMaster', 'clrMap')?.attrs ?? {}) };
    const override = descendants(slide.xml, 'overrideClrMapping')[0] ?? (layout ? descendants(layout.xml, 'overrideClrMapping')[0] : undefined);
    if (override) Object.assign(clrMap, override.attrs);
    const ctx: Ctx = { files, theme: theme.colors, look: theme, fonts: theme.fonts, clrMap, scale, notes, master, layout, images, defaults: child(root, 'defaultTextStyle'), tableStyles, slideNumber: firstNumber + index };

    const [w, h] = [slideW * scale, slideH * scale];
    const shapes: string[] = [await backgroundHtml([slide, layout, master], ctx, w, h)];
    const draw = async (part: Part, fromMaster: boolean) => {
      for (const s of shapesIn(path(cSld(part), 'spTree'))) shapes.push(await shapeHtml(s, { part, ctx, map: (b) => b, fromMaster }));
    };
    // A slide can hide everything behind it; a layout only its master's.
    const showLayout = !no(path(slide.xml, 'sld')?.attrs.showMasterSp);
    if (showLayout && master.path && !no(path(layout?.xml, 'sldLayout')?.attrs.showMasterSp)) await draw(master, true);
    if (showLayout && layout) await draw(layout, true);
    await draw(slide, false);
    sections.push(`<section class="slide"><div class="deck" style="left:${css(offX)};top:${css(offY)};width:${css(w)};height:${css(h)}">${shapes.join('')}</div></section>`);
  }
  if (!sections.length) throw new Error('This presentation has no slides to show.');

  const style = `
    @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 0; }
    @font-face { font-family: "${STAND_IN}"; src: local("Roboto"), local("Roboto-Regular"), local("Helvetica"), local("Arial"); size-adjust: 91%; }
    @font-face { font-family: "${STAND_IN}"; font-weight: 700; src: local("Roboto Bold"), local("Roboto-Bold"), local("Helvetica Bold"), local("Arial Bold"); size-adjust: 91%; }
    html, body { margin: 0; padding: 0; background: #fff; }
    body { font-family: ${FONT_FALLBACK}; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; text-rendering: geometricPrecision; }
    .slide { position: relative; width: ${css(page.width)}; height: ${css(page.height)}; overflow: hidden; overflow: clip; contain: strict; break-after: page; page-break-after: always; }
    .slide:last-child { break-after: auto; page-break-after: auto; }
    .deck { position: absolute; overflow: hidden; overflow: clip; contain: strict; background: #fff; }
    .sp { position: absolute; box-sizing: border-box; }
    .tx { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; overflow-wrap: break-word; }
    .ti { flex: none; white-space: pre-wrap; }
    .tx p, .tbl p { margin: 0; }
    .tbl p { white-space: pre-wrap; }
    .bu { display: inline-block; text-indent: 0; white-space: pre; }
    .ph-box { background: #f3f3f3; border: 0.75pt dashed #aaa; display: flex; align-items: center; justify-content: center; color: #777; font-size: 10pt; }
    .tbl { border-collapse: collapse; table-layout: fixed; }
    .tbl td { overflow-wrap: break-word; }
  `;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title || 'Slides')}</title><style>${style}</style></head><body>${sections.join('')}</body></html>`;
  return { html, landscape, slides: sections.length, title, notes: Array.from(notes), slideWidthPt: slideW, slideHeightPt: slideH };
}
