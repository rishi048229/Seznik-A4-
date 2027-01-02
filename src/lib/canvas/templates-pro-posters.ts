/**
 * Professional templates: Posters & invites.
 * The drawings at the top (black line art, made for thermal printing) are shared with templates-pro-shop.ts.
 */
import { makeLine, makeShape } from './factory';
import { dividerArt, flaskArt, atomArt, personArt, scissorsArt } from './ornaments';
import { art, BLACK, box, fill, hline, icon, make, qr, rbox, t, vline, WHITE, writingLines, type CanvasTemplate } from './template-kit';
import type { El, FontKey, ShapeEl, SvgEl, TextEl } from './types';

/* ------------------------------------------------------------------ text that fits on its line */

const WIDE: Record<FontKey, [number, number, number]> = {
  switzer: [0.7, 0.57, 0.64],
  roboto: [0.68, 0.56, 0.58],
  serif: [0.84, 0.66, 0.71],
  condensed: [0.6, 0.48, 0.5],
  mono: [0.61, 0.61, 0.61],
  casual: [0.72, 0.58, 0.63],
};

/** Rough width of one line in em. */
export function emWidth(text: string, font: FontKey = 'switzer', bold = true, spacing = 0) {
  const [cap, low, num] = WIDE[font];
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x900 && c <= 0x97f) w += (c >= 0x93a && c <= 0x94d && c !== 0x93d) || c <= 0x903 ? (c === 0x93e || c === 0x940 || c === 0x94b || c === 0x93f ? 0.27 : 0.02) : 0.66;
    else if (/[iljI.,:;'|!]/.test(ch)) w += font === 'mono' ? low : 0.3;
    else if (/[MW@%]/.test(ch)) w += cap * 1.28;
    else if (/[mw]/.test(ch)) w += low * 1.5;
    else if (/[A-Z&₹]/.test(ch)) w += cap;
    else if (/[0-9+]/.test(ch)) w += num;
    else if (ch === ' ') w += font === 'mono' ? low : 0.27;
    else w += low;
    w += spacing;
  }
  return bold ? w : w * 0.95;
}

/** One line of text as big as fits in `w`, never above `max` points. */
export function fit(text: string, x: number, y: number, w: number, max: number, o: Partial<TextEl> = {}): TextEl {
  const em = Math.max(...text.split('\n').map((line) => emWidth(line, o.font ?? 'switzer', o.bold ?? true, o.letterSpacing ?? 0)));
  const size = Math.min(max, Math.floor(((w * 0.97) / (em * 0.3528)) * 2) / 2);
  const lines = text.split('\n').length;
  return t(text, x, y, w, size, { bold: true, align: 'center', h: size * 0.3528 * (o.lineHeight ?? 1.15) * lines + 1, ...o });
}

/** Centred text, regular weight unless told otherwise. */
export const mid = (text: string, x: number, y: number, w: number, size: number, o: Partial<TextEl> = {}) => t(text, x, y, w, size, { align: 'center', ...o });

/** Name … price, with a dotted leader between them. */
export function leader(name: string, price: string, x: number, y: number, w: number, size = 12, o: Partial<TextEl> = {}): El[] {
  const k = size * 0.3528;
  const nw = emWidth(name, o.font, o.bold ?? false) * k + 2;
  const pw = emWidth(price, o.font, true) * k + 2;
  const out: El[] = [
    t(name, x, y, w - pw - 1, size, o),
    t(price, x + w - pw - 4, y, pw + 4, size, { ...o, bold: true, align: 'right' }),
  ];
  if (w - nw - pw > 5) out.push(makeLine({ x: x + nw, y: y + k * 1 - 1.5, w: w - nw - pw, h: 3, stroke: BLACK, strokeW: 0.35, dash: true, locked: true }));
  return out;
}

/** A row of tear-off slips along the bottom of the sheet: the text runs up each slip. */
export function tearStrip(W: number, y: number, h: number, n: number, text: string, size = 11, x0 = 0, x1 = W): El[] {
  const w = (x1 - x0) / n;
  const out: El[] = [makeLine({ x: x0, y: y - 1.5, w: x1 - x0, h: 3, stroke: BLACK, strokeW: 0.4, dash: true, locked: true })];
  const lines = text.split('\n').length;
  const th = size * 0.3528 * 1.22 * lines;
  for (let i = 0; i < n; i += 1) {
    if (i) out.push(vline(x0 + i * w, y, h, 0.4, { dash: true, locked: true }));
    const cx = x0 + (i + 0.5) * w;
    out.push(t(text, cx - (h - 6) / 2, y + h / 2 - th / 2 - 1, h - 6, size, { rot: -90, align: 'center', bold: true, lineHeight: 1.2, h: th }));
  }
  return out;
}

/* ------------------------------------------------------------------ drawing helpers */

export const n2 = (v: number) => `${Math.round(v * 100) / 100}`;
export const S = (vb: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
/** White shapes with black outlines. */
export const G = (sw: number, body: string, f = '#fff') => `<g fill="${f}" stroke="#000" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
export const K = (body: string) => `<g fill="#000">${body}</g>`;
export const P = (d: string, a = '') => `<path d="${d}" ${a}/>`;
export const C = (x: number, y: number, r: number, a = '') => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" ${a}/>`;
export const R = (x: number, y: number, w: number, h: number, a = '') => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" ${a}/>`;
export const E = (x: number, y: number, rx: number, ry: number, a = '') => `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}" ${a}/>`;
export const NF = 'fill="none"';
export const BF = 'fill="#000"';
export const at = (x: number, y: number, s: number, body: string, rot = 0) => `<g transform="translate(${n2(x)} ${n2(y)}) rotate(${n2(rot)}) scale(${n2(s)})">${body}</g>`;
export const ring = (n: number, fn: (deg: number, i: number) => string) => Array.from({ length: n }, (_, i) => fn((i * 360) / n, i)).join('');
export const pol = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;

/** A petal pointing up from (0,-r0) to (0,-r1). */
const petal = (r0: number, r1: number, w: number) => `M0 ${n2(-r0)}C${n2(w)} ${n2(-(r0 + (r1 - r0) * 0.35))} ${n2(w * 0.7)} ${n2(-(r0 + (r1 - r0) * 0.8))} 0 ${n2(-r1)}C${n2(-w * 0.7)} ${n2(-(r0 + (r1 - r0) * 0.8))} ${n2(-w)} ${n2(-(r0 + (r1 - r0) * 0.35))} 0 ${n2(-r0)}Z`;
const scallop = (r: number, n: number, amp: number) => {
  const pts: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const [x, y] = pol(0, 0, r, (i * 360) / n);
    const [x2, y2] = pol(0, 0, r, ((i + 1) * 360) / n);
    if (!i) pts.push(`M${n2(x)} ${n2(y)}`);
    pts.push(`A${n2(amp)} ${n2(amp)} 0 0 1 ${n2(x2)} ${n2(y2)}`);
  }
  return `${pts.join('')}Z`;
};

/** Rangoli / mandala drawn from the outside in. Kind picks one of four patterns. */
function mandalaBody(kind = 0) {
  const pet = (r0: number, r1: number, w: number, n: number, sw: number, f = '#fff', off = 0) => ring(n, (d) => `<g transform="rotate(${n2(d + off)})"><path d="${petal(r0, r1, w)}" fill="${f}" stroke="#000" stroke-width="${sw}"/></g>`);
  const dots = (r: number, n: number, s: number, off = 0) => ring(n, (d) => C(pol(0, 0, r, d + off)[0], pol(0, 0, r, d + off)[1], s, BF));
  const cir = (r: number, sw: number, f = '#fff') => C(0, 0, r, `fill="${f}" stroke="#000" stroke-width="${sw}"`);
  if (kind === 1)
    return dots(98, 24, 1.4, 7.5) + pet(60, 98, 10, 24, 0.9) + pet(62, 88, 4.5, 24, 0.6, '#000') + cir(66, 1.2) + `<path d="${scallop(62, 32, 6.4)}" fill="#fff" stroke="#000" stroke-width="0.9"/>` + dots(54, 32, 1.5, 5.6) + pet(24, 50, 9, 12, 0.9) + pet(26, 42, 4, 12, 0.6, '#000') + cir(26, 1.1) + pet(6, 24, 5, 8, 0.8) + cir(7, 1) + C(0, 0, 3.4, BF);
  if (kind === 2)
    return `<path d="${scallop(94, 36, 8.6)}" fill="#fff" stroke="#000" stroke-width="1"/>` + dots(92, 36, 1.7, 5) + cir(85, 1) + ring(36, (d) => `<g transform="rotate(${d})"><path d="M-6.6 -84L0 -72L6.6 -84Z" fill="#000"/></g>`) + cir(71, 0.9) + pet(36, 71, 11, 16, 0.9) + pet(40, 62, 5.5, 16, 0.6) + dots(50, 16, 1.5) + cir(38, 1.1) + ring(16, (d) => `<g transform="rotate(${d + 11.25})"><path d="M0 -37L5 -28L0 -19L-5 -28Z" fill="#000"/></g>`) + cir(20, 1) + pet(3, 19, 5, 8, 0.8) + C(0, 0, 3.4, BF);
  if (kind === 3)
    return pet(50, 99, 17, 8, 1.1) + pet(50, 99, 17, 8, 1.1, '#fff', 22.5) + pet(56, 88, 8, 8, 0.7, '#000', 22.5) + pet(54, 88, 9, 8, 0.7) + dots(74, 8, 2.2) + cir(56, 1.2) + `<path d="${scallop(50, 24, 7)}" fill="#fff" stroke="#000" stroke-width="0.9"/>` + dots(44, 24, 1.6, 7.5) + cir(38, 0.9) + pet(12, 37, 8, 12, 0.9) + pet(15, 30, 3.6, 12, 0.5, '#000') + cir(13, 1) + dots(8, 8, 1.3) + C(0, 0, 3.2, BF);
  return pet(66, 99, 13, 16, 1) + pet(70, 90, 5, 16, 0.6, '#000') + dots(95, 16, 1.5, 11.25) + cir(70, 1.2) + ring(48, (d) => `<g transform="rotate(${n2(d)})"><path d="M0 -69V-62" stroke="#000" stroke-width="1.1"/></g>`) + cir(61, 0.8) + pet(30, 60, 10, 12, 1) + pet(34, 52, 5, 12, 0.6) + dots(44, 12, 1.6) + dots(55, 12, 1.8, 15) + cir(32, 1.2) + `<path d="${scallop(28, 16, 5.8)}" fill="#fff" stroke="#000" stroke-width="0.8"/>` + pet(6, 25, 5.5, 8, 0.9) + cir(7.5, 1) + C(0, 0, 3.6, BF);
}
export const mandala = (kind = 0) => S('0 0 200 200', at(100, 100, 1, mandalaBody(kind)));
/** Top half only: for the foot of a page. */
export const halfMandala = (kind = 0) => S('0 0 200 100', at(100, 100, 1, mandalaBody(kind)));
export const quarterMandala = (kind = 0) => S('0 0 100 100', at(0, 0, 1, mandalaBody(kind)));

/* ---- festive things ---- */
const flame = (x: number, y: number, s: number) => at(x, y, s, `<path d="M0 0C-9 -4 -9 -14 0 -26C9 -14 9 -4 0 0Z" fill="#fff" stroke="#000" stroke-width="1.6"/><path d="M0 -3C-4 -6 -4 -10 0 -16C4 -10 4 -6 0 -3Z" fill="#000"/>`);
const diyaBody = `${flame(50, 30, 1)}${G(1.6, P('M4 32C14 36 32 34 50 32C68 34 86 36 96 32C92 52 74 66 50 66C26 66 8 52 4 32Z') + P('M34 66H66L70 72H30Z', BF))}${P('M12 41C24 47 38 47 50 46C62 47 76 47 88 41', `${NF} stroke="#000" stroke-width="1.2"`)}${[24, 37, 50, 63, 76].map((x) => C(x, 54 - Math.abs(x - 50) * 0.05, 2.1, BF)).join('')}`;
export const diya = () => S('0 0 100 74', diyaBody);
const marigold = (x: number, y: number, r: number) => at(x, y, r / 10, `<path d="${scallop(10, 12, 2.9)}" fill="#fff" stroke="#000" stroke-width="1"/><path d="${scallop(6.4, 10, 2.2)}" fill="#fff" stroke="#000" stroke-width="0.9"/>${C(0, 0, 2.6, BF)}`);
const mango = (x: number, y: number, len: number, w: number, rot = 0) => at(x, y, 1, `<path d="M0 0C${w} ${len * 0.25} ${w * 0.8} ${len * 0.7} 0 ${len}C${-w * 0.8} ${len * 0.7} ${-w} ${len * 0.25} 0 0Z" fill="#fff" stroke="#000" stroke-width="0.9"/><path d="M0 2V${len * 0.86}" stroke="#000" stroke-width="0.6"/>`, rot);
/** A door garland: mango leaves and marigold loops, `w` × 34 units. */
export function toran(w = 200, loops = 6) {
  const s = w / loops;
  const out: string[] = [];
  for (let i = 0; i <= loops * 4; i += 1) if (i % 4) out.push(mango((i * s) / 4, 5, 17, 3.6));
  for (let i = 0; i < loops; i += 1) for (let k = 1; k < 8; k += 1) out.push(marigold(i * s + (k * s) / 8, 6 + Math.sin((k * Math.PI) / 8) * 14, 2.7));
  for (let i = 0; i <= loops; i += 1) {
    const x = Math.min(w - 3.4, Math.max(3.4, i * s));
    for (let k = 0; k < 4; k += 1) out.push(marigold(x, 7 + k * 6, 3.1));
    out.push(P(`M${n2(x)} 28.5L${n2(x - 2.6)} 34H${n2(x + 2.6)}Z`, BF));
  }
  return S(`0 0 ${w} 35`, `${R(0, 1, w, 3.2, BF)}${out.join('')}`);
}
const kalashBody = G(1.6, [-62, -36, 36, 62].map((a) => at(50, 50, 1, P('M0 4C9 -6 8 -24 0 -36C-8 -24 -9 -6 0 4Z') + P('M0 0V-28', NF), a)).join('') + at(50, 50, 1, P('M0 4C9 -6 8 -24 0 -36C-8 -24 -9 -6 0 4Z'), -14) + at(50, 50, 1, P('M0 4C9 -6 8 -24 0 -36C-8 -24 -9 -6 0 4Z'), 14) + P('M50 6C64 18 68 30 62 42C58 50 42 50 38 42C32 30 36 18 50 6Z') + P('M50 8C46 20 46 34 50 46M43 16C38 26 39 36 44 46M57 16C62 26 61 36 56 46', NF) + P('M30 46H70L66 54C88 62 92 90 68 108H32C8 90 12 62 34 54Z') + P('M30 108H70L74 114H26Z', BF) + P('M18 72C34 78 66 78 82 72M17 92C34 98 66 98 83 92', NF)) + K([26, 38, 50, 62, 74].map((x) => at(x, 85 - Math.abs(x - 50) * -0.02, 1, `<path d="M0 -5L4 0L0 5L-4 0Z"/>`)).join(''));
export const kalash = () => S('0 0 100 116', kalashBody);
/** Simple line Ganesha: crown, ears and a curling trunk. */
export const ganesha = () =>
  S(
    '0 0 120 140',
    G(
      2,
      P('M38 58C22 40 4 46 4 66C4 88 20 102 38 96Z') +
        P('M82 58C98 40 116 46 116 66C116 88 100 102 82 96Z') +
        P('M32 62C22 54 12 58 12 69C12 82 22 90 33 88M88 62C98 54 108 58 108 69C108 82 98 90 87 88', NF) +
        P('M36 46H84C90 66 88 88 76 100H44C32 88 30 66 36 46Z') +
        P('M32 50C38 44 82 44 88 50L84 36C74 32 46 32 36 36Z') +
        P('M38 35C40 22 50 16 60 2C70 16 80 22 82 35C70 31 50 31 38 35Z') +
        P('M60 10C55 18 52 24 52 32M60 10C65 18 68 24 68 32', NF)
    ) +
      P('M60 80C60 100 62 116 50 124C40 130 30 122 34 114C37 108 45 110 44 116', `${NF} stroke="#000" stroke-width="19" stroke-linecap="round"`) +
      P('M60 76C60 100 62 116 50 124C40 130 30 122 34 114C37 108 45 110 44 116', `${NF} stroke="#fff" stroke-width="15" stroke-linecap="round"`) +
      G(1.5, P('M53 88H67M53.5 95H67M53.5 102H66.5M52 109L64 112', NF)) +
      G(1.8, P('M74 88C78 96 86 100 92 98C86 94 82 90 81 84Z') + P('M46 88C43 92 40 95 36 95C38 92 39 88 39 84Z')) +
      K(E(48, 72, 3.4, 2.4) + E(72, 72, 3.4, 2.4) + C(60, 40.5, 2.6) + C(46, 41.5, 1.7) + C(74, 41.5, 1.7) + P('M60 52C64 58 63 64 60 68C57 64 56 58 60 52Z')) +
      P('M42 66C45 63 51 63 54 66M66 66C69 63 75 63 78 66M50 56C56 59 64 59 70 56', `${NF} stroke="#000" stroke-width="1.6" stroke-linecap="round"`)
  );
export const modak = () => S('0 0 60 60', G(1.8, P('M30 3C34 16 56 28 54 46C52 58 8 58 6 46C4 28 26 16 30 3Z') + P('M30 5C28 24 20 36 17 53M30 5C32 24 40 36 43 53M30 5V54M27 14C18 24 9 34 8 44M33 14C42 24 51 34 52 44', NF)));
/** Peacock feather, quill down. */
export function feather() {
  const barbs: string[] = [];
  for (let i = 0; i < 26; i += 1) {
    const y = 72 + i * 4.6;
    const l = 30 - i * 0.75;
    barbs.push(`M40 ${n2(y)}C${n2(40 + l * 0.5)} ${n2(y - 5)} ${n2(40 + l * 0.9)} ${n2(y - 12)} ${n2(40 + l)} ${n2(y - 19)}M40 ${n2(y)}C${n2(40 - l * 0.5)} ${n2(y - 5)} ${n2(40 - l * 0.9)} ${n2(y - 12)} ${n2(40 - l)} ${n2(y - 19)}`);
  }
  return S('0 0 80 220', `${P(barbs.join(''), `${NF} stroke="#000" stroke-width="1.1"`)}${P('M40 216C38 180 40 120 40 60', `${NF} stroke="#000" stroke-width="2"`)}${G(1.5, P('M40 2C62 14 74 34 70 54C66 74 52 82 40 82C28 82 14 74 10 54C6 34 18 14 40 2Z') + P('M40 14C56 24 62 38 59 52C56 66 48 72 40 72C32 72 24 66 21 52C18 38 24 24 40 14Z'))}${P('M40 30C51 32 54 42 52 50C50 60 44 64 40 64C36 64 30 60 28 50C26 42 29 32 40 30Z', BF)}${P('M40 44C46 40 50 44 47 51C45 55 42 57 40 57C38 57 35 55 33 51C30 44 34 40 40 44Z', 'fill="#fff"')}`);
}
export const matki = () =>
  S('0 0 120 130', G(1.8, P('M60 0V22M60 4L26 44M60 4L94 44', NF) + P('M34 40C30 30 90 30 86 40L82 50C112 60 116 98 90 120C74 130 46 130 30 120C4 98 8 60 38 50Z') + E(60, 40, 26, 6) + P('M12 74C36 84 84 84 108 74M11 96C36 106 84 106 109 96', NF)) + K([24, 42, 60, 78, 96].map((x) => `<path d="M${x} ${88 - Math.abs(x - 60) * 0.07 - 6}l5 6l-5 6l-5 -6Z"/>`).join('')) + G(1.5, P('M40 40C40 52 46 50 46 58C46 62 52 62 52 57C52 50 58 52 58 60C58 66 65 66 65 60C65 52 70 50 71 54C72 58 78 57 78 51C78 46 80 44 80 40C74 46 46 46 40 40Z')));
export const dandiya = () => {
  const stick = `${R(-4, -74, 8, 148, 'rx="4"')}${[-60, -46, -32, -18, 18, 32, 46, 60].map((y) => `<path d="M-4 ${y + 4}L4 ${y - 4}V${y + 2}L-4 ${y + 10}Z" fill="#000"/>`).join('')}${P('M0 74C-3 82 -8 84 -9 94M0 74V95M0 74C3 82 8 84 9 94M0 74C-1 82 -4 86 -4 95M0 74C1 82 4 86 4 95', NF)}${C(0, 76, 3.4, BF)}`;
  return S('0 0 150 170', G(1.4, at(75, 80, 1, stick, 38) + at(75, 80, 1, stick, -38)));
};
export const crescent = () => S('0 0 100 100', `${P('M66 6A46 46 0 1 0 94 70A38 38 0 1 1 66 6Z', BF)}${at(76, 38, 1, P('M0 -15L4 -4.5L15 -4.5L6 2.5L9.4 13.5L0 7L-9.4 13.5L-6 2.5L-15 -4.5L-4 -4.5Z', BF))}`);
/** Hanging lantern; `drop` is the length of its chain. */
export const lantern = (drop = 40) =>
  S(`0 0 60 ${drop + 92}`, at(0, drop, 1, G(1.5, P(`M30 ${-drop}V4`, NF) + C(30, 6, 3.4) + P('M18 20C20 12 40 12 42 20Z', BF) + P('M12 20H48L54 32L46 66H14L6 32Z') + P('M6 32H54M14 66L24 32L30 20L36 32L46 66M24 32L30 66L36 32', NF) + P('M14 66H46L40 74H20Z', BF) + P('M30 74V90M25 76V86M35 76V86', NF))));
/** Domes and minarets, 200 × 70. */
export const mosque = () =>
  S('0 0 200 70', G(1.3, [14, 186].map((x) => P(`M${x - 5} 70V24H${x + 5}V70Z`) + P(`M${x - 7} 24H${x + 7}V20H${x - 7}Z`, BF) + P(`M${x - 5} 20C${x - 5} 12 ${x - 1} 10 ${x} 4C${x + 1} 10 ${x + 5} 12 ${x + 5} 20Z`)).join('') + P('M30 70V44H170V70Z') + [52, 148].map((x) => P(`M${x - 16} 44C${x - 20} 30 ${x - 4} 26 ${x} 16C${x + 4} 26 ${x + 20} 30 ${x + 16} 44Z`) + P(`M${x} 16V10`, NF)).join('') + P('M72 44C62 22 94 18 100 4C106 18 138 22 128 44Z') + P('M100 4V-2', NF) + [42, 62, 138, 158].map((x) => P(`M${x - 6} 70V58C${x - 6} 53 ${x} 51 ${x} 49C${x} 51 ${x + 6} 53 ${x + 6} 58V70Z`, BF)).join('') + P('M86 70V56C86 50 98 48 100 43C102 48 114 50 114 56V70Z', BF)) + P('M78 38H122M82 33H118', 'stroke="#000" stroke-width="0.8"'));
/** A cusped (jharokha) arch frame for a w × h page, drawn to scale in mm. */
export function jharokha(w: number, h: number, inset: number, spring: number, cusps = 4, sw = 1, floor = h - inset) {
  const one = (o: number, width: number) => {
    const x0 = inset + o;
    const x1 = w - inset - o;
    const top = inset + o * 1.3;
    const cx = w / 2;
    const env = (u: number) => [x0 + (cx - x0) * (1 - Math.cos((u * Math.PI) / 2)) * 0.55 + (cx - x0) * u * 0.45, spring - (spring - top) * Math.sin((u * Math.PI) / 2) ** 0.9] as const;
    let d = `M${n2(x0)} ${n2(floor - o)}V${n2(spring)}`;
    const left = Array.from({ length: cusps + 1 }, (_, i) => env(i / cusps));
    for (let i = 1; i <= cusps; i += 1) {
      const r = Math.hypot(left[i][0] - left[i - 1][0], left[i][1] - left[i - 1][1]) * 0.62;
      d += `A${n2(r)} ${n2(r)} 0 0 1 ${n2(left[i][0])} ${n2(left[i][1])}`;
    }
    for (let i = cusps - 1; i >= 0; i -= 1) {
      const r = Math.hypot(left[i][0] - left[i + 1][0], left[i][1] - left[i + 1][1]) * 0.62;
      d += `A${n2(r)} ${n2(r)} 0 0 1 ${n2(w - left[i][0])} ${n2(left[i][1])}`;
    }
    d += `V${n2(floor - o)}Z`;
    return `<path d="${d}" fill="none" stroke="#000" stroke-width="${width}"/>`;
  };
  return S(`0 0 ${w} ${h}`, one(0, sw) + one(2.4, 0.4) + one(4, 0.4));
}
/** Repeating border strip, w × h mm. */
export function band(w: number, h: number, kind: 'paisley' | 'tri' | 'temple' | 'diamond' | 'leaf' | 'wave' | 'check' | 'loop' | 'petal' | 'star8', cells = Math.round(w / h)) {
  const s = w / cells;
  const out: string[] = [];
  const cell = (fn: (x: number, i: number) => string) => Array.from({ length: cells }, (_, i) => fn(i * s, i)).join('');
  const u = (x: number, body: string) => `<g transform="translate(${n2(x)} 0) scale(${n2(s / 10)} ${n2(h / 10)})">${body}</g>`;
  const sw = n2(Math.max(0.4, h * 0.05));
  const line = (y: number) => `<path d="M0 ${n2(y)}H${n2(w)}" stroke="#000" stroke-width="${sw}"/>`;
  if (kind === 'tri') out.push(line(0.3), line(h - 0.3), cell((x) => u(x, '<path d="M0.3 9.4L5 1.6L9.7 9.4Z" fill="#000"/><path d="M3.4 8.4L5 5.6L6.6 8.4Z" fill="#fff"/>')));
  if (kind === 'temple') out.push(line(h - 0.4), cell((x) => u(x, '<path d="M0 9.4V7H1.6V4.6H3.2V2.4H4.4L5 0L5.6 2.4H6.8V4.6H8.4V7H10V9.4Z" fill="#000"/><circle cx="5" cy="6.6" r="1.1" fill="#fff"/>')));
  if (kind === 'diamond') out.push(line(0.3), line(h - 0.3), cell((x) => u(x, '<path d="M5 1L9.4 5L5 9L0.6 5Z" fill="none" stroke="#000" stroke-width="0.7"/><path d="M5 3.2L7 5L5 6.8L3 5Z" fill="#000"/><path d="M0 3.6L0.9 5L0 6.4ZM10 3.6L9.1 5L10 6.4Z" fill="#000"/>')));
  if (kind === 'paisley') out.push(line(0.3), line(h - 0.3), cell((x, i) => u(x, `<g ${i % 2 ? 'transform="matrix(1 0 0 -1 0 10)"' : ''}><path d="M7.6 1.4C9.6 3.6 8.8 8.6 5 8.8C1.4 8.8 0.6 4.6 3.4 3.4C5.6 2.6 6.2 4.6 8.4 3C8 2.6 7.6 2 7.6 1.4Z" fill="none" stroke="#000" stroke-width="0.7"/><circle cx="4.7" cy="6" r="1.3" fill="#000"/></g>`)));
  if (kind === 'leaf') out.push(`<path d="M0 ${n2(h / 2)}H${n2(w)}" stroke="#000" stroke-width="${sw}"/>`, cell((x) => u(x, '<path d="M1 5C2.5 1.4 6 0.6 8.4 1C7.6 3.4 5 5 1 5ZM1 5C2.5 8.6 6 9.4 8.4 9C7.6 6.6 5 5 1 5Z" fill="#000"/>')));
  if (kind === 'wave') out.push(cell((x) => u(x, '<path d="M0 7C2.5 7 2.5 3 5 3C7.5 3 7.5 7 10 7" fill="none" stroke="#000" stroke-width="1.1"/>')));
  if (kind === 'check') out.push(cell((x, i) => u(x, i % 2 ? '<rect x="0" y="5" width="10" height="5" fill="#000"/>' : '<rect x="0" y="0" width="10" height="5" fill="#000"/>')));
  if (kind === 'loop') out.push(line(0.3), cell((x) => u(x, '<path d="M0 0.6A5 7 0 0 0 10 0.6" fill="none" stroke="#000" stroke-width="0.8"/><circle cx="0" cy="3" r="1" fill="#000"/><circle cx="10" cy="3" r="1" fill="#000"/><circle cx="5" cy="9" r="0.9" fill="#000"/>')));
  if (kind === 'petal') out.push(line(h - 0.3), cell((x) => u(x, '<path d="M0.4 9.6C0.4 5 3 3 5 0.6C7 3 9.6 5 9.6 9.6Z" fill="none" stroke="#000" stroke-width="0.7"/><path d="M3 9.6C3 7 4.2 5.8 5 4.6C5.8 5.8 7 7 7 9.6Z" fill="#000"/>')));
  if (kind === 'star8') out.push(line(0.3), line(h - 0.3), cell((x) => u(x, '<path d="M5 0.8L6.2 2.1H7.9V3.8L9.2 5L7.9 6.2V7.9H6.2L5 9.2L3.8 7.9H2.1V6.2L0.8 5L2.1 3.8V2.1H3.8Z" fill="none" stroke="#000" stroke-width="0.6"/><circle cx="5" cy="5" r="1.2" fill="#000"/><path d="M0 4L0.8 5L0 6ZM10 4L9.2 5L10 6Z" fill="#000"/>')));
  return S(`0 0 ${n2(w)} ${n2(h)}`, out.join(''));
}
/** A border strip round the page, all four sides. */
export function bandFrame(W: number, H: number, inset: number, th: number, kind: Parameters<typeof band>[2], inner = true): El[] {
  const w = W - inset * 2;
  const h = H - inset * 2;
  const name = { name: 'Border', locked: true };
  const side = h - th * 2;
  const v = band(side, th, kind);
  return [
    art(band(w, th, kind), inset, inset, w, th, name),
    art(band(w, th, kind), inset, H - inset - th, w, th, { ...name, flipY: true }),
    art(v, inset + th / 2 - side / 2, H / 2 - th / 2, side, th, { ...name, rot: -90 }),
    art(v, W - inset - th / 2 - side / 2, H / 2 - th / 2, side, th, { ...name, rot: 90 }),
    ...(inner ? [box(inset + th + 1.4, inset + th + 1.4, W - 2 * (inset + th + 1.4), H - 2 * (inset + th + 1.4), 0.4, { locked: true })] : []),
  ];
}
export function bunting(w = 190, n = 11) {
  const s = w / n;
  const sag = (x: number) => 2 + 9 * Math.sin((x / w) * Math.PI);
  const flags = Array.from({ length: n }, (_, i) => {
    const a = i * s + s * 0.08;
    const b = (i + 1) * s - s * 0.08;
    const m = (a + b) / 2;
    const tip = sag(m) + s * 1.05;
    const inner = i % 3 === 1 ? C(m, sag(m) + s * 0.38, s * 0.13, BF) : i % 3 === 2 ? P(`M${n2(a + s * 0.12)} ${n2(sag(a) + s * 0.25)}H${n2(b - s * 0.12)}M${n2(a + s * 0.25)} ${n2(sag(a) + s * 0.5)}H${n2(b - s * 0.25)}`, NF) : '';
    return P(`M${n2(a)} ${n2(sag(a))}L${n2(b)} ${n2(sag(b))}L${n2(m)} ${n2(tip)}Z`, i % 3 === 0 ? BF : '') + inner;
  });
  return S(`0 0 ${w} ${n2(12 + s * 1.1)}`, G(0.8, `${P(`M0 2Q${w / 2} 20 ${w} 2`, NF)}${flags.join('')}`));
}
export const kite = (tail = 90) => S(`0 0 100 ${100 + tail}`, G(1.8, P('M50 2L96 46L50 100L4 46Z') + P('M50 2V100M4 46C30 24 70 24 96 46', NF) + P('M50 2L96 46L50 46ZM50 100L4 46H50Z', BF) + P(`M50 100C70 ${100 + tail * 0.3} 30 ${100 + tail * 0.6} 52 ${98 + tail}`, NF) + [0.3, 0.6, 0.88].map((k, i) => at(i === 0 ? 57 : i === 1 ? 46 : 46, 100 + tail * k, 1, P('M0 0L-10 -6V6ZM0 0L10 -6V6Z', BF), i * 30 - 20)).join('')));
export const bonfire = () => S('0 0 120 120', G(2, P('M60 4C66 24 92 38 90 66C89 84 78 96 60 96C42 96 31 84 30 66C29 52 38 46 40 34C46 38 48 44 49 50C56 38 60 22 60 4Z') + P('M61 42C64 54 76 60 75 74C74 86 68 92 60 92C52 92 45 86 45 76C45 66 52 64 54 56C57 60 58 62 58 66C61 58 62 50 61 42Z', BF) + P('M61 66C66 74 69 78 67 84C65 90 55 90 53 84C52 78 58 74 61 66Z') + P('M14 92L20 84L104 108L100 117Z') + P('M106 92L100 84L16 108L20 117Z') + E(17, 88, 4.6, 5.4) + E(103, 88, 4.6, 5.4)));
/** A paint splash; `seed` changes its shape, `open` leaves it as an outline with dots. */
export function splash(seed = 3, open = false) {
  let s = seed * 97 + 13;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const n = 15;
  const spikes = Array.from({ length: n }, () => 26 + rnd() * 18);
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = (i * 360) / n;
    const st = 360 / n;
    const [x0, y0] = pol(50, 50, 19, a - st / 2);
    const [xa, ya] = pol(50, 50, spikes[i], a - 5);
    const [xt, yt] = pol(50, 50, spikes[i] + 4, a);
    const [xb, yb] = pol(50, 50, spikes[i], a + 5);
    const [x1, y1] = pol(50, 50, 19, a + st / 2);
    d += `${i ? 'L' : 'M'}${n2(x0)} ${n2(y0)}Q${n2(pol(50, 50, 22, a - 2)[0])} ${n2(pol(50, 50, 22, a - 2)[1])} ${n2(xa)} ${n2(ya)}Q${n2(xt)} ${n2(yt)} ${n2(xb)} ${n2(yb)}Q${n2(pol(50, 50, 22, a + 2)[0])} ${n2(pol(50, 50, 22, a + 2)[1])} ${n2(x1)} ${n2(y1)}`;
  }
  const drops = Array.from({ length: 9 }, () => C(...pol(50, 50, 42 + rnd() * 6, rnd() * 360), 0.9 + rnd() * 2, open ? 'fill="#fff" stroke="#000" stroke-width="1"' : BF)).join('');
  const dots = open ? ring(8, (a) => C(...pol(50, 50, 13, a), 1.4, BF)) + C(50, 50, 2, BF) + ring(5, (a) => C(...pol(50, 50, 7, a), 1.2, BF)) : '';
  return S('0 0 100 100', `<path d="${d}Z" ${open ? 'fill="#fff" stroke="#000" stroke-width="1.3"' : BF} stroke-linejoin="round"/>${drops}${dots}`);
}
export const pichkari = () => S('0 0 120 60', G(1.6, R(34, 22, 56, 18, 'rx="3"') + P('M90 26H100L112 29V33L100 36H90Z', BF) + P('M34 31H12', NF) + R(4, 20, 8, 22, 'rx="3"') + R(46, 40, 10, 14, 'rx="3"') + P('M44 22V40M54 22V40M64 22V40M74 22V40', NF)));
export const snowflake = () => S('0 0 100 100', G(2.6, ring(6, (d) => at(50, 50, 1, P('M0 0V-46M0 -16L-9 -25M0 -16L9 -25M0 -28L-10 -38M0 -28L10 -38', NF), d)) + C(50, 50, 5, BF)));
export const xmasTree = () =>
  S('0 0 120 160', G(1.8, R(52, 132, 16, 22, BF) + P('M60 78L106 130C96 138 86 128 78 136C70 142 66 130 60 136C54 142 48 130 42 136C34 128 24 138 14 130Z') + P('M60 46L96 92C88 98 80 90 74 97C68 102 64 92 60 97C55 102 50 92 46 97C40 90 32 98 24 92Z') + P('M60 20L84 54C78 59 72 53 68 58C64 62 62 55 60 58C57 62 54 55 51 58C48 53 42 59 36 54Z')) + at(60, 15, 1, P('M0 -14L3.6 -4L14 -4L5.6 2.4L8.8 12.6L0 6.4L-8.8 12.6L-5.6 2.4L-14 -4L-3.6 -4Z', BF)) + K(C(54, 44, 2.6) + C(66, 76, 3) + C(48, 80, 3) + C(60, 116, 3.4) + C(84, 118, 3.4) + C(36, 118, 3.4)) + P('M42 50C54 54 66 48 74 42M34 86C54 92 76 82 84 74M24 126C50 130 84 118 96 112', `${NF} stroke="#000" stroke-width="1.2" stroke-dasharray="0.1 4" stroke-linecap="round"`));
export const lotus = () => S('0 0 120 70', G(1.6, [-74, 74, -48, 48, -24, 24, 0].map((a) => at(60, 64, 1, P(petal(0, Math.abs(a) > 60 ? 50 : 58, 13)) + P(petal(8, Math.abs(a) > 60 ? 36 : 42, 5), NF), a)).join('')) + P('M14 66C40 70 80 70 106 66', `${NF} stroke="#000" stroke-width="1.8" stroke-linecap="round"`));
/** A person made of thick rounded strokes: head centre + limb paths. */
export const figure = (vb: string, head: [number, number, number], limbs: string, w = 11, extra = '') => S(vb, `${C(...head, BF)}${P(limbs, `${NF} stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`)}${extra}`);
export const runner = () => figure('0 0 120 130', [76, 14, 11], 'M66 36L50 68M50 68L72 86L62 116M50 68L36 92L10 96M66 38L88 56L106 46M64 38L40 40L28 58', 12);
export const yogi = () => figure('0 0 130 120', [65, 15, 12], 'M65 42V76M65 42L38 62L24 84M65 42L92 62L106 84M62 82L24 98L70 106M68 82L106 98L60 106', 12);
export const dancer = () => figure('0 0 110 130', [56, 14, 10], 'M56 34V62M56 36L32 30L24 8M56 36L82 44L96 26M50 70L38 92L44 122M62 70L82 84L70 108', 9, P('M56 56C72 60 88 78 92 90C72 98 40 98 20 90C24 78 40 60 56 56Z', BF) + P('M28 86C46 92 66 92 84 86', `${NF} stroke="#fff" stroke-width="2"`));
export const batsman = () => figure('0 0 130 130', [54, 16, 11], 'M52 38L46 70M46 70L66 92L64 122M46 70L30 94L20 122M52 40L74 52L88 44', 12, P('M84 46L92 40L118 78L108 86Z', BF));
const cakeBody = G(1.8, P('M10 62H90V92H10Z') + P('M22 40H78V62H22Z') + P('M10 64C14 76 20 76 23 68C27 78 34 78 37 68C40 76 47 76 50 68C53 78 60 78 63 68C66 76 74 76 77 68C80 76 88 76 90 64V62H10Z', BF) + P('M22 42C25 50 30 50 33 45C36 52 42 52 45 45C48 50 54 50 56 45C59 52 65 52 68 45C71 50 76 50 78 42V40H22Z', BF) + P('M4 92H96V97H4Z') + [34, 50, 66].map((x) => R(x - 2.4, 22, 4.8, 18) + P(`M${x} 19C${x - 5} 15 ${x - 2} 9 ${x} 5C${x + 2} 9 ${x + 5} 15 ${x} 19Z`, BF)).join(''));
export const cake = () => S('0 0 100 100', cakeBody);
export const gift = () => S('0 0 100 100', G(2, R(12, 46, 76, 48) + R(6, 32, 88, 16) + R(43, 32, 14, 62, BF) + P('M50 32C36 30 20 24 24 12C28 2 44 8 50 32C56 8 72 2 76 12C80 24 64 30 50 32Z') + P('M50 32C42 26 32 24 33 16M50 32C58 26 68 24 67 16', NF)));
export const cradle = () => S('0 0 130 120', G(1.9, P('M10 8H120M20 8L8 116M110 8L122 116M20 8L34 116M110 8L96 116', NF) + P('M65 8L36 60M65 8L94 60', NF) + P('M26 58H104C104 82 90 94 65 94C40 94 26 82 26 58Z') + P('M26 58C34 68 40 60 46 66C52 72 58 62 65 68C72 62 78 72 84 66C90 60 96 68 104 58Z', BF) + C(44, 52, 9) + P('M52 58C60 46 92 46 98 58Z') + P('M38 78C52 86 78 86 92 78', NF)) + K(C(41, 51, 1.2) + C(47, 51, 1.2) + C(65, 8, 4)));
/** An open palm with mehndi. */
export const hand = () =>
  S('0 0 110 160', G(1.8, P('M30 158L26 112C12 98 4 84 3 74C2 66 11 64 15 71L26 88L22 34C21 24 34 23 36 33L41 66L42 16C42 5 56 5 56 16L58 66L66 22C68 12 81 14 79 25L74 72L87 46C92 37 103 43 99 53L86 92C84 110 82 120 80 128L80 158Z') + P('M30 136H80M30 142H80M30 154H80', NF)) + at(55, 98, 0.235, mandalaBody(3)) + K([[29.5, 36], [30.5, 46], [49, 18], [49, 29], [49.4, 40], [72, 26], [70, 37], [67.5, 48], [91, 51], [87, 61]].map(([x, y]) => C(x, y, 2.4)).join('') + [36, 44, 52, 60, 68, 75].map((x) => `<path d="M${x} 144l3 4l-3 4l-3 -4Z"/>`).join('')));
export const guitar = () => S('0 0 80 200', G(1.9, P('M35 10H45L44 104H36Z') + P('M33 2H47V24H33Z', BF) + P('M40 98C58 92 62 108 58 118C54 128 76 136 74 164C72 190 54 196 40 196C26 196 8 190 6 164C4 136 26 128 22 118C18 108 22 92 40 98Z') + C(40, 138, 11, BF) + R(27, 168, 26, 5, BF) + P('M38 24V168M42 24V168', `${NF} stroke-width="0.9"`) + P('M36 40H44M36 54H44M36 68H44M36 82H44', NF)) + K([6, 13, 20].map((y) => C(30, y, 2.4) + C(50, y, 2.4)).join('')));
export const tabla = () => S('0 0 150 80', G(1.8, P('M8 22C4 50 12 74 40 76C68 74 76 50 72 22Z') + E(40, 22, 32, 11) + E(40, 22, 22, 7.4) + E(38, 21, 10, 3.6, BF) + P('M10 36L18 31L26 37L34 32L42 38L50 32L58 37L66 31L71 36', NF) + P('M90 24L84 70C96 77 126 77 138 70L132 24Z') + E(111, 24, 21, 8) + E(111, 24, 14, 5) + E(111, 24, 7, 2.6, BF) + P('M89 32L96 66M97 34L103 70M111 35V73M125 34L119 70M133 32L126 66', NF)));
export const trophy = () => S('0 0 100 120', G(2.2, P('M26 14C4 10 4 44 32 50M74 14C96 10 96 44 68 50', NF) + P('M24 6H76C78 40 68 62 50 64C32 62 22 40 24 6Z') + P('M44 64H56L58 86H42Z') + P('M30 86H70V98H30Z', BF) + P('M22 98H78V110H22Z')) + at(50, 33, 1.1, P('M0 -14L3.6 -4L14 -4L5.6 2.4L8.8 12.6L0 6.4L-8.8 12.6L-5.6 2.4L-14 -4L-3.6 -4Z', BF)));
export const wicket = () => S('0 0 110 130', G(1.8, [30, 50, 70].map((x) => R(x - 3.5, 20, 7, 104, 'rx="3"')).join('') + R(25, 13, 23, 5, 'rx="2.5"') + R(52, 13, 23, 5, 'rx="2.5"') + at(84, 66, 1, P('M-3 -60H3V-34H-3Z', BF) + P('M-9 -34H9L10 44C10 54 -10 54 -10 44Z') + P('M0 -24V46', NF), 24) + C(18, 110, 14)) + P('M10 99C18 104 22 114 18 124M14 97C22 102 27 112 24 122', `${NF} stroke="#000" stroke-width="1.3" stroke-dasharray="2.4 1.8"`));
const chessBase = P('M18 86H62L66 98H14Z') + P('M26 86C32 70 32 56 30 46H50C48 56 48 70 54 86Z');
export const chessKing = () => S('0 0 80 100', G(2.2, `${chessBase}${P('M20 24C28 16 36 20 40 26C44 20 52 16 60 24C64 32 56 42 52 46H28C24 42 16 32 20 24Z')}${P('M40 22V2M33 9H47', NF)}`));
export const chessPawn = () => S('0 0 80 100', K(P('M18 86H62L66 98H14Z') + P('M26 82C34 70 34 60 32 50H24V44H56V50H48C46 60 46 70 54 82Z') + C(40, 30, 14)));
export const chessKnight = () => S('0 0 80 100', G(2.2, P('M18 86H62L66 98H14Z') + P('M24 82C22 64 38 58 40 46C32 48 26 54 20 54C12 54 10 46 14 42L28 24C28 18 32 14 34 8L42 16C62 18 68 44 60 82Z') + P('M46 20C58 30 58 56 54 78', NF)) + C(33, 29, 2.4, BF));
/** Stage curtains, drawn back, for a w × h space. */
export function curtains(w: number, h: number) {
  const folds: string[] = [];
  for (let i = 0; i <= 7; i += 1) {
    const x = i * w * 0.026;
    folds.push(`M${n2(x)} 0C${n2(x)} ${n2(h * 0.3)} ${n2(x * 0.55)} ${n2(h * 0.45)} ${n2(x * 0.35)} ${n2(h * 0.56)}C${n2(x * 0.5)} ${n2(h * 0.7)} ${n2(x * 0.62)} ${n2(h * 0.85)} ${n2(x * 0.66)} ${n2(h)}`);
  }
  const side = `<path d="${folds.join('')}" fill="none" stroke="#000" stroke-width="0.7"/><path d="M0 ${n2(h * 0.54)}H${n2(w * 0.075)}V${n2(h * 0.575)}H0Z" fill="#000"/>`;
  const val: string[] = [];
  const nS = 7;
  for (let i = 0; i < nS; i += 1) {
    const x = (i * w) / nS;
    const s = w / nS;
    for (let k = 0; k < 4; k += 1) val.push(`<path d="M${n2(x)} ${n2(k * 1)}Q${n2(x + s / 2)} ${n2(8 + k * 7)} ${n2(x + s)} ${n2(k * 1)}" fill="none" stroke="#000" stroke-width="${k === 3 ? 1.2 : 0.6}"/>`);
    if (i) val.push(P(`M${n2(x)} 0L${n2(x - 2.4)} 17H${n2(x + 2.4)}Z`, BF));
  }
  return S(`0 0 ${w} ${h}`, `${side}<g transform="translate(${w} 0) scale(-1 1)">${side}</g>${val.join('')}`);
}
export const sapling = () => S('0 0 100 110', G(2, P('M50 84C50 62 50 44 50 28', `${NF} stroke-width="3"`) + P('M50 58C30 58 18 46 16 28C36 28 50 38 50 58Z') + P('M50 42C52 22 66 12 86 12C86 32 72 44 50 42Z') + P('M50 58L26 36M50 42L76 20', NF) + P('M14 84C24 70 76 70 86 84Z', BF) + P('M6 86H94L84 104C60 110 40 110 16 104Z')));
export const tap = () => S('0 0 110 120', G(2.2, P('M4 34H44V24H36V14H70V24H62V34C86 34 98 46 98 70H76C76 62 72 58 62 58H4Z') + P('M30 6H76V14H30Z', BF) + R(0, 28, 8, 36, BF) + R(72, 70, 30, 7, BF)) + at(87, 108, 1, P('M0 -22C7 -10 10 -6 10 1C10 7 5 11 0 11C-5 11 -10 7 -10 1C-10 -6 -7 -10 0 -22Z', BF)));
export const helmet = () => S('0 0 130 110', G(2.4, P('M8 78C2 36 32 6 68 6C102 6 124 32 122 62L118 76L76 76C66 78 62 86 62 98H20C12 94 10 88 8 78Z') + P('M122 54L70 46C60 46 56 54 60 62C64 72 76 74 118 74Z', BF) + P('M20 26C40 42 90 38 110 28', NF) + P('M62 98C72 104 88 102 98 92', NF)) + P('M72 52L100 57', 'stroke="#fff" stroke-width="3" stroke-linecap="round"'));
export const carryBag = (crossed = false) => S('0 0 110 120', G(2.2, P('M34 42C34 4 76 4 76 42', NF) + P('M18 38H92L102 114H8Z') + P('M42 42C42 18 68 18 68 42', NF)) + (crossed ? `<path d="M96 14L14 108" stroke="#fff" stroke-width="13"/><path d="M96 14L14 108" stroke="#000" stroke-width="7"/><circle cx="55" cy="62" r="52" fill="none" stroke="#000" stroke-width="6"/>` : ''));
export const bin = (mark: 'leaf' | 'bottle' | 'bolt') =>
  S('0 0 100 130', G(2.2, P('M16 34H84L76 126H24Z') + R(8, 22, 84, 12, `rx="3" ${BF}`) + P('M38 22V12H62V22', NF)) + (mark === 'leaf' ? P('M34 96C28 64 52 56 70 56C72 82 58 100 34 96ZM34 96C42 84 50 74 60 66', `${BF} stroke="#fff" stroke-width="2"`) : mark === 'bottle' ? P('M44 50H56V58L62 68V108H38V68L44 58Z', BF) + R(38, 78, 24, 12, 'fill="#fff" stroke="#000" stroke-width="2"') : P('M56 48L36 82H48L42 110L66 74H53Z', BF)));
export const votingHand = () => S('0 0 100 150', G(2.2, P('M22 148V106C12 98 8 86 10 76C12 66 20 70 24 78L32 88V18C32 5 50 5 50 18V66C52 58 64 58 65 68C67 61 78 62 79 71C82 65 91 67 91 76C90 100 86 116 78 126V148Z') + P('M50 66V84M65 68V86M79 71V88M22 138H78M32 96C44 100 60 98 70 92', NF) + P('M36 18C36 9 46 9 46 18V26H36Z')) + R(39.4, 24, 3.4, 15, BF));
export const pawPrint = () => S('0 0 100 90', K(E(50, 62, 24, 20) + E(18, 40, 9, 13, 'transform="rotate(-20 18 40)"') + E(82, 40, 9, 13, 'transform="rotate(20 82 40)"') + E(37, 18, 9.5, 14) + E(63, 18, 9.5, 14)));
export const dog = () => S('0 0 120 120', G(2.2, P('M30 30C40 20 80 20 90 30C96 50 96 80 82 98C72 110 48 110 38 98C24 80 24 50 30 30Z') + P('M32 26C18 18 6 34 8 60C10 76 22 80 28 68C26 52 30 40 36 30Z', BF) + P('M88 26C102 18 114 34 112 60C110 76 98 80 92 68C94 52 90 40 84 30Z', BF) + E(60, 84, 20, 16) + P('M60 84V94M60 94C54 102 46 98 46 94M60 94C66 102 74 98 74 94', NF)) + K(C(46, 56, 4.4) + C(74, 56, 4.4) + P('M50 74C52 70 68 70 70 74C70 82 62 85 60 85C58 85 50 82 50 74Z')));
export const birds = () => S('0 0 120 70', K([[30, 24, 1], [78, 16, 0.75], [62, 44, 1.15], [100, 46, 0.6]].map(([x, y, s]) => at(x, y, s, '<path d="M0 6C-6 -6 -16 -10 -26 -8C-18 -4 -12 2 -6 9C-4 14 0 15 4 13C14 8 20 0 26 -12C16 -12 6 -6 0 6Z"/>')).join('')));
export const openBook = () => S('0 0 120 76', G(1.9, P('M60 16C46 4 22 4 6 10V66C22 60 46 60 60 72C74 60 98 60 114 66V10C98 4 74 4 60 16Z') + P('M60 16V72M16 22C28 18 40 20 50 26M16 34C28 30 40 32 50 38M16 46C28 42 40 44 50 50M104 22C92 18 80 20 70 26M104 34C92 30 80 32 70 38M104 46C92 42 80 44 70 50', NF)));
export const bed = () => S('0 0 130 84', G(2, P('M8 8V78M122 36V78', `${NF} stroke-width="5"`) + R(10, 46, 112, 18) + P('M10 34C10 28 16 26 24 26H44C50 26 52 30 52 34V46H10Z', BF) + P('M52 46C60 34 112 32 122 46Z')));
export const truck = () => S('0 0 150 90', G(2, R(4, 10, 86, 58) + P('M90 28H118L140 48V68H90Z') + P('M98 36H114L128 50H98Z', BF) + C(32, 70, 12) + C(114, 70, 12)) + K(C(32, 70, 4.4) + C(114, 70, 4.4)) + P('M20 26H74M20 38H60', 'stroke="#000" stroke-width="2.4"'));
export const eyeArt = () => S('0 0 140 70', G(2.4, P('M4 36C30 2 110 2 136 36C110 68 30 68 4 36Z') + C(70, 36, 21) + C(70, 36, 10, BF)) + C(75, 31, 3.4, 'fill="#fff"'));
export const mic = () => S('0 0 60 110', G(2.2, R(16, 4, 28, 50, 'rx="14"') + P('M6 38C6 72 54 72 54 38M30 64V96M14 100H46', NF) + P('M17 18H43M16 28H44M17 38H43', NF)));
export const rings = () => S('0 0 120 80', `<g fill="none" stroke="#000" stroke-width="5"><circle cx="44" cy="50" r="26"/><circle cx="76" cy="50" r="26"/></g>${G(1.8, P('M44 24L32 12L37 4H51L56 12Z') + P('M32 12H56M39 12L44 24L49 12', NF))}`);
/** Two hands joined in namaste. */
export const namaste = () => S('0 0 100 130', G(2, P('M50 6C42 10 34 44 30 70C22 78 12 92 6 108L28 126C36 112 46 108 50 96Z') + P('M50 6C58 10 66 44 70 70C78 78 88 92 94 108L72 126C64 112 54 108 50 96Z') + P('M50 6V96M30 70C36 74 40 80 40 90M70 70C64 74 60 80 60 90', NF) + P('M10 102L32 120M90 102L68 120', `${NF} stroke-width="4"`)));
/** Boat race boat, 200 × 50. */
export const boat = () => S('0 0 200 56', G(1.8, P('M4 6C10 30 40 44 100 44C150 44 176 34 196 2C190 20 160 30 100 30C50 30 20 24 4 6Z', BF) + [44, 64, 84, 104, 124, 144].map((x) => C(x, 15, 4.4, BF) + P(`M${x} 20V29M${x} 22L${x + 10} 30L${x - 6} 50`, NF)).join('')));
/** Plain lamp post of numbers: laurel branch (one side). */
export const branch = () => S('0 0 30 100', `${P('M26 98C10 80 6 40 18 4', `${NF} stroke="#000" stroke-width="1.6"`)}${K(Array.from({ length: 8 }, (_, i) => {
    const y = 90 - i * 11;
    const x = 20 - Math.sin((i / 8) * Math.PI) * 11;
    return E(x - 6, y - 3, 7, 2.9, `transform="rotate(38 ${n2(x - 6)} ${y - 3})"`) + E(x + 7, y - 6, 7, 2.9, `transform="rotate(-44 ${n2(x + 7)} ${y - 6})"`);
  }).join(''))}`);

export const marigoldArt = () => S('0 0 60 60', marigold(30, 30, 24));
/** Interlaced eight-point stars filling w × h. */
export function starLattice(w: number, h: number, cell = 11) {
  const nx = Math.round(w / cell);
  const ny = Math.max(1, Math.round(h / cell));
  const sx = w / nx;
  const sy = h / ny;
  const out: string[] = [];
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < ny; j += 1) {
      const x = (i + 0.5) * sx;
      const y = (j + 0.5) * sy;
      const a = Math.min(sx, sy) * 0.36;
      out.push(at(x, y, 1, `<path d="M${n2(-a)} ${n2(-a)}H${n2(a)}V${n2(a)}H${n2(-a)}Z" transform="rotate(45)"/>${P(`M${n2(-a)} ${n2(-a)}H${n2(a)}V${n2(a)}H${n2(-a)}Z`)}${C(0, 0, a * 0.42, BF)}`));
      if (i) out.push(P(`M${n2(i * sx)} ${n2(y - 1.3)}l1.3 1.3l-1.3 1.3l-1.3 -1.3Z`, BF));
      if (j) out.push(P(`M${n2(x)} ${n2(j * sy - 1.3)}l1.3 1.3l-1.3 1.3l-1.3 -1.3Z`, BF));
    }
  return S(`0 0 ${w} ${h}`, G(0.5, out.join(''), 'none'));
}
export const rocketLine = () => S('0 0 80 130', G(2.2, P('M40 4C60 22 64 48 60 84H20C16 48 20 22 40 4Z') + P('M40 4C48 11 53 19 56 28H24C27 19 32 11 40 4Z', BF) + C(40, 46, 9) + C(40, 46, 4, BF) + P('M20 58L4 86L20 80ZM60 58L76 86L60 80Z', BF) + P('M26 84H54L50 92H30Z') + P('M30 94C28 108 36 112 40 126C44 112 52 108 50 94Z') + P('M36 94C36 102 39 104 40 110C41 104 44 102 44 94Z', BF) + P('M26 68H54M25 76H55', NF)));
export const planet = () => S('0 0 120 80', G(2, C(60, 40, 27) + P('M35 32C48 38 74 32 85 30M34 48C50 52 72 48 86 44', NF) + C(52, 52, 4) + C(70, 24, 3, BF)) + P('M34 44C14 52 2 60 8 64C18 70 104 36 112 20C114 14 100 16 84 22', `${NF} stroke="#000" stroke-width="3" stroke-linecap="round"`));

export const star5 = (x: number, y: number, s: number) => icon('star', x, y, s, s);
/** A black strip with white text. */
export const slab = (text: string, x: number, y: number, w: number, h: number, size: number, o: Partial<TextEl> = {}): El[] => {
  const tx = fit(text, x + 2, y, w - 4, size, { color: WHITE, ...o });
  return [fill(x, y, w, h), { ...tx, y: y + (h - tx.size * 0.3528 * 1.16) / 2 }];
};
export type Parts = (El | El[])[];
export const flat = (parts: Parts) => parts.flat() as El[];


const CAT = 'Posters & invites' as const;
const W = 210;
const H = 297;
const SERIF = { font: 'serif' as const };
const COND = { font: 'condensed' as const };
const CAS = { font: 'casual' as const };

const FESTIVALS: CanvasTemplate[] = [
  {
    id: 'pro-diwali-mela',
    label: 'Diwali mela poster',
    category: CAT,
    audience: ['everyday', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Big rangoli, a row of diyas and the stalls list',
    tags: ['deepavali', 'diwali', 'mela', 'fair', 'society', 'rangoli'],
    build: () =>
      make('a4', 'Diwali mela', [
        t('Green Meadows Residents’ Association invites you to the', 15, 15, 180, 13, { align: 'center' }),
        fit('Diwali Mela', 12, 21, 186, 84, SERIF),
        mid('दीपावली मेला', 15, 53, 180, 26, { bold: true }),
        ...slab('SUNDAY  24 OCTOBER 2027  ·  4 PM TO 10 PM', 15, 69, 180, 14, 19),
        ...['Handmade diyas', 'Home-made sweets', 'Rangoli contest', 'Chaat and snacks', 'Antakshari 9 PM', 'Games for children'].flatMap((s, i) => [
          icon('star6', 22 + (i % 2) * 90, 91 + Math.floor(i / 2) * 11, 5),
          t(s, 31 + (i % 2) * 90, 89.6 + Math.floor(i / 2) * 11, 74, 16, { bold: true }),
        ]),
        hline(15, 126, 180, 0.5),
        t('Central Park, Gate 2, Sector 12, Indore', 15, 130, 180, 16, { align: 'center', bold: true }),
        t('Entry free. To book a stall (₹800) call Neha Joshi, 98765 43210', 15, 138.5, 180, 14.5, { align: 'center' }),
        ...[0, 1, 2, 3, 4].map((i) => art(diya(), 15 + i * 37.5, 152 + [10, 3, 0, 3, 10][i], 30, undefined, { name: 'Diya' })),
        art(halfMandala(0), 14, 198, 182, 91, { name: 'Rangoli' }),
      ]),
  },
  {
    id: 'pro-holi-milan',
    label: 'Holi milan poster',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Colour splashes round a tilted title',
    tags: ['holi', 'rang', 'colour', 'society party', 'thandai', 'होली'],
    build: () =>
      make('a4', 'Holi milan', [
        art(splash(5, true), 8, 4, 72, undefined, { name: 'Splash' }),
        art(splash(9), 138, 10, 62, undefined, { name: 'Splash' }),
        art(splash(2), 12, 150, 48, undefined, { name: 'Splash' }),
        art(splash(7, true), 138, 134, 64, undefined, { name: 'Splash' }),
        art(pichkari(), 86, 24, 54, undefined, { name: 'Pichkari', rot: -14 }),
        fit('HOLI', 20, 60, 170, 145, { ...CAS, rot: -4 }),
        fit('MILAN 2027', 40, 128, 120, 38, { ...CAS, rot: -4 }),
        t('Gulal, music, gujiya and thandai\nwith all your neighbours\nबुरा न मानो, होली है!', 58, 156, 84, 14.5, { align: 'center', bold: true, lineHeight: 1.3 }),
        rbox(15, 202, 180, 52, 6, 1.4),
        vline(75, 207, 42, 0.5),
        vline(135, 207, 42, 0.5),
        ...[
          ['WHEN', 'Mon, 22 March', '9 am to 1 pm'],
          ['WHERE', 'Club lawn', 'Shanti Residency'],
          ['BRING', 'Old clothes', 'Dry colours only'],
        ].flatMap(([a, b, c], i) => [
          mid(a, 17 + i * 60, 208, 56, 11, { bold: true, letterSpacing: 0.25 }),
          fit(b, 17 + i * 60, 219, 56, 20),
          fit(c, 17 + i * 60, 234, 56, 15, { bold: false }),
        ]),
        t('Use natural gulal. Save water. Ask before you colour anyone, and keep pets indoors.', 15, 260, 180, 12, { align: 'center' }),
        t('Cultural Committee: Ritu Malhotra 98765 43210', 15, 270, 180, 14, { align: 'center', bold: true }),
      ]),
  },
  {
    id: 'pro-navratri-garba',
    label: 'Garba night poster',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Dandiya sticks, nine nights with a theme each',
    tags: ['navratri', 'dandiya', 'garba', 'raas', 'nine nights', 'गरबा'],
    build: () => {
      const nights = ['30 Sep', '1 Oct', '2 Oct', '3 Oct', '4 Oct', '5 Oct', '6 Oct', '7 Oct', '8 Oct'];
      const theme = ['Aarti', 'Mirrors', 'Bandhani', 'Retro', 'Family', 'Kedia', 'Students', 'Best pair', 'Finale'];
      return make('a4', 'Garba night', [
        ...bandFrame(W, H, 8, 9, 'diamond'),
        t('UMIYA YUVAK MANDAL PRESENTS', 24, 25, 162, 12, { align: 'center', bold: true, letterSpacing: 0.2 }),
        art(mandala(1), 50, 32, 110, 110, { name: 'Mandala' }),
        makeShape({ kind: 'ellipse', x: 74, y: 56, w: 62, h: 62, fill: WHITE, stroke: BLACK, strokeW: 1.2 }),
        art(dandiya(), 80, 58, 50, undefined, { name: 'Dandiya' }),
        fit('Garba Nights', 24, 143, 162, 66, SERIF),
        mid('नवरात्रि महोत्सव 2027', 24, 172, 162, 22, { bold: true }),
        ...nights.flatMap((d, i) => {
          const x = 24 + i * 18;
          return [
            box(x, 187, 18, 30, 0.5),
            fill(x, 187, 18, 9),
            mid(`${i + 1}`, x, 188, 18, 15, { bold: true, color: WHITE }),
            mid(d, x, 199, 18, 10.5, { bold: true }),
            fit(theme[i], x + 0.5, 207, 17, 9.5, { bold: false }),
          ];
        }),
        t('8 pm to 11.30 pm  ·  Aarti at 8 sharp', 24, 223, 162, 19, { align: 'center', bold: true }),
        t('Patel Party Plot, Ring Road, Vadodara', 24, 234, 162, 17, { align: 'center' }),
        hline(44, 246, 122, 0.4),
        t('Season pass ₹900  ·  One night ₹150  ·  Under 10 free', 24, 250, 162, 15, { align: 'center', bold: true }),
        t('Traditional dress only. Passes: 98765 43210', 24, 260, 162, 15, { align: 'center' }),
      ]);
    },
  },
  {
    id: 'pro-ganesh-utsav',
    label: 'Ganesh utsav programme',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Ganpati under an arch with the daily programme',
    tags: ['ganpati', 'ganesh chaturthi', 'mandal', 'aarti', 'visarjan', 'गणपति'],
    build: () =>
      make('a4', 'Ganesh utsav', [
        art(jharokha(104, 150, 6, 62, 4, 1.4), 10, 10, 104, 150, { name: 'Arch', locked: true }),
        art(ganesha(), 28, 42, 68, undefined, { name: 'Ganesha' }),
        mid('॥ श्री गणेशाय नमः ॥', 20, 124, 84, 17, { bold: true }),
        ...[0, 1, 2].map((i) => art(modak(), 39 + i * 16.5, 134, 13, undefined, { name: 'Modak' })),
        t('गणपति बाप्पा\nमोरया!', 120, 14, 80, 32, { bold: true, lineHeight: 1.2 }),
        fit('Ganesh', 120, 50, 80, 62, { ...SERIF, align: 'left' }),
        fit('Utsav', 120, 72, 80, 62, { ...SERIF, align: 'left' }),
        hline(120, 101, 80, 1.6),
        t('4 to 14 September 2027', 120, 106, 80, 16, { bold: true }),
        t('Shivneri Mitra Mandal\nLane 5, Kothrud, Pune\n31st year', 120, 117, 80, 14, { lineHeight: 1.35 }),
        t('Aarti every day\n7.30 am and 7.30 pm', 120, 142, 80, 14, { bold: true, lineHeight: 1.25 }),
        ...slab('PROGRAMME', 10, 168, 190, 10, 15, { letterSpacing: 0.3 }),
        ...[
          ['Sat 4 Sep', 'Sthapana and pran pratishtha', '11.00 am'],
          ['Sun 5 Sep', 'Drawing competition, age 5 to 14', '10.00 am'],
          ['Tue 7 Sep', 'Atharvashirsha path by the ladies’ group', '6.00 pm'],
          ['Thu 9 Sep', 'Free health and eye check-up', '9.00 am'],
          ['Sat 11 Sep', 'Bhajan sandhya and mahaprasad', '7.00 pm'],
          ['Tue 14 Sep', 'Visarjan procession (eco-friendly tank)', '4.00 pm'],
        ].flatMap(([d, p, h], i) => [t(d, 12, 181.5 + i * 12, 34, 14.5, { bold: true }), t(p, 45, 181.5 + i * 12, 120, 14.5), t(h, 164, 181.5 + i * 12, 34, 14.5, { bold: true, align: 'right' }), hline(10, 190.4 + i * 12, 190, 0.35)]),
        t('Contributions and volunteers: Sanjay Kulkarni 98765 43210', 10, 258, 190, 15, { align: 'center', bold: true }),
        art(band(190, 12, 'petal'), 10, 274, 190, 12, { name: 'Border' }),
      ]),
  },
  {
    id: 'pro-durga-puja-days',
    label: 'Durga puja schedule',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Five days side by side, Shashthi to Dashami',
    tags: ['durga puja', 'pujo', 'pandal', 'bengali', 'ashtami', 'bhog'],
    build: () =>
      make('a4-land', 'Durga puja schedule', [
        art(quarterMandala(2), 8, 8, 50, 50, { name: 'Alpona' }),
        art(quarterMandala(2), 239, 8, 50, 50, { name: 'Alpona', flipX: true }),
        t('Uttarpara Sarbojanin Puja Committee', 60, 13, 177, 14, { align: 'center', bold: true }),
        fit('Sharad Utsav', 62, 21, 173, 62, SERIF),
        mid('Durga Puja 2027  ·  The five days of pujo', 60, 47, 177, 18, { italic: true, font: 'serif' }),
        ...[
          ['Shashthi', 'Bodhan', ['Idol unveiling 6 pm', 'Dhak contest', 'Agomoni 8 pm']],
          ['Saptami', 'Nabapatrika', ['Kola bou snan 6 am', 'Anjali 9 am', 'Children’s play 7 pm']],
          ['Ashtami', 'Sandhi puja', ['Kumari puja 9 am', 'Anjali 10 am', '108 lamps lit']],
          ['Navami', 'Maha aarti', ['Anjali 10 am', 'Khichuri bhog 1 pm', 'Dhunuchi 8 pm']],
          ['Dashami', 'Bisarjan', ['Sindoor khela 11 am', 'Procession 4 pm', 'Sweets and kolakuli']],
        ].flatMap(([d, s, l], i) => {
          const x = 10 + i * 55.8;
          return [
            rbox(x, 66, 53.8, 100, 4, i === 2 ? 1.8 : 0.7),
            art(i === 2 ? lotus() : diya(), x + 15, 71, 24, undefined, { name: 'Ornament' }),
            fit(d as string, x + 2, 90, 49.8, 24, SERIF),
            mid(s as string, x + 2, 101, 49.8, 13, { italic: true, font: 'serif' }),
            hline(x + 10, 110.5, 33.8, 0.5),
            t((l as string[]).join('\n\n'), x + 3, 115, 47.8, 14, { align: 'center', lineHeight: 1.12 }),
          ];
        }),
        t('Puja timings follow the panjika and are announced each morning.', 10, 171, 277, 12, { align: 'center' }),
        ...slab('Lake Ground, Salt Lake, Kolkata   ·   Bhog coupons: Mitali Sen 98765 43210', 10, 180, 277, 13, 16),
        art(band(277, 8, 'temple'), 10, 194, 277, 8, { name: 'Border' }),
      ]),
  },
  {
    id: 'pro-dahi-handi',
    label: 'Dahi handi contest',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Hanging matki, prizes and team rules for Janmashtami',
    tags: ['janmashtami', 'krishna', 'govinda', 'matki phod', 'दही हांडी'],
    build: () =>
      make('a4', 'Dahi handi', [
        art(bunting(194, 14), 8, 8, 194, undefined, { name: 'Bunting' }),
        art(matki(), 65, 29, 80, undefined, { name: 'Matki' }),
        art(feather(), 20, 38, 27, undefined, { name: 'Feather', rot: -14 }),
        art(feather(), 163, 38, 27, undefined, { name: 'Feather', rot: 14, flipX: true }),
        fit('DAHI HANDI', 10, 116, 190, 96, COND),
        mid('गोविंदा आला रे!', 10, 152, 190, 26, { bold: true }),
        ...slab('WEDNESDAY 25 AUGUST 2027  ·  3 PM', 10, 168, 190, 13, 20, COND),
        ...[
          ['1st', '₹21,000'],
          ['2nd', '₹11,000'],
          ['3rd', '₹5,100'],
        ].flatMap(([p, r], i) => [
          icon('burst', 10 + i * 64, 186, 24),
          mid(p, 10 + i * 64, 193.5, 24, 15, { bold: true, color: WHITE }),
          fit(r, 35 + i * 64, 190, 36, 24, { align: 'left' }),
          t('with trophy', 35 + i * 64, 200.5, 36, 12),
        ]),
        box(10, 216, 190, 42, 0.8),
        t('Team rules', 15, 218.5, 90, 16, { bold: true }),
        t('•  Helmets and safety belts are compulsory\n•  No climbers below the legal minimum age\n•  Medical team and crash mats at the ground\n•  Three tries of five minutes for each team', 15, 226.5, 180, 15, { lineHeight: 1.3 }),
        t('Azad Chowk, Thane West', 10, 264, 110, 21, { bold: true }),
        t('Team entry till 20 August. No fee.', 10, 275, 110, 15),
        t('Ganesh Patil\n98765 43210', 125, 264, 75, 17, { bold: true, align: 'right', lineHeight: 1.2 }),
      ]),
  },
  {
    id: 'pro-eid-milan',
    label: 'Eid milan invitation',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Crescent, hanging lanterns and a city of domes',
    tags: ['eid', 'ramzan', 'iftar', 'eid mubarak', 'dawat', 'ईद'],
    build: () =>
      make('a5', 'Eid milan', [
        box(6, 6, 136, 198, 1),
        box(8.4, 8.4, 131.2, 193.2, 0.4),
        art(lantern(36), 18, 8.5, 20, undefined, { name: 'Lantern' }),
        art(lantern(74), 36, 8.5, 17, undefined, { name: 'Lantern' }),
        art(lantern(36), 110, 8.5, 20, undefined, { name: 'Lantern' }),
        art(lantern(74), 95, 8.5, 17, undefined, { name: 'Lantern' }),
        art(crescent(), 58, 16, 34, undefined, { name: 'Crescent' }),
        fit('Eid Mubarak', 14, 60, 120, 48, SERIF),
        mid('You and your family are warmly invited\nto our Eid Milan dinner', 14, 82, 120, 14, { ...SERIF, italic: true, lineHeight: 1.3 }),
        art(dividerArt(), 44, 98, 60, undefined, { name: 'Divider' }),
        mid('Saturday, 13 March 2027', 14, 106, 120, 19, { bold: true }),
        mid('7.30 pm onwards', 14, 115, 120, 15),
        mid('Community Hall, Noor Manzil\nTolichowki, Hyderabad', 14, 125, 120, 15, { lineHeight: 1.3 }),
        mid('With love, Imran and Sana Qureshi  ·  98765 43210', 14, 142, 120, 12, { bold: true }),
        art(mosque(), 8.6, 156, 130.8, 45.8, { name: 'Domes' }),
      ]),
  },
  {
    id: 'pro-christmas-carnival',
    label: 'Christmas carnival',
    category: CAT,
    audience: ['everyday', 'teacher', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Tall tree on one side, programme on the other',
    tags: ['christmas', 'xmas', 'carol', 'santa', 'party', 'bada din'],
    build: () =>
      make('a4', 'Christmas carnival', [
        rbox(8, 8, 194, 281, 8, 1.4),
        ...[[20, 22, 15], [94, 16, 12], [16, 76, 10], [92, 84, 14], [183, 15, 12]].map(([x, y, s]) => art(snowflake(), x, y, s, undefined, { name: 'Snowflake' })),
        art(xmasTree(), 14, 42, 90, undefined, { name: 'Tree' }),
        ...[[18, 24], [50, 30], [78, 22]].map(([x, s]) => art(gift(), x, 176 - s + 12, s, undefined, { name: 'Gift' })),
        fit('MERRY', 110, 30, 84, 34, { ...SERIF, align: 'left', bold: false, letterSpacing: 0.12 }),
        fit('Christmas', 110, 43, 84, 60, { ...SERIF, align: 'left' }),
        fit('CARNIVAL', 110, 62, 84, 34, { ...SERIF, align: 'left', bold: false, letterSpacing: 0.12 }),
        hline(110, 79, 84, 1.4),
        ...[
          ['4.00 pm', 'Games and craft stalls open'],
          ['5.00 pm', 'Santa meets the children'],
          ['5.30 pm', 'Nativity play, Classes 3 to 5'],
          ['6.30 pm', 'Carol singing by candlelight'],
          ['7.15 pm', 'Plum cake and hot chocolate'],
        ].flatMap(([h, p], i) => [t(h, 110, 84 + i * 20, 84, 15, { bold: true }), t(p, 110, 91 + i * 20, 84, 14), ...(i < 4 ? [hline(110, 101 + i * 20, 84, 0.35)] : [])]),
        ...slab('FRIDAY 24 DECEMBER 2027', 8, 200, 194, 18, 30, SERIF),
        fit('St. Mary’s School Ground, Panjim', 16, 226, 178, 26, { ...SERIF }),
        mid('Adults ₹50  ·  Children free  ·  Everyone is welcome', 16, 240, 178, 16),
        mid('Bring one wrapped toy or book for a child who needs it.', 16, 251, 178, 14, { italic: true, font: 'serif' }),
        mid('Stalls and choir: Anita D’Souza 98765 43210', 16, 268, 178, 15, { bold: true }),
      ]),
  },
  {
    id: 'pro-lohri-night',
    label: 'Lohri invitation',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Bonfire, folk border and a Punjabi greeting',
    tags: ['lohri', 'bonfire', 'punjabi', 'first lohri', 'baby', 'newly married'],
    build: () =>
      make('a5', 'Lohri invitation', [
        art(band(132, 9, 'tri'), 8, 8, 132, 9, { name: 'Border' }),
        art(band(132, 9, 'tri'), 8, 193, 132, 9, { name: 'Border', flipY: true }),
        mid('Sundar mundriye, ho!', 10, 22, 128, 16, { ...CAS, bold: true }),
        fit('Lohri Night', 10, 29, 128, 54, CAS),
        art(bonfire(), 43, 54, 62, undefined, { name: 'Bonfire' }),
        ...[[16, 68, 13], [27, 92, 9], [118, 68, 13], [111, 92, 9], [33, 62, 6], [109, 62, 6]].map(([x, y, s]) => star5(x, y, s)),
        mid('Come sing, dance and share rewri, gajak and peanuts as we celebrate baby Kabir’s first Lohri.', 16, 121, 116, 14, { lineHeight: 1.3 }),
        box(16, 143, 116, 28, 1),
        vline(74, 146, 22, 0.5),
        fit('Wed, 13 January', 17, 147, 56, 16),
        mid('7 pm, bonfire at 8', 17, 157, 56, 13),
        fit('House 42, Model Town', 75, 147, 56, 15),
        mid('Ludhiana', 75, 157, 56, 13),
        mid('Gurpreet and Simran Gill  ·  98765 43210', 12, 178, 124, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-kite-festival',
    label: 'Kite festival poster',
    category: CAT,
    audience: ['everyday', 'teacher', 'kids'],
    premium: true,
    presetId: 'a4',
    blurb: 'Kites flying across the page for Makar Sankranti',
    tags: ['makar sankranti', 'uttarayan', 'patang', 'pongal', 'til gud', 'पतंग'],
    build: () =>
      make('a4', 'Kite festival', [
        art(kite(120), 28, 14, 72, undefined, { name: 'Kite', rot: -18 }),
        art(kite(70), 122, 8, 38, undefined, { name: 'Kite', rot: 20 }),
        art(kite(60), 168, 56, 30, undefined, { name: 'Kite', rot: 12 }),
        art(kite(60), 94, 66, 24, undefined, { name: 'Kite', rot: -10 }),
        icon('cloud', 92, 34, 30, 18, { fill: '', stroke: BLACK, strokeW: 0.8 }),
        icon('cloud', 128, 106, 44, 24, { fill: '', stroke: BLACK, strokeW: 0.8 }),
        fit('KITE', 88, 128, 112, 110, { ...COND, align: 'right' }),
        fit('FESTIVAL', 62, 166, 138, 100, { ...COND, align: 'right' }),
        mid('पतंग उत्सव', 10, 181, 50, 24, { bold: true, align: 'left' }),
        hline(10, 207, 190, 1.8),
        fit('Thursday 14 January 2027', 10, 212, 190, 32, { align: 'left' }),
        t('10 am to 6 pm  ·  Riverfront Ground, Ahmedabad', 10, 227, 190, 17),
        ...['Best kite design', 'Longest in the air', 'Til-gud and undhiyu', 'Free kites, first 100'].flatMap((s, i) => [icon('diamond', 10 + (i % 2) * 96, 241 + Math.floor(i / 2) * 10, 6), t(s, 20 + (i % 2) * 96, 240.6 + Math.floor(i / 2) * 10, 84, 15, { bold: true })]),
        rbox(10, 264, 190, 22, 4, 1.2),
        t('Cotton thread only. Glass-coated and nylon manjha are not allowed: they kill birds and hurt riders.', 15, 267.5, 180, 14, { lineHeight: 1.2, align: 'center' }),
      ]),
  },
  {
    id: 'pro-onam-celebration',
    label: 'Onam celebration',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Pookalam, snake boat and the sadya timings',
    tags: ['onam', 'pookalam', 'sadya', 'kerala', 'vallam kali', 'malayali'],
    build: () =>
      make('a4', 'Onam celebration', [
        fit('Onam', 10, 12, 116, 104, { ...SERIF, align: 'left' }),
        t('Celebration\n2027', 128, 17, 72, 30, { ...SERIF, lineHeight: 1.2 }),
        hline(10, 53, 190, 0.6),
        art(mandala(3), 40, 58, 130, 130, { name: 'Pookalam' }),
        ...[[10, 60], [176, 60], [10, 164], [176, 164]].map(([x, y]) => art(lotus(), x, y, 24, undefined, { name: 'Lotus' })),
        art(boat(), 10, 190, 190, 40, { name: 'Snake boat' }),
        ...[
          ['9.30 am', 'Pookalam contest'],
          ['11.00 am', 'Thiruvathira dance'],
          ['12.30 pm', 'Onasadya on leaf'],
          ['3.00 pm', 'Tug of war'],
        ].flatMap(([h, p], i) => [fit(h, 10 + i * 48, 235, 45, 20, { align: 'left' }), t(p, 10 + i * 48, 244, 45, 13, { lineHeight: 1.15 })]),
        ...slab('Sunday 12 September 2027  ·  Town Hall, Coimbatore', 10, 258, 190, 13, 19),
        t('Sadya coupon ₹350. Book by 5 September: Lakshmi Nair 98765 43210', 10, 275, 190, 14, { align: 'center' }),
      ]),
  },
  {
    id: 'pro-independence-day',
    label: 'Independence Day event',
    category: CAT,
    audience: ['teacher', 'government', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Birds, bunting and the flag hoisting programme',
    tags: ['15 august', 'swatantrata diwas', 'republic day', '26 january', 'flag hoisting', 'स्वतंत्रता दिवस'],
    build: () =>
      make('a4', 'Independence Day', [
        art(bunting(190, 9), 10, 9, 190, undefined, { name: 'Bunting' }),
        fit('15', 12, 34, 84, 210, { ...COND, align: 'left' }),
        fit('AUGUST', 92, 46, 106, 62, { ...COND, align: 'left' }),
        fit('2027', 92, 70, 106, 50, { ...COND, align: 'left', bold: false }),
        t('स्वतंत्रता दिवस समारोह', 92, 92, 108, 21, { bold: true }),
        art(birds(), 110, 104, 88, undefined, { name: 'Birds' }),
        t('You are invited to our\nflag hoisting ceremony', 12, 124, 96, 20, { bold: true, lineHeight: 1.25 }),
        ...slab('SUNDAY  ·  BE SEATED BY 7.45 AM', 12, 157, 186, 13, 19, { letterSpacing: 0.06 }),
        ...[
          ['8.00', 'Flag hoisting, then the National Anthem'],
          ['8.15', 'March past by the four school houses'],
          ['8.40', 'Patriotic songs and a group dance'],
          ['9.10', 'Chief guest’s address and prize distribution'],
          ['9.40', 'Sweets for everyone'],
        ].flatMap(([h, p], i) => [t(h, 12, 176 + i * 15, 26, 22, { ...COND, bold: true }), vline(38, 176 + i * 15, 10, 1.2), t(p, 43, 177 + i * 15, 158, 16)]),
        hline(12, 254, 186, 0.5),
        fit('Saraswati Vidya Niketan, Station Road, Nashik', 12, 258, 186, 20),
        mid('Stand for the National Anthem. Please do not leave small flags on the ground.', 12, 272, 186, 14),
      ]),
  },
];

const INVITES: CanvasTemplate[] = [
  {
    id: 'pro-wedding-arch',
    label: 'Royal arch wedding card',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Traditional shubh vivah card under a jharokha arch',
    tags: ['shaadi', 'vivah', 'shubh vivah', 'marriage', 'wedding invitation', 'shadi card'],
    build: () =>
      make('a5', 'Wedding invitation', [
        art(jharokha(148, 210, 12, 84, 5, 1.2, 202), 0, 0, 148, 210, { name: 'Arch', locked: true }),
        art(quarterMandala(0), 6, 6, 24, 24, { name: 'Corner' }),
        art(quarterMandala(0), 118, 6, 24, 24, { name: 'Corner', flipX: true }),
        mid('॥ श्री गणेशाय नमः ॥', 34, 30, 80, 14, { bold: true }),
        art(kalash(), 65, 38, 18, undefined, { name: 'Kalash' }),
        mid('Smt. Kamla Devi and Shri Mohanlal Agrawal\nrequest the pleasure of your company\nat the wedding of their grandson', 24, 63, 100, 12, { ...SERIF, lineHeight: 1.35 }),
        fit('Aditya', 24, 82, 100, 42, { ...SERIF, italic: true }),
        mid('with', 24, 98, 100, 13, { ...SERIF, italic: true }),
        fit('Meenal', 24, 103, 100, 42, { ...SERIF, italic: true }),
        mid('daughter of Smt. Rekha and Shri Suresh Bansal', 24, 121, 100, 11.5, SERIF),
        art(dividerArt(), 44, 130, 60, undefined, { name: 'Divider' }),
        mid('Sunday, 21 November 2027', 24, 138, 100, 16, { ...SERIF, bold: true }),
        mid('Baraat 6 pm   ·   Pheras 9.15 pm', 24, 147, 100, 12.5, SERIF),
        mid('Hotel Rajwada Palace, Civil Lines, Jaipur', 24, 155, 100, 12.5, { ...SERIF, bold: true }),
        mid('Your blessings are the only gift we wish for.', 24, 167, 100, 11.5, { ...SERIF, italic: true }),
        art(band(112, 7, 'petal'), 18, 188.5, 112, 7, { name: 'Border' }),
        mid('RSVP  Agrawal family, 98765 43210', 24, 176, 100, 12, { ...SERIF, bold: true }),
      ]),
  },
  {
    id: 'pro-wedding-monogram',
    label: 'Modern wedding card',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Clean monogram design with plenty of air',
    tags: ['wedding', 'shaadi', 'minimal', 'church wedding', 'court marriage', 'reception'],
    build: () =>
      make('a5', 'Modern wedding card', [
        fit('R', 14, 10, 62, 150, { ...SERIF, align: 'left' }),
        fit('T', 72, 34, 62, 150, { ...SERIF, align: 'right', bold: false }),
        makeLine({ x: 30, y: 50, w: 88, h: 3, rot: -58, stroke: BLACK, strokeW: 0.7 }),
        hline(14, 99, 120, 0.7),
        t('Rhea Thomas\nTarun Mehra', 14, 105, 120, 29, { ...SERIF, lineHeight: 1.2 }),
        t('are getting married, and it will not be the same without you.', 14, 131, 112, 13.5, { lineHeight: 1.35 }),
        hline(14, 150, 120, 0.7),
        ...[
          ['DATE', 'Saturday\n11 December 2027'],
          ['TIME', 'Ceremony 4 pm\nDinner 7 pm'],
          ['PLACE', 'The Lake House\nFort Kochi'],
        ].flatMap(([a, b], i) => [t(a, 14 + i * 42, 155, 38, 10, { bold: true, letterSpacing: 0.25 }), t(b, 14 + i * 42, 161, 40, 11.5, { lineHeight: 1.35 })]),
        hline(14, 176, 120, 0.7),
        t('Kindly reply by 15 November\nrheaandtarun@example.com', 14, 181, 84, 12, { lineHeight: 1.35 }),
        art(rings(), 106, 179, 28, undefined, { name: 'Rings' }),
      ]),
  },
  {
    id: 'pro-wedding-functions',
    label: 'Wedding functions card',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Haldi, mehndi, sangeet and pheras with dress codes',
    tags: ['haldi', 'mehndi', 'sangeet', 'baraat', 'itinerary', 'shaadi programme'],
    build: () =>
      make('a5', 'Wedding functions', [
        ...bandFrame(148, 210, 6, 6, 'paisley', false),
        fit('Four Happy Days', 16, 17, 116, 36, SERIF),
        mid('Ishita weds Karan  ·  Udaipur, February 2027', 16, 32, 116, 13, { ...SERIF, italic: true }),
        ...[
          ['Haldi', 'Wed 10 Feb, 10 am', 'Poolside lawn', 'Wear yellow', marigoldArt()],
          ['Mehndi', 'Wed 10 Feb, 5 pm', 'Courtyard', 'Wear green', hand()],
          ['Sangeet', 'Thu 11 Feb, 7 pm', 'Lotus ballroom', 'Dance-ready', tabla()],
          ['Pheras', 'Fri 12 Feb, 6 pm', 'Lakeside mandap', 'Traditional', kalash()],
        ].flatMap(([n, d, p, w, a], i) => {
          const x = 16 + (i % 2) * 59;
          const y = 41 + Math.floor(i / 2) * 71.5;
          const wide = i === 2 ? 34 : i === 1 ? 17 : 22;
          return [
            rbox(x, y, 57, 69, 4, 0.8),
            art(a, x + 28.5 - wide / 2, y + (i === 2 ? 8 : 4), wide, undefined, { name: n }),
            fit(n, x + 2, y + 30, 53, 24, SERIF),
            mid(d, x + 2, y + 42, 53, 12, { bold: true }),
            mid(p, x + 2, y + 49, 53, 12),
            mid(w, x + 2, y + 57.5, 53, 12, { ...SERIF, italic: true }),
          ];
        }),
        mid('Shuttle from the hotel lobby 30 minutes before each event.\nFamily helpline: 98765 43210', 16, 184.5, 116, 11, { lineHeight: 1.25 }),
      ]),
  },
  {
    id: 'pro-nikah-invite',
    label: 'Nikah invitation',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Eight-point star pattern and a quiet, formal text',
    tags: ['nikah', 'walima', 'muslim wedding', 'shaadi', 'dawat'],
    build: () =>
      make('a5', 'Nikah invitation', [
        art(starLattice(132, 34), 8, 8, 132, 34, { name: 'Pattern' }),
        art(starLattice(132, 34), 8, 168, 132, 34, { name: 'Pattern' }),
        box(8, 8, 132, 194, 1.2),
        hline(8, 42, 132, 0.8),
        hline(8, 168, 132, 0.8),
        mid('In the name of Allah, the most Gracious, the most Merciful', 14, 48, 120, 11.5, { ...SERIF, italic: true }),
        mid('Mr. and Mrs. Anwar Siddiqui\ninvite you to the Nikah of their daughter', 14, 59, 120, 13, { ...SERIF, lineHeight: 1.35 }),
        fit('Zoya', 14, 73, 120, 40, SERIF),
        mid('and', 14, 91, 120, 13, { ...SERIF, italic: true }),
        fit('Faizan', 14, 97, 120, 40, SERIF),
        mid('son of Mr. and Mrs. Rashid Khan', 14, 114.5, 120, 12.5, SERIF),
        hline(54, 123.5, 40, 0.8),
        ...[
          ['NIKAH', 'Friday, 16 April 2027', 'After Asr, 5.15 pm', 'Masjid Hall, Aminabad'],
          ['WALIMA', 'Sunday, 18 April 2027', 'Dinner from 8 pm', 'Gulmohar Lawns, Lucknow'],
        ].flatMap(([a, b, c, d], i) => [
          mid(a, 12 + i * 63, 128, 61, 12, { bold: true, letterSpacing: 0.25 }),
          mid(b, 12 + i * 63, 135, 61, 12.5, { ...SERIF, bold: true }),
          mid(c, 12 + i * 63, 142, 61, 12, SERIF),
          mid(d, 12 + i * 63, 149, 61, 12, SERIF),
        ]),
        vline(74, 129, 25, 0.5),
        mid('Please reply to Hamza, 98765 43210', 14, 158.5, 120, 12, { ...SERIF, bold: true }),
      ]),
  },
  {
    id: 'pro-haldi-mehndi',
    label: 'Mehndi evening invite',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'square',
    blurb: 'Square card with a henna palm',
    tags: ['mehndi', 'haldi', 'henna', 'ladies sangeet', 'bride'],
    build: () =>
      make('square', 'Mehndi evening', [
        rbox(5, 5, 130, 130, 10, 1),
        rbox(7.6, 7.6, 124.8, 124.8, 8, 0.4),
        art(hand(), 14, 20, 50, undefined, { name: 'Henna hand' }),
        art(quarterMandala(1), 101, 7.6, 31, 31, { name: 'Corner', flipX: true }),
        t('Come sit,\nsing and get', 68, 29, 60, 15, { ...SERIF, italic: true, lineHeight: 1.25 }),
        fit('Mehndi', 68, 44, 60, 46, { ...SERIF, align: 'left' }),
        t('on your hands', 68, 62, 60, 15, { ...SERIF, italic: true }),
        hline(68, 73, 58, 0.8),
        t('for Ananya, our bride-to-be', 68, 77, 60, 12.5),
        t('Saturday 6 March 2027\n4 pm till the songs run out', 68, 85, 62, 13, { bold: true, lineHeight: 1.35 }),
        t('The Kapoors, 18 Lajpat Nagar\nNew Delhi  ·  98765 43210', 68, 101, 62, 12, { lineHeight: 1.35 }),
        t('Dress: greens and florals', 68, 116, 62, 12, { ...SERIF, italic: true }),
      ]),
  },
  {
    id: 'pro-save-the-date',
    label: 'Save the date card',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'greeting',
    blurb: 'A calendar month with your day circled',
    tags: ['save the date', 'wedding', 'calendar', 'announcement', 'engagement'],
    build: () => {
      const els: El[] = [
        fill(6, 6, 48, 54),
        fit('SAVE', 8, 10, 44, 36, { ...SERIF, color: WHITE }),
        mid('the', 8, 25, 44, 20, { ...SERIF, italic: true, color: WHITE }),
        fit('DATE', 8, 35, 44, 36, { ...SERIF, color: WHITE }),
        box(6, 6, 48, 93, 1),
        mid('Priyanka\n&\nVivek', 8, 65, 44, 20, { ...SERIF, lineHeight: 1.2 }),
        fit('December 2027', 62, 9, 78, 24, { ...SERIF }),
      ];
      const x0 = 62;
      const s = 78 / 7;
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => els.push(mid(d, x0 + i * s, 22, s, 11, { bold: true })));
      els.push(hline(x0, 29, 78, 0.6));
      for (let d = 1; d <= 31; d += 1) {
        const k = d + 1;
        const x = x0 + (k % 7) * s;
        const y = 32 + Math.floor(k / 7) * 9.6;
        if (d === 4) els.push(makeShape({ kind: 'heart', x: x - 0.6, y: y - 3, w: s + 1.2, h: 11.5, fill: BLACK }));
        els.push(mid(`${d}`, x, y, s, 13, { bold: d === 4, color: d === 4 ? WHITE : BLACK }));
      }
      els.push(hline(x0, 83, 78, 0.6), mid('Saturday, 4 December  ·  Mysuru', x0, 86, 78, 14, { bold: true }), mid('Formal invitation to follow', x0, 93.5, 78, 12, { ...SERIF, italic: true }));
      return make('greeting', 'Save the date', els);
    },
  },
  {
    id: 'pro-griha-pravesh',
    label: 'Griha pravesh invitation',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Door garland, kalash and the puja timings',
    tags: ['housewarming', 'griha pravesh', 'vastu puja', 'new home', 'गृह प्रवेश'],
    build: () =>
      make('a5', 'Griha pravesh', [
        // The doorway: garland across the top, pillars at the sides.
        art(toran(132, 4), 8, 8, 132, undefined, { name: 'Toran' }),
        box(8, 8, 9, 194, 0.8),
        box(131, 8, 9, 194, 0.8),
        ...[0, 1].flatMap((k) => Array.from({ length: 8 }, (_, i) => icon('diamond', 10 + k * 123, 52 + i * 18, 5, 9))),
        mid('गृह प्रवेश', 20, 48, 108, 32, { bold: true }),
        mid('Please bless our new home', 20, 63, 108, 15, { ...SERIF, italic: true }),
        art(kalash(), 57, 73, 34, undefined, { name: 'Kalash' }),
        mid('Sunita and Prakash Hegde', 20, 117, 108, 18, { bold: true }),
        mid('with Aarush and Diya', 20, 126, 108, 13),
        hline(44, 135, 60, 0.5),
        mid('Thursday, 20 May 2027', 20, 139, 108, 17, { bold: true }),
        ...leader('Vastu puja and havan', '7.30 am', 24, 150, 100, 13),
        ...leader('Lunch', '12.30 pm', 24, 158, 100, 13),
        mid('Flat 804, Shree Krupa Heights\nBanashankari 3rd Stage, Bengaluru', 20, 169, 108, 13, { lineHeight: 1.3 }),
        mid('No gifts please, only blessings.', 20, 183, 108, 12, { ...SERIF, italic: true }),
        mid('98765 43210', 20, 191, 108, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-satyanarayan-katha',
    label: 'Satyanarayan katha (Hindi)',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Hindi puja invitation with a temple border',
    tags: ['satyanarayan', 'katha', 'puja', 'prasad', 'pooja', 'सत्यनारायण कथा', 'hindi'],
    build: () =>
      make('a5', 'Satyanarayan katha', [
        ...bandFrame(148, 210, 7, 7, 'temple'),
        mid('॥ ॐ नमो भगवते वासुदेवाय ॥', 20, 23, 108, 14, { bold: true }),
        art(lotus(), 52, 32, 44, undefined, { name: 'Lotus' }),
        mid('श्री सत्यनारायण\nव्रत कथा', 20, 61, 108, 29, { bold: true, lineHeight: 1.3 }),
        mid('आप सपरिवार सादर आमंत्रित हैं', 20, 92, 108, 15, { bold: true }),
        mid('हमारे निवास पर भगवान श्री सत्यनारायण की\nकथा एवं पूजन का आयोजन किया जा रहा है।\nकृपया पधारकर कथा श्रवण करें\nएवं प्रसाद ग्रहण करें।', 20, 101, 108, 13.5, { lineHeight: 1.4 }),
        box(24, 131, 100, 32, 0.6),
        ...[
          ['दिनांक', 'रविवार, 21 मार्च 2027'],
          ['कथा', 'सायं 4 बजे से'],
          ['आरती एवं प्रसाद', 'सायं 6:30 बजे'],
        ].flatMap(([a, b], i) => [t(a, 28, 133.5 + i * 9.8, 38, 13, { bold: true }), t(b, 66, 133.5 + i * 9.8, 56, 13)]),
        mid('स्थान: 27, शास्त्री नगर, भोपाल', 20, 167, 108, 14, { bold: true }),
        mid('निवेदक: रमेश चन्द्र दुबे एवं परिवार\n98765 43210', 20, 176, 108, 13, { lineHeight: 1.35 }),
      ]),
  },
  {
    id: 'pro-naamkaran',
    label: 'Naming ceremony card',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Cradle and soft clouds for a new baby',
    tags: ['naamkaran', 'namkaran', 'baby', 'cradle ceremony', 'barsa', 'chhathi', 'annaprashan'],
    build: () =>
      make('a5', 'Naming ceremony', [
        rbox(7, 7, 134, 196, 16, 1),
        rbox(9.6, 9.6, 128.8, 190.8, 14, 0.5, { dash: true }),
        icon('cloud', 18, 22, 28, 16, { fill: '', stroke: BLACK, strokeW: 0.7 }),
        icon('cloud', 104, 32, 24, 14, { fill: '', stroke: BLACK, strokeW: 0.7 }),
        ...[[24, 48, 6], [118, 56, 6], [20, 78, 4], [126, 80, 4]].map(([x, y, s]) => star5(x, y, s)),
        art(cradle(), 42, 20, 64, undefined, { name: 'Cradle' }),
        mid('Ten tiny fingers, ten tiny toes,\nand now a name!', 16, 84, 116, 15, { ...CAS, lineHeight: 1.3 }),
        fit('Naming Ceremony', 14, 101, 120, 40, CAS),
        mid('of our baby girl, born 9 July 2027', 16, 118, 116, 14),
        hline(50, 128, 48, 0.8),
        mid('Sunday, 8 August 2027', 16, 133, 116, 19, { bold: true }),
        mid('Cradle songs 11 am  ·  Lunch 1 pm', 16, 143, 116, 14),
        mid('Deshpande House, 6 Tilak Road\nNagpur', 16, 153, 116, 14, { lineHeight: 1.3 }),
        rbox(28, 171, 92, 20, 5, 0.9),
        mid('Her name begins with the letter A.\nBring your best guess!', 29, 173.5, 90, 14, { ...CAS, lineHeight: 1.25 }),
      ]),
  },
  {
    id: 'pro-mata-ki-chowki',
    label: 'Mata ki chowki (Hindi)',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Jagran poster in Hindi with singers and bhandara',
    tags: ['jagran', 'jagrata', 'mata rani', 'bhajan', 'navratri', 'माता की चौकी', 'hindi'],
    build: () =>
      make('a4', 'Mata ki chowki', [
        art(toran(194, 7), 8, 8, 194, undefined, { name: 'Toran' }),
        mid('॥ जय माता दी ॥', 15, 47, 180, 26, { bold: true }),
        mid('विशाल', 15, 58, 180, 24, { bold: true }),
        mid('भगवती जागरण', 10, 74, 190, 66, { bold: true }),
        ...[10, 160].map((x) => art(kalash(), x, 108, 40, undefined, { name: 'Kalash' })),
        art(lotus(), 62, 107, 86, undefined, { name: 'Lotus' }),
        ...slab('शनिवार, 9 अक्टूबर 2027', 10, 161, 190, 17, 28),
        ...[
          ['ज्योति प्रचंड', 'रात्रि 8 बजे'],
          ['भजन संध्या', 'रात्रि 9 बजे से'],
          ['तारा रानी की कथा', 'प्रातः 4 बजे'],
          ['आरती एवं प्रसाद', 'प्रातः 5 बजे'],
        ].flatMap(([a, b], i) => [
          box(10 + i * 47.5, 183, 47.5, 26, 0.6),
          mid(a, 11 + i * 47.5, 186, 45.5, 14.5, { bold: true }),
          mid(b, 11 + i * 47.5, 196.5, 45.5, 13.5),
        ]),
        mid('भजन गायक: पंकज शर्मा एवं पार्टी, करनाल', 10, 215, 190, 18, { bold: true }),
        mid('स्थान: रामलीला मैदान, सेक्टर 7, अम्बाला', 10, 226, 190, 17),
        hline(10, 238, 190, 0.5),
        mid('अगले दिन दोपहर 12 बजे से भंडारा। आप सभी सपरिवार सादर आमंत्रित हैं।', 10, 242, 190, 14.5),
        mid('निवेदक: श्री दुर्गा सेवा समिति  ·  98765 43210', 10, 252, 190, 16, { bold: true }),
        art(band(194, 20, 'petal', 12), 8, 268, 194, 20, { name: 'Border' }),
      ]),
  },
  {
    id: 'pro-bhandara-hindi',
    label: 'Bhandara poster (Hindi)',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Landscape sign to paste at the gate or road',
    tags: ['bhandara', 'langar', 'prasad', 'hanuman jayanti', 'free food', 'भंडारा', 'hindi'],
    build: () =>
      make('a4-land', 'Bhandara', [
        ...bandFrame(297, 210, 8, 10, 'paisley'),
        art(namaste(), 32, 48, 52, undefined, { name: 'Namaste' }),
        mid('आपका स्वागत है', 24, 122, 68, 18, { bold: true }),
        mid('॥ जय श्री राम ॥', 98, 26, 172, 20, { bold: true }),
        mid('विशाल भंडारा', 94, 36, 180, 78, { bold: true }),
        mid('प्रसाद ग्रहण करने के लिए अवश्य पधारें', 98, 75, 172, 20),
        ...slab('मंगलवार, 20 अप्रैल 2027', 98, 91, 172, 19, 30),
        mid('दोपहर 12 बजे से प्रभु इच्छा तक', 98, 115, 172, 22, { bold: true }),
        mid('पूड़ी  ·  सब्ज़ी  ·  बूंदी  ·  शरबत', 98, 128, 172, 18),
        hline(28, 143, 241, 0.6),
        mid('स्थान: हनुमान मंदिर, पुरानी मंडी, आगरा', 28, 147, 241, 23, { bold: true }),
        mid('आयोजक: बजरंग सेवा मंडल एवं समस्त क्षेत्रवासी  ·  98765 43210', 28, 160, 241, 16),
        mid('कृपया जूठन न छोड़ें। पत्तल कूड़ेदान में ही डालें।', 28, 172, 241, 15),
      ]),
  },
  {
    id: 'pro-space-birthday',
    label: 'Space birthday invite',
    category: CAT,
    audience: ['kids', 'everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Rocket ticket for a young astronaut',
    tags: ['birthday', 'janamdin', 'rocket', 'kids party', 'space', 'astronaut'],
    build: () =>
      make('a5', 'Space birthday', [
        rbox(7, 7, 134, 196, 8, 1.2),
        art(rocketLine(), 82, 20, 50, undefined, { name: 'Rocket', rot: 14 }),
        art(planet(), 14, 74, 34, undefined, { name: 'Planet' }),
        ...[[16, 64, 5], [70, 14, 7], [60, 62, 4], [124, 16, 5], [72, 92, 6], [128, 98, 6], [54, 96, 3]].map(([x, y, s]) => star5(x, y, s)),
        t('3, 2, 1 …', 15, 15, 60, 20, { ...CAS, bold: true }),
        fit('BLAST\nOFF!', 14, 25, 68, 50, { ...CAS, align: 'left', lineHeight: 1 }),
        fit('Vihaan is turning 6', 14, 111, 120, 32, CAS),
        mid('Calling all astronauts to mission control', 14, 125, 120, 14),
        // The boarding pass.
        rbox(14, 136, 120, 42, 4, 1),
        vline(102, 136, 42, 0.5, { dash: true }),
        ...[
          ['LAUNCH DATE', 'Sunday 18 July'],
          ['COUNTDOWN', '4 pm to 7 pm'],
        ].flatMap(([a, b], i) => [t(a, 18, 140 + i * 18, 44, 9, { bold: true, letterSpacing: 0.1 }), t(b, 18, 145 + i * 18, 46, 13, { bold: true })]),
        t('LANDING SITE', 64, 140, 38, 9, { bold: true, letterSpacing: 0.1 }),
        t('12 Lake View\nSalt Lake\nKolkata', 64, 145, 37, 13, { bold: true, lineHeight: 1.25 }),
        mid('SEAT', 103, 140, 30, 9, { bold: true, letterSpacing: 0.1 }),
        mid('06', 103, 146, 30, 44, { bold: true, font: 'condensed' }),
        mid('Pizza, planet games and a cake shaped like the moon.\nTell Mum you are coming: Rima 98765 43210', 12, 183, 124, 12, { lineHeight: 1.3 }),
      ]),
  },
  {
    id: 'pro-first-birthday',
    label: 'First birthday card',
    category: CAT,
    audience: ['everyday', 'kids'],
    premium: true,
    presetId: 'photo-4x6',
    blurb: 'One giant number with a photo spot',
    tags: ['first birthday', 'pehla janamdin', 'baby', 'photo', '1st birthday'],
    build: () =>
      make('photo-4x6', 'First birthday', [
        ...bandFrame(102, 152, 4, 4, 'loop', false),
        fit('1', 8, 6, 44, 250, { ...SERIF }),
        makeShape({ kind: 'ellipse', x: 50, y: 15, w: 40, h: 40, fill: '', stroke: BLACK, strokeW: 1.2 }),
        makeShape({ kind: 'ellipse', x: 52.4, y: 17.4, w: 35.2, h: 35.2, fill: '', stroke: BLACK, strokeW: 0.4, dash: true }),
        art(personArt(), 61.5, 23, 17, undefined, { name: 'Photo placeholder' }),
        mid('Paste photo', 50, 46, 40, 8.5),
        mid('Our little\nmiss is', 50, 60, 42, 15, { ...SERIF, italic: true, lineHeight: 1.2 }),
        fit('ONE!', 50, 73, 42, 34, SERIF),
        fit('Anvi', 10, 90, 82, 40, { ...SERIF, italic: true }),
        mid('Join us for cake, balloons\nand a very small crown', 10, 106, 82, 11.5, { lineHeight: 1.3 }),
        hline(31, 118.5, 40, 0.6),
        mid('Sunday 14 March 2027, 5 pm', 10, 121, 82, 12.5, { bold: true }),
        mid('Party Hall, Silver Oak Society, Surat\nParth and Mansi Shah 98765 43210', 10, 128.5, 82, 10, { lineHeight: 1.35 }),
      ]),
  },
  {
    id: 'pro-silver-jubilee',
    label: '25th anniversary invite',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'greeting',
    blurb: 'Silver jubilee card with leaf sprays',
    tags: ['anniversary', 'silver jubilee', 'shaadi ki saalgirah', '25 years', '50 years', 'golden jubilee'],
    build: () =>
      make('greeting', 'Silver jubilee', [
        box(5, 5, 138, 95, 1.2),
        box(7.2, 7.2, 133.6, 90.6, 0.4),
        art(branch(), 14, 22, 17, undefined, { name: 'Branch' }),
        art(branch(), 55, 22, 17, undefined, { name: 'Branch', flipX: true }),
        fit('25', 26, 26, 34, 84, SERIF),
        mid('YEARS', 26, 55, 34, 12, { bold: true, letterSpacing: 0.3 }),
        mid('1 9 - 1 1 - 2 0 0 2', 12, 82, 62, 11),
        vline(78, 16, 73, 0.5),
        mid('Together since 2002', 81, 14, 56, 12.5, { ...SERIF, italic: true }),
        fit('Shobha\n& Mahesh', 81, 22, 56, 29, { ...SERIF, lineHeight: 1.15 }),
        mid('Our children invite you\nto dinner and old songs\non our silver jubilee', 81, 47, 56, 11.5, { lineHeight: 1.3 }),
        hline(96, 64, 26, 0.6),
        mid('Friday 19 November 2027', 81, 67, 56, 12.5, { bold: true }),
        mid('7.30 pm, Gymkhana Club\nVisakhapatnam', 81, 74, 56, 11.5, { lineHeight: 1.3 }),
        mid('Ravi and Keerthi 98765 43210', 81, 87, 56, 11, { bold: true }),
      ]),
  },
  {
    id: 'pro-retirement-farewell',
    label: 'Retirement farewell',
    category: CAT,
    audience: ['government', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Warm send-off with years of service in numbers',
    tags: ['retirement', 'farewell', 'seva nivritti', 'vidai', 'superannuation', 'office'],
    build: () =>
      make('a4-land', 'Retirement farewell', [
        box(8, 8, 281, 194, 1.4),
        fill(8, 8, 84, 86),
        vline(92, 94, 108, 1),
        fit('34', 12, 14, 76, 140, { ...SERIF, color: WHITE }),
        mid('YEARS OF SERVICE', 12, 79, 76, 14, { bold: true, color: WHITE, letterSpacing: 0.12 }),
        mid('6 offices\n11 transfers\n2,300 cups of chai\n0 late files', 12, 102, 76, 19, { lineHeight: 1.5 }),
        mid('Thank you, Sir.', 12, 172, 76, 24, { ...SERIF, italic: true }),
        t('Please join us to say farewell to', 102, 20, 180, 18),
        fit('Shri Devendra Pathak', 102, 29, 178, 56, { ...SERIF, align: 'left' }),
        t('Senior Accounts Officer, Irrigation Division', 102, 52, 178, 18),
        hline(102, 65, 178, 0.8),
        ...[
          ['DATE', 'Friday, 30 April 2027'],
          ['TIME', '3.00 pm, followed by tea'],
          ['PLACE', 'Conference Hall, 2nd floor, Jal Bhawan, Raipur'],
        ].flatMap(([a, b], i) => [t(a, 102, 72.5 + i * 13, 28, 12, { bold: true, letterSpacing: 0.2 }), t(b, 130, 71 + i * 13, 150, 18, { bold: true })]),
        hline(102, 112, 178, 0.8),
        t('Write him a few words', 102, 116, 178, 16, { ...SERIF, italic: true }),
        ...writingLines(102, 135, 178, 5, 11.5, 0.4),
        t('Contribution for the gift: Farida Khan, Room 14, by 26 April', 102, 188, 178, 13),
      ]),
  },
  {
    id: 'pro-shok-sabha',
    label: 'Shok sabha card (Hindi)',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Dignified condolence meeting notice with a photo',
    tags: ['shradhanjali', 'tehravin', 'terahvi', 'uthala', 'rasam pagri', 'condolence', 'शोक संदेश', 'hindi'],
    build: () =>
      make('a5', 'Shok sabha', [
        box(7, 7, 134, 196, 2.4),
        box(10.4, 10.4, 127.2, 189.2, 0.4),
        mid('॥ ॐ शांति ॥', 16, 17, 116, 16, { bold: true }),
        mid('शोक संदेश', 16, 26, 116, 30, { bold: true }),
        art(branch(), 31, 47, 16, undefined, { name: 'Branch' }),
        art(branch(), 101, 47, 16, undefined, { name: 'Branch', flipX: true }),
        makeShape({ kind: 'ellipse', x: 52, y: 44, w: 44, h: 56, fill: '', stroke: BLACK, strokeW: 1.4 }),
        art(personArt(), 62, 55, 24, undefined, { name: 'Photo placeholder' }),
        mid('स्व. श्री हरिशंकर तिवारी', 16, 103, 116, 21, { bold: true }),
        mid('12 मार्च 1948  –  2 जून 2027', 16, 114, 116, 13.5),
        mid('अत्यंत दुःख के साथ सूचित करना पड़ रहा है कि हमारे पूज्य पिताजी का स्वर्गवास हो गया है। दिवंगत आत्मा की शांति हेतु श्रद्धांजलि सभा में पधारकर शोक संतप्त परिवार को सांत्वना दें।', 18, 123, 112, 13, { lineHeight: 1.4 }),
        box(20, 151, 108, 25, 0.5),
        mid('त्रयोदशी एवं श्रद्धांजलि सभा', 22, 153, 104, 14, { bold: true }),
        mid('सोमवार, 14 जून 2027, दोपहर 1 से 3 बजे', 22, 161, 104, 12.5),
        mid('तिवारी निवास, सिविल लाइन्स, प्रयागराज', 22, 168, 104, 12.5),
        mid('शोकाकुल: समस्त तिवारी परिवार\n98765 43210', 16, 180, 116, 13, { bold: true, lineHeight: 1.35 }),
      ]),
  },
];

const EVENTS: CanvasTemplate[] = [
  {
    id: 'pro-annual-day',
    label: 'School annual day',
    category: CAT,
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Stage curtains with the evening’s items in order',
    tags: ['annual function', 'varshik utsav', 'cultural programme', 'drama', 'school'],
    build: () =>
      make('a4', 'Annual day', [
        art(curtains(194, 150), 8, 8, 194, 150, { name: 'Curtains' }),
        mid('Little Flower Public School, Ranchi', 35, 44, 140, 15, { bold: true }),
        fit('Annual', 48, 54, 114, 72, SERIF),
        fit('Day', 58, 82, 94, 72, SERIF),
        mid('“Kahaniyan”: an evening of stories', 45, 114, 120, 16, { ...SERIF, italic: true }),
        ...[62, 97, 132].map((x, i) => star5(x, i === 1 ? 126 : 129, i === 1 ? 15 : 11)),
        fill(8, 158, 194, 4),
        fit('Saturday 18 December 2027, 5 pm', 10, 168, 190, 32),
        mid('School auditorium. Gates close at 4.45 pm.', 10, 182, 190, 16),
        hline(10, 193, 190, 0.5),
        ...['Welcome song', 'The clever crow (Class 1)', 'Folk dances of Jharkhand', 'Mime: lost in a mobile', 'Panchtantra play (Class 7)', 'Prize giving and vande mataram'].flatMap((p, i) => {
          const x = 10 + (i % 2) * 97;
          const y = 198 + Math.floor(i / 2) * 15;
          return [makeShape({ kind: 'ellipse', x, y, w: 10, h: 10, fill: '', stroke: BLACK, strokeW: 0.9 }), mid(`${i + 1}`, x, y + 1.6, 10, 15, { bold: true }), t(p, x + 13, y + 1.8, 80, 14.5)];
        }),
        hline(10, 246, 190, 0.5),
        mid('Chief guest: Dr. Alka Minz, District Library Officer', 10, 250, 190, 15, { bold: true }),
        mid('Each family gets two seats. Please carry this card, keep phones silent and do not use flash.', 20, 260, 170, 13.5, { lineHeight: 1.25 }),
        mid('Principal and staff  ·  98765 43210', 10, 277, 190, 14, { bold: true }),
      ]),
  },
  {
    id: 'pro-science-exhibition',
    label: 'Science exhibition poster',
    category: CAT,
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Honeycomb of subjects with project rules',
    tags: ['science fair', 'vigyan mela', 'model', 'project', 'national science day', 'school'],
    build: () => {
      const cells = [
        ['PHYSICS', 'Motion, light,\nelectricity'],
        ['LIFE', 'Plants, body,\nfood'],
        ['EARTH', 'Water, soil,\nweather'],
        ['CODE', 'Apps, sensors,\nrobots'],
        ['CHEMISTRY', 'Colours and\nreactions'],
        ['MATHS', 'Puzzles and\npatterns'],
        ['PRIZES', '₹3,000, ₹2,000\nand ₹1,000'],
      ];
      const s = 49;
      const pos = [[0, 0], [1, 0.5], [2, 0], [3, 0.5], [4, 0], [0, 1], [2, 1]].map(([c, r]) => [11 + c * 34.8, 90 + r * 41.6]);
      return make('a4', 'Science exhibition', [
        art(atomArt(), 150, 12, 48, undefined, { name: 'Atom' }),
        t('Inter-school', 12, 12, 130, 20),
        fit('SCIENCE', 12, 20, 134, 84, { ...COND, align: 'left' }),
        fit('EXHIBITION', 12, 48, 134, 66, { ...COND, align: 'left' }),
        ...slab('Ask. Build. Show. Explain.', 12, 78, 186, 12, 20),
        ...cells.flatMap(([a, b], i) => {
          const [x, y] = pos[i];
          const last = i === 6;
          return [makeShape({ kind: 'hexagon', x, y, w: s, h: s, fill: last ? BLACK : '', stroke: BLACK, strokeW: 1 }), fit(a, x + 7, y + 14, s - 14, 15, { color: last ? WHITE : BLACK }), mid(b, x + 4, y + 23, s - 8, 12, { lineHeight: 1.2, color: last ? WHITE : BLACK })];
        }),
        makeShape({ kind: 'hexagon', x: 150.2, y: 131.6, w: s, h: s, fill: '', stroke: BLACK, strokeW: 1 }),
        art(flaskArt(), 165.7, 145, 18, undefined, { name: 'Flask' }),
        hline(12, 196, 186, 1.2),
        t('Monday 1 March 2027', 12, 205, 96, 21, { bold: true }),
        t('9.30 am to 3 pm, judging at 11 am\nSchool hall, Kendriya Shiksha Niketan\nPalakkad', 12, 215, 96, 14, { lineHeight: 1.35 }),
        vline(110, 206, 30, 0.6),
        t('Classes 6 to 12\nTeams of two or three\nWorking models score more', 116, 205.5, 82, 15.5, { lineHeight: 1.4, bold: true }),
        box(12, 244, 186, 41, 0.9),
        t('Entry form', 17, 247, 60, 14, { bold: true }),
        ...['Names', 'Class and school', 'Title of the project'].flatMap((f, i) => [t(f, 17, 256 + i * 8.6, 44, 12.5), hline(60, 260.8 + i * 8.6, 76, 0.4)]),
        t('Hand in by 15 February to Mr. Biju Menon, Physics lab\n98765 43210', 142, 250, 52, 12.5, { lineHeight: 1.3 }),
      ]);
    },
  },
  {
    id: 'pro-college-fest',
    label: 'College fest poster',
    category: CAT,
    audience: ['student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Loud type and a grid of events with prize money',
    tags: ['fest', 'college', 'cultural fest', 'tech fest', 'battle of bands', 'hackathon'],
    build: () => {
      const ev: [string, string, string][] = [
        ['BATTLE OF BANDS', 'Main stage', '₹40,000'],
        ['STREET PLAY', 'Amphitheatre', '₹15,000'],
        ['24-HOUR HACK', 'Lab block', '₹50,000'],
        ['SOLO SINGING', 'Seminar hall', '₹8,000'],
        ['FACE PAINTING', 'Lawn', '₹4,000'],
        ['TREASURE HUNT', 'All campus', '₹6,000'],
      ];
      return make('a4', 'College fest', [
        fit('GOONJ', 8, 4, 194, 196, { ...COND }),
        ...slab('THE THREE-DAY CULTURAL AND TECH FEST OF MALWA COLLEGE', 10, 76, 190, 11, 16, COND),
        fit('11–13', 10, 92, 92, 110, { ...COND, align: 'left' }),
        fit('FEB 2027', 106, 95, 94, 64, { ...COND, align: 'left' }),
        t('Thursday to Saturday\n10 am till late', 106, 119, 94, 16, { bold: true, lineHeight: 1.2 }),
        ...ev.flatMap(([a, b, c], i) => {
          const x = 10 + (i % 3) * 63.33;
          const y = 138 + Math.floor(i / 2 / 1.5) * 42;
          const on = i % 2 === 0;
          return [
            box(x, y, 63.33, 42, 1),
            ...(on ? [art(band(61, 5, i === 4 ? 'check' : i === 2 ? 'tri' : 'wave'), x + 1.2, y + 35, 61, 5, { name: 'Pattern' })] : [art(band(61, 5, i === 1 ? 'star8' : i === 3 ? 'diamond' : 'leaf'), x + 1.2, y + 35, 61, 5, { name: 'Pattern' })]),
            fit(a, x + 3, y + 3.5, 57, 24, { ...COND, align: 'left' }),
            t(b, x + 3, y + 14, 57, 13),
            fit(c, x + 3, y + 20, 57, 32, { ...COND, align: 'left' }),
          ];
        }),
        hline(10, 229, 190, 2),
        t('Register', 10, 235, 120, 24, { bold: true }),
        t('Scan the code or come to the student union office.\nEntry ₹50 with any college ID. Last date 5 February.\nStay for outstation teams: Ayaan 98765 43210', 10, 247, 142, 14.5, { lineHeight: 1.35 }),
        t('Dewas Road, Ujjain', 10, 274, 130, 15, { bold: true }),
        qr('https://example.com/goonj', 160, 237, 40),
        mid('example.com/goonj', 154, 279, 48, 10.5, { bold: true }),
      ]);
    },
  },
  {
    id: 'pro-sports-day',
    label: 'Sports day poster',
    category: CAT,
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Running track lanes that carry the events',
    tags: ['khel diwas', 'athletics', 'race', 'school sports', 'march past'],
    build: () =>
      make('a4', 'Sports day', [
        t('St. Thomas High School, Kottayam', 10, 12, 130, 15, { bold: true }),
        fit('SPORTS', 10, 19, 126, 100, { ...COND, align: 'left' }),
        fit('DAY', 10, 52, 76, 100, { ...COND, align: 'left' }),
        t('Thursday\n2 December\n2027', 88, 58, 54, 21, { bold: true, lineHeight: 1.2 }),
        art(runner(), 134, 14, 66, undefined, { name: 'Runner' }),
        ...['100 m and 200 m sprint', '4 × 100 m relay', 'Lemon and spoon (Class 1–2)', 'Sack race (Class 3–5)', 'Long jump and shot put', 'Parents’ tug of war'].flatMap((e, i) => {
          const y = 96 + i * 20;
          return [hline(10, y, 190, 1.2), mid(`${i + 1}`, 10, y + 2.6, 22, 40, { ...COND, bold: true }), vline(34, y, 20, 1.2), t(e, 40, y + 6, 116, 20, { bold: true }), t(['8.30', '9.15', '10.00', '10.30', '11.00', '12.15'][i], 160, y + 6, 36, 20, { align: 'right' })];
        }),
        hline(10, 216, 190, 1.2),
        ...Array.from({ length: 2 }, (_, k) => art(band(190, 8, 'check', 24), 10, 217 + k * 8, 190, 8, { name: 'Finish line' })),
        fit('March past at 8 am sharp', 10, 238, 190, 34),
        mid('Wear your house T-shirt, white shoes and a cap. Carry a water bottle.', 10, 254, 190, 15),
        mid('Parents are welcome. First aid and ORS at the east gate.', 10, 263, 190, 15),
        mid('Sports teacher: Mr. Jobin Mathew 98765 43210', 10, 276, 190, 15, { bold: true }),
      ]),
  },
  {
    id: 'pro-cricket-tournament',
    label: 'Cricket tournament poster',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Tennis-ball cup with fees, prizes and rules',
    tags: ['cricket', 'premier league', 'tennis ball', 'box cricket', 'gully cricket', 'pratiyogita'],
    build: () =>
      make('a4', 'Cricket tournament', [
        box(8, 8, 194, 281, 2),
        fit('CRICKET', 14, 10, 182, 118, COND),
        ...slab('NIGHT TENNIS-BALL CUP 2027', 8, 56, 194, 14, 26, COND),
        art(batsman(), 16, 80, 66, undefined, { name: 'Batsman' }),
        art(wicket(), 152, 84, 44, undefined, { name: 'Wicket' }),
        mid('WINNERS', 84, 78, 64, 14, { bold: true, letterSpacing: 0.2 }),
        fit('₹51,000', 84, 84, 66, 42, COND),
        mid('RUNNERS-UP', 84, 106, 64, 14, { bold: true, letterSpacing: 0.2 }),
        fit('₹21,000', 84, 112, 66, 36, COND),
        mid('Trophy, man of the match\nin every game', 82, 131, 68, 13, { lineHeight: 1.25 }),
        hline(8, 152, 194, 1),
        ...[
          ['16', 'teams'],
          ['8', 'overs'],
          ['11+3', 'players'],
          ['₹2,500', 'entry fee'],
        ].flatMap(([a, b], i) => [fit(a, 10 + i * 48.5, 156, 44, 40, COND), mid(b, 10 + i * 48.5, 173, 44, 14), ...(i ? [vline(8 + i * 48.5, 152, 30, 0.6)] : [])]),
        hline(8, 182, 194, 1),
        t('15 to 23 May, every night from 7 pm', 16, 188, 178, 22, { bold: true }),
        t('Nehru Maidan, Hubballi. Floodlights and live scoring.', 16, 199, 178, 16),
        t('•  One village or ward in one team. Aadhaar or voter card at entry.\n•  Knock-out from the first round. Toss 15 minutes before the game.\n•  Umpire’s decision is final. Abuse means a walkover.\n•  Players take part at their own risk. First aid on the ground.', 16, 210, 178, 14, { lineHeight: 1.45 }),
        fill(8, 244, 194, 1),
        fit('Entries close 8 May', 16, 249, 178, 32, COND),
        mid('Basavaraj 98765 43210   ·   Irfan 98765 43210', 16, 265, 178, 18, { bold: true }),
        mid('Yuva Shakti Sports Club', 16, 276, 178, 14),
      ]),
  },
  {
    id: 'pro-chess-tournament',
    label: 'Chess tournament poster',
    category: CAT,
    audience: ['student', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Board pattern with the pieces lined up',
    tags: ['chess', 'shatranj', 'rapid', 'tournament', 'indoor games', 'शतरंज'],
    build: () =>
      make('a4', 'Chess tournament', [
        ...Array.from({ length: 4 }, (_, r) => art(band(194, 16.2, 'check', 12), 8, 297 - 8 - 16.2 * (r + 1), 194, 16.2, { name: 'Board', locked: true })).slice(0, 2),
        fit('CHESS', 10, 8, 130, 110, { ...SERIF, align: 'left' }),
        t('Open rapid\ntournament\nfor all ages', 146, 17, 56, 21, { lineHeight: 1.2, ...SERIF }),
        hline(10, 54, 190, 1.4),
        fit('Sunday 27 June 2027', 10, 59, 190, 36, { ...SERIF, align: 'left' }),
        t('Reporting 9 am  ·  Round 1 at 9.30 am  ·  Prizes at 5 pm', 10, 76, 190, 16),
        t('Lions Hall, R.S. Puram, Coimbatore', 10, 85, 190, 16, { bold: true }),
        ...[
          ['Format', '7-round Swiss'],
          ['Time', '15 min + 5 sec'],
          ['Groups', 'U-10, U-15, Open'],
          ['Entry', '₹300, lunch included'],
        ].flatMap(([a, b], i) => [hline(10, 100 + i * 13, 90, 0.5), t(a, 10, 103 + i * 13, 24, 14), t(b, 34, 103 + i * 13, 68, 14.5, { bold: true })]),
        rbox(112, 99, 88, 55, 4, 1.2),
        mid('PRIZE FUND', 114, 104, 84, 13, { bold: true, letterSpacing: 0.25 }),
        fit('₹30,000', 114, 110, 84, 50, SERIF),
        mid('Medals for the top 5 in each group.\nBest girl and best senior awards.', 114, 134, 84, 12.5, { lineHeight: 1.3 }),
        t('Bring your own clock if you have one. Register by 20 June with\nK. Senthil, 98765 43210. Limited to 120 players.', 10, 160, 190, 14.5, { lineHeight: 1.35 }),
        ...[chessPawn(), chessKnight(), chessKing(), chessKnight(), chessPawn()].map((a, i) => art(a, 17 + i * 37, i === 2 ? 183 : i % 4 === 0 ? 200 : 191, i === 2 ? 57 * 0.9 - 14 : i % 4 === 0 ? 31 : 36, undefined, { name: 'Chess piece', flipX: i === 3 })),
      ]),
  },
  {
    id: 'pro-yoga-camp',
    label: 'Yoga camp poster',
    category: CAT,
    audience: ['everyday', 'government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Seated figure in a rising sun, with the daily batch times',
    tags: ['yoga day', 'yog shivir', '21 june', 'pranayam', 'meditation', 'योग शिविर'],
    build: () => {
      const rays = Array.from({ length: 29 }, (_, i) => {
        const a = (180 + (i * 180) / 28) * (Math.PI / 180);
        const r0 = 62;
        const r1 = i % 2 ? 76 : 90;
        return `<path d="M${n2(95 + r0 * Math.cos(a))} ${n2(92 + r0 * Math.sin(a))}L${n2(95 + r1 * Math.cos(a))} ${n2(92 + r1 * Math.sin(a))}"/>`;
      }).join('');
      const sun = S('0 0 190 94', G(1.6, `<path d="M38 92A57 57 0 0 1 152 92" stroke-width="2"/>${rays}<path d="M4 92.6H186" stroke-width="1.2"/>`, 'none'));
      return make('a4', 'Yoga camp', [
        mid('Seven mornings that stay with you', 10, 14, 190, 17, { ...SERIF, italic: true }),
        fit('Free Yoga Camp', 10, 22, 190, 64, SERIF),
        mid('निःशुल्क योग शिविर', 10, 48, 190, 24, { bold: true }),
        art(sun, 10, 64, 190, 94, { name: 'Sun' }),
        art(yogi(), 77, 104, 56, undefined, { name: 'Yoga pose' }),
        ...slab('15 TO 21 JUNE 2027  ·  6.00 TO 7.15 AM', 10, 163, 190, 14, 22),
        ...[
          ['Days 1–2', 'Breathing and joint warm-ups'],
          ['Days 3–4', 'Surya namaskar, step by step'],
          ['Days 5–6', 'Back care and better sleep'],
          ['Day 7', 'Group practice on Yoga Day'],
        ].flatMap(([a, b], i) => [t(a, 14, 184 + i * 11.5, 40, 16, { bold: true }), t(b, 56, 184 + i * 11.5, 140, 16), hline(10, 193 + i * 11.5, 190, 0.35)]),
        mid('Municipal Garden, Race Course Road, Dehradun', 10, 235, 190, 18, { bold: true }),
        mid('Come on an empty stomach in loose clothes. Bring a mat or a bedsheet. Tell the teacher about any illness, recent surgery or pregnancy before you begin.', 18, 246, 174, 14, { lineHeight: 1.3 }),
        mid('Teacher: Kavita Rawat  ·  98765 43210', 10, 268, 190, 16, { bold: true }),
        art(band(190, 6, 'wave', 30), 10, 281, 190, 6, { name: 'Border' }),
      ]);
    },
  },
  {
    id: 'pro-tree-plantation',
    label: 'Tree plantation drive',
    category: CAT,
    audience: ['everyday', 'government', 'teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Sapling poster with the trees and a pledge tag to cut',
    tags: ['vriksharopan', 'van mahotsav', 'environment day', 'plant a tree', 'वृक्षारोपण'],
    build: () =>
      make('a4', 'Tree plantation', [
        art(sapling(), 10, 14, 78, undefined, { name: 'Sapling' }),
        fit('One family,', 96, 14, 104, 40, { align: 'left' }),
        fit('one tree.', 96, 31, 104, 54, { align: 'left' }),
        t('एक परिवार, एक पेड़', 96, 55, 104, 22, { bold: true }),
        t('Join our monsoon plantation drive. We bring the saplings, pits and tree guards. You bring your hands and one promise: water it for a year.', 96, 69, 102, 15, { lineHeight: 1.35 }),
        ...slab('SUNDAY 11 JULY 2027  ·  7 AM', 10, 106, 190, 14, 24),
        t('Meet at Ward 9 park, Jhansi Road, Gwalior', 10, 124, 190, 18, { bold: true }),
        ...[
          ['Neem', 'Shade, clean air, medicine'],
          ['Jamun', 'Fruit for birds and children'],
          ['Peepal', 'Lives for hundreds of years'],
          ['Karanj', 'Needs very little water'],
        ].flatMap(([a, b], i) => [icon('leaf', 10 + (i % 2) * 96, 138 + Math.floor(i / 2) * 15, 10), t(a, 23 + (i % 2) * 96, 137 + Math.floor(i / 2) * 15, 78, 16, { bold: true }), t(b, 23 + (i % 2) * 96, 143.5 + Math.floor(i / 2) * 15, 78, 12.5)]),
        t('Ward Green Group: Manish Tomar 98765 43210', 10, 170, 190, 15),
        makeLine({ x: 10, y: 180.5, w: 190, h: 3, stroke: BLACK, strokeW: 0.5, dash: true }),
        art(scissorsArt(), 12, 178.6, 10, undefined, { name: 'Scissors' }),
        rbox(10, 189, 190, 98, 8, 1.6),
        rbox(13, 192, 184, 92, 6, 0.4),
        makeShape({ kind: 'ellipse', x: 20, y: 199, w: 9, h: 9, fill: '', stroke: BLACK, strokeW: 1 }),
        t('tie here', 31, 200.5, 40, 12),
        fit('This tree is cared for by', 20, 211, 170, 24, { ...SERIF }),
        hline(24, 237, 162, 0.6),
        t('Name of the family', 24, 238.5, 100, 11),
        ...[['Tree', 24, 76], ['Planted on', 110, 76], ['House no.', 24, 76], ['Phone', 110, 76]].flatMap(([l, x, w], i) => [t(l as string, x as number, 249 + Math.floor(i / 2) * 13, 30, 14, { bold: true }), hline((x as number) + 27, 255 + Math.floor(i / 2) * 13, (w as number) - 27, 0.5)]),
      ]),
  },
  {
    id: 'pro-save-water',
    label: 'Save water poster',
    category: CAT,
    audience: ['teacher', 'government', 'student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Dripping tap with the litres you save',
    tags: ['jal bachao', 'pani bachao', 'water day', 'awareness', 'जल ही जीवन'],
    build: () =>
      make('a4', 'Save water', [
        art(tap(), 12, 12, 104, undefined, { name: 'Tap' }),
        t('जल है\nतो कल है', 120, 16, 82, 42, { bold: true, lineHeight: 1.25 }),
        t('A tap that drips once a second can waste thousands of litres in a year. Fix it today.', 128, 62, 72, 17, { lineHeight: 1.35 }),
        fit('SAVE WATER', 10, 132, 190, 110, COND),
        hline(10, 170, 190, 2),
        mid('Where a family can save every day', 10, 175, 190, 16, { ...SERIF, italic: true }),
        ...[
          ['Bath', 'Bucket, not shower'],
          ['Brushing', 'Turn the tap off'],
          ['Dishes', 'Use a tub to rinse'],
          ['Car, bike', 'Wipe with a wet cloth'],
          ['RO waste', 'Mop floors with it'],
          ['Plants', 'Water after sunset'],
        ].flatMap(([a, b], i) => {
          const x = 10 + (i % 3) * 64;
          const y = 187 + Math.floor(i / 3) * 36;
          return [rbox(x, y, 62, 33, 4, 0.9), icon('drop', x + 4, y + 7, 12, 17, { fill: i % 2 ? '' : BLACK, stroke: BLACK, strokeW: 0.8 }), fit(a, x + 18, y + 6, 42, 19, { align: 'left' }), t(b, x + 18, y + 15.5, 42, 13, { lineHeight: 1.15 })];
        }),
        mid('Report a leaking public pipe to your water office: ____________________', 10, 264, 190, 15, { bold: true }),
        mid('Class 8 Eco Club, Govt. Model School', 10, 276, 190, 13.5),
      ]),
  },
  {
    id: 'pro-road-safety',
    label: 'Helmet and road safety',
    category: CAT,
    audience: ['police', 'government', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Big helmet with do and don’t columns',
    tags: ['sadak suraksha', 'helmet', 'traffic', 'seat belt', 'road safety week', 'हेलमेट'],
    build: () =>
      make('a4', 'Road safety', [
        fit('Someone is waiting for you at home.', 10, 12, 190, 30),
        art(helmet(), 38, 30, 134, undefined, { name: 'Helmet' }),
        fit('WEAR IT.', 10, 146, 92, 60, { ...COND, align: 'left' }),
        fit('STRAP IT.', 108, 146, 92, 60, { ...COND, align: 'right' }),
        ...slab('हेलमेट लगाइए, सुरक्षित घर जाइए', 10, 173, 190, 15, 26),
        mid('ALWAYS', 10, 193, 92, 18, { bold: true, letterSpacing: 0.2 }),
        mid('NEVER', 108, 193, 92, 18, { bold: true, letterSpacing: 0.2 }),
        vline(105, 193, 62, 1),
        ...['Helmet for the pillion rider too', 'Seat belts, front and back', 'Stop at the line, not after it', 'Lights on in rain and fog'].flatMap((s, i) => [icon('check', 12, 204 + i * 13, 7), t(s, 22, 203.5 + i * 13, 82, 15)]),
        ...['Phone while riding', 'Three on a two-wheeler', 'Drink and drive', 'Wrong side, even for a minute'].flatMap((s, i) => [icon('cross', 110, 204 + i * 13, 7), t(s, 120, 203.5 + i * 13, 82, 15)]),
        hline(10, 259, 190, 1),
        fit('Accident? Call 112. Helping is safe: the law protects good Samaritans.', 10, 263, 190, 19),
        mid('Road Safety Week  ·  School Safety Club', 10, 276, 190, 14),
      ]),
  },
  {
    id: 'pro-waste-segregation',
    label: 'Waste segregation guide',
    category: CAT,
    audience: ['government', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Three bins with what goes in each one',
    tags: ['swachh', 'dustbin', 'wet waste', 'dry waste', 'gila kachra', 'sukha kachra', 'society notice'],
    build: () =>
      make('a4-land', 'Waste segregation', [
        fit('Three bins. Two minutes. One clean building.', 10, 10, 277, 34),
        mid('कचरा अलग करें: गीला, सूखा और हानिकारक', 10, 27, 277, 20, { bold: true }),
        ...[
          { n: 'WET', h: 'गीला', a: 'leaf' as const, l: 'Vegetable and fruit peels\nLeftover food, tea leaves\nEgg shells, bones\nFlowers and dry leaves', c: 'Green bin. Give it every day.' },
          { n: 'DRY', h: 'सूखा', a: 'bottle' as const, l: 'Paper, cardboard, cartons\nPlastic bottles and packets\nGlass, tins, cloth\nRinse milk packets first', c: 'Blue bin. Given on Wed and Sat.' },
          { n: 'HAZARD', h: 'हानिकारक', a: 'bolt' as const, l: 'Batteries, bulbs, chargers\nExpired medicines\nPaint, cleaners, sprays\nSanitary waste: wrap and mark', c: 'Separate bin. Given on Sunday.' },
        ].flatMap((b, i) => {
          const x = 10 + i * 94;
          return [
            rbox(x, 42, 89, 138, 6, 1.2),
            art(bin(b.a), x + 6, 48, 34, undefined, { name: `${b.n} bin` }),
            fit(b.n, x + 41, 54, 46, 34, { ...COND }),
            mid(b.h, x + 41, 71, 46, 21, { bold: true }),
            hline(x + 6, 99, 77, 0.8),
            t(b.l, x + 6, 104, 80, 15.5, { lineHeight: 1.75 }),
            hline(x + 6, 158, 77, 0.8),
            mid(b.c, x + 4, 164, 81, 14, { bold: true }),
          ];
        }),
        mid('Collection at 8 am from your door. Mixed bags will not be picked up.   Housekeeping: 98765 43210', 10, 187, 277, 16, { bold: true }),
      ]),
  },
  {
    id: 'pro-voter-awareness',
    label: 'Voter awareness poster',
    category: CAT,
    audience: ['government', 'teacher', 'student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Inked finger and a simple booth checklist',
    tags: ['matdan', 'vote', 'election', 'voters day', '25 january', 'मतदान'],
    build: () =>
      make('a4', 'Voter awareness', [
        art(votingHand(), 108, 14, 88, undefined, { name: 'Inked finger' }),
        fit('YOUR', 10, 14, 96, 90, { ...COND, align: 'left' }),
        fit('VOTE.', 10, 46, 96, 90, { ...COND, align: 'left' }),
        fit('YOUR', 10, 78, 96, 90, { ...COND, align: 'left', bold: false }),
        fit('VOICE.', 10, 110, 96, 90, { ...COND, align: 'left', bold: false }),
        t('पहले मतदान, फिर जलपान', 10, 146, 110, 20, { bold: true }),
        ...slab('BEFORE YOU GO TO THE BOOTH', 10, 163, 190, 12, 18),
        ...['Check your name in the electoral roll', 'Know your part and serial number', 'Carry your voter ID card or another approved photo ID', 'Leave your phone at home or switch it off at the booth', 'Vote freely. Take no money, gift or pressure.'].flatMap((s, i) => [box(14, 182 + i * 12.5, 7, 7, 1), t(s, 27, 181.5 + i * 12.5, 170, 17)]),
        hline(10, 245, 190, 1),
        t('Polling date', 10, 250, 50, 14, { bold: true }),
        hline(44, 256, 50, 0.5),
        t('Booth', 104, 250, 30, 14, { bold: true }),
        hline(122, 256, 78, 0.5),
        mid('Voter helpline 1950', 10, 263, 190, 24, { bold: true }),
        mid('Issued in public interest. Not connected with any party or candidate.', 10, 276, 190, 12.5),
      ]),
  },
  {
    id: 'pro-eye-camp',
    label: 'Free eye camp poster',
    category: CAT,
    audience: ['everyday', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Written like an eye-test chart',
    tags: ['eye checkup', 'netra shivir', 'health camp', 'spectacles', 'cataract', 'नेत्र जांच'],
    build: () =>
      make('a4', 'Free eye camp', [
        box(8, 8, 194, 281, 1.6),
        art(eyeArt(), 78, 14, 54, undefined, { name: 'Eye' }),
        fit('FREE', 20, 38, 170, 132, { letterSpacing: 0.1 }),
        fit('EYE CAMP', 25, 86, 160, 78, { letterSpacing: 0.06 }),
        fit('SUNDAY 25 APRIL 2027', 25, 118, 160, 38, { letterSpacing: 0.04 }),
        fit('9 AM TO 2 PM  ·  TOWN HALL, BHILAI', 25, 135, 160, 25, { letterSpacing: 0.04 }),
        fit('CAN YOU READ THIS LINE EASILY? IF NOT, PLEASE COME.', 25, 149, 160, 17, { letterSpacing: 0.04 }),
        hline(20, 161, 170, 0.8),
        mid('मुफ्त नेत्र जांच शिविर', 20, 165, 170, 30, { bold: true }),
        ...[
          ['Eye test', 'by qualified\neye doctors'],
          ['Spectacles', 'free for people\nabove 60'],
          ['Cataract', 'check-up and\nhospital referral'],
        ].flatMap(([a, b], i) => [rbox(18 + i * 59, 184, 56, 36, 4, 0.9), fit(a, 20 + i * 59, 189, 52, 21), mid(b, 20 + i * 59, 201, 52, 14, { lineHeight: 1.25 })]),
        t('Please bring', 18, 227, 60, 16, { bold: true }),
        t('•  Your old spectacles and prescriptions\n•  A list of your medicines\n•  Someone to go home with: eye drops can blur your sight for a few hours', 18, 235, 174, 15, { lineHeight: 1.35 }),
        hline(18, 262, 174, 0.8),
        fit('Register: Dr. Verma’s team  ·  98765 43210', 18, 266, 174, 22),
        mid('Jan Kalyan Trust', 18, 278, 174, 13),
      ]),
  },
  {
    id: 'pro-home-tuition',
    label: 'Home tuition flyer',
    category: CAT,
    audience: ['teacher', 'student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Subjects, timings and ten tear-off phone slips',
    tags: ['tuition', 'tutor', 'coaching', 'tear off', 'maths', 'ट्यूशन'],
    build: () =>
      make('a4', 'Home tuition', [
        box(8, 8, 194, 226, 1.2),
        fit('Maths giving you', 14, 13, 182, 46, { align: 'left' }),
        fit('sleepless nights?', 14, 31, 182, 46, { align: 'left' }),
        ...slab('HOME TUITION  ·  CLASSES 6 TO 12', 8, 54, 194, 15, 26),
        // A page of sums.
        rbox(14, 76, 84, 96, 4, 0.8),
        ...Array.from({ length: 10 }, (_, i) => hline(14, 85 + i * 8.6, 84, 0.35)),
        t('x² + 5x + 6 = 0', 20, 77.0, 76, 17, CAS),
        t('(x + 2)(x + 3) = 0', 20, 94.0, 76, 17, CAS),
        t('x = –2  or  x = –3', 20, 111.0, 76, 17, CAS),
        t('That was easy, na?', 20, 137.0, 76, 19, { ...CAS, bold: true }),
        icon('check', 74, 152, 18),
        ...[
          ['Maths and Science', 'Class 6 to 10, CBSE and State'],
          ['Physics and Maths', 'Class 11 and 12, with board practice'],
          ['Small batches', 'Only 5 students, or one to one'],
          ['Weekly test', 'Marks sent to parents every Sunday'],
        ].flatMap(([a, b], i) => [t(a, 105, 76 + i * 24.5, 92, 19, { bold: true }), t(b, 105, 85 + i * 24.5, 92, 14), ...(i < 3 ? [hline(105, 95.5 + i * 24.5, 90, 0.4)] : [])]),
        hline(14, 180, 182, 0.8),
        t('Shalini Pillai, M.Sc., B.Ed.', 14, 185, 120, 20, { bold: true }),
        t('12 years of teaching. Mon to Fri, 4 pm to 8 pm.\nNear City Library, Thrissur', 14, 195, 120, 15, { lineHeight: 1.35 }),
        rbox(140, 184, 56, 40, 5, 1.4),
        mid('FIRST WEEK', 142, 190, 52, 15, { bold: true }),
        fit('FREE', 142, 197, 52, 48, COND),
        t('98765 43210', 14, 213, 120, 34, { bold: true }),
        ...tearStrip(210, 240, 57, 10, 'Maths tuition\nShalini 98765 43210', 11),
      ]),
  },
  {
    id: 'pro-room-for-rent',
    label: 'Room for rent flyer',
    category: CAT,
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'To-let sign with rent, rules and tear-off slips',
    tags: ['to let', 'kiraya', 'pg', 'flat for rent', 'makaan', 'tear off', 'किराए के लिए'],
    build: () =>
      make('a4', 'Room for rent', [
        fit('TO LET', 10, 5, 190, 140, COND),
        mid('किराए के लिए खाली है', 10, 62, 190, 26, { bold: true }),
        hline(10, 76, 190, 2),
        art(bed(), 12, 83, 74, undefined, { name: 'Bed' }),
        t('1 room with kitchen\nand bathroom', 94, 82, 106, 24, { bold: true, lineHeight: 1.2 }),
        t('2nd floor, 280 sq ft, east-facing window', 94, 104, 106, 15),
        t('Ready from 1 April 2027', 94, 113, 106, 15),
        ...[
          ['Rent', '₹8,500'],
          ['Deposit', '₹17,000'],
          ['Electricity', 'By meter'],
          ['Water', 'Included'],
        ].flatMap(([a, b], i) => [box(10 + i * 47.5, 134, 47.5, 28, 0.9), mid(a, 11 + i * 47.5, 137, 45.5, 14), fit(b, 11 + i * 47.5, 145.5, 45.5, 26, COND)]),
        ...['24-hour water, geyser', 'Bike parking', 'Bus stop 2 minutes', 'Separate entrance', 'Wi-Fi point ready', 'Market next door'].flatMap((s, i) => [icon('check', 10 + (i % 3) * 64, 170.5 + Math.floor(i / 3) * 11, 6), t(s, 18 + (i % 3) * 64, 170 + Math.floor(i / 3) * 11, 54, 14)]),
        t('Family or working people. Police verification and a written rent agreement are needed.', 10, 194, 190, 14, { lineHeight: 1.3 }),
        ...slab('House 214, Lane 3, Aliganj, Lucknow', 10, 207, 190, 13, 22),
        fit('Mrs. Saxena  98765 43210', 10, 223, 190, 32),
        ...tearStrip(210, 243, 54, 11, 'Room, Aliganj\n98765 43210', 11.5),
      ]),
  },
  {
    id: 'pro-lost-pet',
    label: 'Lost pet poster',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Photo space, marks to look for and a reward',
    tags: ['lost dog', 'missing cat', 'kutta', 'reward', 'pet', 'gumshuda'],
    build: () =>
      make('a4', 'Lost pet', [
        fit('LOST DOG', 10, 6, 190, 120, COND),
        rbox(10, 54, 106, 106, 4, 1.8),
        art(dog(), 30, 68, 66, undefined, { name: 'Photo placeholder' }),
        mid('Paste a clear photo here', 12, 149, 102, 13),
        t('Bruno', 124, 54, 76, 52, { bold: true }),
        t('answers to his name', 124, 76, 76, 15),
        hline(124, 86, 76, 0.8),
        t('Labrador mix, 4 years\nLight brown, white chest\nRed collar with a bell\nLimps a little on the left\nFriendly but frightened', 124, 90, 78, 15.5, { lineHeight: 1.45 }),
        ...slab('REWARD ₹5,000', 124, 142, 76, 18, 26, COND),
        fit('Last seen on 3 February, 7 pm', 10, 166, 190, 32),
        mid('near Gandhi Park gate, Sector 21, Panchkula', 10, 181, 190, 18),
        hline(10, 193, 190, 0.8),
        ...['Please do not chase him.', 'Take a photo and note the place.', 'Call at any hour, day or night.'].flatMap((s, i) => [art(pawPrint(), 10 + i * 64, 199, 11, undefined, { name: 'Paw' }), t(s, 23.5 + i * 64, 198, 49, 14, { lineHeight: 1.2 })]),
        fit('98765 43210', 10, 212, 190, 80, COND),
        ...tearStrip(210, 246, 51, 10, 'Lost dog Bruno\n98765 43210', 11),
      ]),
  },
  {
    id: 'pro-music-classes',
    label: 'Music class flyer',
    category: CAT,
    audience: ['teacher', 'student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Guitar up the side, batches and tear-off slips',
    tags: ['guitar', 'tabla', 'singing', 'sangeet', 'music lessons', 'hobby class', 'tear off'],
    build: () =>
      make('a4', 'Music classes', [
        art(guitar(), 6, 10, 90, 225, { name: 'Guitar' }),
        t('Learn to play the song', 98, 14, 102, 17, { ...SERIF, italic: true }),
        t('you can’t stop', 98, 22, 102, 17, { ...SERIF, italic: true }),
        fit('humming.', 98, 29, 102, 64, { ...SERIF, align: 'left' }),
        hline(98, 58, 102, 1.4),
        ...[
          ['Guitar', 'Sat, Sun 10 am', '₹1,200'],
          ['Keyboard', 'Tue, Thu 5 pm', '₹1,200'],
          ['Tabla', 'Mon, Wed 6 pm', '₹1,000'],
          ['Hindustani vocal', 'Daily 7 am', '₹1,500'],
          ['Little Stars, age 5 to 8', 'Sat 4 pm', '₹900'],
        ].flatMap(([a, b, c], i) => [t(a, 98, 64 + i * 19, 102, 18, { bold: true }), t(b, 98, 72 + i * 19, 60, 14), t(c, 160, 71 + i * 19, 40, 17, { bold: true, align: 'right' }), hline(98, 80.5 + i * 19, 102, 0.4)]),
        t('Fees are per month. Instruments are kept here for practice.', 98, 161, 102, 13.5, { lineHeight: 1.3 }),
        art(tabla(), 142, 176, 58, undefined, { name: 'Tabla' }),
        t('Free trial\nclass', 98, 178, 46, 26, { bold: true, lineHeight: 1.1 }),
        t('Sargam Studio\nAbove City Bakery, Shillong', 98, 212, 102, 15, { lineHeight: 1.3, bold: true }),
        t('98765 43210', 98, 226, 102, 24, { bold: true }),
        ...tearStrip(210, 243, 54, 9, 'Sargam music class\n98765 43210', 12),
      ]),
  },
  {
    id: 'pro-shifting-sale',
    label: 'House shifting sale',
    category: CAT,
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Price list of things to sell before you move',
    tags: ['moving sale', 'second hand', 'garage sale', 'furniture', 'purana samaan', 'sell'],
    build: () =>
      make('a4', 'House shifting sale', [
        fit('We are moving.', 10, 9, 190, 42, { align: 'left', bold: false }),
        fit('Your gain!', 10, 24, 126, 66, { align: 'left' }),
        art(truck(), 138, 24, 62, undefined, { name: 'Truck' }),
        hline(10, 64, 190, 2),
        ...[
          ['Double bed with storage, sheesham', '₹9,000'],
          ['Fridge 260 L, 4 years, works well', '₹7,500'],
          ['Washing machine, top load', '₹5,000'],
          ['Study table and chair', '₹2,200'],
          ['Steel almirah, 2 door', '₹3,800'],
          ['Room cooler with stand', '₹2,500'],
          ['Gas stove, 3 burner', '₹900'],
          ['Cycle, 20 inch, for age 7 to 10', '₹1,800'],
          ['Plants in pots, each', '₹80'],
          ['Books and toys, any five', '₹200'],
        ].flatMap(([a, b], i) => [box(11, 71.5 + i * 12.6, 6, 6, 0.8), ...leader(a, b, 22, 70.5 + i * 12.6, 178, 17)]),
        mid('Tick the box when sold. First come, first served. Pick-up is yours.', 10, 198, 190, 14, { ...SERIF, italic: true }),
        rbox(10, 208, 190, 30, 5, 1.4),
        t('Sat 29 and Sun 30 May\n10 am to 6 pm', 16, 212, 88, 20, { bold: true, lineHeight: 1.3 }),
        vline(108, 212, 22, 0.6),
        t('B-303, Palm Grove, Wakad, Pune\nNikhil 98765 43210', 113, 213, 84, 15, { lineHeight: 1.45 }),
        ...tearStrip(210, 244, 53, 10, 'Shifting sale\nB-303  98765 43210', 11),
      ]),
  },
];

export const PRO_POSTERS: CanvasTemplate[] = [...FESTIVALS, ...INVITES, ...EVENTS];
