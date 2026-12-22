/**
 * SVG import for the canvas: a small XML parser (no DOM, so it runs on the phone, the website and
 * in node), a sanitiser that keeps only drawing (no scripts, event handlers, external files,
 * filters or animation), and the renderer every surface shares. The editor (Skia on the phone,
 * Konva on the web) and the print HTML all draw `svgMarkup(el)`, so what you see is what prints.
 */
import type { SvgEl } from './types';

/* ---------------------------------------------------------------- tiny XML tree */

export type XNode = { tag: string; attrs: Record<string, string>; kids: (XNode | string)[] };

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

function decode(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return NAMED[code.toLowerCase()] ?? whole;
  });
}

const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) => escText(s).replace(/"/g, '&quot;');

/** Parses XML into a tree. Lenient: unclosed tags are closed at the end, stray end tags ignored. */
export function parseXml(src: string): XNode {
  const root: XNode = { tag: '#root', attrs: {}, kids: [] };
  const stack: XNode[] = [root];
  let i = 0;
  const n = src.length;
  let guard = 0;
  while (i < n) {
    if (++guard > 400_000) throw new Error('This SVG is too complicated to open.');
    const lt = src.indexOf('<', i);
    if (lt < 0) {
      stack[stack.length - 1].kids.push(decode(src.slice(i)));
      break;
    }
    if (lt > i) stack[stack.length - 1].kids.push(decode(src.slice(i, lt)));
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (src.startsWith('<![CDATA[', lt)) {
      const end = src.indexOf(']]>', lt + 9);
      stack[stack.length - 1].kids.push(src.slice(lt + 9, end < 0 ? n : end));
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (src.startsWith('<?', lt)) {
      const end = src.indexOf('?>', lt + 2);
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (src.startsWith('<!', lt)) {
      // DOCTYPE, possibly with an internal subset in [ ].
      let j = lt + 2;
      let depth = 0;
      while (j < n) {
        const c = src[j];
        if (c === '[') depth += 1;
        else if (c === ']') depth -= 1;
        else if (c === '>' && depth <= 0) break;
        j += 1;
      }
      i = j + 1;
      continue;
    }
    if (src[lt + 1] === '/') {
      const end = src.indexOf('>', lt);
      const name = src.slice(lt + 2, end < 0 ? n : end).trim();
      for (let k = stack.length - 1; k > 0; k -= 1) {
        if (stack[k].tag === name) {
          stack.length = k;
          break;
        }
      }
      i = end < 0 ? n : end + 1;
      continue;
    }
    // Start tag.
    let j = lt + 1;
    while (j < n && !/[\s/>]/.test(src[j])) j += 1;
    const tag = src.slice(lt + 1, j);
    const attrs: Record<string, string> = {};
    let selfClose = false;
    while (j < n) {
      while (j < n && /\s/.test(src[j])) j += 1;
      if (src[j] === '>') {
        j += 1;
        break;
      }
      if (src[j] === '/' && src[j + 1] === '>') {
        selfClose = true;
        j += 2;
        break;
      }
      let k = j;
      while (k < n && !/[\s=/>]/.test(src[k])) k += 1;
      const name = src.slice(j, k);
      j = k;
      while (j < n && /\s/.test(src[j])) j += 1;
      let value = '';
      if (src[j] === '=') {
        j += 1;
        while (j < n && /\s/.test(src[j])) j += 1;
        const q = src[j];
        if (q === '"' || q === "'") {
          const end = src.indexOf(q, j + 1);
          value = src.slice(j + 1, end < 0 ? n : end);
          j = end < 0 ? n : end + 1;
        } else {
          let e = j;
          while (e < n && !/[\s>]/.test(src[e])) e += 1;
          value = src.slice(j, e);
          j = e;
        }
      }
      if (name) attrs[name] = decode(value);
      else j += 1;
    }
    const node: XNode = { tag, attrs, kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (!selfClose) stack.push(node);
    i = j;
  }
  return root;
}

export function serialize(node: XNode): string {
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${escAttr(v)}"`)
    .join('');
  if (node.kids.length === 0) return `<${node.tag}${attrs}/>`;
  const inner = node.kids.map((kid) => (typeof kid === 'string' ? escText(kid) : serialize(kid))).join('');
  return `<${node.tag}${attrs}>${inner}</${node.tag}>`;
}

/* ---------------------------------------------------------------- sanitising */

const ELEMENTS = new Set([
  'svg', 'g', 'defs', 'symbol', 'use', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'textPath', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'pattern', 'image', 'marker', 'a', 'switch',
]);

/** Elements that paint: they carry their own fill and stroke after normalising. */
const PAINTED = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'textPath']);
const TEXTUAL = new Set(['text', 'tspan', 'textPath']);
/** Subtrees whose colours are not artwork (a mask's grey is its opacity). */
const NOT_ART = new Set(['clipPath', 'mask']);

const PRESENTATION = new Set([
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'color', 'stop-color', 'stop-opacity', 'display', 'visibility', 'font-family', 'font-size',
  'font-weight', 'font-style', 'text-anchor', 'clip-path', 'clip-rule', 'mask', 'letter-spacing', 'dominant-baseline', 'paint-order',
]);

const ATTRS = new Set([
  ...PRESENTATION,
  'id', 'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'points', 'transform', 'viewBox',
  'preserveAspectRatio', 'offset', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'fx', 'fy', 'fr', 'clipPathUnits', 'maskUnits',
  'maskContentUnits', 'patternUnits', 'patternContentUnits', 'patternTransform', 'href', 'dx', 'dy', 'rotate', 'textLength', 'lengthAdjust',
  'marker-start', 'marker-mid', 'marker-end', 'markerWidth', 'markerHeight', 'refX', 'refY', 'orient', 'markerUnits', 'startOffset', 'pathLength',
]);

const SAFE_DATA = /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i;
const MAX_NODES = 25_000;
export const MAX_SVG_CHARS = 1_500_000;

type Rule = { sel: { tag?: string; id?: string; classes: string[] }; spec: number; order: number; decls: Record<string, string> };

function parseDecls(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of text.split(';')) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const key = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).replace(/!important/i, '').trim();
    if (PRESENTATION.has(key) && value) out[key] = value;
    else if (key === 'font' && value) Object.assign(out, fontShorthand(value));
  }
  return out;
}

/** `font: italic bold 44px/1.2 Arial, sans-serif` → the separate font properties SVG renderers read. */
function fontShorthand(value: string): Record<string, string> {
  const out: Record<string, string> = {};
  const m = /^(.*?)(\d*\.?\d+(?:px|pt|pc|mm|cm|in|em|rem|%)?)(?:\/\S+)?\s+(.+)$/.exec(value.trim());
  if (!m) return out;
  for (const word of m[1].trim().split(/\s+/).filter(Boolean)) {
    if (/^(italic|oblique)$/i.test(word)) out['font-style'] = word;
    else if (/^(bold|bolder|lighter|[1-9]00)$/i.test(word)) out['font-weight'] = word;
  }
  out['font-size'] = m[2];
  out['font-family'] = m[3].trim();
  return out;
}

function parseCss(css: string, rules: Rule[]) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    const head = text.slice(i, open).trim();
    // Skip at-rules (and their nested blocks) entirely.
    if (head.startsWith('@')) {
      let depth = 1;
      let j = open + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth += 1;
        else if (text[j] === '}') depth -= 1;
        j += 1;
      }
      i = j;
      continue;
    }
    const close = text.indexOf('}', open);
    const body = text.slice(open + 1, close < 0 ? text.length : close);
    i = close < 0 ? text.length : close + 1;
    const decls = parseDecls(body);
    if (Object.keys(decls).length === 0) continue;
    for (const raw of head.split(',')) {
      const s = raw.trim();
      if (!s || /[\s>+~[:]/.test(s)) continue;
      const m = /^([a-zA-Z][\w-]*|\*)?((?:[.#][\w-]+)*)$/.exec(s);
      if (!m) continue;
      const tag = m[1] && m[1] !== '*' ? m[1] : undefined;
      let id: string | undefined;
      const classes: string[] = [];
      for (const part of m[2].match(/[.#][\w-]+/g) ?? []) {
        if (part[0] === '#') id = part.slice(1);
        else classes.push(part.slice(1));
      }
      rules.push({ sel: { tag, id, classes }, spec: (id ? 100 : 0) + classes.length * 10 + (tag ? 1 : 0), order: rules.length, decls });
    }
  }
}

function collectStyles(node: XNode, rules: Rule[]) {
  for (const kid of node.kids) {
    if (typeof kid === 'string') continue;
    if (localName(kid.tag) === 'style') parseCss(kid.kids.filter((k): k is string => typeof k === 'string').join(''), rules);
    else collectStyles(kid, rules);
  }
}

function localName(tag: string) {
  return tag.startsWith('svg:') ? tag.slice(4) : tag;
}

function safeUrl(value: string) {
  // Only references inside this drawing: url(#id).
  return !/url\(/i.test(value) || /^\s*url\(\s*['"]?#[^)'"]+['"]?\s*\)\s*$/i.test(value);
}

function cleanNode(node: XNode, rules: Rule[], counter: { n: number }): XNode | null {
  const tag = localName(node.tag);
  if (!ELEMENTS.has(tag)) return null;
  if (++counter.n > MAX_NODES) throw new Error('This SVG has too many parts to open.');
  const attrs: Record<string, string> = {};
  for (const [rawKey, value] of Object.entries(node.attrs)) {
    const key = rawKey === 'xlink:href' ? 'href' : rawKey;
    if (!ATTRS.has(key)) continue;
    if (/javascript:|expression\(|@import/i.test(value)) continue;
    if (key === 'href') {
      if (value.startsWith('#') || SAFE_DATA.test(value)) attrs.href = value;
      continue;
    }
    if (!safeUrl(value)) continue;
    attrs[key] = value;
  }
  // Stylesheet rules, then the inline style (which wins), become plain attributes.
  const classes = (node.attrs.class ?? '').split(/\s+/).filter(Boolean);
  const matching = rules
    .filter((r) => (!r.sel.tag || r.sel.tag === tag) && (!r.sel.id || r.sel.id === node.attrs.id) && r.sel.classes.every((c) => classes.includes(c)))
    .sort((a, b) => a.spec - b.spec || a.order - b.order);
  for (const rule of matching) for (const [k, v] of Object.entries(rule.decls)) if (safeUrl(v)) attrs[k] = v;
  if (node.attrs.style) for (const [k, v] of Object.entries(parseDecls(node.attrs.style))) if (safeUrl(v)) attrs[k] = v;
  if (attrs.display === 'none') return null;
  if (tag === 'image' && !attrs.href) return null;

  const kids: (XNode | string)[] = [];
  for (const kid of node.kids) {
    if (typeof kid === 'string') {
      if (TEXTUAL.has(tag)) kids.push(kid);
      continue;
    }
    const clean = cleanNode(kid, rules, counter);
    if (clean) kids.push(clean);
  }
  // A link is kept as a plain group.
  return { tag: tag === 'a' || tag === 'switch' ? 'g' : tag, attrs, kids };
}

/* ---------------------------------------------------------------- colours */

const COLOR_NAMES: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500',
  purple: '#800080', gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000', navy: '#000080', teal: '#008080',
  olive: '#808000', lime: '#00ff00', aqua: '#00ffff', cyan: '#00ffff', fuchsia: '#ff00ff', magenta: '#ff00ff', pink: '#ffc0cb',
  brown: '#a52a2a', gold: '#ffd700', darkgray: '#a9a9a9', darkgrey: '#a9a9a9', lightgray: '#d3d3d3', lightgrey: '#d3d3d3',
  darkgreen: '#006400', darkblue: '#00008b', darkred: '#8b0000', crimson: '#dc143c', tomato: '#ff6347', indigo: '#4b0082',
};

/** Lower-case #rrggbb, 'none', or '' when the value is not a plain colour (url(), currentColor…). */
export function normColor(value: string | undefined): string {
  if (!value) return '';
  const v = value.trim().toLowerCase();
  if (v === 'none' || v === 'transparent') return 'none';
  if (COLOR_NAMES[v]) return COLOR_NAMES[v];
  let m = /^#([0-9a-f]{3,4})$/.exec(v);
  if (m) return `#${m[1].slice(0, 3).split('').map((c) => c + c).join('')}`;
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(v);
  if (m) return `#${m[1]}`;
  m = /^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)/.exec(v);
  if (m) {
    const ch = (s: string) => Math.max(0, Math.min(255, Math.round(s.endsWith('%') ? parseFloat(s) * 2.55 : parseFloat(s))));
    return `#${[m[1], m[2], m[3]].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
  }
  return '';
}

function rgbOf(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex: string) {
  const [r, g, b] = rgbOf(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

const PAINT_KEYS = ['fill', 'stroke', 'stop-color', 'color'] as const;

/** Makes every painted element carry its own fill and stroke (resolving inheritance and currentColor). */
function normalisePaint(node: XNode, inherited: { fill: string; stroke: string; color: string } | null) {
  const own = node.attrs;
  let ctx = inherited;
  if (ctx) {
    const color = own.color ? own.color : ctx.color;
    const resolve = (v: string | undefined, fallback: string) => (v === undefined ? fallback : v.trim().toLowerCase() === 'currentcolor' ? color : v);
    ctx = { color, fill: resolve(own.fill, ctx.fill), stroke: resolve(own.stroke, ctx.stroke) };
    if (PAINTED.has(node.tag)) {
      own.fill = ctx.fill;
      own.stroke = ctx.stroke;
    } else if (node.tag === 'g' || node.tag === 'svg') {
      delete own.fill;
      delete own.stroke;
    }
    delete own.color;
  }
  for (const kid of node.kids) {
    if (typeof kid === 'string') continue;
    // Shapes in defs, symbols, masks and patterns get their paint from where they are used.
    const enters = kid.tag === 'defs' || kid.tag === 'symbol' || kid.tag === 'clipPath' || kid.tag === 'mask' || kid.tag === 'pattern' || kid.tag === 'marker';
    normalisePaint(kid, enters ? null : ctx);
  }
}

/* ---------------------------------------------------------------- import */

export type ImportedSvg = {
  markup: string;
  vb: [number, number, number, number];
  /** Real size from the file's width/height when it gives units, in mm. */
  naturalMm: { w: number; h: number } | null;
  colors: string[];
};

const UNIT_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, '': 25.4 / 96 };

function lengthMm(value: string | undefined) {
  if (!value) return null;
  const m = /^\s*([\d.]+)\s*(mm|cm|in|pt|pc|px)?\s*$/i.exec(value);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) && n > 0 ? n * UNIT_MM[(m[2] ?? '').toLowerCase()] : null;
}

function parseViewBox(value: string | undefined): [number, number, number, number] | null {
  if (!value) return null;
  const parts = value.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isFinite(p)) || parts[2] <= 0 || parts[3] <= 0) return null;
  return [parts[0], parts[1], parts[2], parts[3]];
}

function findRoot(node: XNode): XNode | null {
  for (const kid of node.kids) {
    if (typeof kid === 'string') continue;
    if (localName(kid.tag) === 'svg') return kid;
    const deeper = findRoot(kid);
    if (deeper) return deeper;
  }
  return null;
}

/** Reads an .svg file's text into safe, self-contained markup. Throws a readable error. */
export function importSvg(source: string): ImportedSvg {
  if (source.length > MAX_SVG_CHARS * 4) throw new Error('This SVG file is too big. Use one under 5 MB.');
  const tree = parseXml(source.replace(/^\uFEFF/, ''));
  const rootIn = findRoot(tree);
  if (!rootIn) throw new Error('This file is not an SVG drawing.');
  const rules: Rule[] = [];
  collectStyles(rootIn, rules);
  const root = cleanNode(rootIn, rules, { n: 0 });
  if (!root) throw new Error('This file is not an SVG drawing.');
  const wMm = lengthMm(rootIn.attrs.width);
  const hMm = lengthMm(rootIn.attrs.height);
  const vb = parseViewBox(rootIn.attrs.viewBox ?? rootIn.attrs.viewbox) ??
    [0, 0, parseFloat(rootIn.attrs.width ?? '') || 100, parseFloat(rootIn.attrs.height ?? '') || 100];
  for (const key of ['width', 'height', 'x', 'y', 'viewBox', 'preserveAspectRatio']) delete root.attrs[key];
  normalisePaint(root, { fill: '#000000', stroke: 'none', color: '#000000' });
  if (!root.kids.some((k) => typeof k !== 'string')) throw new Error('This SVG has nothing to draw.');
  root.attrs.viewBox = vb.join(' ');
  const markup = serialize(root);
  if (markup.length > MAX_SVG_CHARS) throw new Error('This SVG is too detailed to keep in a design (over 1.5 MB). Simplify it and try again.');
  const naturalMm = wMm && hMm ? { w: wMm, h: hMm } : null;
  return { markup, vb, naturalMm, colors: svgColors(markup) };
}

/* ---------------------------------------------------------------- render */

const treeCache = new Map<string, XNode>();

function treeOf(markup: string): XNode {
  let tree = treeCache.get(markup);
  if (!tree) {
    tree = findRoot(parseXml(markup)) ?? { tag: 'svg', attrs: {}, kids: [] };
    if (treeCache.size > 40) treeCache.clear();
    treeCache.set(markup, tree);
  }
  return tree;
}

/** The plain colours the artwork uses, most used first. */
export function svgColors(markup: string): string[] {
  const counts = new Map<string, number>();
  const walk = (node: XNode, art: boolean) => {
    if (art) {
      for (const key of PAINT_KEYS) {
        const c = normColor(node.attrs[key]);
        if (c && c !== 'none') counts.set(c, (counts.get(c) ?? 0) + 1);
      }
    }
    for (const kid of node.kids) if (typeof kid !== 'string') walk(kid, art && !NOT_ART.has(kid.tag));
  };
  walk(treeOf(markup), true);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** The visible part of the drawing (its viewBox less the crop), in its own units. */
export function croppedBox(el: Pick<SvgEl, 'vb' | 'crop'>): [number, number, number, number] {
  const [x, y, w, h] = el.vb;
  const c = el.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  return [x + c.l * w, y + c.t * h, Math.max(w * 0.02, w * (1 - c.l - c.r)), Math.max(h * 0.02, h * (1 - c.t - c.b))];
}

/** Width ÷ height of what shows. */
export function svgAspect(el: Pick<SvgEl, 'vb' | 'crop'>) {
  const [, , w, h] = croppedBox(el);
  return w / h;
}

const fmt = (v: number) => `${Math.round(v * 1000) / 1000}`;

type Look = Pick<SvgEl, 'recolor' | 'fillAll' | 'strokeAll' | 'strokeMm' | 'mono' | 'invert' | 'outline'>;

function mapColor(raw: string, key: string, look: Look): string {
  let value = raw;
  const isUrl = /^\s*url\(/i.test(value);
  const c0 = normColor(value);
  if (c0 && c0 !== 'none' && look.recolor?.[c0]) value = look.recolor[c0];
  if (key === 'fill' && look.fillAll && c0 !== 'none') value = look.fillAll;
  if (key === 'stroke' && look.strokeAll && c0 !== 'none') value = look.strokeAll;
  if (key === 'stop-color' && look.fillAll) value = look.fillAll;
  const c = normColor(value);
  if (!c || c === 'none') return isUrl && value === raw ? raw : value;
  let hex = c;
  if (look.mono) hex = luminance(hex) >= 0.8 ? '#ffffff' : '#000000';
  if (look.invert) {
    const [r, g, b] = rgbOf(hex);
    hex = `#${[255 - r, 255 - g, 255 - b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  return hex;
}

function restyle(node: XNode, look: Look, unitsPerMm: number, art: boolean, prefix: string): XNode {
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(node.attrs)) {
    if (k === 'id') attrs.id = `${prefix}${v}`;
    else if (k === 'href') attrs['xlink:href'] = v.startsWith('#') ? `#${prefix}${v.slice(1)}` : v;
    else attrs[k] = v.replace(/url\(\s*['"]?#([^)'"]+)['"]?\s*\)/g, (_m, id: string) => `url(#${prefix}${id})`);
  }
  if (art) {
    for (const key of PAINT_KEYS) if (attrs[key] !== undefined) attrs[key] = mapColor(attrs[key], key, look);
    if (look.mono) {
      for (const key of ['opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity']) {
        if (attrs[key] !== undefined && parseFloat(attrs[key]) > 0) attrs[key] = '1';
      }
    }
    if (PAINTED.has(node.tag)) {
      if (look.outline && attrs.fill && attrs.fill !== 'none') {
        if (!attrs.stroke || attrs.stroke === 'none') {
          // A light fill would leave an invisible outline on white paper: draw that one in black.
          const c = normColor(attrs.fill);
          const light = !look.invert && !!c && c.startsWith('#') && luminance(c) >= 0.8;
          attrs.stroke = /^\s*url\(/i.test(attrs.fill) ? (look.mono || look.invert ? mapColor('#000000', 'stroke', look) : '#000000') : light ? '#000000' : attrs.fill;
          if (!(look.strokeMm > 0)) attrs['stroke-width'] = fmt(0.4 * unitsPerMm);
        }
        attrs.fill = 'none';
      }
      if (look.strokeMm > 0 && attrs.stroke && attrs.stroke !== 'none') {
        attrs['stroke-width'] = fmt(look.strokeMm * unitsPerMm);
      }
    }
  }
  const kids = node.kids.map((kid) => (typeof kid === 'string' ? kid : restyle(kid, look, unitsPerMm, art && !NOT_ART.has(kid.tag), prefix)));
  return { tag: node.tag, attrs, kids };
}

/**
 * The element's drawing as standalone SVG, recoloured, cropped and flipped. Its viewBox is the
 * visible box; `size` sets width/height (px for the web editor, '100%' for print).
 */
export function svgMarkup(el: SvgEl, size?: { w: number | string; h: number | string }): string {
  const tree = treeOf(el.markup);
  const [x, y, w, h] = croppedBox(el);
  const sx = el.lockAspect === false ? el.w / w : Math.min(el.w / w, el.h / h);
  const unitsPerMm = sx > 0 ? 1 / sx : 1;
  const prefix = `s${el.id.replace(/[^a-z0-9]/gi, '')}-`;
  const body = restyle(tree, el, unitsPerMm, true, prefix);
  const flips: string[] = [];
  if (el.flipX) flips.push(`translate(${fmt(2 * x + w)} 0) scale(-1 1)`);
  if (el.flipY) flips.push(`translate(0 ${fmt(2 * y + h)}) scale(1 -1)`);
  const inner = body.kids.map((kid) => (typeof kid === 'string' ? '' : serialize(kid))).join('');
  const attrs = Object.entries(body.attrs)
    .filter(([k]) => k !== 'viewBox' && k !== 'xmlns' && !k.startsWith('xmlns:') && k !== 'id')
    .map(([k, v]) => ` ${k}="${escAttr(v)}"`)
    .join('');
  const dims = size ? ` width="${size.w}" height="${size.h}"` : '';
  const par = el.lockAspect === false ? 'none' : 'xMidYMid meet';
  const content = flips.length ? `<g transform="${flips.join(' ')}">${inner}</g>` : inner;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)}"${dims} preserveAspectRatio="${par}" overflow="hidden"${attrs}>${content}</svg>`;
}

/* ---------------------------------------------------------------- units */

export type LengthUnit = 'mm' | 'cm' | 'in';
export const LENGTH_UNITS: { key: LengthUnit; label: string; mm: number; step: number }[] = [
  { key: 'mm', label: 'mm', mm: 1, step: 1 },
  { key: 'cm', label: 'cm', mm: 10, step: 0.1 },
  { key: 'in', label: 'in', mm: 25.4, step: 0.05 },
];
export function toUnit(mm: number, unit: LengthUnit) {
  const u = LENGTH_UNITS.find((x) => x.key === unit) ?? LENGTH_UNITS[0];
  const v = mm / u.mm;
  return Math.round(v * (unit === 'mm' ? 10 : 100)) / (unit === 'mm' ? 10 : 100);
}
export function fromUnit(value: number, unit: LengthUnit) {
  return value * (LENGTH_UNITS.find((x) => x.key === unit) ?? LENGTH_UNITS[0]).mm;
}

/** A starting size: the file's own size when it gives one and fits, else `fallbackW` wide, kept inside the page. */
export function startSize(imported: Pick<ImportedSvg, 'vb' | 'naturalMm'>, pageW: number, pageH: number, fallbackW = 80) {
  const aspect = imported.vb[2] / imported.vb[3];
  let w = imported.naturalMm && imported.naturalMm.w >= 5 && imported.naturalMm.w <= pageW * 0.95 && imported.naturalMm.h <= pageH * 0.95 ? imported.naturalMm.w : Math.min(fallbackW, pageW * 0.8);
  let h = w / aspect;
  if (h > pageH * 0.8) {
    h = pageH * 0.8;
    w = h * aspect;
  }
  return { w, h };
}

/* ---------------------------------------------------------------- editing */

type SvgSizing = Pick<SvgEl, 'x' | 'y' | 'w' | 'h' | 'vb' | 'crop' | 'lockAspect'>;

/** New width or height; the other side follows when the aspect is locked. */
export function svgResize(el: SvgSizing, side: 'w' | 'h', mm: number): Partial<SvgEl> {
  const v = Math.max(1, Math.min(2000, mm));
  if (el.lockAspect === false) return side === 'w' ? { w: v } : { h: v };
  const aspect = svgAspect(el);
  return side === 'w' ? { w: v, h: v / aspect } : { h: v, w: v * aspect };
}

/** Turning the aspect lock back on snaps the height to the drawing's shape. */
export function svgLockAspect(el: SvgSizing, lock: boolean): Partial<SvgEl> {
  return lock ? { lockAspect: true, h: el.w / svgAspect(el) } : { lockAspect: false };
}

/**
 * Crops at the drawing's current scale: what stays visible keeps its size and place on the page,
 * the box shrinks around it.
 */
export function svgCrop(el: SvgSizing, crop: SvgEl['crop']): Partial<SvgEl> {
  const clamp = (v: number) => Math.max(0, Math.min(0.45, v));
  const next = { l: clamp(crop.l), t: clamp(crop.t), r: clamp(crop.r), b: clamp(crop.b) };
  const [, , ow, oh] = croppedBox(el);
  const [, , nw, nh] = croppedBox({ vb: el.vb, crop: next });
  const sx = el.w / ow;
  const sy = el.lockAspect === false ? el.h / oh : sx;
  const old = el.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  return {
    crop: next,
    w: Math.max(1, nw * sx),
    h: Math.max(1, nh * sy),
    x: el.x + (next.l - old.l) * el.vb[2] * sx,
    y: el.y + (next.t - old.t) * el.vb[3] * sy,
  };
}

/** Back to the colours, strokes and look of the file as imported. */
export const SVG_LOOK_RESET: Partial<SvgEl> = { recolor: {}, fillAll: '', strokeAll: '', strokeMm: 0, mono: false, invert: false, outline: false };

/** Whether any colour or look change is applied. */
export function svgLookChanged(el: SvgEl) {
  return Object.keys(el.recolor ?? {}).length > 0 || !!el.fillAll || !!el.strokeAll || el.strokeMm > 0 || el.mono || el.invert || el.outline;
}
