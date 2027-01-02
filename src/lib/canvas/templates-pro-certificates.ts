/** Professional templates: Certificates. Each one has its own frame, drawn here in page mm. */
import { laurelArt, sealArt, stampArt } from './ornaments';
import type { CanvasTemplate } from './template-kit';
import { art, box, BLACK, field, fill, GREY, hline, icon, INK2, make, qr, rbox, signature, t, vline, WHITE } from './template-kit';
import type { El, SvgEl, TextEl } from './types';

/* ------------------------------------------------------------------ drawing helpers */

const n2 = (n: number) => `${Math.round(n * 100) / 100}`;
const TAU = Math.PI * 2;

export const svgDoc = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n2(w)} ${n2(h)}">${body}</svg>`;
/** Stroked and filled paths. */
export const ps = (d: string, sw = 0.5, extra = '') => `<path d="${d}" fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const pf = (d: string, color = '#000') => `<path d="${d}" fill="${color}"/>`;
export const rc = (x: number, y: number, w: number, h: number, sw = 0.5, rx = 0, f = 'none') =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${rx}" fill="${f}" stroke="${sw ? '#000' : 'none'}" stroke-width="${sw}"/>`;
export const ci = (x: number, y: number, r: number, sw = 0.5, f = 'none') => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${f}" stroke="${sw ? '#000' : 'none'}" stroke-width="${sw}"/>`;
export const at = (x: number, y: number, s: number, body: string, rot = 0) => `<g transform="translate(${n2(x)} ${n2(y)}) rotate(${n2(rot)}) scale(${s})">${body}</g>`;

/** A whole-page drawing that sits at the back and cannot be grabbed by mistake. */
export const back = (w: number, h: number, body: string, name = 'Frame'): SvgEl => art(svgDoc(w, h, body), 0, 0, w, h, { name, locked: true });
/** A drawing made in a 100 x 100 box. */
export const pic = (body: string, x: number, y: number, size: number, name = 'Picture', h = 100): SvgEl => art(svgDoc(100, h, body), x, y, size, (size * h) / 100, { name });

/** Centred text across the page (or a given column). */
const c = (W: number) => (text: string, y: number, size: number, o: Partial<TextEl> = {}, x = 22, w = W - 44) => t(text, x, y, w, size, { align: 'center', ...o });
const cl = c(297);
const cp = c(210);

/** Text running up the page (rot -90) or down it (rot 90), centred on a point. */
export function vtext(text: string, cx: number, cy: number, len: number, size: number, o: Partial<TextEl> = {}): TextEl {
  const h = size * 0.3528 * 1.15;
  return t(text, cx - len / 2, cy - h / 2, len, size, { align: 'center', rot: -90, h, ...o });
}

export function starD(cx: number, cy: number, R: number, r: number, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${n2(cx + q * Math.cos(a))} ${n2(cy + q * Math.sin(a))}`;
  }
  return `${d}Z`;
}

/** A ring of pointed petals. */
export function petalD(cx: number, cy: number, r0: number, r1: number, n: number, fat = 0.9, turn = 0) {
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU - Math.PI / 2 + turn;
    const half = (Math.PI / n) * fat;
    const m = r0 + (r1 - r0) * 0.5;
    const q = (r: number, b: number) => `${n2(cx + r * Math.cos(b))} ${n2(cy + r * Math.sin(b))}`;
    d += `M${q(r0, a)}Q${q(m, a - half * 1.25)} ${q(r1, a)}Q${q(m, a + half * 1.25)} ${q(r0, a)}Z`;
  }
  return d;
}

/** Line mandala of radius R. */
export function mandala(cx: number, cy: number, R: number, sw = 0.4) {
  const k = R / 50;
  let dots = '';
  for (let i = 0; i < 32; i += 1) dots += ci(cx + 43 * k * Math.cos((i / 32) * TAU), cy + 43 * k * Math.sin((i / 32) * TAU), 1 * k, 0, '#000');
  return (
    ci(cx, cy, 5 * k, sw) + ci(cx, cy, 2 * k, 0, '#000') + ps(petalD(cx, cy, 5 * k, 16 * k, 8), sw) + ps(petalD(cx, cy, 9 * k, 24 * k, 8, 0.9, Math.PI / 8), sw) + ci(cx, cy, 25 * k, sw) +
    ps(petalD(cx, cy, 25 * k, 38 * k, 16, 1), sw) + ps(petalD(cx, cy, 27 * k, 34 * k, 16, 0.5), sw) + ci(cx, cy, 39.5 * k, sw) + dots + ci(cx, cy, 46.5 * k, sw) + ps(petalD(cx, cy, 46.5 * k, 50 * k, 32, 1.1), sw)
  );
}

/** Repeats a motif along the four sides of a frame: fn gets the middle of each step and the side's angle. */
export function around(W: number, H: number, inset: number, step: number, fn: (x: number, y: number, deg: number, i: number) => string, corner = 0) {
  let out = '';
  const side = (x0: number, y0: number, dx: number, dy: number, len: number, deg: number) => {
    const n = Math.round(len / step);
    for (let i = 0; i < n; i += 1) {
      const s = ((i + 0.5) / n) * len;
      out += fn(x0 + dx * s, y0 + dy * s, deg, i);
    }
  };
  const a = inset + corner;
  side(a, inset, 1, 0, W - 2 * a, 0);
  side(W - inset, a, 0, 1, H - 2 * a, 90);
  side(W - a, H - inset, -1, 0, W - 2 * a, 180);
  side(inset, H - a, 0, -1, H - 2 * a, 270);
  return out;
}
/** The same drawing in all four corners (drawn for the top left one). */
export const corners = (W: number, H: number, body: string) =>
  `<g>${body}</g><g transform="translate(${W} 0) scale(-1 1)">${body}</g><g transform="translate(0 ${H}) scale(1 -1)">${body}</g><g transform="translate(${W} ${H}) scale(-1 -1)">${body}</g>`;

/* ------------------------------------------------------------------ pictures, 100 x 100 */

export const P = {
  lotus: ps('M50 82C34 72 30 46 50 20C70 46 66 72 50 82ZM47 81C26 78 14 58 22 34C32 38 39 44 42 50M53 81C74 78 86 58 78 34C68 38 61 44 58 50M44 82C22 88 4 76 2 54C10 52 16 53 20 56M56 82C78 88 96 76 98 54C90 52 84 53 80 56', 2.6) + ps('M22 92H78', 2.6),
  trophy:
    pf('M28 8H72V34C72 52 62 62 50 62S28 52 28 34Z') + ps('M28 16H10C10 34 18 44 31 45M72 16H90C90 34 82 44 69 45', 5) + pf('M46 60H54V76H46ZM34 76H66V84H34ZM26 84H74V94H26Z') + pf(starD(50, 32, 13, 5.5), '#fff'),
  medal: pf('M28 4H44L56 40H44ZM72 4H56L44 40H56Z') + ci(50, 66, 28, 4, '#fff') + ci(50, 66, 21, 1.5) + pf(starD(50, 66, 15, 6.4)),
  cap: pf('M50 18L98 40L50 62L2 40Z') + ps('M24 52V72C34 84 66 84 76 72V52', 4) + ps('M90 44V74', 3) + pf('M86 72H94L96 90H84Z'),
  cricket:
    `<g transform="rotate(38 50 50)">${rc(40, 2, 8, 26, 0, 3, '#000')}${rc(36, 26, 16, 62, 3, 5, '#fff')}${ps('M44 32V82', 1.6)}</g>` +
    ci(78, 74, 13, 3, '#fff') + ps('M69 65C76 70 79 78 78 87M73 62C80 68 83 77 82 86', 1.6, 'stroke-dasharray="2.4 2.4"'),
  stumps: ps('M30 24V94M50 24V94M70 24V94', 6) + ps('M30 18H49M51 18H70', 5) + ps('M14 94H86', 3),
  yogi:
    ci(50, 18, 11, 3.4) + ps('M50 29V33M40 36C36 48 38 58 41 66H59C62 58 64 48 60 36C55 32 45 32 40 36Z', 3.4) + ps('M40 38C26 46 20 58 14 70M60 38C74 46 80 58 86 70', 3.4) + ps('M41 66C24 68 10 76 12 84C22 90 46 86 60 80M59 66C76 68 90 76 88 84C78 90 62 88 52 84', 3.4),
  dropHeart: ps('M50 4C66 30 82 46 82 66C82 84 68 96 50 96S18 84 18 66C18 46 34 30 50 4Z', 4) + pf('M50 84C36 74 30 66 30 58C30 50 36 46 42 46C46 46 49 48 50 51C51 48 54 46 58 46C64 46 70 50 70 58C70 66 64 74 50 84Z'),
  sapling:
    ps('M50 82V34', 3.6) + pf('M50 50C34 52 22 42 20 24C38 22 50 32 50 50ZM50 40C50 24 62 12 80 12C80 30 68 42 50 40Z') + ps('M28 30C36 34 44 40 50 50M72 20C64 24 56 32 50 40', 1.6).replace(/#000/g, '#fff') + ps('M14 84C26 76 74 76 86 84M6 92H94', 3.4),
  mic: rc(36, 4, 28, 50, 4, 14) + ps('M37 20H52M37 29H52M37 38H52', 2.6) + ps('M24 40C24 78 76 78 76 40M50 68V90M32 92H68', 4),
  palette: ps('M50 8C22 8 4 26 4 50C4 76 24 92 46 92C56 92 56 84 52 78C48 70 54 64 62 64H78C90 64 96 56 96 46C96 24 76 8 50 8Z', 4) + ci(28, 40, 7, 0, '#000') + ci(46, 26, 7, 0, '#000') + ci(70, 30, 7, 3) + ci(26, 62, 7, 3),
  bee:
    ps('M44 36C30 10 56 2 56 30M60 34C62 8 88 16 70 38', 3) + `<ellipse cx="54" cy="56" rx="32" ry="22" fill="#fff" stroke="#000" stroke-width="3.6"/>` + pf('M44 35.5C47 34.5 50 34 53 34V78C50 78 47 77.5 44 76.5ZM64 35.5C68 37 72 39 75 42V70C72 73 68 75 64 76.5Z') + ci(32, 50, 2.6, 0, '#000') + ps('M26 62C29 65 33 65 35 62M30 36C26 30 20 28 16 30M38 32C36 26 32 22 27 22M86 56L96 56', 2.8),
  cradle: ps('M14 40C16 72 34 78 50 78S84 72 86 40Z', 4) + ps('M6 88C30 98 70 98 94 88M30 76L26 91M70 76L74 91', 4) + ps('M86 40C86 18 70 10 54 12L50 40', 4) + pf(starD(34, 58, 7, 3)) + pf(starD(50, 62, 7, 3)) + pf(starD(66, 58, 7, 3)),
  rings: ci(36, 58, 27, 4.6) + ci(64, 58, 27, 4.6) + pf('M28 14H44L48 22L36 33L24 22Z') + ps('M24 22H48M31 14L30 22L36 32L42 22L41 14', 1.1).replace(/#000/g, '#fff'),
  temple: ps('M50 2V10M50 10C58 16 64 28 66 42H34C36 28 42 16 50 10ZM28 42H72V50H28ZM32 50V90M68 50V90M42 90V68C42 60 58 60 58 68V90M14 90V62C14 56 24 52 32 54M86 90V62C86 56 76 52 68 54M4 90H96M0 97H100', 3) + pf('M50 2L62 5L50 9Z'),
  diya: pf('M50 8C60 24 62 32 58 40C55 46 45 46 42 40C38 32 40 24 50 8Z') + ps('M10 50H90C88 74 70 84 50 84S12 74 10 50Z', 4) + ps('M22 60C34 68 66 68 78 60M34 92H66', 3),
  steth: ps('M22 8H14V34C14 52 24 60 34 60S54 52 54 34V8H46M34 60V72C34 86 44 94 56 94S80 86 80 70V58', 5) + ci(80, 48, 10, 5) + ci(80, 48, 3, 0, '#000'),
  gear: ps(starD(50, 50, 46, 38, 12), 3) + ci(50, 50, 30, 3) + ci(50, 50, 10, 3),
  helmet: ps('M10 66C10 36 26 20 50 20S90 36 90 66Z', 4) + ps('M4 66H96V76H4ZM40 21V50M60 21V50M26 30V52M74 30V52', 4),
  cross: pf('M36 6H64V36H94V64H64V94H36V64H6V36H36Z'),
  paw: ps('M50 50C66 50 80 68 78 80C76 92 62 88 50 88S24 92 22 80C20 68 34 50 50 50Z', 3.4) + `<g fill="none" stroke="#000" stroke-width="3.4"><ellipse cx="16" cy="48" rx="9" ry="13"/><ellipse cx="38" cy="26" rx="10" ry="15"/><ellipse cx="62" cy="26" rx="10" ry="15"/><ellipse cx="84" cy="48" rx="9" ry="13"/></g>`,
  note: pf('M36 14L84 4V68C84 78 62 82 62 70C62 62 70 58 77 59V24L43 31V80C43 90 20 94 20 82C20 74 28 70 36 71Z'),
  nib: ps('M50 96L24 54L34 14H66L76 54ZM50 96V54', 4) + ci(50, 48, 6, 4) + pf('M32 4H68V10H32Z'),
};

/** Leafy sprig from (0,0) going right, `n` leaf pairs. */
export function sprig(n: number, gap = 7, leaf = 6) {
  let d = '';
  for (let i = 1; i <= n; i += 1) {
    const x = i * gap;
    const s = leaf * (1 - (i / n) * 0.35);
    d += `M${n2(x)} 0C${n2(x + s * 0.2)} ${n2(-s * 0.7)} ${n2(x + s * 0.8)} ${n2(-s)} ${n2(x + s * 1.3)} ${n2(-s)}C${n2(x + s * 1.2)} ${n2(-s * 0.4)} ${n2(x + s * 0.7)} 0 ${n2(x)} 0Z`;
    d += `M${n2(x)} 0C${n2(x + s * 0.2)} ${n2(s * 0.7)} ${n2(x + s * 0.8)} ${n2(s)} ${n2(x + s * 1.3)} ${n2(s)}C${n2(x + s * 1.2)} ${n2(s * 0.4)} ${n2(x + s * 0.7)} 0 ${n2(x)} 0Z`;
  }
  return ps(`M0 0H${n2((n + 0.6) * gap)}`, 0.5) + d.replace(/^/, '<path fill="#000" d="') + '"/>';
}

/** Mango (paisley) drop with its curl, about 40 x 50. */
const PAISLEY = ps('M12 46C-2 38 0 18 14 8C22 2 34 2 36 10C37 16 30 18 27 14C36 26 34 44 12 46Z', 0.9) + ps('M13 41C4 35 6 20 16 13C24 22 24 38 13 41Z', 0.6) + pf(petalD(14.5, 29, 1, 6.5, 8, 0.9)) + ps('M5 46C10 52 22 51 28 46', 0.6) + [0, 1, 2, 3, 4, 5].map((i) => ci(33.5 - i * i * 0.35, 21 + i * 4.6, 0.8, 0, '#000')).join('');

/** A dot-and-rule meta line. */
const meta = (pairs: [string, string][], x: number, y: number, w: number, size = 10): El[] => {
  const cw = w / pairs.length;
  return pairs.flatMap(([a, b], i) => [t(a, x + i * cw, y, cw, size - 1, { align: 'center', color: INK2 }), t(b, x + i * cw, y + size * 0.43, cw, size + 1, { align: 'center', bold: true }), ...(i ? [vline(x + i * cw, y, size * 0.9, 0.35)] : [])]);
};

type Spec = Omit<CanvasTemplate, 'category' | 'premium' | 'build'> & { els: () => El[] };
const cert = ({ els, ...s }: Spec): CanvasTemplate => ({ ...s, category: 'Certificates', premium: true, build: () => make(s.presetId, s.label, els()) });

/* ------------------------------------------------------------------ the templates */

export const PRO_CERTIFICATES: CanvasTemplate[] = [
  cert({
    id: 'pro-cert-samman-patra',
    label: 'Samman patra (Hindi)',
    audience: ['government', 'everyday', 'teacher'],
    presetId: 'a4',
    blurb: 'Hindi honour certificate inside a carved jharokha arch with a lotus',
    tags: ['सम्मान पत्र', 'samman patra', 'gram panchayat', 'sarpanch', 'hindi certificate', 'honour'],
    els: () => {
      let arch = 'M24 282V104';
      for (let i = 1; i <= 10; i += 1) {
        const a = Math.PI + (i / 10) * Math.PI;
        const peak = i === 5 ? -7 : 0;
        arch += `A15 15 0 0 1 ${n2(105 + 81 * Math.cos(a))} ${n2(104 + 76 * Math.sin(a) + peak)}`;
      }
      arch += 'V282Z';
      const rose = (x: number, y: number, r: number) => ps(petalD(x, y, r * 0.3, r, 10, 1), 0.45) + ci(x, y, r * 0.22, 0, '#000') + ci(x, y, r * 1.15, 0.45);
      return [
        back(210, 297, rc(9, 9, 192, 279, 1.3) + rc(12, 12, 186, 273, 0.4) + ps(arch, 1.1) + `<g transform="translate(3.6 5.4) scale(.9655 .972)">${ps(arch, 0.4)}</g>` + rose(30, 30, 12) + rose(180, 30, 12) + rose(53, 21.5, 5) + rose(157, 21.5, 5) + rose(20.5, 52, 4.5) + rose(189.5, 52, 4.5), 'Jharokha frame'),
        pic(P.lotus, 91, 38, 28, 'Lotus'),
        cp('ग्राम पंचायत सुंदरपुर', 70, 20, { bold: true }, 34, 142),
        cp('विकास खंड – शिवगंज, जिला – विदिशा (म.प्र.)', 80, 12, { color: INK2 }, 34, 142),
        cp('सम्मान पत्र', 92, 50, { bold: true, font: 'serif' }, 30, 150),
        hline(62, 119, 32, 0.6), icon('diamond', 102.5, 116.5, 5), hline(116, 119, 32, 0.6),
        cp('यह सम्मान पत्र सादर भेंट किया जाता है', 127, 13, {}, 34, 142),
        cp('श्रीमती सुनीता देवी अहिरवार', 138, 27, { bold: true, font: 'serif' }, 30, 150),
        hline(46, 153, 118, 0.5),
        cp('को ग्राम में स्वच्छता, जल संरक्षण और बालिका शिक्षा के क्षेत्र में किए गए उत्कृष्ट एवं प्रेरणादायक कार्य के लिए। ग्राम पंचायत आपके उज्ज्वल भविष्य और उत्तम स्वास्थ्य की कामना करती है।', 159, 13.5, { lineHeight: 1.6 }, 38, 134),
        cp('26 जनवरी 2027  ·  गणतंत्र दिवस समारोह', 198, 12.5, { bold: true }, 34, 142),
        art(stampArt(), 90, 213, 30, 30, { name: 'Seal space' }), t('मुहर', 90, 225.5, 30, 11, { align: 'center', color: GREY }),
        ...signature(36, 258, 52, 'रमेश कुमार पटेल', 'सरपंच', 11.5), ...signature(122, 258, 52, 'अनिल वर्मा', 'ग्राम पंचायत सचिव', 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-abhinandan-patra',
    label: 'Abhinandan patra (Hindi)',
    audience: ['government', 'teacher', 'everyday'],
    presetId: 'a4',
    blurb: 'Long Hindi felicitation address for a retirement or public honour, with paisley corners',
    tags: ['अभिनंदन पत्र', 'vidai', 'सेवानिवृत्ति', 'farewell', 'felicitation', 'retirement'],
    els: () => [
      back(210, 297,
        rc(8.5, 8.5, 193, 280, 1) + rc(16, 16, 178, 265, 0.5) + around(210, 297, 12.25, 7.4, (x, y, d, i) => at(x, y, 1, i % 2 ? pf('M-2.6 0L0 -2.6L2.6 0L0 2.6Z') : ps(petalD(0, 0, 0.5, 3, 6, 1), 0.4), d), 3.7) + corners(210, 297, rc(8.5, 8.5, 7.5, 7.5, 0.5) + ps(petalD(12.25, 12.25, 0.4, 3.4, 8, 1), 0.45) + at(19, 19, 0.82, PAISLEY)),
        'Paisley frame'),
      cp('आदर्श उच्च माध्यमिक विद्यालय, रतनपुर', 27, 14, { bold: true }, 52, 106),
      cp('अभिनंदन पत्र', 42, 42, { bold: true, font: 'serif' }, 50, 110),
      cp('सेवा में सादर समर्पित', 64, 12.5, { color: INK2 }, 50, 110),
      cp('श्री हरिशंकर शर्मा', 73, 26, { bold: true, font: 'serif' }, 30, 150),
      cp('वरिष्ठ अध्यापक (हिंदी)  ·  सेवाकाल 1993 – 2027', 87, 12.5, {}, 30, 150),
      hline(40, 96, 130, 0.5),
      t('मान्यवर,', 27, 101, 156, 15, { bold: true }),
      t('चौंतीस वर्षों की निष्ठापूर्ण सेवा के बाद आज आप सेवानिवृत्त हो रहे हैं। यह क्षण हमारे लिए गर्व का भी है और विदाई की भावुकता का भी। आपने इस विद्यालय को केवल पढ़ाया नहीं, उसे सँवारा है।', 27, 109.5, 156, 14.5, { lineHeight: 1.6 }),
      t('कर्मयोगी,', 27, 138, 156, 15, { bold: true }),
      t('समय की पाबंदी, सरल स्वभाव और विद्यार्थियों के प्रति आपका स्नेह हम सबके लिए आदर्श रहा। आपके पढ़ाए हुए विद्यार्थी आज देश के कोने-कोने में विद्यालय का नाम रोशन कर रहे हैं।', 27, 146.5, 156, 14.5, { lineHeight: 1.6 }),
      t('स्नेही मार्गदर्शक,', 27, 175, 156, 15, { bold: true }),
      t('हम ईश्वर से प्रार्थना करते हैं कि आप सदा स्वस्थ, प्रसन्न और सक्रिय रहें, और आपका आशीर्वाद हमें इसी तरह मिलता रहे।', 27, 183.5, 156, 14.5, { lineHeight: 1.6 }),
      cp('हम हैं आपके –  समस्त विद्यालय परिवार', 206, 15, { bold: true }, 30, 150),
      cp('30 जून 2027, रतनपुर', 215, 12, { color: INK2 }, 30, 150),
      ...signature(62, 243, 86, 'डॉ. मीना सक्सेना', 'प्रधानाचार्य', 12),
    ],
  }),
  cert({
    id: 'pro-cert-sports-day',
    label: 'Sports day winner',
    audience: ['teacher', 'student', 'kids'],
    presetId: 'a4-land',
    blurb: 'Running-track lanes sweep across the corner; tick 1st, 2nd or 3rd place',
    tags: ['sports', 'khel', 'race', 'winner', 'annual sports', 'khelkud'],
    els: () => {
      let lanes = '';
      for (let i = 0; i < 7; i += 1) lanes += ps(`M${n2(8 + i * 12)} 8V102A${n2(100 - i * 12)} ${n2(100 - i * 7)} 0 0 0 108 ${n2(202 - i * 7)}H289`, i === 0 || i === 6 ? 1.4 : 0.6);
      for (let r = 0; r < 12; r += 1) for (let k = 0; k < 3; k += 1) if ((r + k) % 2) lanes += rc(262 + k * 3.5, 160 + r * 3.5, 3.5, 3.5, 0, 0, '#000');
      return [
        back(297, 210, rc(8, 8, 281, 194, 1.4) + lanes, 'Track'),
        ...[1, 2, 3, 4, 5, 6].map((n, i) => t(`${n}`, 9 + i * 12, 14, 10, 20, { align: 'center', bold: true, font: 'condensed' })),
        t('ANNUAL SPORTS DAY', 96, 20, 185, 38, { bold: true, font: 'condensed', align: 'right', letterSpacing: 0.02 }),
        t('Green Valley Public School, Nashik  ·  18 December 2027', 96, 38, 185, 12, { align: 'right', color: INK2 }),
        hline(96, 46, 185, 1.2),
        t('This certificate goes to', 96, 53, 185, 13, { align: 'right' }),
        t('Arjun Deshmukh', 92, 60, 189, 40, { bold: true, align: 'right' }),
        t('of Class VIII – B, Shivaji House, for running a brilliant race in the', 96, 79, 185, 13, { align: 'right' }),
        t('200 METRES  ·  BOYS UNDER 14', 96, 88, 185, 20, { bold: true, font: 'condensed', align: 'right' }),
        ...[['1st', 'Gold'], ['2nd', 'Silver'], ['3rd', 'Bronze']].flatMap(([a, b], i) => [
          rbox(162 + i * 41, 103, 37, 19, 3, i ? 0.5 : 1.3), t(a, 165 + i * 41, 105.5, 20, 19, { bold: true }), t(b, 165 + i * 41, 114, 22, 10), rbox(188 + i * 41, 108, 8, 8, 1, 0.6),
          ...(i ? [] : [icon('check', 188.5, 106.5, 9, 9)]),
        ]),
        t('Time:  26.4 seconds', 96, 110, 60, 12, { bold: true, align: 'right' }),
        ...signature(132, 144, 70, 'Mr. Prakash Jadhav', 'Sports teacher', 11), ...signature(211, 144, 70, 'Dr. Anita Kulkarni', 'Principal', 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-cricket',
    label: 'Player of the match',
    audience: ['everyday', 'student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Big stacked title, bat and ball drawing, and a score strip for a cricket tournament',
    tags: ['cricket', 'tournament', 'man of the match', 'trophy', 'league', 'khel'],
    els: () => {
      let hatch = '';
      for (let x = 0; x < 300; x += 6) hatch += `M${x} 20L${x + 12} 8H${x + 15}L${x + 3} 20ZM${x} 202L${x + 12} 190H${x + 15}L${x + 3} 202Z`;
      return [
        back(297, 210, `<defs><clipPath id="cc"><rect x="8" y="8" width="281" height="194"/></clipPath></defs><g clip-path="url(#cc)">${pf(hatch)}</g>` + ps('M8 20H289M8 190H289', 0.8) + ci(238, 88, 52, 0.5) + ci(238, 88, 49, 1.4), 'Stripes'),
        pic(P.stumps, 217, 46, 60, 'Stumps'), pic(P.cricket, 186, 50, 74, 'Bat and ball'),
        t('SHAKTI CUP 2027  ·  T20 TENNIS BALL LEAGUE', 16, 29, 170, 12.5, { bold: true, letterSpacing: 0.06 }),
        t('PLAYER', 15, 38, 170, 62, { bold: true, font: 'condensed', lineHeight: 1 }),
        t('OF THE MATCH', 16, 60, 170, 38, { bold: true, font: 'condensed', lineHeight: 1 }),
        hline(16, 79, 150, 1.6),
        t('Imran Sheikh', 16, 86, 165, 34, { bold: true, font: 'serif' }),
        hline(16, 102.5, 150, 0.4),
        t('of Azad Nagar XI, for a match-winning all-round performance against Royal Strikers in Semi Final 2, played on 14 November 2027 at Nehru Maidan, Kota.', 16, 107, 150, 12.5, { lineHeight: 1.4 }),
        ...[['67', 'RUNS'], ['38', 'BALLS'], ['7 / 3', 'FOURS / SIXES'], ['2 / 21', 'BOWLING']].flatMap(([a, b], i) => [box(16 + i * 45, 133, 42, 22, i ? 0.5 : 1.2), t(a, 16 + i * 45, 135.5, 42, 24, { bold: true, align: 'center', font: 'condensed' }), t(b, 16 + i * 45, 147.5, 42, 9.5, { align: 'center', bold: true })]),
        ...signature(16, 173, 70, 'Umpire', 'Suresh Rathore', 11), ...signature(114, 173, 70, 'Organiser', 'Shakti Yuva Club', 11), ...signature(212, 173, 66, 'Chief guest', 'Anil Mehra', 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-yoga',
    label: 'Yoga camp certificate',
    audience: ['everyday', 'teacher', 'government'],
    presetId: 'a4',
    blurb: 'Seated yoga figure in a rising sun, for a yoga day, camp or teacher course',
    tags: ['yoga', 'yog shivir', 'योग', 'health', 'international yoga day', 'dhyan'],
    els: () => {
      let rays = '';
      for (let i = 0; i <= 24; i += 1) {
        const a = Math.PI + (i / 24) * Math.PI;
        const r = i % 2 ? 62 : 74;
        rays += `M${n2(105 + 50 * Math.cos(a))} ${n2(106 + 50 * Math.sin(a))}L${n2(105 + r * Math.cos(a))} ${n2(106 + r * Math.sin(a))}`;
      }
      return [
        back(210, 297, rc(10, 10, 190, 277, 0.5, 16) + rc(12.5, 12.5, 185, 272, 1.2, 14) + ps(rays, 1.3) + ps('M59 106A46 46 0 0 1 151 106', 0.8) + ps('M30 106H180', 1.2) + ps('M44 110H166M58 114H152', 0.7), 'Sun'),
        pic(P.yogi, 74, 62, 62, 'Yoga figure', 92),
        cp('YOGA SHIVIR', 122, 42, { bold: true, letterSpacing: 0.12 }),
        cp('CERTIFICATE OF PARTICIPATION', 141, 14, { letterSpacing: 0.2, bold: true }),
        cp('presented to', 156, 13, { italic: true, font: 'serif' }),
        cp('Lakshmi Narayanan', 164, 34, { font: 'serif' }),
        hline(48, 181, 114, 0.5),
        cp('for completing the 7-day morning yoga camp, 15 to 21 June 2027, with regular practice of asana, pranayama and dhyana.', 187, 13, { lineHeight: 1.5 }, 36, 138),
        rbox(36, 213, 138, 16, 8, 0.6), ...meta([['Sessions attended', '7 of 7'], ['Hours', '10.5'], ['Level', 'Beginner']], 36, 215.5, 138, 10.5),
        ...signature(32, 253, 62, 'Yogacharya Devika Rao', 'Yoga teacher', 11), ...signature(116, 253, 62, 'Mohan Iyer', 'President, Prana Seva Trust', 11),
        cp('करें योग, रहें निरोग', 271, 13, { bold: true }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-blood-donor',
    label: 'Blood donor certificate',
    audience: ['everyday', 'government', 'police', 'student'],
    presetId: 'a4-land',
    blurb: 'Thank-you certificate with a large drop, blood group and number of donations',
    tags: ['blood donation', 'raktdan', 'रक्तदान', 'camp', 'donor', 'mahadan'],
    els: () => [
      back(297, 210, rc(9, 9, 279, 192, 1.2) + ps('M199 9V201', 1.2) + ps('M243.5 24C262 52 281 72 281 100C281 124 264 139 243.5 139S206 124 206 100C206 72 225 52 243.5 24Z', 1.6) + ps('M243.5 33C259 57 275.5 76 275.5 100C275.5 120 261 133.5 243.5 133.5S211.5 120 211.5 100C211.5 76 228 57 243.5 33Z', 0.5) + ps('M20 151H60L66 140L74 164L82 130L90 158L95 151H187', 1.3), 'Drop'),
      t('B+', 210, 76, 67, 72, { bold: true, align: 'center' }), t('BLOOD GROUP', 210, 110, 67, 10.5, { bold: true, align: 'center', letterSpacing: 0.12 }),
      t('This was donation no.', 203, 151, 81, 12, { align: 'center' }), t('12', 203, 156, 81, 46, { bold: true, align: 'center' }), t('One unit can help up to three people', 203, 180, 81, 10.5, { align: 'center', color: INK2 }),
      t('JEEVAN YOUTH CLUB, JAIPUR', 20, 21, 168, 12, { bold: true, letterSpacing: 0.12 }),
      t('Certificate of\nGratitude', 20, 32, 172, 42, { font: 'serif', bold: true, lineHeight: 1.05 }),
      t('Presented with deep respect to', 20, 73, 168, 13, { color: INK2 }),
      t('Pooja Rathore', 20, 80, 168, 36, { bold: true }), hline(20, 98, 167, 0.6),
      t('for donating blood of her own free will at the Voluntary Blood Donation Camp held on 14 June 2027 at Community Hall, Malviya Nagar. Your gift gives someone another chance at life.', 20, 103, 167, 13, { lineHeight: 1.45 }),
      ...signature(20, 184, 72, 'Dr. Vivek Mathur', 'Medical Officer, Blood Centre', 11), ...signature(115, 184, 72, 'Neeraj Saini', 'Camp Organiser', 11),
    ],
  }),
  cert({
    id: 'pro-cert-tree-planting',
    label: 'Tree planting certificate',
    audience: ['government', 'student', 'teacher', 'everyday'],
    presetId: 'a4-land',
    blurb: 'Leaf border and a young sapling, with tree name, place and tree number',
    tags: ['plantation', 'vriksharopan', 'वृक्षारोपण', 'green', 'environment', 'eco club'],
    els: () => [
      back(297, 210, around(297, 210, 13, 11.6, (x, y, d, i) => at(x, y, 1, pf(i % 2 ? 'M-5 0C-4 -4.6 1 -5.6 5 -3.6C3 0 -1 1 -5 0Z' : 'M-5 0C-4 4.6 1 5.6 5 3.6C3 0 -1 -1 -5 0Z'), d), 6) + rc(13, 13, 271, 184, 0.7, 4) + rc(21, 21, 255, 168, 0.4, 2), 'Leaf border'),
      pic(P.sapling, 126, 27, 45, 'Sapling'),
      cl('ONE TREE  ·  ONE PROMISE', 76, 13, { bold: true, letterSpacing: 0.3 }),
      cl('Certificate of Tree Planting', 83, 36, { bold: true, font: 'serif' }, 26, 245),
      cl('This is to thank', 102, 13, { italic: true, font: 'serif' }),
      cl('Gurpreet Kaur', 109, 32, { bold: true }), hline(88, 125, 121, 0.5),
      cl('who planted this tree and has promised to water and protect it for the next three years.', 130, 13),
      rbox(34, 141, 229, 17, 3, 0.6), ...meta([['Tree', 'Neem'], ['Planted at', 'Govt. School, Phagwara'], ['Date', '5 June 2027'], ['Tree no.', 'GK – 0148']], 34, 143.5, 229, 11),
      ...signature(40, 176, 70, 'Eco Club In-charge', undefined, 11), ...signature(187, 176, 70, 'Head of Institution', undefined, 11),
    ],
  }),
  cert({
    id: 'pro-cert-volunteer-hours',
    label: 'Volunteer service hours',
    audience: ['student', 'everyday', 'teacher', 'government'],
    presetId: 'a4',
    blurb: 'Community service certificate with a day-by-day table of hours, for college and job files',
    tags: ['volunteer', 'social service', 'ngo', 'seva', 'community', 'internship hours'],
    els: () => {
      let weave = '';
      for (let y = 10; y < 287; y += 11.54) weave += `M12 ${n2(y)}L21 ${n2(y + 5.77)}L12 ${n2(y + 11.54)}M21 ${n2(y)}L30 ${n2(y + 5.77)}L21 ${n2(y + 11.54)}M30 ${n2(y)}L39 ${n2(y + 5.77)}L30 ${n2(y + 11.54)}`;
      const rows = [['02.05.2027', 'Evening classes, Ward 7 library', '4'], ['09.05.2027', 'Health check-up camp desk', '6'], ['16.05.2027', 'River bank cleaning drive', '5'], ['23.05.2027', 'Book collection and sorting', '6'], ['30.05.2027', 'Food packing and distribution', '7'], ['06.06.2027', 'Sapling planting, Lake Road', '4']];
      return [
        back(210, 297, `<defs><clipPath id="vc"><rect x="10" y="10" width="28" height="277"/></clipPath></defs><g clip-path="url(#vc)">${ps(weave, 1.5)}</g>` + rc(10, 10, 28, 277, 0.8), 'Woven side'),
        t('SAHYOG FOUNDATION', 48, 14, 150, 15, { bold: true, letterSpacing: 0.12 }), t('Regd. charitable trust  ·  Kozhikode, Kerala', 48, 21.5, 150, 10.5, { color: INK2 }),
        t('Volunteer\nService\nCertificate', 47, 36, 150, 46, { bold: true, lineHeight: 1 }),
        hline(48, 89, 40, 2.4),
        t('This certifies that', 48, 97, 150, 13), t('Fathima Nazreen', 48, 104, 150, 30, { bold: true, font: 'serif' }),
        t('B.A. Sociology, second year, gave her time and effort as a volunteer with us from 2 May to 6 June 2027. She was punctual, kind and a pleasure to work with.', 48, 120, 150, 12.5, { lineHeight: 1.45 }),
        box(48, 145, 150, 73, 0.8), fill(48, 145, 150, 10),
        t('DATE', 51, 147.6, 30, 10.5, { bold: true, color: WHITE }), t('WORK DONE', 82, 147.6, 80, 10.5, { bold: true, color: WHITE }), t('HOURS', 172, 147.6, 26, 10.5, { bold: true, color: WHITE, align: 'center' }),
        vline(80, 155, 54, 0.35), vline(172, 155, 63, 0.35),
        ...rows.flatMap((r, i) => [hline(48, 164 + i * 9, 150, 0.35), t(r[0], 51, 157 + i * 9, 30, 11), t(r[1], 82, 157 + i * 9, 88, 11), t(r[2], 172, 157 + i * 9, 26, 11, { align: 'center' })]),
        t('TOTAL HOURS OF SERVICE', 51, 211, 118, 11, { bold: true, align: 'right' }), t('32', 172, 210, 26, 15, { bold: true, align: 'center' }),
        t('Certificate no.  SF/VOL/2027/061', 48, 227, 90, 10.5), t('Date:  10 June 2027', 138, 227, 60, 10.5, { align: 'right' }),
        ...signature(48, 262, 64, 'Shalini Menon', 'Volunteer Coordinator', 11), ...signature(134, 262, 64, 'K. P. Rahman', 'Secretary', 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-computer-course',
    label: 'Computer course with marks',
    audience: ['student', 'teacher', 'shop'],
    presetId: 'a4',
    blurb: 'Computer institute certificate with photo box, subject marks, grade and QR',
    tags: ['computer centre', 'dca', 'tally', 'basic computer', 'institute', 'marksheet'],
    els: () => {
      const trace = ps('M10 62V40L22 28V10M10 52V34L16 28V10M10 72V46L28 28V16H60M34 10V16M40 22H74L80 16V10M22 58V50L40 32H52', 0.7) + [[60, 16], [34, 17], [22, 59.5], [53.5, 32], [10, 73]].map(([x, y]) => ci(x, y, 1.5, 0.7, '#fff')).join('') + rc(10, 10, 4, 4, 0, 0, '#000');
      const subj = [['Computer fundamentals and Windows', '100', '88'], ['Word processing and typing', '100', '91'], ['Spreadsheets and data entry', '100', '84'], ['Accounting software with GST', '100', '79'], ['Internet, email and online forms', '100', '93']];
      return [
        back(210, 297, rc(9, 9, 192, 279, 1) + corners(210, 297, trace), 'Circuit frame'),
        cp('SHREE GANESH COMPUTER CENTRE', 42, 17, { bold: true, letterSpacing: 0.06 }, 30, 150),
        cp('Station Road, Bhilwara, Rajasthan  ·  98765 43210', 50, 10.5, { color: INK2 }, 45, 120),
        cp('DIPLOMA IN COMPUTER APPLICATIONS', 61, 24, { bold: true, font: 'condensed', letterSpacing: 0.06 }, 26, 158), hline(40, 73, 130, 0.5),
        box(150, 82, 34, 42, 0.6), t('Paste\nphoto', 150, 97, 34, 11, { align: 'center', color: GREY }),
        t('This is to certify that', 26, 84, 118, 12), t('Dinesh Kumar Mali', 26, 91, 120, 25, { bold: true }), hline(26, 104, 116, 0.5),
        t('S/o Shri Ramlal Mali has completed a six-month course from 4 January to 30 June 2027 and passed the final examination of this centre.', 26, 108, 118, 12, { lineHeight: 1.4 }),
        fill(26, 133, 158, 9), box(26, 133, 158, 63, 0.7), t('SUBJECT', 29, 135.2, 90, 10.5, { bold: true, color: WHITE }), t('MAX.', 130, 135.2, 27, 10.5, { bold: true, color: WHITE, align: 'center' }), t('MARKS', 157, 135.2, 27, 10.5, { bold: true, color: WHITE, align: 'center' }),
        vline(130, 142, 54, 0.35), vline(157, 142, 54, 0.35),
        ...subj.flatMap((r, i) => [hline(26, 151 + i * 9, 158, 0.35), t(r[0], 29, 144.3 + i * 9, 100, 11), t(r[1], 130, 144.3 + i * 9, 27, 11, { align: 'center' }), t(r[2], 157, 144.3 + i * 9, 27, 11, { align: 'center' })]),
        t('TOTAL', 29, 189, 90, 11.5, { bold: true }), t('500', 130, 189, 27, 11.5, { bold: true, align: 'center' }), t('435', 157, 189, 27, 11.5, { bold: true, align: 'center' }),
        ...meta([['Percentage', '87%'], ['Grade', 'A'], ['Roll no.', 'SG-2027-114'], ['Date', '10.07.2027']], 26, 201, 158, 11),
        qr('SG-2027-114', 90, 218, 30), cp('Scan to check', 249, 9.5, { color: INK2 }, 75, 60),
        ...signature(26, 242, 54, 'Examiner', undefined, 11), ...signature(130, 242, 54, 'Centre Director', undefined, 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-typing-speed',
    label: 'Typing speed certificate',
    audience: ['student', 'government', 'teacher', 'shop'],
    presetId: 'a4-land',
    blurb: 'Huge words-per-minute figure and accuracy above a drawn keyboard, English or Hindi',
    tags: ['typing test', 'steno', 'wpm', 'hindi typing', 'टाइपिंग', 'computer'],
    els: () => {
      let keys = '';
      const row = (y: number, x0: number, count: number, letters = '') => {
        for (let i = 0; i < count; i += 1) keys += rc(x0 + i * 17.2, y, 15.4, 13.4, letters[i] === '*' ? 1.6 : 0.6, 2.4);
      };
      row(147, 29, 14); row(162, 37.6, 13); row(177, 29, 2); row(177, 29 + 17.2 * 12, 2);
      keys += rc(63.4, 177, 170, 13.4, 0.6, 2.4);
      const L = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P']];
      return [
        back(297, 210, rc(9, 9, 279, 192, 1.3, 6) + rc(17, 140, 263, 54, 0.9, 5) + keys + ps('M130 24V128', 0.6), 'Keyboard'),
        ...L[0].map((k, i) => t(k, 29 + (i + 1) * 17.2, 150.5, 15.4, 12, { align: 'center', bold: true })), ...L[1].map((k, i) => t(k, 37.6 + (i + 1) * 17.2, 165.5, 15.4, 12, { align: 'center', bold: true })),
        t('45', 18, 22, 62, 165, { bold: true, font: 'condensed', lineHeight: 1 }), t('NET SPEED', 80, 36, 46, 12, { bold: true, letterSpacing: 0.12 }), t('words\nper minute', 80, 44, 46, 19, { bold: true, lineHeight: 1.1 }),
        hline(20, 90, 102, 0.5),
        ...[['Accuracy', '97.2%'], ['Language', 'English'], ['Test time', '10 minutes'], ['Key strokes', '2,312']].flatMap(([a, b], i) => [t(a, 20, 94 + i * 8.5, 50, 12), t(b, 70, 94 + i * 8.5, 52, 13, { bold: true, align: 'right' })]),
        t('TYPING SPEED CERTIFICATE', 139, 23, 142, 21, { bold: true, font: 'condensed', letterSpacing: 0.06 }), t('Saraswati Typing and Steno Institute, Patna', 139, 33, 142, 12, { color: INK2 }),
        t('Certified that', 139, 48, 142, 12.5), t('Vikash Kumar Jha', 139, 54, 142, 30, { bold: true, font: 'serif' }), hline(139, 69.5, 140, 0.5),
        t('appeared for the typing test on 22 August 2027 and achieved the result shown here. The passage was typed on a computer under supervision.', 139, 74, 140, 12.5, { lineHeight: 1.45 }),
        t('Certificate no.  STI/2027/0392', 139, 97, 140, 10.5), ...signature(139, 121, 62, 'Test supervisor', undefined, 11), ...signature(217, 121, 62, 'Institute head', undefined, 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-spoken-english',
    label: 'Spoken English level',
    audience: ['student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Language course certificate with a five-step level staircase and skill scores',
    tags: ['english speaking', 'language', 'coaching', 'level', 'spoken', 'course'],
    els: () => {
      const steps = ['Starter', 'Basic', 'Conversation', 'Fluent', 'Advanced'];
      return [
        back(297, 210, rc(9, 9, 279, 192, 0.6) + ps('M9 34V9H34M263 9H288V34M288 176V201H263M34 201H9V176', 3) + ps('M196 24H264Q270 24 270 30V56Q270 62 264 62H224L212 72V62H196Q190 62 190 56V30Q190 24 196 24Z', 1.4) + ps('M200 34H258M200 43H258M200 52H236', 1), 'Speech bubble'),
        t('EASYTALK LANGUAGE ACADEMY', 20, 22, 160, 12, { bold: true, letterSpacing: 0.15 }), t('She speaks.\nWith confidence.', 19, 31, 168, 40, { bold: true, lineHeight: 1.04 }),
        t('CERTIFICATE IN SPOKEN ENGLISH', 20, 68, 168, 14, { bold: true, letterSpacing: 0.1 }), hline(20, 78, 257, 0.5),
        t('Awarded to', 20, 84, 120, 12), t('Anjali Soren', 20, 90, 130, 34, { bold: true, font: 'serif' }),
        t('for completing 60 classroom hours between 1 April and 30 June 2027 and reaching the level marked here.', 20, 107, 122, 12.5, { lineHeight: 1.45 }),
        ...[['Listening', '8 / 10'], ['Speaking', '9 / 10'], ['Reading', '8 / 10'], ['Writing', '7 / 10']].flatMap(([a, b], i) => [t(a, 20 + i * 31, 132, 30, 10.5, { color: INK2 }), t(b, 20 + i * 31, 137, 30, 14, { bold: true })]),
        ...steps.flatMap((s, i) => {
          const h = 12 + i * 11;
          const x = 152 + i * 25;
          const on = i === 2;
          return [on ? fill(x, 148 - h, 25, h) : box(x, 148 - h, 25.4, h, 0.7), t(`${i + 1}`, x, 149.5 - h, 25, 18, { bold: true, align: 'center', color: on ? WHITE : BLACK }), t(s, x - 1, 150, 27, 9.5, { align: 'center', bold: on })];
        }),
        ...signature(20, 180, 70, 'Rebecca Tirkey', 'Course teacher', 11), ...signature(113, 180, 70, 'Sanjay Lakra', 'Director', 11), t('Ranchi\n30 June 2027', 207, 174, 70, 12, { align: 'right', lineHeight: 1.35 }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-tailoring',
    label: 'Tailoring course certificate',
    audience: ['everyday', 'government', 'teacher', 'shop'],
    presetId: 'a4-land',
    blurb: 'Stitched border with buttons, needle and thread, and a measuring tape along the foot',
    tags: ['silai', 'सिलाई', 'stitching', 'skill training', 'mahila', 'self help group'],
    els: () => {
      let tape = '';
      for (let i = 0; i <= 110; i += 1) tape += `M${n2(38.5 + i * 2)} 184V${i % 10 === 0 ? 177 : i % 5 === 0 ? 179.5 : 181.5}`;
      const button = ci(22, 22, 7.5, 1, '#fff') + ci(22, 22, 5.6, 0.45) + [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].map(([a, b]) => ci(22 + a, 22 + b, 0.9, 0, '#000')).join('');
      return [
        back(297, 210, rc(8, 8, 281, 194, 0.9, 4) + `<rect x="13" y="13" width="271" height="184" rx="3" fill="none" stroke="#000" stroke-width="1.1" stroke-dasharray="5 3"/>` + corners(297, 210, button) + rc(35.5, 174, 226, 16, 0.8) + ps(tape, 0.4) + ps('M196 52C210 40 214 66 226 54C238 42 232 30 246 30', 0.7) + pf('M196 51L176.5 62.5L195 53.5Z') + ps('M176 63L199 50', 1.3) + ci(198.3, 50.4, 1.6, 0.6, '#fff'), 'Stitched frame'),
        ...[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => t(`${v}`, 33.5 + v * 2, 184.6, 10, 9.5, { align: 'center', bold: true })),
        art(svgDoc(100, 100, ci(22, 78, 15, 6) + ci(78, 78, 15, 6) + pf('M30 66L66 4L74 10L40 72ZM70 66L34 4L26 10L60 72Z')), 240, 24, 24, 24, { name: 'Scissors' }),
        t('UDAAN MAHILA SKILL CENTRE', 36, 26, 150, 12.5, { bold: true, letterSpacing: 0.15 }), t('Certificate in Tailoring', 35, 38, 160, 32, { bold: true, font: 'serif' }), t('सिलाई प्रशिक्षण प्रमाण पत्र', 36, 55, 140, 17),
        hline(36, 70, 225, 0.5),
        t('This is to certify that', 36, 76, 225, 12.5), t('Rekha Bai Yadav', 36, 82, 225, 36, { bold: true }),
        t('has completed 300 hours of practical training in cutting, stitching and finishing, and can now make the garments ticked below on her own.', 36, 101, 225, 13, { lineHeight: 1.45 }),
        ...['Petticoat and blouse', 'Salwar suit', 'School uniform', 'Kurta pyjama', 'Alteration and repair', 'Machine care'].flatMap((s, i) => {
          const x = 36 + (i % 3) * 76, y = 120 + Math.floor(i / 3) * 10;
          return [box(x, y, 5.5, 5.5, 0.6), ...(i === 3 ? [] : [icon('check', x + 0.4, y - 0.8, 6.5, 6.5)]), t(s, x + 8.5, y + 0.3, 66, 12)];
        }),
        ...signature(36, 158, 66, 'Trainer', 'Savita Chauhan', 11), ...signature(195, 158, 66, 'Centre head', 'Kavita Tiwari', 11), t('Batch:  January – April 2027\nDate:  30 April 2027', 110, 152, 77, 11, { align: 'center', lineHeight: 1.4 }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-beauty-course',
    label: 'Beauty course certificate',
    audience: ['everyday', 'shop', 'teacher'],
    presetId: 'a4',
    blurb: 'Oval wreath frame with flowers, for beautician, mehndi and make-up courses',
    tags: ['beautician', 'parlour', 'makeup', 'mehndi', 'salon', 'ब्यूटी पार्लर'],
    els: () => {
      let wreath = '';
      for (let i = 0; i < 76; i += 1) {
        const a = (i / 76) * TAU;
        const x = 105 + 87 * Math.cos(a), y = 148.5 + 130 * Math.sin(a);
        const deg = (Math.atan2(130 * Math.cos(a), -87 * Math.sin(a)) * 180) / Math.PI;
        wreath += at(x, y, 1, ps(i % 2 ? 'M-4.5 0C-3 -5 2 -6 5 -4C4 0 0 1.5 -4.5 0Z' : 'M-4.5 0C-3 5 2 6 5 4C4 0 0 -1.5 -4.5 0Z', 0.5), deg);
      }
      const flower = (x: number, y: number, r: number) => ci(x, y, r * 1.02, 0, '#fff') + `<path d="${petalD(x, y, r * 0.2, r, 6, 1.25)}" fill="#fff" stroke="#000" stroke-width="0.7"/>` + ps(petalD(x, y, r * 0.2, r * 0.62, 6, 0.8, Math.PI / 6), 0.5) + ci(x, y, r * 0.18, 0, '#000');
      return [
        back(210, 297, `<ellipse cx="105" cy="148.5" rx="80" ry="123" fill="none" stroke="#000" stroke-width="1"/><ellipse cx="105" cy="148.5" rx="77.5" ry="120.5" fill="none" stroke="#000" stroke-width="0.4"/>` + `<ellipse cx="105" cy="148.5" rx="87" ry="130" fill="none" stroke="#000" stroke-width="0.5"/>` + wreath + flower(105, 20, 11) + flower(84, 23, 7.5) + flower(126, 23, 7.5) + flower(105, 277, 11) + flower(84, 274, 7.5) + flower(126, 274, 7.5), 'Flower wreath'),
        cp('NIKHAR BEAUTY ACADEMY', 50, 13, { bold: true, letterSpacing: 0.14 }, 50, 110), cp('Civil Lines, Gorakhpur', 57, 11, { color: INK2 }, 55, 100),
        cp('Certificate', 68, 46, { font: 'serif', italic: true }, 35, 140), cp('IN BEAUTY AND HAIR CARE', 90, 13, { bold: true, letterSpacing: 0.16 }, 35, 140),
        hline(75, 101, 60, 0.5), cp('proudly given to', 107, 13, { italic: true, font: 'serif' }, 40, 130), cp('Shabnam Ansari', 115, 32, { bold: true, font: 'serif' }, 33, 144),
        cp('who has completed the three-month professional course and practised on real clients under guidance in', 133, 12.5, { lineHeight: 1.45 }, 43, 124),
        cp('Facial and skin care  ·  Threading and waxing\nHair cutting and styling  ·  Bridal make-up\nMehndi and saree draping', 150, 12.5, { bold: true, lineHeight: 1.5 }, 38, 134),
        ...meta([['Duration', '3 months'], ['Grade', 'A+'], ['Date', '12.03.2027']], 50, 177, 110, 11),
        ...signature(45, 212, 52, 'Trainer', 'Nisha Gupta', 11), ...signature(113, 212, 52, 'Academy head', 'Farah Naaz', 11), cp('Certificate no. NBA/27/064', 236, 10, { color: INK2 }, 60, 90),
      ];
    },
  }),
  cert({
    id: 'pro-cert-music-dance',
    label: 'Music and dance recital',
    audience: ['student', 'teacher', 'everyday', 'kids'],
    presetId: 'a4-land',
    blurb: 'Half mandala rising from the left edge, for classical dance, vocal or tabla recitals',
    tags: ['kathak', 'bharatanatyam', 'sangeet', 'nritya', 'classical', 'arangetram'],
    els: () => [
      back(297, 210, `<defs><clipPath id="md"><rect x="9" y="9" width="279" height="192"/></clipPath></defs><g clip-path="url(#md)">${mandala(14, 105, 92, 0.55)}</g>` + rc(9, 9, 279, 192, 0.9) + ps('M118 190H278M118 192.5H278', 0.5), 'Mandala'),
      pic(P.note, 250, 20, 24, 'Music note'),
      t('NUPUR KALA KENDRA', 118, 24, 125, 13, { bold: true, letterSpacing: 0.16 }), t('School of Kathak and Hindustani Music, Lucknow', 118, 31, 128, 11, { color: INK2 }),
      t('Recital\nCertificate', 117, 42, 160, 50, { font: 'serif', bold: true, lineHeight: 1 }),
      t('presented to', 118, 87, 160, 13, { italic: true, font: 'serif' }), t('Ananya Srivastava', 118, 94, 160, 30, { bold: true }), hline(118, 109, 160, 0.5),
      t('for her graceful solo Kathak performance in teentaal at the annual evening “Ghungroo 2027”, before an invited audience at Kala Bhavan auditorium.', 118, 114, 160, 12.5, { lineHeight: 1.45 }),
      ...[['Form', 'Kathak'], ['Year of training', 'Fourth'], ['Date', '6 March 2027']].flatMap(([a, b], i) => [t(a, 118 + i * 54, 138, 52, 10.5, { color: INK2 }), t(b, 118 + i * 54, 143, 52, 14, { bold: true })]),
      ...signature(118, 173, 68, 'Guru Meera Trivedi', 'Dance teacher', 11), ...signature(210, 173, 68, 'Ustad Salim Khan', 'Chief guest', 11),
    ],
  }),
  cert({
    id: 'pro-cert-drawing',
    label: 'Drawing competition prize',
    audience: ['kids', 'student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Crayon-box border, palette and a big pencil under the child’s name',
    tags: ['drawing', 'painting', 'chitrakala', 'art', 'colouring', 'kids prize'],
    els: () => {
      const crayon = (len: number) => rc(-4.6, -len / 2, 9.2, len, 0.7) + ps(`M-4.6 ${-len / 2}L-2 ${-len / 2 - 5}H2L4.6 ${-len / 2}M-4.6 ${-len / 2 + 3}H4.6M-4.6 ${len / 2 - 3}H4.6`, 0.7);
      let row = '';
      for (let i = 0; i < 27; i += 1) {
        const x = 17.5 + i * 10.1;
        row += at(x, 19.5, 1, crayon(13 + (i % 3) * 1.2));
        row += at(x, 190.5, 1, crayon(13 + ((i + 1) % 3) * 1.2), 180);
      }
      const pencil = rc(68, 113, 146, 9, 0.8) + ps('M68 116H214M68 119H214', 0.4) + ps('M214 113L230 117.5L214 122', 0.8) + pf('M225 116.1L230 117.5L225 118.9Z') + rc(60, 113, 8, 9, 0.8) + rc(52, 113, 8, 9, 0.8, 2, '#000') + ps('M62.5 113V122M65.5 113V122', 0.5);
      return [
        back(297, 210, row + rc(11, 29, 275, 152, 1.1, 5) + pencil + ps('M232 117.5C240 112 244 124 252 117C258 112 262 120 268 116', 0.9), 'Crayons and pencil'),
        pic(P.palette, 24, 40, 40, 'Palette'), art(svgDoc(100, 100, ps(starD(50, 50, 46, 20), 4)), 236, 42, 36, 36, { name: 'Star' }), t('2nd', 236, 54, 36, 22, { align: 'center', bold: true, font: 'casual' }),
        cl('Little Artist Award', 38, 42, { bold: true, font: 'casual' }, 66, 166), cl('Inter-School Drawing Competition 2027', 59, 15, { bold: true }, 66, 166), cl('Topic: My Village', 67, 14, {}, 66, 166),
        cl('This prize belongs to', 84, 15, { font: 'casual' }), cl('Ishaan Bora', 92, 40, { bold: true, font: 'casual' }),
        cl('Class 3, Brahmaputra Valley School, Jorhat. Your colours told a lovely story!', 129, 14, {}),
        ...signature(38, 165, 70, 'Art teacher', undefined, 11.5), ...signature(189, 165, 70, 'Judge', undefined, 11.5), cl('9 October 2027', 159, 13, { bold: true }, 112, 73),
      ];
    },
  }),
  cert({
    id: 'pro-cert-olympiad',
    label: 'Maths olympiad rank',
    audience: ['student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Triangle mosaic panel with score, rank and percentile boxes',
    tags: ['olympiad', 'maths', 'ganit', 'rank', 'scholarship', 'exam topper'],
    els: () => {
      let m = '';
      const u = 16;
      for (let r = 0; r < 12; r += 1)
        for (let q = 0; q < 4; q += 1) {
          const x = 224 + q * u, y = 9 + r * u, k = (r * 3 + q * 5 + ((r * q) % 3)) % 6;
          m += rc(x, y, u, u, 0.5);
          if (k === 0) m += pf(`M${x} ${y}L${x + u} ${y}L${x} ${y + u}Z`);
          else if (k === 1) m += ps(`M${x} ${y}L${x + u} ${y + u}M${x + u} ${y}L${x} ${y + u}`, 0.5);
          else if (k === 2) m += ps([3, 6, 9, 12].map((d) => `M${x} ${y + d + 1}L${x + d + 1} ${y}M${x + d - 1} ${y + u}L${x + u} ${y + d - 1}`).join(''), 0.5);
          else if (k === 3) m += ci(x + 8, y + 8, 5.5, 0.8) + ci(x + 8, y + 8, 2, 0, '#000');
          else if (k === 4) m += ps(`M${x} ${y + u}A16 16 0 0 1 ${x + u} ${y}M${x + 5} ${y + u}A11 11 0 0 1 ${x + u} ${y + 5}M${x + 10} ${y + u}A6 6 0 0 1 ${x + u} ${y + 10}`, 0.6);
          else m += pf(`M${x + 8} ${y + 2}L${x + 14} ${y + 14}H${x + 2}Z`);
        }
      return [
        back(297, 210, rc(9, 9, 279, 192, 1) + m + ps('M224 9V201', 1), 'Mosaic'),
        t('GANIT MANTHAN OLYMPIAD 2027', 20, 21, 194, 13, { bold: true, letterSpacing: 0.12 }), t('State Level  ·  Final Round', 20, 28, 194, 11.5, { color: INK2 }),
        t('CERTIFICATE OF\nEXCELLENCE', 19, 39, 196, 42, { bold: true, font: 'condensed', lineHeight: 1.05 }), hline(20, 76, 194, 0.5),
        t('Awarded to', 20, 82, 194, 12), t('Meenakshi Sundaram', 20, 88, 196, 33, { bold: true, font: 'serif' }),
        t('Class IX, Vaigai Vidyalaya, Madurai', 20, 104, 194, 13, { bold: true }), t('for outstanding performance in the written paper held on 28 November 2027, in which 4,860 students from 212 schools took part.', 20, 112, 190, 12.5, { lineHeight: 1.45 }),
        ...[['SCORE', '94 / 100'], ['STATE RANK', '7'], ['PERCENTILE', '99.8'], ['GRADE', 'A1']].flatMap(([a, b], i) => [box(20 + i * 49, 132, 45, 21, 0.6), fill(20 + i * 49, 132, 45, 1.8), t(a, 20 + i * 49, 136, 45, 10, { align: 'center', letterSpacing: 0.08 }), t(b, 20 + i * 49, 141, 45, 20, { align: 'center', bold: true })]),
        ...signature(20, 179, 72, 'Chief Examiner', 'Dr. R. Balaji', 11), ...signature(142, 179, 72, 'Convenor', 'Prof. Latha Nair', 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-science-fair',
    label: 'Science exhibition award',
    audience: ['student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Honeycomb of lab drawings beside the project title, team names and place won',
    tags: ['science fair', 'vigyan mela', 'project', 'model', 'exhibition', 'विज्ञान'],
    els: () => {
      const hx = (x: number, y: number, r: number, sw: number) => ps(Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${n2(x + r * Math.cos((i * Math.PI) / 3 + Math.PI / 6))} ${n2(y + r * Math.sin((i * Math.PI) / 3 + Math.PI / 6))}`).join('') + 'Z', sw);
      const R = 23, dx = R * 1.732, x0 = 42;
      const cells: [number, number][] = [[x0, 44], [x0 + dx, 44], [x0 + dx / 2, 44 + R * 1.5], [x0 + dx * 1.5, 44 + R * 1.5], [x0, 44 + R * 3], [x0 + dx, 44 + R * 3], [x0 + dx / 2, 44 + R * 4.5]];
      const atom = [0, 60, 120].map((a) => `<ellipse cx="0" cy="0" rx="14" ry="5" fill="none" stroke="#000" stroke-width="1.1" transform="rotate(${a})"/>`).join('') + ci(0, 0, 2.4, 0, '#000');
      const flask = ps('M-3.5 -12H3.5M-2.5 -12V-4L-10 11H10L2.5 -4V-12M-7 5H7', 1.1) + ci(-2, 8, 1.1, 0, '#000') + ci(3, 7.5, 1.1, 0, '#000');
      const bulb = ps('M-4 6C-4 2 -9 0 -9 -5A9 9 0 0 1 9 -5C9 0 4 2 4 6ZM-3.5 9H3.5M-2 12H2M-3 -4L0 -1L3 -4M0 -1V6', 1.1);
      const micro = ps('M-9 12H9M-2 12C9 12 11 0 3 -4M-6 7H2M-5 -11L-1 -13L5 1L1 3ZM-7 -8L-3 -10', 1.2);
      const magnet = ps('M-10 -10V1A10 10 0 0 0 10 1V-10H4V1A4 4 0 0 1 -4 1V-10ZM-10 -5H-4M4 -5H10', 1.1);
      const gear = at(-12, -12, 0.24, P.gear.replace(/stroke-width="3"/g, 'stroke-width="5"'));
      const planet = ci(0, 0, 8, 1.1) + `<ellipse cx="0" cy="0" rx="14" ry="4" fill="none" stroke="#000" stroke-width="1.1" transform="rotate(-20)"/>`;
      const pics = [atom, flask, bulb, micro, gear, magnet, planet];
      return [
        back(297, 210, rc(9, 9, 279, 192, 1.2) + cells.map(([x, y], i) => hx(x, y, R - 1, 1.2) + hx(x, y, R - 3, 0.4) + at(x, y, 1, pics[i])).join(''), 'Science honeycomb'),
        t('DISTRICT SCIENCE EXHIBITION 2027', 126, 22, 152, 13, { bold: true, letterSpacing: 0.06 }), t('Best Working\nModel', 125, 32, 155, 42, { bold: true, lineHeight: 1.03 }),
        rbox(235, 48, 42, 17, 8.5, 1.3), t('1st PRIZE', 235, 53, 42, 14, { bold: true, align: 'center' }), hline(126, 71, 151, 0.5),
        t('Project', 126, 76, 151, 11, { color: INK2 }), t('Low-cost water purifier from rice husk', 126, 81, 152, 17, { bold: true }),
        t('Team', 126, 93, 151, 11, { color: INK2 }), t('Harsh Vardhan Patil\nSneha Gaikwad\nTabrez Momin', 126, 98, 76, 17, { font: 'serif', bold: true, lineHeight: 1.3 }),
        t('Guide teacher', 207, 93, 70, 11, { color: INK2 }), t('Mrs. Vaishali More', 207, 98, 72, 14, { bold: true }), t('School', 207, 108, 70, 11, { color: INK2 }), t('Z. P. High School,\nPandharpur', 207, 113, 72, 13, { bold: true, lineHeight: 1.25 }),
        t('The judges praised the clear explanation and the use of local material.', 126, 134, 151, 12, { italic: true, font: 'serif', lineHeight: 1.4 }),
        t('11 December 2027', 126, 158, 50, 12, { bold: true }),
        ...signature(126, 181, 68, 'Jury member', undefined, 11), ...signature(209, 181, 68, 'Exhibition convenor', undefined, 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-debate',
    label: 'Best speaker award',
    audience: ['student', 'teacher', 'advocate'],
    presetId: 'a4',
    blurb: 'Poster-like portrait page with giant quote marks for debates, moots and elocution',
    tags: ['debate', 'vaad vivad', 'elocution', 'moot court', 'speech', 'भाषण'],
    els: () => {
      const q = 'M0 30C0 12 8 3 24 0V7C16 9 12 14 12 20H24V44H0Z';
      return [
        back(210, 297, at(16, 20, 1, pf(q)) + at(46, 20, 1, pf(q)) + at(194, 250, 0.62, pf(q), 180) + at(175.5, 250, 0.62, pf(q), 180) + ps('M16 12H194M16 285H194', 1.6), 'Quote marks'),
        pic(P.mic, 158, 22, 36, 'Microphone'),
        t('BEST\nSPEAKER', 15, 74, 180, 82, { bold: true, font: 'condensed', lineHeight: 0.95 }),
        t('Dr. Kamala Rao Memorial Debate  ·  2027', 16, 131, 178, 14, { bold: true }), hline(16, 141, 178, 0.6),
        t('This award is presented to', 16, 148, 178, 13), t('Rehan Qureshi', 16, 155, 178, 38, { font: 'serif', bold: true }),
        t('of Chamundi Law College, Mysuru, who spoke for the motion', 16, 174, 178, 13),
        t('“This house believes that every village needs its own library.”', 16, 184, 178, 17, { italic: true, font: 'serif', lineHeight: 1.3 }),
        ...[['Content', '38 / 40'], ['Delivery', '27 / 30'], ['Rebuttal', '26 / 30'], ['Total', '91 / 100']].flatMap(([a, b], i) => [t(a, 16 + i * 38, 203, 36, 11, { color: INK2 }), t(b, 16 + i * 38, 208, 36, 16, { bold: true })]),
        t('19 February 2027', 16, 224, 80, 12),
        ...signature(16, 262, 66, 'Chairperson', 'Justice (Retd.) A. Hegde', 11), ...signature(92, 262, 66, 'Faculty convenor', 'Dr. Priya Shenoy', 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-spelling-bee',
    label: 'Spelling bee winner',
    audience: ['kids', 'teacher', 'student'],
    presetId: 'a4-land',
    blurb: 'Honeycomb letters spell CHAMPION while a bee buzzes around the name',
    tags: ['spelling bee', 'english', 'word game', 'kids competition', 'vocabulary'],
    els: () => {
      const hx = (x: number, y: number, r: number, sw: number, f = 'none') => `<path d="${Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${n2(x + r * Math.cos((i * Math.PI) / 3 + Math.PI / 6))} ${n2(y + r * Math.sin((i * Math.PI) / 3 + Math.PI / 6))}`).join('')}Z" fill="${f}" stroke="#000" stroke-width="${sw}"/>`;
      const word = 'CHAMPION'.split('');
      const X = (i: number) => 148.5 + (i - 3.5) * 27.7;
      const Y = (i: number) => (i % 2 ? 54 : 46);
      const comb: string[] = [];
      for (const [x, y] of [[20, 190], [33.9, 190], [47.7, 190], [26.9, 178], [40.8, 178], [20, 166], [33.9, 166], [26.9, 154]]) comb.push(hx(x, y, 7.4, 0.8));
      const mirror = `<g transform="translate(297 0) scale(-1 1)">${comb.join('')}</g>`;
      return [
        back(297, 210, rc(8, 8, 281, 194, 1.6, 10) + word.map((_, i) => hx(X(i), Y(i), 15.4, 1.5) + hx(X(i), Y(i), 13, 0.4)).join('') + comb.join('') + mirror + ps('M41 123C48 108 60 124 54 130C46 136 46 114 62 107', 0.8, 'stroke-dasharray="0.1 2.6"'), 'Honeycomb'),
        ...word.map((ch, i) => t(ch, X(i) - 12, Y(i) - 7.6, 24, 36, { bold: true, align: 'center' })),
        cl('SPELLING BEE 2027', 19, 17, { bold: true, letterSpacing: 0.3 }), pic(P.bee, 20, 112, 30, 'Bee'),
        cl('The word wizard of Class 4 is', 78, 17, { font: 'casual' }), cl('Joel D’Souza', 88, 46, { bold: true, font: 'casual' }, 70, 157), hline(80, 110, 137, 0.7, { dash: true }),
        cl('who spelled 24 words without a single mistake and won the final round with', 115, 14, {}, 64, 169), rbox(91, 133, 115, 17, 8.5, 1), cl('CHRYSANTHEMUM', 137, 22, { bold: true, letterSpacing: 0.12 }, 91, 115),
        ...signature(66, 184, 66, 'English teacher', undefined, 12), ...signature(165, 184, 66, 'Head teacher', undefined, 12), cl('Mandovi Primary School, Margao  ·  20 August 2027', 158, 12.5, {}, 64, 169),
      ];
    },
  }),
  cert({
    id: 'pro-cert-reading-star',
    label: 'Reading star bookshelf',
    audience: ['kids', 'teacher'],
    presetId: 'a4',
    blurb: 'A shelf of 20 blank book spines: write or colour one for each book read',
    tags: ['reading', 'library', 'books', 'kids reward', 'pustak', 'reading log'],
    els: () => {
      let shelf = '';
      const seq = [15, 12.5, 16, 13.5, 11.5, 15.5, 14, 12, 16.5, 13.5];
      const hs = [46, 40, 50, 43, 38, 48, 44, 51, 41, 47];
      const nums: El[] = [];
      for (let r = 0; r < 2; r += 1) {
        const base = 156 + r * 62;
        let x = 24;
        for (let i = 0; i < 10; i += 1) {
          const w = seq[(i + r * 3) % 10], h = hs[(i * 3 + r * 4) % 10];
          shelf += rc(x, base - h, w, h, 0.9, 1) + ps(`M${x} ${base - h + 5}H${x + w}M${x} ${base - 14}H${x + w}`, 0.5) + (i % 3 === 0 ? ps(`M${x} ${base - h + 7.5}H${x + w}`, 0.5) : '') + (i % 4 === 1 ? pf(starD(x + w / 2, base - h + 11.5, 3, 1.3)) : '');
          nums.push(t(`${r * 10 + i + 1}`, x - 1, base - 11.5, w + 2, 14, { align: 'center', bold: true, font: 'casual' }));
          x += w + 2.1;
        }
        shelf += rc(18, base, 174, 4.5, 0.9, 1, '#000');
      }
      return [
        back(210, 297, rc(9, 9, 192, 279, 2, 8) + rc(13, 13, 184, 271, 0.5, 5) + shelf + ps('M18 92V226M192 92V226', 1.4), 'Bookshelf'),
        pic(P.cap, 24, 20, 30, 'Graduation cap'), art(svgDoc(100, 100, pf(starD(50, 52, 48, 21))), 158, 20, 26, 26, { name: 'Star' }),
        cp('Reading Star', 22, 44, { bold: true, font: 'casual' }, 52, 106), cp('I read 20 books!', 43, 19, { font: 'casual' }, 52, 106),
        cp('Aadhya Pillai', 60, 38, { bold: true, font: 'casual' }, 30, 150), hline(40, 79, 130, 0.7), cp('wrote one book name on every spine', 82, 14, {}, 30, 150),
        ...nums,
        cp('My favourite book was  “The Clever Crow of Kochi”', 231, 14, { bold: true }, 20, 170),
        ...signature(28, 264, 66, 'Class teacher', undefined, 12), ...signature(116, 264, 66, 'Librarian', undefined, 12),
      ];
    },
  }),
  cert({
    id: 'pro-cert-kg-graduation',
    label: 'Kindergarten graduation',
    audience: ['kids', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Bunting flags, graduation cap and a space for the child’s photo',
    tags: ['kindergarten', 'ukg', 'nursery', 'play school', 'graduation', 'annual day'],
    els: () => {
      let flags = '';
      for (let s = 0; s < 3; s += 1) {
        const x0 = 10 + s * 92.3;
        flags += ps(`M${x0} 12Q${x0 + 46.1} 34 ${x0 + 92.3} 12`, 0.8);
        for (let i = 0; i < 7; i += 1) {
          const u = (i + 0.5) / 7, x = x0 + u * 92.3, y = 12 + 44 * u * (1 - u), slope = (Math.atan((44 * (1 - 2 * u)) / 92.3) * 180) / Math.PI;
          const k = (i + s) % 3;
          flags += at(x, y, 1, k === 0 ? pf('M-5 0H5L0 12Z') : ps('M-5 0H5L0 12Z', 0.8) + (k === 1 ? ps('M-3.5 3.5H3.5M-2 7.2H2', 0.7) : ci(0, 4, 1.5, 0, '#000')), slope);
        }
      }
      return [
        back(297, 210, flags + ps('M10 60V196Q10 201 15 201H282Q287 201 287 196V60', 1.4) + ci(56, 108, 33, 1.4) + `<circle cx="56" cy="108" r="36.5" fill="none" stroke="#000" stroke-width="1" stroke-dasharray="0.1 4" stroke-linecap="round"/>`, 'Bunting'),
        t('Child’s\nphoto', 33, 102, 46, 15, { align: 'center', color: GREY, font: 'casual' }), pic(P.cap, 28, 52, 42, 'Graduation cap'),
        t('HAPPY GRADUATION!', 100, 48, 180, 37, { bold: true, font: 'casual', align: 'center' }), t('Sunshine Play School, Siliguri', 100, 67, 180, 14, { bold: true, align: 'center' }),
        t('Hip hip hooray for', 100, 82, 180, 16, { font: 'casual', align: 'center' }), t('Tenzin Lama', 100, 90, 180, 44, { bold: true, font: 'casual', align: 'center' }), hline(118, 111, 144, 0.7),
        t('who finished UKG and is ready for Class 1. You learned to read, count, share and laugh. We are so proud of you!', 108, 116, 164, 14.5, { align: 'center', lineHeight: 1.45 }),
        ...['Kind friend', 'Curious mind', 'Neat worker'].flatMap((s, i) => [icon('star', 108 + i * 57, 142, 9, 9), t(s, 118.5 + i * 57, 144, 46, 13, { bold: true })]),
        ...signature(108, 178, 68, 'Class teacher', undefined, 12), ...signature(202, 178, 68, 'Principal', undefined, 12), t('27 March 2027', 22, 174, 68, 14, { align: 'center', bold: true }), t('UKG – Butterflies', 22, 152, 68, 14, { align: 'center', font: 'casual' }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-full-attendance',
    label: 'Full attendance award',
    audience: ['teacher', 'student', 'kids'],
    presetId: 'a4-land',
    blurb: 'A 100% headline over a month-by-month table of school days present',
    tags: ['attendance', 'hajri', 'regular student', '100 percent', 'punctual', 'उपस्थिति'],
    els: () => {
      const mon = ['APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR'];
      const days = [22, 8, 12, 25, 23, 24, 19, 21, 22, 20, 22, 17];
      return [
        back(297, 210, rc(9, 9, 279, 192, 1.4) + around(297, 210, 15, 6, (x, y) => ci(x, y, 1.1, 0, '#000')), 'Dotted frame'),
        t('100%', 24, 20, 118, 104, { bold: true, font: 'condensed', lineHeight: 1 }), t('FULL\nATTENDANCE', 114, 26, 160, 42, { bold: true, font: 'condensed', lineHeight: 1.05 }), t('Session 2026 – 27', 196, 60, 76, 13, { align: 'right' }), 
        hline(25, 72, 247, 1), t('Not a single day missed by', 25, 78, 120, 13), t('Kiran Chhetri', 25, 85, 150, 34, { bold: true, font: 'serif' }), t('Class VII – A, Roll No. 18\nHimalayan Model School, Gangtok', 178, 86, 94, 13, { align: 'right', lineHeight: 1.4 }),
        ...mon.flatMap((m, i) => { const x = 25 + i * 20.58; return [box(x, 107, 20.58, 33, 0.5), fill(x, 107, 20.58, 8.5), t(m, x, 109, 20.58, 11, { bold: true, align: 'center', color: WHITE }), t(`${days[i]}`, x, 117.5, 20.58, 20, { bold: true, align: 'center' }), icon('check', x + 6.8, 129, 7.5, 7.5)]; }),
        t('Days school was open: 235', 25, 145, 90, 12.5), t('Days present: 235', 182, 145, 90, 12.5, { align: 'right', bold: true }),
        ...signature(25, 177, 66, 'Class teacher', undefined, 11.5), ...signature(115.5, 177, 66, 'Attendance in-charge', undefined, 11.5), ...signature(206, 177, 66, 'Principal', undefined, 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-farewell-memory',
    label: 'School farewell memory',
    audience: ['student', 'teacher'],
    presetId: 'a4',
    blurb: 'Farewell page with three taped photo frames, a class title and lines for friends',
    tags: ['farewell', 'class 12', 'vidai', 'yearbook', 'batch', 'slam book'],
    els: () => {
      const frame = (w: number, h: number) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="0.9"/>` + rc(-w / 2 + 4, -h / 2 + 4, w - 8, h - 17, 0.5) + `<rect x="-10" y="${-h / 2 - 3.5}" width="20" height="7" fill="#fff" stroke="#000" stroke-width="0.5"/>` + ps(`M-7 ${-h / 2 - 3.5}V${-h / 2 + 3.5}M-3.5 ${-h / 2 - 3.5}V${-h / 2 + 3.5}M0 ${-h / 2 - 3.5}V${-h / 2 + 3.5}M3.5 ${-h / 2 - 3.5}V${-h / 2 + 3.5}M7 ${-h / 2 - 3.5}V${-h / 2 + 3.5}`, 0.4);
      return [
        back(210, 297, rc(9, 9, 192, 279, 0.9) + at(52, 124, 1, frame(56, 66), -5) + at(158, 124, 1, frame(56, 66), 5) + at(105, 129, 1, frame(56, 66), 1), 'Photo frames'),
        cp('CLASS OF 2027', 20, 54, { bold: true, font: 'condensed', letterSpacing: 0.04 }, 12, 186), cp('Aravalli Senior Secondary School, Ajmer  ·  Farewell, 6 February 2027', 44, 12, {}, 14, 182), hline(20, 53, 170, 0.5),
        cp('Once an Aravallian, always an Aravallian', 58, 21, { italic: true, font: 'serif' }, 14, 182), 
        t('First day', 77, 153.5, 56, 12, { align: 'center', font: 'casual', rot: 1 }), t('The gang', 24, 148.5, 56, 12, { align: 'center', font: 'casual', rot: -5 }), t('Last day', 130, 148.5, 56, 12, { align: 'center', font: 'casual', rot: 5 }),
        cp('Simran Kaur Ahluwalia', 170, 31, { bold: true, font: 'serif' }, 14, 182), cp('XII – Commerce', 185, 13, { bold: true }, 14, 182),
        rbox(36, 194, 138, 17, 8.5, 1), cp('Title:  MISS HOMEWORK-ALREADY-DONE', 199, 15.5, { bold: true }, 36, 138),
        t('What your friends want to say', 20, 217, 170, 13, { bold: true }), ...[231, 240, 249].flatMap((y) => [hline(20, y, 82, 0.35), hline(108, y, 82, 0.35)]),
        ...signature(28, 268, 64, 'Class teacher', undefined, 11), ...signature(118, 268, 64, 'Principal', undefined, 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-best-teacher',
    label: 'Teachers’ Day award',
    audience: ['teacher', 'student', 'government'],
    presetId: 'a4-land',
    blurb: 'Framed blackboard with chalk tray, books and an apple, from the students',
    tags: ['teachers day', 'shikshak diwas', 'best teacher', 'guru', 'शिक्षक सम्मान'],
    els: () => {
      const apple = ps('M50 30C36 18 10 26 10 54C10 80 30 96 42 94C47 93 53 93 58 94C70 96 90 80 90 54C90 26 64 18 50 30ZM50 30C50 20 52 12 58 6', 4) + pf('M56 18C64 6 76 6 84 10C78 20 66 24 56 18Z');
      return [
        back(297, 210, rc(9, 9, 279, 174, 1.4, 3) + rc(15, 15, 267, 162, 0.6, 1.5) + ps('M9 9L15 15M288 9L282 15M9 183L15 177M288 183L282 177', 0.6) + rc(70, 183, 157, 5.5, 1) + rc(86, 179.5, 14, 3.5, 0.6, 1.5, '#fff') + rc(104, 179.5, 9, 3.5, 0.6, 1.5, '#fff') + rc(190, 176.5, 24, 6.5, 0.8, 1, '#fff') + ps('M190 180H214', 1.4) + ps('M40 188.5L34 201M257 188.5L263 201', 1.4), 'Blackboard'),
        pic(apple, 26, 24, 34, 'Apple'), art(svgDoc(100, 100, rc(8, 66, 84, 20, 4, 3) + rc(16, 44, 72, 20, 4, 3) + rc(24, 22, 60, 20, 4, 3) + ps('M20 66V86M28 44V64M34 22V42', 3)), 236, 24, 34, 34, { name: 'Books' }),
        cl('Thank You, Teacher', 26, 44, { bold: true, font: 'casual' }, 62, 173), cl('BEST TEACHER AWARD  ·  5 SEPTEMBER 2027', 48, 14, { bold: true, letterSpacing: 0.14 }, 62, 173),
        hline(110, 60, 77, 0.6), cl('With love and respect, the students of Shanti Nagar Public School honour', 66, 14, {}), cl('Mrs. Saroj Bala Thakur', 76, 40, { bold: true, font: 'serif' }, 24, 249),
        cl('Mathematics, Classes VI to X', 96, 14, { bold: true }), cl('for making hard sums feel easy, for never giving up on the last bench, and for the patience that taught us more than any textbook.', 105, 15, { italic: true, font: 'serif', lineHeight: 1.5 }, 46, 205),
        ...signature(34, 156, 72, 'Head Girl', 'Ritika Negi', 11.5), ...signature(112.5, 156, 72, 'Head Boy', 'Aman Bisht', 11.5), ...signature(191, 156, 72, 'Principal', 'Dr. H. S. Rawat', 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-retirement',
    label: 'Retirement with timeline',
    audience: ['government', 'everyday', 'police', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Service journey drawn as a timeline from joining day to the last working day',
    tags: ['retirement', 'superannuation', 'sevanivritti', 'सेवानिवृत्ति', 'farewell', 'office'],
    els: () => {
      const pts: [string, string][] = [['1991', 'Joined as Junior Clerk, Guntur'], ['1999', 'Senior Assistant, Accounts'], ['2008', 'Superintendent, Nellore'], ['2017', 'Administrative Officer'], ['2027', 'Retired with honour']];
      const sun = Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI; const q = i % 2 ? 27 : 32; return `M${n2(148.5 + 20 * Math.cos(a))} ${n2(48 + 20 * Math.sin(a))}L${n2(148.5 + q * Math.cos(a))} ${n2(48 + q * Math.sin(a))}`; }).join('');
      return [
        back(297, 210, rc(9, 9, 279, 192, 0.5) + rc(11.5, 11.5, 274, 187, 1.5) + ps(sun, 1) + ps('M132.5 48A16 16 0 0 1 164.5 48Z', 1) + ps('M96 48H201M108 51.5H189M122 55H175', 0.7) + ps('M34 138H263', 1.2) + pts.map((_, i) => ci(46 + i * 51.25, 138, 4, 1.2, i === 4 ? '#000' : '#fff')).join(''), 'Sunset and timeline'),
        cl('36 Years of Honest Service', 60, 38, { font: 'serif', bold: true }, 24, 249),
        cl('The Irrigation Office family says thank you to', 79, 13.5, { italic: true, font: 'serif' }), cl('Sri K. Venkateswara Rao', 87, 34, { bold: true }, 24, 249),
        cl('whose calm advice, clean files and open door made this office a better place to work.', 105, 13.5, {}, 40, 217),
        ...pts.flatMap(([y, d], i) => [t(y, 24 + i * 51.25, 124, 44, 20, { align: 'center', bold: true }), t(d, 24 + i * 51.25, 145, 44, 11, { align: 'center', lineHeight: 1.25 })]),
        ...signature(34, 181, 74, 'B. Padmavathi', 'Executive Engineer', 11.5), cl('31 August 2027, Ongole', 177, 12.5, { bold: true }, 111, 75), ...signature(189, 181, 74, 'Staff Association', 'For all colleagues', 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-long-service',
    label: 'Long service award',
    audience: ['everyday', 'shop', 'government'],
    presetId: 'a4',
    blurb: 'Large outlined number of years inside a laurel wreath, for 5, 10 or 25 years of work',
    tags: ['work anniversary', 'years of service', 'loyalty', 'staff', 'employee', 'company'],
    els: () => [
      back(210, 297, ps('M9 9H201V288H9Z', 0.5) + corners(210, 297, ps('M9 42V9H42M13 36V13H36M17 30V17H30', 1.1)), 'Stepped corners'),
      cp('MALABAR SPICES AND TRADING CO.', 26, 13, { bold: true, letterSpacing: 0.14 }, 34, 142), cp('Mattancherry, Kochi', 33, 11, { color: INK2 }, 34, 142),
      art(laurelArt(), 55, 42, 100, 100, { name: 'Laurel' }), cp('25', 64, 118, { bold: true, font: 'serif', lineHeight: 1 }, 55, 100), cp('YEARS', 109, 18, { bold: true, letterSpacing: 0.4 }, 55, 102),
      cp('LONG SERVICE AWARD', 151, 24, { bold: true, letterSpacing: 0.12 }, 20, 170), hline(85, 164, 40, 1.2),
      cp('presented with gratitude to', 171, 13, { italic: true, font: 'serif' }), cp('Abdul Majeed P. K.', 179, 32, { bold: true, font: 'serif' }, 20, 170), cp('Godown Supervisor  ·  with us since 2 April 2002', 195, 13),
      cp('You have trained three generations of workers, never missed a loading day and treated this company as your own. Thank you.', 206, 13.5, { lineHeight: 1.5 }, 36, 138),
      ...signature(30, 254, 64, 'Thomas Kurian', 'Managing Partner', 11.5), ...signature(116, 254, 64, 'Leela Thomas', 'Human Resources', 11.5), cp('2 April 2027', 270, 12, { bold: true }, 60, 90),
    ],
  }),
  cert({
    id: 'pro-cert-sales-champion',
    label: 'Sales champion',
    audience: ['shop', 'everyday'],
    presetId: 'a4-land',
    blurb: 'Rising bar chart of monthly sales ending in a trophy, with target and achieved figures',
    tags: ['sales', 'target', 'top performer', 'distributor', 'staff award', 'incentive'],
    els: () => {
      const v = [32, 38, 45, 41, 57, 72];
      const bars = v.map((h, i) => { const x = 166 + i * 18.5, y = 160 - h; return rc(x, y, 14, h, 0.9) + (i === 5 ? rc(x, y, 14, h, 0.9, 0, '#000') : ps(Array.from({ length: Math.floor((h - 1) / (5.5 - i * 0.7)) }, (_, k) => `M${x} ${n2(160 - (k + 1) * (5.5 - i * 0.7))}H${x + 14}`).join(''), 0.45)); }).join('');
      return [
        back(297, 210, ps('M9 9H288M9 201H288', 2.4) + bars + ps('M162 160H280', 1.2) + ps('M168 118L190 110L208 103L227 107L244 91L256 82', 1.1) + pf('M262 77L259.5 86L253 79Z'), 'Sales chart'),
        pic(P.trophy, 252, 46, 34, 'Trophy'),
        t('SALES\nCHAMPION', 18, 20, 160, 66, { bold: true, font: 'condensed', lineHeight: 0.96 }), t('July to December 2027', 19, 69, 140, 15, { bold: true }), hline(19, 80, 132, 0.6),
        t('Nitin Agarwal', 18, 87, 140, 36, { bold: true }), t('Area Sales Officer, Raipur East', 19, 103, 134, 13), t('crossed his half-yearly target by 24% and opened 41 new retail counters. The whole team salutes your hard work.', 19, 112, 132, 13, { lineHeight: 1.45 }),
        ...[['TARGET', 'Rs. 23.0 lakh'], ['ACHIEVED', 'Rs. 28.5 lakh']].flatMap(([a, b], i) => [box(19 + i * 68, 138, 64, 20, i ? 1.3 : 0.5), t(a, 22 + i * 68, 141, 58, 10, { letterSpacing: 0.1 }), t(b, 22 + i * 68, 146.5, 60, 18, { bold: true })]),
        ...v.map((h, i) => t(['JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][i], 163 + i * 18.5, 162.5, 20, 11, { bold: true, align: 'center' })),
        ...signature(19, 186, 62, 'Regional Manager', undefined, 11.5), ...signature(89, 186, 62, 'Director – Sales', undefined, 11.5), t('Chhattisgarh Home Products', 162, 180, 118, 14, { bold: true, align: 'right' }), t('10 January 2028', 162, 187, 118, 11, { align: 'right' }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-safety-training',
    label: 'Industrial safety training',
    audience: ['everyday', 'government', 'shop'],
    presetId: 'a4-land',
    blurb: 'Hazard-stripe certificate with helmet, topics covered, expiry date and worker photo',
    tags: ['safety', 'factory', 'suraksha', 'construction', 'ppe', 'electrical', 'सुरक्षा'],
    els: () => {
      let z = '';
      for (let x = -10; x < 300; x += 15) z += `M${x} 21L${x + 12} 9H${x + 19.5}L${x + 7.5} 21Z`;
      return [
        back(297, 210, `<defs><clipPath id="hz"><rect x="9" y="9" width="279" height="12"/></clipPath></defs><g clip-path="url(#hz)">${pf(z)}</g>` + rc(9, 9, 279, 192, 1.6) + ps('M9 21H288', 1.2) + ps('M210 21V201', 0.8), 'Hazard stripes'),
        pic(P.helmet, 20, 28, 30, 'Safety helmet', 90), t('SAFETY TRAINING', 56, 29, 150, 32, { bold: true, font: 'condensed' }), t('CERTIFICATE OF COMPETENCE', 56, 44, 150, 14, { bold: true, letterSpacing: 0.12 }), hline(20, 59, 181, 0.6),
        t('This is to certify that', 20, 65, 181, 12), t('Santosh Manjhi', 20, 71, 181, 32, { bold: true }), t('Helper, Boiler Section, Token No. 5172', 20, 86, 181, 13, { bold: true }),
        t('has attended 8 hours of safety training at Bokaro Fabrication Works and passed the written and practical test in these topics:', 20, 95, 181, 12.5, { lineHeight: 1.4 }),
        ...['Helmet, gloves and shoes', 'Working at height', 'Fire extinguisher use', 'Lock-out and tag-out', 'Lifting loads safely', 'First aid basics'].flatMap((s, i) => { const x = 20 + (i % 2) * 92, y = 112 + Math.floor(i / 2) * 11; return [box(x, y, 88, 9, 0.45), icon('check', x + 2, y + 1.3, 6.3, 6.3), t(s, x + 11, y + 2.1, 76, 12, { bold: true })]; }),
        ...signature(20, 177, 76, 'Ramesh Mahto', 'Safety Officer', 11.5), ...signature(125, 177, 76, 'D. K. Sinha', 'Factory Manager', 11.5),
        box(231, 30, 36, 44, 0.7), t('Worker’s\nphoto', 231, 46, 36, 12, { align: 'center', color: GREY }),
        ...[['CERTIFICATE NO.', 'BFW/SAF/27/318'], ['TRAINED ON', '16 April 2027'], ['VALID TILL', '15 April 2028'], ['BLOOD GROUP', 'O+']].flatMap(([a, b], i) => [t(a, 217, 82 + i * 16, 64, 10, { align: 'center', color: INK2 }), t(b, 213, 87 + i * 16, 72, 15, { align: 'center', bold: true }), hline(220, 96 + i * 16, 58, 0.35)]),
        qr('BFW/SAF/27/318', 234, 150, 30), t('Show this at the gate if asked', 213, 184, 72, 10.5, { align: 'center' }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-first-aid',
    label: 'First aid training',
    audience: ['everyday', 'teacher', 'police', 'government'],
    presetId: 'a4',
    blurb: 'Large cross outline filled with the skills learnt, plus a validity date',
    tags: ['first aid', 'cpr', 'prathmik upchar', 'rescue', 'training', 'health'],
    els: () => {
      const X = (o: number) => `M${75 + o} ${94 + o}H${135 - o}V${126 + o}H${174 - o}V${176 - o}H${135 - o}V${208 - o}H${75 + o}V${176 - o}H${36 + o}V${126 + o}H${75 + o}Z`;
      return [
        back(210, 297, rc(10, 10, 190, 277, 1.4, 10) + ps(X(0), 2) + ps(X(3), 0.5) + ps('M75 130V172M135 130V172', 0.5, 'stroke-dasharray="1 2"'), 'Cross'),
        cp('FIRST AID TRAINING', 24, 33, { bold: true, font: 'condensed', letterSpacing: 0.05 }, 16, 178), cp('CERTIFICATE', 40, 15, { letterSpacing: 0.5, bold: true }, 16, 180),
        cp('given to', 52, 13, { italic: true, font: 'serif' }), cp('Blessy Thomas', 59, 34, { bold: true, font: 'serif' }, 16, 178), cp('for completing a two-day practical course, 12 and 13 May 2027', 77, 13, {}, 16, 178),
        t('CPR', 78, 103, 54, 24, { bold: true, align: 'center' }), t('on a training dummy', 78, 114, 54, 11, { align: 'center' }),
        t('Bleeding\nand\nwounds', 40, 141, 34, 14, { bold: true, align: 'center', lineHeight: 1.3 }), t('Fractures\nand\nsprains', 136, 141, 34, 14, { bold: true, align: 'center', lineHeight: 1.3 }),
        t('Choking\nBurns\nSnake bite', 78, 138, 54, 17, { bold: true, align: 'center', lineHeight: 1.4 }), t('Calling for help\nEmergency: 112', 78, 184, 54, 13, { bold: true, align: 'center', lineHeight: 1.4 }),
        ...meta([['Practical test', 'Passed'], ['Valid for', '2 years'], ['Renew before', '12 May 2029']], 26, 219, 158, 12),
        ...signature(28, 258, 66, 'Dr. Arvind Nambiar', 'Course doctor', 11.5), ...signature(116, 258, 66, 'Jibin Mathew', 'Lead trainer', 11.5), cp('Wayanad Rescue Volunteers, Kalpetta', 275, 11, { color: INK2 }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-webinar',
    label: 'Webinar attendance',
    audience: ['student', 'teacher', 'everyday', 'advocate'],
    presetId: 'a4-land',
    blurb: 'Clean modern layout with wide margins, learning hours and a QR code to verify',
    tags: ['webinar', 'online workshop', 'e-certificate', 'seminar', 'fdp', 'verify'],
    els: () => {
      let dots = '';
      for (let y = 0; y < 20; y += 1) for (let x = 0; x < 13; x += 1) { const q = 1.9 - x * 0.14 - Math.abs(y - 9.5) * 0.02; if (q > 0.25) dots += ci(12.5 + x * 4.6, 14 + y * 9.58 + (x % 2) * 4.79, q, 0, '#000'); }
      return [
        back(297, 210, `<defs><clipPath id="wb"><rect x="9" y="9" width="62" height="192"/></clipPath></defs><g clip-path="url(#wb)">${dots}</g>`, 'Halftone dots'),
        t('CERTIFICATE OF ATTENDANCE', 84, 18, 196, 13, { bold: true, letterSpacing: 0.25 }), hline(84, 27, 196, 1.6),
        t('Cyber Safety for\nSmall Businesses', 83, 36, 200, 44, { bold: true, lineHeight: 1.04 }), t('Live online workshop  ·  Saturday, 24 July 2027, 11 am to 1 pm', 84, 74, 196, 13),
        t('ATTENDED BY', 84, 92, 100, 10.5, { letterSpacing: 0.15, color: INK2 }), t('Mohammed Irfan Siddiqui', 83, 97, 200, 32, { bold: true, font: 'serif' }), hline(84, 113, 196, 0.45),
        ...[['LEARNING TIME', '2 hours'], ['SPEAKER', 'Shruti Deshpande'], ['CERTIFICATE ID', 'CS27-0724-118']].flatMap(([a, b], i) => [t(a, 84 + i * 68, 120, 64, 10.5, { color: INK2, letterSpacing: 0.08 }), t(b, 84 + i * 68, 126, 66, 15, { bold: true })]),
        qr('https://example.com/verify/CS27-0724-118', 84, 148, 40), t('Scan to verify this certificate at\nexample.com/verify', 128, 150, 76, 11.5, { lineHeight: 1.4 }),
        ...signature(206, 176, 74, 'Kunal Bhatia', 'Programme Head', 12), t('DIGITAL DUKAAN LEARNING, INDORE', 128, 183, 74, 10.5, { bold: true, lineHeight: 1.3 }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-office-training',
    label: 'In-service training (bilingual)',
    audience: ['government', 'police', 'teacher'],
    presetId: 'a4',
    blurb: 'Formal Hindi and English certificate for staff training with a fine rope border and seal',
    tags: ['staff training', 'karmchari prashikshan', 'प्रशिक्षण', 'department', 'bilingual', 'refresher course'],
    els: () => {
      const rope = around(210, 297, 12, 5, (x, y, d) => at(x, y, 1, ps('M-2.5 0C-1.2 -3.2 1.2 -3.2 2.5 0C1.2 3.2 -1.2 3.2 -2.5 0ZM-2.5 0H2.5', 0.45), d), 2);
      return [
        back(210, 297, rope + rc(8.5, 8.5, 193, 280, 0.9) + rc(15.5, 15.5, 179, 266, 0.9) + rc(18, 18, 174, 261, 0.35), 'Rope border'),
        cp('क्षेत्रीय कर्मचारी प्रशिक्षण केंद्र, रतनपुर', 27, 17, { bold: true }, 24, 162), cp('REGIONAL STAFF TRAINING CENTRE, RATANPUR', 36, 12, { bold: true, letterSpacing: 0.08 }, 24, 162),
        hline(28, 45, 154, 1), hline(28, 46.5, 154, 0.35),
        t('क्रमांक / No.  RSTC/27/0562', 28, 51, 80, 11), t('दिनांक / Date  18.09.2027', 102, 51, 80, 11, { align: 'right' }),
        cp('प्रमाण पत्र', 64, 36, { bold: true, font: 'serif' }, 24, 162), cp('CERTIFICATE', 81, 20, { font: 'serif', letterSpacing: 0.35 }, 24, 162),
        t('प्रमाणित किया जाता है कि श्री / श्रीमती / सुश्री नीचे लिखे अधिकारी ने इस केंद्र में आयोजित प्रशिक्षण कार्यक्रम सफलतापूर्वक पूर्ण किया।', 30, 97, 150, 13.5, { align: 'center', lineHeight: 1.55 }),
        t('This is to certify that the official named below has successfully completed the training programme held at this Centre.', 30, 116, 150, 12.5, { align: 'center', lineHeight: 1.45 }),
        ...[['नाम / Name', 'Smt. Archana Dubey'], ['पद / Designation', 'Assistant Grade II'], ['कार्यालय / Office', 'Block Development Office, Sehore'], ['विषय / Subject', 'e-Office and Record Management'], ['अवधि / Period', '13.09.2027 to 17.09.2027 (5 days)'], ['श्रेणी / Grade', 'Very Good']].flatMap(([a, b], i) => [t(a, 30, 137.5 + i * 10.5, 50, 12), t(b, 80, 137 + i * 10.5, 102, 13.5, { bold: true }), hline(80, 144.5 + i * 10.5, 100, 0.35)]),
        art(sealArt(false), 88, 207, 34, undefined, { name: 'Seal' }),
        ...signature(28, 252, 62, 'पाठ्यक्रम समन्वयक', 'Course Coordinator', 11.5), ...signature(120, 252, 62, 'निदेशक', 'Director', 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-transfer',
    label: 'School transfer certificate',
    audience: ['teacher', 'student', 'government'],
    presetId: 'a4',
    blurb: 'TC / school leaving certificate with 20 numbered entries, book and serial number',
    tags: ['tc', 'transfer certificate', 'slc', 'school leaving', 'स्थानांतरण प्रमाण पत्र', 'admission'],
    els: () => {
      const rows: [string, string][] = [
        ['Name of the pupil', 'Riya Malhotra'], ['Mother’s name', 'Smt. Sunita Malhotra'], ['Father’s / Guardian’s name', 'Shri Deepak Malhotra'], ['Nationality', 'Indian'], ['Category (Gen / SC / ST / OBC)', 'General'],
        ['Date of first admission and class', '03.04.2019, Class I'], ['Date of birth in admission register (figures)', '17.08.2013'], ['Date of birth in words', 'Seventeenth August Two Thousand Thirteen'], ['Class in which pupil last studied', 'VIII (Eighth)'], ['School / Board annual exam last taken, result', 'Annual Exam, March 2027 – Passed'],
        ['Whether failed in the same class', 'No'], ['Subjects studied', 'Hindi, English, Sanskrit, Maths, Science, SST'], ['Qualified for promotion to higher class', 'Yes, to Class IX'], ['Fees paid up to', 'March 2027'], ['Fee concession, if any', 'None'],
        ['Total working days / days present', '218 / 204'], ['Games and activities', 'Kho-kho, school choir'], ['General conduct', 'Good'], ['Date of application for certificate', '05.04.2027'], ['Reason for leaving the school', 'Father’s transfer to Pune'],
      ];
      return [
        box(9, 9, 192, 279, 1.2), fill(9, 9, 192, 2.5),
        art(stampArt(), 15, 16, 24, 24, { name: 'Logo space' }), t('LOGO', 15, 26, 24, 10, { align: 'center', color: GREY }),
        t('NAVJYOTI SENIOR SECONDARY SCHOOL', 42, 16, 154, 17.5, { bold: true, font: 'serif', align: 'center' }), t('Sector 14, Karnal, Haryana – 132001  ·  98765 43210', 42, 25, 154, 11, { align: 'center' }), t('Affiliation No. ____________   School Code ________   UDISE ____________', 42, 32, 154, 10, { align: 'center' }),
        hline(9, 43, 192, 0.8), t('TRANSFER CERTIFICATE', 14, 46.5, 182, 19, { bold: true, align: 'center', letterSpacing: 0.12 }), hline(9, 57, 192, 0.8),
        t('Book No.  14', 15, 60, 40, 11, { bold: true }), t('S. No.  0672', 62, 60, 42, 11, { bold: true }), t('Admission No.  3918', 106, 60, 50, 11, { bold: true }), t('Roll No.  21', 160, 60, 36, 11, { bold: true, align: 'right' }), hline(9, 67.5, 192, 0.5),
        ...rows.flatMap(([a, b], i) => { const y = 67.5 + i * 8.5; return [t(`${i + 1}`, 10, y + 2, 9, 10.5, { align: 'center' }), t(a, 21, y + 2, 84, 10.5), t(b, 106, y + 1.9, 94, 11, { bold: true }), hline(9, y + 8.5, 192, 0.35)]; }),
        vline(20, 67.5, 170, 0.35), vline(104, 67.5, 170, 0.35),
        t('Certified that the above information is in accordance with the school records.', 15, 241, 180, 10.5, { italic: true, align: 'center' }), t('Date of issue:  08.04.2027', 15, 250, 70, 11, { bold: true }),
        ...signature(15, 273, 50, 'Prepared by', undefined, 11), ...signature(80, 273, 50, 'Checked by', undefined, 11), ...signature(145, 273, 50, 'Principal with seal', undefined, 11),
      ];
    },
  }),
  cert({
    id: 'pro-cert-medical-fitness',
    label: 'Medical fitness certificate',
    audience: ['everyday', 'government', 'student', 'police'],
    presetId: 'a4',
    blurb: 'Clinic letter with patient photo, findings grid and a fit / unfit tick, for the doctor to sign',
    tags: ['medical', 'fitness', 'doctor', 'fit to join', 'sick leave', 'स्वास्थ्य प्रमाण पत्र'],
    els: () => [
      pic(P.steth, 18, 14, 24, 'Stethoscope'), t('AROGYA CLINIC', 48, 14, 100, 26, { bold: true }), t('Dr. ______________________, MBBS ________', 48, 25, 110, 11.5), t('Registration No. ______________   Medical Council: ______________', 48, 32, 146, 11),
      hline(16, 42, 178, 1.6), t('12 Gandhi Road, Tiruchirappalli  ·  98765 43210  ·  Mon to Sat, 9 am – 1 pm and 5 – 8 pm', 16, 45, 178, 10.5, { align: 'center' }), hline(16, 52, 178, 0.35),
      t('MEDICAL FITNESS CERTIFICATE', 16, 62, 178, 22, { bold: true, align: 'center', letterSpacing: 0.06 }),
      box(158, 78, 36, 44, 0.6), t('Photo\n(doctor signs\nacross it)', 158, 91, 36, 11, { align: 'center', color: GREY, lineHeight: 1.3 }),
      t('Certificate No. ________      Date ____ / ____ / 20____', 16, 79, 138, 11.5),
      t('I certify that I have today examined', 16, 90, 138, 12.5), ...field('Mr. / Ms.', 16, 99, 136, 12.5), ...field('Age (years)', 16, 108.5, 66, 12.5), ...field('Sex', 86, 108.5, 66, 12.5), ...field('Son / Daughter / Wife of', 16, 118, 136, 12.5),
      ...field('Address', 16, 127.5, 178, 12.5), ...field('Identification mark', 16, 137, 178, 12.5),
      ...['Height (cm)', 'Weight (kg)', 'Pulse / min', 'B.P. (mm Hg)', 'Vision R / L', 'Colour vision', 'Hearing', 'Chest / lungs', 'Heart', 'Abdomen', 'Blood group', 'Any illness'].flatMap((s, i) => { const x = 16 + (i % 4) * 44.5, y = 148 + Math.floor(i / 4) * 16; return [box(x, y, 44.5, 16, 0.45), t(s, x + 2, y + 1.5, 41, 10.5, { bold: true })]; }),
      t('In my opinion he / she is:', 16, 203, 178, 12.5, { bold: true }),
      ...['Medically FIT for  ______________________________________ (job / course / sport / travel)', 'Fit to resume duty / school from ____ / ____ / 20____ after illness', 'Temporarily UNFIT, to be examined again after ________ days'].flatMap((s, i) => [box(16, 212 + i * 9.5, 6, 6, 0.7), t(s, 26, 212.5 + i * 9.5, 168, 12)]),
      ...signature(16, 266, 66, 'Signature of applicant', undefined, 11.5), ...signature(128, 266, 66, 'Signature of doctor', 'Name, Reg. No. and seal', 11.5), hline(16, 283, 178, 0.35), 
    ],
  }),
  cert({
    id: 'pro-cert-no-dues',
    label: 'No dues certificate',
    audience: ['student', 'teacher', 'government', 'everyday'],
    presetId: 'a4',
    blurb: 'Clearance form signed by each department before leaving a college, hostel or office',
    tags: ['no dues', 'clearance', 'ndc', 'hostel', 'library', 'relieving', 'nirakshan'],
    els: () => {
      const d = ['Library books returned', 'Laboratory equipment', 'Hostel room and mess', 'Accounts / fee section', 'Sports goods', 'Computer centre', 'NCC / NSS kit', 'Identity card returned', 'Head of Department'];
      const u = 15, y0 = 128;
      return [
        back(210, 297, ps('M10 24V10H24M186 10H200V24M200 273V287H186M24 287H10V273', 1.8) + ps('M28 10H182M28 287H182M10 28V269M200 28V269', 0.4), 'Bracket frame'),
        t('NO DUES\nCERTIFICATE', 18, 17, 110, 36, { bold: true, font: 'condensed', lineHeight: 1 }), t('Narmada Arts and Science College\nBharuch, Gujarat', 108, 20, 84, 12, { align: 'right', bold: true, lineHeight: 1.35 }), t('Form No. ________', 112, 35, 80, 11, { align: 'right' }), hline(18, 47, 174, 1.4),
        ...[['Name', 'Jignesh Solanki', 18, 100], ['Roll / Staff no.', 'BSC/24/0317', 124, 68], ['Course / Department', 'B.Sc. Chemistry, Third Year', 18, 100], ['Date of leaving', '30 May 2027', 124, 68]].flatMap(([a, b, x, w], i) => { const y = 53 + Math.floor(i / 2) * 15; return [t(a as string, x as number, y, w as number, 10.5, { color: INK2 }), t(b as string, x as number, y + 4.5, w as number, 14, { bold: true }), hline(x as number, y + 12, w as number, 0.35)]; }),
        t('This is to certify that nothing is due from the person named above to the sections listed below. Each section will sign only after checking its own records.', 18, 86, 174, 12.5, { lineHeight: 1.45 }),
        t('Security deposit to be refunded:  Rs. ______________     Cheque / UPI no.  ________________________', 18, 103, 174, 11.5),
        fill(18, y0 - 11, 174, 11), ...[['No.', 18, 12], ['Section', 30, 62], ['Dues (Rs.)', 92, 28], ['Signature and stamp', 120, 46], ['Date', 166, 26]].map(([a, x, w]) => t(a as string, x as number, y0 - 7.8, w as number, 11.5, { bold: true, color: WHITE, align: 'center' })),
        box(18, y0 - 11, 174, 11 + u * 7.65, 0.8), ...[30, 92, 120, 166].map((x) => vline(x, y0, u * 7.65, 0.4)),
        ...d.flatMap((s, i) => [...(i ? [hline(18, y0 + i * 12.75, 174, 0.4)] : []), t(`${i + 1}`, 18, y0 + i * 12.75 + 4, 12, 12, { align: 'center' }), t(s, 32.5, y0 + i * 12.75 + 4, 59, 12, { bold: true })]),
        ...signature(18, 270, 62, 'Student / employee', undefined, 11.5), ...signature(130, 270, 62, 'Principal / Registrar', undefined, 11.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-driving-school',
    label: 'Driving school course',
    audience: ['everyday', 'shop'],
    presetId: 'a4-land',
    blurb: 'A winding road with lane markings frames the learner’s name and lesson checklist',
    tags: ['driving', 'motor training', 'car', 'learner', 'licence', 'gaadi'],
    els: () => {
      const road = 'M9 176H92C120 176 116 152 144 152H196C226 152 222 176 250 176H288';
      const car = ps('M6 62L14 40C16 34 20 32 26 32H60C66 32 70 34 74 38L86 54L96 58C98 60 98 74 96 76H6Z', 3.4) + ps('M22 38V54H46V38ZM52 38V54H76L66 40Z', 2.6) + ci(26, 76, 10, 3.4, '#fff') + ci(26, 76, 3, 0, '#000') + ci(76, 76, 10, 3.4, '#fff') + ci(76, 76, 3, 0, '#000');
      return [
        back(297, 210, rc(9, 9, 279, 192, 1.4) + `<path d="${road}" fill="none" stroke="#000" stroke-width="23"/><path d="${road}" fill="none" stroke="#fff" stroke-width="20.5"/><path d="${road}" fill="none" stroke="#000" stroke-width="1.1" stroke-dasharray="7 5"/>` + ps('M262 164V138', 1.4) + ps('M262 116L274 138H250Z', 1.6) + ps('M262 122V130', 1.8) + ci(262, 133.8, 1, 0, '#000') + ps('M30 164V140', 1.4) + ci(30, 130, 10, 1.6), 'Road'),
        t('40', 20, 124.5, 20, 22, { bold: true, align: 'center', font: 'condensed' }), pic(car, 150, 126, 32, 'Car'),
        t('SAFE HANDS DRIVING SCHOOL', 20, 19, 180, 13, { bold: true, letterSpacing: 0.12 }), t('Course Completion Certificate', 20, 27, 258, 34, { bold: true, font: 'serif' }), hline(20, 46, 257, 0.6),
        t('Farida Begum', 20, 53, 150, 32, { bold: true }), t('has completed 21 days of light motor vehicle (car) lessons from 2 to 22 March 2027, with 10 hours on the road and 4 theory classes.', 20, 70, 130, 12.5, { lineHeight: 1.45 }),
        ...['Starting and stopping', 'Clutch and gear control', 'Reverse and parking', 'Hill start', 'Night driving', 'Road signs and rules'].flatMap((s, i) => { const x = 162 + (i % 2) * 60, y = 56 + Math.floor(i / 2) * 11; return [ci2(x, y), icon('check', x + 1, y + 0.8, 5, 5), t(s, x + 9, y + 0.9, 50, 11.5)]; }),
        ...signature(50, 116, 62, 'Instructor', 'Name: Joseph Pereira', 11.5), ...signature(182, 116, 62, 'School owner', 'Name: Nazir Ahmed', 11.5),
        t('This is a training record, not a driving licence.', 90, 190, 180, 10.5, { align: 'right' }), t('Certificate no. 27/089', 20, 190, 70, 10.5),
      ];
    },
  }),
  cert({
    id: 'pro-cert-naming-ceremony',
    label: 'Baby naming keepsake',
    audience: ['everyday', 'kids'],
    presetId: 'a4',
    blurb: 'Naamkaran keepsake with cradle, moon and stars, birth details and family names',
    tags: ['naamkaran', 'नामकरण', 'baby', 'birth', 'cradle ceremony', 'new born'],
    els: () => {
      const cloud = (x: number, y: number, s: number) => at(x, y, s, ps('M-14 6C-20 6 -20 -3 -13 -3C-13 -11 -2 -13 1 -7C6 -11 14 -7 12 -1C18 -1 19 6 13 6Z', 0.9));
      const hang = (x: number, len: number, kind: number) => ps(`M${x} 13V${13 + len}`, 0.4) + (kind ? pf(starD(x, 13 + len + 4, 4.4, 1.9)) : at(x, 13 + len + 4, 1, ps('M2 -4.5A4.8 4.8 0 1 0 4 2.5A4 4 0 0 1 2 -4.5Z', 0.9)));
      return [
        back(210, 297, around(210, 297, 11, 7.2, (x, y, d) => at(x, y, 1, ps('M-3.6 2A3.6 3.6 0 0 1 3.6 2', 0.9), d), 2) + rc(15, 13, 180, 271, 0.5, 4) + [[28, 20, 1], [42, 34, 0], [56, 14, 1], [70, 26, 0], [140, 26, 1], [154, 14, 0], [168, 34, 1], [182, 20, 0]].map(([x, l, k]) => hang(x, l, k)).join('') + cloud(40, 92, 1) + cloud(170, 92, 1), 'Stars and clouds'),
        pic(P.cradle, 79, 32, 52, 'Cradle'), cp('॥ नामकरण संस्कार ॥', 91, 19, { bold: true }, 55, 100), cp('With joy we have named our little one', 106, 15, { italic: true, font: 'serif' }, 22, 166),
        cp('Aarohi', 113, 66, { bold: true, font: 'serif' }, 20, 170), cp('meaning “a rising tune”', 140, 14, { italic: true, font: 'serif' }), hline(65, 150, 80, 0.6),
        ...[['Born on', 'Friday, 8 January 2027'], ['At', '6:42 am, Nagpur'], ['Weight', '3.1 kg'], ['Rashi / Nakshatra', 'Dhanu / Mula']].flatMap(([a, b], i) => { const x = 25 + (i % 2) * 82, y = 157 + Math.floor(i / 2) * 20; return [rbox(x, y, 78, 17, 4, 0.5), t(a, x, y + 2.5, 78, 10.5, { align: 'center', color: INK2 }), t(b, x, y + 7.5, 78, 14, { align: 'center', bold: true })]; }),
        cp('Loving parents', 203, 11, { color: INK2 }), cp('Shweta and Rohan Deshpande', 208, 20, { bold: true, font: 'serif' }, 20, 170), cp('Blessed by grandparents', 221, 11, { color: INK2 }), cp('Smt. Usha and Shri Vasant Deshpande\nSmt. Lata and Shri Suresh Joshi', 226, 14, { lineHeight: 1.4 }, 20, 170),
        cp('Ceremony held on 20 January 2027 at home', 252, 14, { bold: true }, 20, 170), cp('This is a family keepsake, not a birth certificate.', 273, 10, { color: INK2 }, 22, 166),
      ];
    },
  }),
  cert({
    id: 'pro-cert-anniversary',
    label: 'Wedding anniversary award',
    audience: ['everyday'],
    presetId: 'a4-land',
    blurb: 'Two rings and a rose garland for a silver, golden or any anniversary gift',
    tags: ['anniversary', 'shaadi ki salgirah', 'couple', 'silver jubilee', 'golden jubilee', 'gift'],
    els: () => {
      const rose = (x: number, y: number, s: number) => at(x, y, s, ci(0, 0, 7, 0.9, '#fff') + ps('M0 0C2 -2 4 0 3 2C1 5 -4 4 -4 0C-4 -5 3 -6 5 -2M-6 3C-3 7 4 7 6 3M-2 -6.5C2 -7 6 -5 6.5 -1', 0.8));
      const side = (fx: string) => `<g transform="${fx}">` + at(20, 184, 1, sprig(8, 9, 9), -90) + at(20, 184, 1, sprig(8, 9, 9), 0) + at(23, 181, 1, sprig(4, 8, 7), -45) + rose(20, 184, 1.5) + rose(20, 160, 0.8) + rose(44, 184, 0.8) + '</g>';
      return [
        back(297, 210, rc(8, 8, 281, 194, 0.5) + rc(10.5, 10.5, 276, 189, 1) + side('') + side('translate(297 0) scale(-1 1)') + `<g transform="translate(0 210) scale(1 -1)">${at(20, 190, 0.8, sprig(5, 9, 8), -90) + at(20, 190, 0.8, sprig(5, 9, 8), 0) + rose(20, 190, 1)}</g><g transform="translate(297 210) scale(-1 -1)">${at(20, 190, 0.8, sprig(5, 9, 8), -90) + at(20, 190, 0.8, sprig(5, 9, 8), 0) + rose(20, 190, 1)}</g>`, 'Rose corners'),
        pic(P.rings, 129, 15, 39, 'Rings'), cl('Certificate of 25 Happy Years', 56, 36, { font: 'serif', italic: true, bold: true }, 22, 253), cl('This silver jubilee award goes to', 75, 14), 
        cl('Nandini & Prakash Shetty', 83, 42, { bold: true, font: 'serif' }, 22, 253), cl('Married on 12 February 2002, Udupi', 102, 14),
        cl('for 9,131 days of tea together, lost-and-found spectacles, shared umbrellas, small fights and big laughter. May the next twenty-five be even sweeter.', 112, 15, { lineHeight: 1.5, italic: true, font: 'serif' }, 52, 193),
        ...[['Best cook', 'Nandini'], ['Best driver', 'Prakash'], ['Boss of the house', 'Ask the cat']].flatMap(([a, b], i) => [t(a, 78 + i * 47, 139, 47, 11, { align: 'center', color: INK2 }), t(b, 78 + i * 47, 144, 47, 15, { align: 'center', bold: true })]),
        ...signature(106, 176, 85, 'With love from your children', 'Sahana and Vivek  ·  12 February 2027', 12),
      ];
    },
  }),
  cert({
    id: 'pro-cert-pet-adoption',
    label: 'Pet adoption certificate',
    audience: ['everyday', 'kids'],
    presetId: 'a4',
    blurb: 'Paw-print trail, pet photo and a promise list for a newly adopted dog or cat',
    tags: ['pet', 'dog', 'cat', 'adoption', 'animal shelter', 'paltu'],
    els: () => {
      const paw = P.paw.replace(/stroke-width="3.4"/g, 'stroke-width="6"');
      const trail = ([[16, 268, 30], [31, 255, 50], [20, 238, 20], [36, 224, 40], [22, 206, 10], [37, 190, 30], [22, 172, 0], [36, 155, 15], [21, 138, -5], [34, 121, 10], [20, 104, -10], [33, 88, 5], [20, 70, 0], [34, 54, 10], [21, 36, 0], [35, 20, 10]] as const).map(([x, y, d]) => at(x, y, 1, at(-5.5, -6, 0.11, paw), d)).join('');
      return [
        back(210, 297, trail + ps('M48 12V285', 0.5, 'stroke-dasharray="2 2.5"') + rc(138, 30, 58, 58, 1.4, 29) + rc(141, 33, 52, 52, 0.5, 26), 'Paw trail'),
        t('Happy\nTails', 55, 18, 84, 62, { bold: true, font: 'casual', lineHeight: 0.95 }), t('CERTIFICATE OF ADOPTION', 56, 66, 80, 12.5, { bold: true, letterSpacing: 0.04 }), t('Photo of\nthe pet', 138, 53, 58, 13, { align: 'center', color: GREY }),
        t('Meet', 56, 92, 60, 13), t('Mishti', 56, 97, 140, 44, { bold: true, font: 'serif' }), hline(56, 117, 140, 0.6),
        ...[['Kind', 'Indie dog, female'], ['Age', 'About 4 months'], ['Colour', 'Brown, white paws'], ['Vaccinated', 'First dose, 14.02.2027']].flatMap(([a, b], i) => [t(a, 56 + (i % 2) * 72, 123 + Math.floor(i / 2) * 14, 68, 10.5, { color: INK2 }), t(b, 56 + (i % 2) * 72, 127.5 + Math.floor(i / 2) * 14, 70, 13.5, { bold: true })]),
        t('now belongs to the family of', 56, 155, 140, 13), t('Debjani and Arup Sarkar', 56, 161, 142, 25, { bold: true, font: 'serif' }), hline(56, 174, 140, 0.6),
        t('We promise Mishti', 56, 181, 140, 15, { bold: true }), ...['fresh water and two good meals every day', 'a safe and dry place to sleep', 'vaccines on time and a visit to the vet when ill', 'a walk in the morning and one at night', 'love, for her whole life'].flatMap((s, i) => [icon('heart', 56, 190.5 + i * 9, 5.5, 5), t(s, 65, 190 + i * 9, 132, 13)]),
        ...signature(56, 256, 62, 'Adopting family', undefined, 11.5), ...signature(134, 256, 62, 'Shelter in-charge', undefined, 11.5), t('Third Street Animal Shelter, Howrah  ·  20 February 2027', 56, 275, 140, 11, { color: INK2 }),
      ];
    },
  }),
  cert({
    id: 'pro-cert-temple-donation',
    label: 'Daan / donation thanks (Hindi)',
    audience: ['everyday', 'government'],
    presetId: 'a4-land',
    blurb: 'Temple towers and diyas with a Hindi thank-you to a donor or sponsor',
    tags: ['दान', 'आभार पत्र', 'mandir', 'daan patra', 'donor', 'trust', 'bhandara'],
    els: () => {
      const bell = (x: number, l: number) => ps(`M${x} 9V${9 + l}`, 0.6) + at(x, 9 + l, 1, ps('M-1.5 1.5C-4 3 -4 8 -6 11H6C4 8 4 3 1.5 1.5Z', 0.9) + ci(0, 12.8, 1.5, 0, '#000') + ci(0, 0.5, 1.2, 0.6, '#fff'));
      const garland = Array.from({ length: 46 }, (_, i) => ci(14.5 + i * 5.95, 193.5, i % 2 ? 2.7 : 1.6, 0.6, i % 2 ? '#fff' : '#000')).join('');
      return [
        back(297, 210, rc(9, 9, 279, 192, 1.3) + [[24, 22], [37, 14], [50, 26], [247, 26], [260, 14], [273, 22]].map(([x, l]) => bell(x, l)).join('') + garland + ps('M9 186H288', 0.6), 'Bells and garland'),
        pic(P.temple, 15, 118, 66, 'Temple'), pic(P.temple, 216, 118, 66, 'Temple'), pic(P.diya, 137, 15, 23, 'Diya'),
        cl('श्री राधा माधव मंदिर सेवा समिति, मथुरा', 41, 16, { bold: true }, 62, 173), cl('आभार पत्र', 51, 50, { bold: true, font: 'serif' }, 62, 173), cl('समिति हृदय से आभार व्यक्त करती है', 77, 14, {}, 62, 173),
        cl('श्री मोहनलाल अग्रवाल एवं परिवार', 87, 29, { bold: true, font: 'serif' }, 24, 249), hline(70, 103, 157, 0.5), cl('का, जिन्होंने अन्नक्षेत्र एवं यात्री निवास के निर्माण हेतु', 108, 14.5, {}, 40, 217),
        rbox(93.5, 119, 110, 17, 8.5, 1.2), cl('रु. 51,000 /-  (इक्यावन हज़ार)', 123.3, 19, { bold: true }, 93.5, 110), cl('का सहयोग प्रदान किया। प्रभु आपके परिवार को सुख, शांति और समृद्धि प्रदान करें।', 142, 14, { lineHeight: 1.5 }, 84, 129),
        ...signature(86, 175, 56, 'अध्यक्ष', undefined, 12), ...signature(155, 175, 56, 'कोषाध्यक्ष', undefined, 12), cl('जन्माष्टमी, 2027', 161, 12, { bold: true }, 110, 77),
      ];
    },
  }),
  cert({
    id: 'pro-cert-prize-two-up',
    label: 'Class prizes, two per page',
    audience: ['teacher', 'student', 'kids'],
    presetId: 'a4',
    blurb: 'Two small certificates on one sheet with a cut line, to save paper on prize day',
    tags: ['prize day', 'two in one', 'small certificate', 'class topper', 'inaam', 'save paper'],
    els: () => {
      const W = 210, H = 148.5;
      const ray = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU; return `M${n2(40 + 21 * Math.cos(a))} ${n2(50 + 21 * Math.sin(a))}L${n2(40 + 25 * Math.cos(a))} ${n2(50 + 25 * Math.sin(a))}`; }).join('');
      const one = (dy: number, place: string, name: string, what: string): El[] => [
        ...[t(place, 20, dy + 40.5, 40, 34, { align: 'center', bold: true, font: 'condensed' }), t('PRIZE', 20, dy + 53.5, 40, 11, { align: 'center', bold: true, letterSpacing: 0.15 })],
        t('Mahanadi Vidya Mandir, Cuttack', 76, dy + 18, 118, 12, { bold: true }), t('Prize Certificate', 75, dy + 25, 120, 32, { bold: true, font: 'serif' }), t('presented to', 76, dy + 42, 118, 12, { italic: true, font: 'serif' }),
        t(name, 75, dy + 48, 120, 26, { bold: true }), hline(76, dy + 61.5, 118, 0.5), t('Class V – A', 76, dy + 65, 118, 12.5), t(what, 76, dy + 73, 118, 17, { bold: true }), t('Annual Prize Day, 4 December 2027', 76, dy + 83, 118, 12),
        ...signature(33, dy + 117, 42, 'Class teacher', undefined, 11), ...signature(84, dy + 117, 42, 'Headmistress', undefined, 11), ...signature(135, dy + 117, 42, 'Chief guest', undefined, 11),
      ];
      const fr = (dy: number) => `<g transform="translate(0 ${dy})">` + rc(9, 9, 192, 130.5, 1.3) + ps('M9 30A21 21 0 0 0 30 9M180 9A21 21 0 0 0 201 30M9 118.5A21 21 0 0 1 30 139.5M201 118.5A21 21 0 0 0 180 139.5', 0.7) + corners(W, H, pf('M10 10H20L10 20Z')) + ps(ray, 1.1) + ci(40, 50, 19.5, 1.2) + ci(40, 50, 17.5, 0.4) + pf('M31 74L26 96L33 92L37 98L41 75ZM49 74L54 96L47 92L43 98L39 75Z') + '</g>';
      return [
        back(210, 297, fr(0) + fr(H) + ps(`M0 ${H}H210`, 0.4, 'stroke-dasharray="3 2"'), 'Two frames'),
        ...one(0, '1st', 'Sambit Mohanty', 'First in Mathematics'), ...one(H, '2nd', 'Ayesha Parveen', 'Second in General Knowledge'),
      ];
    },
  }),
  cert({
    id: 'pro-cert-karate-belt',
    label: 'Karate belt grading',
    audience: ['kids', 'student', 'teacher'],
    presetId: 'a4',
    blurb: 'Knotted belt across the page, grade passed and a row of belts to mark progress',
    tags: ['karate', 'martial arts', 'belt test', 'taekwondo', 'judo', 'self defence'],
    els: () => {
      const belt = `<g stroke="#000" stroke-width="1.1" fill="#fff" stroke-linejoin="round"><path d="M10 100H92V113H10ZM118 100H200V113H118Z"/><path d="M96 111L70 148L82 155L106 114ZM114 111L140 148L128 155L104 114Z"/><path d="M90 97C96 94 114 94 120 97L122 115C114 119 96 119 88 115Z"/></g>` + ps('M10 103H91M10 110H89M119 103H200M121 110H200M91 104C100 101 110 101 120 104M73.5 146.5L83.5 152.5M136.5 146.5L126.5 152.5', 0.45);
      const names = ['White', 'Yellow', 'Orange', 'Green', 'Blue', 'Brown', 'Black'];
      return [
        back(210, 297, ps('M10 10H200V288H10Z', 1.4) + ci(105, 50, 26, 2.4) + belt, 'Belt'),
        cp('KARATE', 42, 26, { bold: true, font: 'condensed', letterSpacing: 0.08 }, 79, 52), cp('do', 53, 12, { italic: true, font: 'serif' }, 79, 52), vtext('SHAURYA MARTIAL ARTS', 24, 54, 76, 14, { bold: true, letterSpacing: 0.1 }), vtext('ACADEMY  ·  IMPHAL', 186, 54, 76, 14, { bold: true, letterSpacing: 0.1, rot: 90 }),
        cp('BELT GRADING CERTIFICATE', 82, 17, { bold: true, letterSpacing: 0.12 }, 16, 178),
        cp('Roshni Devi Laishram', 163, 32, { bold: true, font: 'serif' }, 16, 178), hline(40, 179, 130, 0.6), cp('has passed the test of technique, kata and sparring and is now promoted to', 184, 13, {}, 20, 170), cp('GREEN BELT  ·  6th KYU', 194, 27, { bold: true, font: 'condensed', letterSpacing: 0.05 }, 16, 178),
        ...names.flatMap((n, i) => { const x = 18 + i * 25, on = i <= 3; return [box(x, 213, 23, 9, i === 3 ? 1.6 : 0.6), ...(on ? [icon('check', x + 8, 214, 7, 7)] : []), t(n, x, 224, 23, 11, { align: 'center', bold: i === 3 })]; }),
        ...signature(22, 259, 66, 'Sensei Ibomcha Singh', 'Chief instructor, 4th Dan', 11.5), ...signature(122, 259, 66, 'Examiner', 'Grading held 16 May 2027', 11.5), cp('Discipline  ·  Respect  ·  Courage', 276, 12, { bold: true }, 20, 170),
      ];
    },
  }),
  cert({
    id: 'pro-cert-authenticity',
    label: 'Handmade / art authenticity',
    audience: ['shop', 'everyday'],
    presetId: 'a5',
    blurb: 'Half-page card to go with a painting, handloom saree or craft piece you sell',
    tags: ['authenticity', 'handmade', 'handloom', 'painting', 'artist', 'craft', 'hastshilp'],
    els: () => {
      const C = c(148);
      let warp = '';
      for (let i = 0; i < 16; i += 1) for (let r = 0; r < 3; r += 1) warp += (i + r) % 2 ? pf(`M${10 + i * 8} ${10 + r * 5}L${14 + i * 8} ${7.5 + r * 5}L${18 + i * 8} ${10 + r * 5}L${14 + i * 8} ${12.5 + r * 5}Z`) : ps(`M${10 + i * 8} ${10 + r * 5}L${14 + i * 8} ${7.5 + r * 5}L${18 + i * 8} ${10 + r * 5}L${14 + i * 8} ${12.5 + r * 5}Z`, 0.45);
      const band = ps('M10 6H138M10 24H138', 0.7) + warp;
      return [
        back(148, 210, band + `<g transform="translate(0 210) scale(1 -1)">${band}</g>` + ps('M10 24V186M138 24V186', 0.7), 'Woven bands'),
        C('Certificate of\nAuthenticity', 31, 27, { bold: true, font: 'serif', lineHeight: 1.1 }, 14, 120), hline(54, 55.5, 40, 1), C('This piece was made by hand. No two are exactly alike.', 60, 11.5, { italic: true, font: 'serif' }, 14, 120),
        ...[['Title', 'Peacock in Monsoon'], ['Artist / weaver', 'Lalita Devi, Madhubani'], ['Material', 'Natural ink on handmade paper'], ['Size', '38 x 56 cm'], ['Made in', 'May 2027'], ['Piece no.', '14 of 50'], ['Price', 'Rs. 3,800']].flatMap(([a, b], i) => [t(a, 17, 71 + i * 10, 36, 11, { color: INK2 }), t(b, 53, 70.6 + i * 10, 80, 12.5, { bold: true }), hline(17, 78 + i * 10, 114, 0.35)]),
        t('Care: keep dry and away from direct sun. Dust with a soft cloth only.', 17, 144, 62, 11, { lineHeight: 1.4 }), qr('https://example.com/lalita-devi', 103, 144, 28), ...signature(17, 176, 60, 'Artist’s signature', undefined, 10.5),
      ];
    },
  }),
];

function ci2(x: number, y: number) {
  return { ...rbox(x, y, 7, 7, 3.5, 0.7), kind: 'ellipse' } as El;
}
