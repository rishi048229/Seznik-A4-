import type { XmlElement } from './xml';
import { attr, children, child } from './xml';

/** OpenDocument drawing shapes → outlines the Word engine draws. Lengths here are in the shape's own units. */

/** LibreOffice's shape names that differ from Office's. */
const NAMES: Record<string, string> = {
  rectangle: 'rect', 'round-rectangle': 'roundRect', ellipse: 'ellipse', circle: 'ellipse', 'isosceles-triangle': 'triangle', 'right-triangle': 'rtTriangle', diamond: 'diamond', parallelogram: 'parallelogram', trapezoid: 'trapezoid', hexagon: 'hexagon', octagon: 'octagon', cross: 'plus', star5: 'star5', 'right-arrow': 'rightArrow', 'left-arrow': 'leftArrow', 'up-arrow': 'upArrow', 'down-arrow': 'downArrow', 'left-right-arrow': 'leftRightArrow', 'pentagon-right': 'homePlate', chevron: 'chevron', pentagon: 'pentagon', 'round-rectangular-callout': 'wedgeRoundRectCallout', 'flowchart-decision': 'flowChartDecision', 'flowchart-data': 'flowChartInputOutput', 'flowchart-terminator': 'flowChartTerminator', 'flowchart-connector': 'flowChartConnector', 'flowchart-alternate-process': 'flowChartAlternateProcess',
};

export const shapeName = (type: string) => NAMES[type] ?? (type.startsWith('ooxml-') ? type.slice(6) : 'rect');

/** Works out a draw:formula: numbers, + - * /, brackets, $n (a setting), ?name (another formula) and a few functions. */
function evaluate(formula: string, get: (name: string) => number): number {
  const tokens = formula.match(/[$?]?[a-zA-Z_][\w]*|[$?]\w+|\d*\.?\d+(?:e-?\d+)?|[-+*/(),]/g) ?? [];
  let i = 0;
  const factor = (): number => {
    const t = tokens[i++];
    if (t === undefined) return NaN;
    if (t === '-') return -factor();
    if (t === '+') return factor();
    if (t === '(') {
      const v = sum();
      i += 1;
      return v;
    }
    if (/^[$?]/.test(t) || !/^[a-zA-Z]/.test(t)) return /^[$?]/.test(t) ? get(t) : Number(t);
    if (tokens[i] !== '(') return t === 'pi' ? Math.PI : get(t);
    i += 1;
    const args = [sum()];
    while (tokens[i] === ',') {
      i += 1;
      args.push(sum());
    }
    i += 1;
    const [a, b, c] = args;
    const fns: Record<string, () => number> = { abs: () => Math.abs(a), sqrt: () => Math.sqrt(a), sin: () => Math.sin(a), cos: () => Math.cos(a), tan: () => Math.tan(a), atan: () => Math.atan(a), atan2: () => Math.atan2(a, b), min: () => Math.min(a, b), max: () => Math.max(a, b), if: () => (a > 0 ? b : c) };
    return fns[t]?.() ?? NaN;
  };
  const product = (): number => {
    let v = factor();
    while (tokens[i] === '*' || tokens[i] === '/') v = tokens[i++] === '*' ? v * factor() : v / factor();
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  };
  return sum();
}

const box = (value: string | undefined) => {
  const v = (value ?? '').trim().split(/[\s,]+/).map(Number);
  return v.length === 4 && v[2] > 0 && v[3] > 0 && v.every((n) => Number.isFinite(n)) ? v : null;
};

const wrap = (w: number, h: number, parts: string[]) => `<a:custGeom><a:pathLst><a:path w="${Math.round(w)}" h="${Math.round(h)}">${parts.join('')}</a:path></a:pathLst></a:custGeom>`;
const point = (x: number, y: number) => `<a:pt x="${Math.round(x * 100) / 100}" y="${Math.round(y * 100) / 100}"/>`;

/** Turns path letters and numbers into engine path parts; null when it meets something it does not know. */
function pathParts(letters: { cmd: string; args: number[] }[], ox: number, oy: number): string[] | null {
  const out: string[] = [];
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const pt = (px: number, py: number) => point(px - ox, py - oy);
  const curve = (a: number[]) => {
    out.push(`<a:cubicBezTo>${pt(a[0], a[1])}${pt(a[2], a[3])}${pt(a[4], a[5])}</a:cubicBezTo>`);
    [x, y] = [a[4], a[5]];
  };
  for (const { cmd, args } of letters) {
    if (args.some((v) => !Number.isFinite(v))) return null;
    switch (cmd) {
      case 'M':
      case 'L':
        for (let i = 0; i + 1 < args.length; i += 2) {
          [x, y] = [args[i], args[i + 1]];
          const move = cmd === 'M' && i === 0;
          if (move) [sx, sy] = [x, y];
          out.push(move ? `<a:moveTo>${pt(x, y)}</a:moveTo>` : `<a:lnTo>${pt(x, y)}</a:lnTo>`);
        }
        break;
      case 'C':
        for (let i = 0; i + 5 < args.length; i += 6) curve(args.slice(i, i + 6));
        break;
      case 'Q':
        for (let i = 0; i + 3 < args.length; i += 4) {
          out.push(`<a:quadBezTo>${pt(args[i], args[i + 1])}${pt(args[i + 2], args[i + 3])}</a:quadBezTo>`);
          [x, y] = [args[i + 2], args[i + 3]];
        }
        break;
      case 'X':
      case 'Y':
        // Quarter ellipses, leaving along x (X) or y (Y) and taking turns.
        for (let i = 0; i + 1 < args.length; i += 2) {
          const [ex, ey] = [args[i], args[i + 1]];
          const k = 0.5523;
          curve((cmd === 'X') === (i % 4 === 0) ? [x + (ex - x) * k, y, ex, ey - (ey - y) * k, ex, ey] : [x, y + (ey - y) * k, ex - (ex - x) * k, ey, ex, ey]);
        }
        break;
      case 'U':
      case 'T': {
        const [cx, cy, rx, ry, from, to] = args;
        const at = (deg: number) => [cx + rx * Math.cos((deg * Math.PI) / 180), cy + ry * Math.sin((deg * Math.PI) / 180)];
        const [bx, by] = at(from);
        out.push(`<a:${cmd === 'U' ? 'moveTo' : 'lnTo'}>${pt(bx, by)}</a:${cmd === 'U' ? 'moveTo' : 'lnTo'}>`);
        const sweep = to - from || 360;
        out.push(`<a:arcTo wR="${rx}" hR="${ry}" stAng="${from * 60000}" swAng="${(sweep < 0 ? sweep + 360 : sweep) * 60000}"/>`);
        [x, y] = at(to);
        break;
      }
      case 'Z':
        out.push('<a:close/>');
        [x, y] = [sx, sy];
        break;
      case 'N':
      case 'F':
      case 'S':
        break;
      default:
        return null;
    }
  }
  return out.length > 1 ? out : null;
}

/** draw:enhanced-geometry: the outline LibreOffice and Word write for arrows, callouts, stars… */
export function enhancedPath(g: XmlElement): string | undefined {
  const view = box(attr(g, 'svg:viewBox')) ?? [0, 0, 21600, 21600];
  const text = attr(g, 'draw:enhanced-path');
  if (!text) return undefined;
  const settings = (attr(g, 'draw:modifiers') ?? '').trim().split(/\s+/).map(Number);
  const formulas = new Map(children(g, 'draw:equation').map((e) => [`?${e.attrs['draw:name']}`, e.attrs['draw:formula'] ?? '']));
  const known = new Map<string, number>();
  const get = (name: string): number => {
    if (known.has(name)) return known.get(name)!;
    let v = NaN;
    if (name[0] === '$') v = settings[Number(name.slice(1))] ?? 0;
    else if (name[0] === '?') {
      known.set(name, NaN);
      v = formulas.has(name) ? evaluate(formulas.get(name)!, get) : NaN;
    } else v = ({ left: view[0], top: view[1], right: view[0] + view[2], bottom: view[1] + view[3], width: view[2], height: view[3], logwidth: view[2], logheight: view[3], xstretch: 0, ystretch: 0, hasstroke: 1, hasfill: 1 } as Record<string, number>)[name] ?? NaN;
    known.set(name, v);
    return v;
  };
  const letters: { cmd: string; args: number[] }[] = [];
  for (const t of text.match(/[A-Za-z]|[?$]\w+|-?\d*\.?\d+(?:e-?\d+)?/g) ?? []) {
    if (/^[A-Za-z]$/.test(t)) {
      // One outline is drawn; a second one (shading of a cube, the fold of a note) starts after N.
      letters.push({ cmd: t, args: [] });
    } else letters[letters.length - 1]?.args.push(/^[?$]/.test(t) ? get(t) : Number(t));
  }
  const parts = pathParts(letters, view[0], view[1]);
  return parts ? wrap(view[2], view[3], parts) : undefined;
}

/** draw:polygon, draw:polyline and draw:path. */
export function plainPath(el: XmlElement): string | undefined {
  const view = box(attr(el, 'svg:viewBox'));
  if (!view) return undefined;
  const points = attr(el, 'draw:points');
  if (points) {
    const v = points.trim().split(/[\s,]+/).map(Number);
    const parts = pathParts([{ cmd: 'M', args: v }, ...(el.name === 'draw:polygon' ? [{ cmd: 'Z', args: [] }] : [])], view[0], view[1]);
    return parts ? wrap(view[2], view[3], parts) : undefined;
  }
  const letters: { cmd: string; args: number[] }[] = [];
  let x = 0;
  let y = 0;
  let start = [0, 0];
  for (const m of (attr(el, 'svg:d') ?? '').matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const args = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    const cmd = m[1].toUpperCase();
    const rel = cmd !== m[1];
    const step = { M: 2, L: 2, C: 6, H: 1, V: 1, Z: 0, Q: 4 }[cmd];
    if (step === undefined) return undefined;
    if (cmd === 'Z') {
      letters.push({ cmd, args: [] });
      [x, y] = start;
      continue;
    }
    for (let i = 0; i + step <= args.length; i += step) {
      let a = args.slice(i, i + step);
      if (cmd === 'H') a = [a[0] + (rel ? x : 0), y];
      else if (cmd === 'V') a = [x, a[0] + (rel ? y : 0)];
      else if (rel) a = a.map((v, k) => v + (k % 2 ? y : x));
      [x, y] = a.slice(-2);
      if (cmd === 'M' && i === 0) start = [x, y];
      letters.push({ cmd: cmd === 'H' || cmd === 'V' || (cmd === 'M' && i > 0) ? 'L' : cmd, args: a });
    }
  }
  const parts = pathParts(letters, view[0], view[1]);
  return parts ? wrap(view[2], view[3], parts) : undefined;
}

/** draw:transform (moves and turns, in order) of a w × h box that starts at the origin: its centre and turn in degrees. */
export function transformBox(value: string, w: number, h: number, length: (v: string) => number): { cx: number; cy: number; rot: number } {
  let [cx, cy, rot] = [w / 2, h / 2, 0];
  for (const m of value.matchAll(/(rotate|translate)\s*\(([^)]*)\)/g)) {
    const args = m[2].trim().split(/[\s,]+/);
    if (m[1] === 'translate') {
      cx += length(args[0]);
      cy += length(args[1] ?? '0');
    } else {
      // Radians, anticlockwise.
      const a = parseFloat(args[0]) || 0;
      [cx, cy] = [cx * Math.cos(a) + cy * Math.sin(a), -cx * Math.sin(a) + cy * Math.cos(a)];
      rot -= (a * 180) / Math.PI;
    }
  }
  return { cx, cy, rot };
}

/** A picture's size in points at its own resolution (96 dots an inch when it does not say). */
export function pictureSize(b: Uint8Array): { w: number; h: number } | null {
  const be = (o: number, n: number) => Array.from(b.subarray(o, o + n)).reduce((v, x) => v * 256 + x, 0);
  if (b[0] === 0x89 && b[1] === 0x50) {
    const [w, h] = [be(16, 4), be(20, 4)];
    let dpi = 96;
    for (let o = 8; o + 12 < b.length; ) {
      const len = be(o, 4);
      const type = String.fromCharCode(...b.subarray(o + 4, o + 8));
      if (type === 'pHYs' && b[o + 16] === 1) dpi = be(o + 8, 4) * 0.0254 || 96;
      if (type === 'IDAT' || type === 'pHYs') break;
      o += 12 + len;
    }
    return { w: (w * 72) / dpi, h: (h * 72) / dpi };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let dpi = 96;
    for (let o = 2; o + 9 < b.length && b[o] === 0xff; ) {
      const marker = b[o + 1];
      if (marker === 0xe0 && b[o + 4] === 0x4a) {
        const unit = b[o + 11];
        const d = be(o + 12, 2);
        if (unit && d > 1) dpi = unit === 2 ? d * 2.54 : d;
      }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: (be(o + 7, 2) * 72) / dpi, h: (be(o + 5, 2) * 72) / dpi };
      o += 2 + be(o + 2, 2);
    }
  }
  return null;
}

export const geometry = (el: XmlElement) => child(el, 'draw:enhanced-geometry');
