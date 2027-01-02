/** Professional templates: Shop & offers. */
import { makeCode, makeLine, makeShape } from './factory';
import { scissorsArt } from './ornaments';
import { art, BLACK, box, decoCorners, fill, hline, icon, make, qr, rbox, t, table, vline, WHITE, type CanvasTemplate } from './template-kit';
import { at, band, bandFrame, BF, bunting, C, cake, carryBag, diya, E, fit, G, gift, halfMandala, hand, K, kalash, leader, lotus, mandala, marigoldArt, mid, n2, namaste, NF, P, pol, R, ring, S, slab, splash, star5, tearStrip, toran } from './templates-pro-posters';
import type { El } from './types';

/* ------------------------------------------------------------------ drawings */

const steam = (x: number, y: number) => P(`M${x} ${y}C${x - 6} ${y - 7} ${x + 6} ${y - 11} ${x} ${y - 19}`, NF);
const cup = () => S('0 0 110 100', G(2.2, steam(34, 32) + steam(50, 32) + steam(66, 32) + P('M14 38H86C86 66 78 82 64 84H36C22 82 14 66 14 38Z') + P('M85 46C106 42 106 70 80 70', NF) + P('M6 88H94L86 95H14Z', BF) + P('M16 46C34 52 66 52 84 46', NF)));
const kettle = () => S('0 0 130 110', G(2.4, P('M30 42C30 4 88 4 88 42', NF) + P('M26 46H92C106 62 108 84 100 100H18C10 84 12 62 26 46Z') + P('M100 62L122 40L128 46L106 82Z') + P('M34 46C34 34 84 34 84 46Z', BF) + C(59, 32, 4, BF) + P('M15 78H104', NF)));
const burger = () => S('0 0 110 90', G(2.2, P('M10 40C10 4 100 4 100 40Z') + P('M6 46C14 54 20 42 28 48C36 56 42 42 50 48C58 56 64 42 74 48C82 56 90 42 104 47', `${NF} stroke-width="4"`) + R(8, 53, 94, 12, `rx="5" ${BF}`) + P('M10 69H100C100 82 92 86 84 86H26C18 86 10 82 10 69Z')) + K([[34, 24], [50, 17], [66, 22], [80, 29], [48, 30]].map(([x, y]) => E(x, y, 3, 1.7)).join('')));
const phone = () => S('0 0 100 190', G(2.2, R(4, 4, 92, 182, 'rx="12"') + R(10, 18, 80, 146, 'rx="3"') + P('M40 11H60', NF) + C(50, 175, 5.4)) + P('M90 40L62 62L74 84L44 104L54 132L34 164M62 62L40 50M74 84L90 92M44 104L22 96L10 104', `${NF} stroke="#000" stroke-width="1.5"`));
const shirt = () => S('0 0 110 110', G(2.2, P('M38 8L10 24L4 60L22 64L24 48V102H86V48L88 64L106 60L100 24L72 8C66 18 44 18 38 8Z') + P('M38 8L46 30L55 18L64 30L72 8M55 18V102', NF) + R(64, 42, 14, 14)) + K([36, 52, 68, 84].map((y) => C(59, y, 1.8)).join('')));
const dress = () => S('0 0 100 140', G(2.2, P('M34 6L40 24L32 52L8 128C36 136 64 136 92 128L68 52L60 24L66 6C60 20 40 20 34 6Z') + P('M32 52H68', NF) + P('M30 60L20 130M50 54V134M70 60L80 130', NF) + R(31, 48, 38, 7, BF)) + P('M12 118C38 126 62 126 88 118', `${NF} stroke="#000" stroke-width="1.6" stroke-dasharray="0.1 4.6" stroke-linecap="round"`));
const hanger = () => S('0 0 140 80', G(2.8, P('M62 20C56 6 76 2 78 14C80 24 70 22 70 34', NF) + P('M70 34L134 68C138 74 132 76 126 76H14C8 76 2 74 6 68Z')));
const iron = () => S('0 0 120 80', G(2.2, P('M6 66C10 36 34 26 92 26L110 66Z') + P('M4 66H112V74H4Z', BF) + P('M30 32C30 8 88 4 90 26', `${NF} stroke-width="5"`) + C(74, 48, 7)));
const scooter = () => S('0 0 150 110', G(2.3, C(32, 88, 16) + C(122, 88, 16) + P('M14 74C18 56 46 52 56 66L60 84H92C94 66 102 54 112 50L104 20H92', `${NF} stroke-width="5"`) + P('M26 50H66L62 60H30Z', BF) + R(6, 14, 46, 34) + P('M6 28H52M29 14V28', NF) + P('M106 30L118 26', NF)) + K(C(32, 88, 5) + C(122, 88, 5)));
const car = () => S('0 0 160 80', G(2.3, P('M8 58V44C10 38 24 36 36 34L54 12H106L126 34C144 36 152 42 152 58Z') + P('M50 34L62 18H78V34ZM84 34V18H102L114 34Z') + C(42, 60, 13) + C(120, 60, 13)) + K(C(42, 60, 5) + C(120, 60, 5)));
const cone = () => S('0 0 80 130', G(2.2, P('M20 58L40 126L60 58Z') + P('M27 82L54 60M33 102L58 68M53 82L26 60M47 102L22 68', NF) + P('M10 50C4 28 20 20 26 26C24 4 56 4 54 26C60 20 76 28 70 50C66 62 58 52 54 58C48 64 44 54 40 60C34 64 30 54 26 58C20 62 14 60 10 50Z') + P('M30 20C34 14 44 14 48 18', NF)) + K(C(40, 4.6, 4) + C(28, 38, 1.8) + C(44, 34, 1.8) + C(56, 42, 1.8)));
const glass = () => S('0 0 80 130', G(2.2, P('M50 40L62 4L72 8', `${NF} stroke-width="3.4"`) + P('M12 34H68L60 124H20Z') + P('M15 54H65L60 124H20Z') + P('M15 54C26 60 34 48 42 54C50 60 58 50 65 54L64 66C50 74 30 62 16 70Z', BF) + at(20, 30, 1, C(0, 0, 14) + C(0, 0, 10.5) + P('M0 -10V10M-9 -5L9 5M-9 5L9 -5', NF))) + K(C(32, 84, 2.4) + C(48, 94, 2.4) + C(36, 106, 2.4)));
const dumbbell = () => S('0 0 150 60', K(R(44, 25, 62, 10) + R(28, 8, 12, 44, 'rx="3"') + R(14, 14, 11, 32, 'rx="3"') + R(4, 24, 8, 12) + R(110, 8, 12, 44, 'rx="3"') + R(125, 14, 11, 32, 'rx="3"') + R(138, 24, 8, 12)));
const comb = () => S('0 0 130 40', G(2, P('M4 6H126V18H4Z', BF) + Array.from({ length: 22 }, (_, i) => P(`M${8 + i * 5.4} 18V36`, NF)).join('')));
const clockArt = (h = 4, m = 0) => S('0 0 120 120', G(2.4, C(60, 60, 55) + C(60, 60, 49, 'stroke-width="0.9"')) + K(ring(12, (d, i) => at(60, 60, 1, R(i % 3 ? -1 : -2, -46, i % 3 ? 2 : 4, i % 3 ? 6 : 10), d))) + `<path d="M60 60L${n2(pol(60, 60, 27, h * 30 - 90)[0])} ${n2(pol(60, 60, 27, h * 30 - 90)[1])}" stroke="#000" stroke-width="6" stroke-linecap="round"/><path d="M60 60L${n2(pol(60, 60, 39, m * 6 - 90)[0])} ${n2(pol(60, 60, 39, m * 6 - 90)[1])}" stroke="#000" stroke-width="3.6" stroke-linecap="round"/>${C(60, 60, 4.6, BF)}`);
const cctv = () => S('0 0 150 110', G(2.4, P('M4 6H16V74H4Z', BF) + P('M16 52H44L60 40', `${NF} stroke-width="7"`) + at(82, 42, 1, R(-46, -22, 84, 38, 'rx="4"') + R(38, -16, 16, 26, BF) + P('M-50 -26H54', `${NF} stroke-width="6"`), 16)) + P('M132 76L146 92M124 84L132 104M138 64L150 70', 'stroke="#000" stroke-width="3" stroke-linecap="round"'));
/** A steel plate with bowls, 200 × 200. */
const thali = () =>
  S('0 0 200 200', G(1.5, C(100, 100, 97, 'stroke-width="2.4"') + C(100, 100, 90) + [-150, -115, -80, -45, -10].map((d) => { const [x, y] = pol(100, 104, 62, d); return C(x, y, 19) + C(x, y, 15.4); }).join('') + P('M48 128C44 104 100 102 104 128C108 156 46 158 48 128Z') + P('M58 124C66 118 84 118 92 126M60 138C70 144 86 142 94 136', NF) + P('M112 132C118 112 156 114 158 132C160 150 110 152 112 132Z') + C(138, 166, 9) + C(120, 172, 9) + P('M62 164C74 158 92 162 98 172', `${NF} stroke-width="3"`)) +
    K([-150, -115, -80, -45, -10].map((d, i) => { const [x, y] = pol(100, 104, 62, d); return i % 2 ? `<path d="M${n2(x - 11)} ${n2(y)}q5.5 -6 11 0t11 0" fill="none" stroke="#000" stroke-width="1.6"/>` : [[-5, -3], [4, -5], [6, 4], [-3, 5], [0, 0]].map(([a, b]) => C(x + a, y + b, 1.8)).join(''); }).join('') + Array.from({ length: 24 }, (_, i) => E(122 + (i % 8) * 4.1, 126 + Math.floor(i / 8) * 5.5, 1.5, 0.7, `transform="rotate(${(i * 47) % 180} ${n2(122 + (i % 8) * 4.1)} ${n2(126 + Math.floor(i / 8) * 5.5)})"`)).join('') + C(74, 130, 1.6) + C(84, 134, 1.3)));
const laddu = () => S('0 -6 120 76', G(1.9, [[32, 50], [60, 50], [88, 50], [46, 28], [74, 28], [60, 10]].map(([x, y]) => C(x, y, 14)).join('') + P('M8 62H112L104 69H16Z', BF)) + K([[32, 50], [60, 50], [88, 50], [46, 28], [74, 28], [60, 12]].map(([x, y]) => [[-5, -3], [4, -6], [5, 4], [-4, 5]].map(([a, b]) => C(x + a, y + b, 1.3)).join('')).join('')));
const printerArt = () => S('0 0 110 100', G(2.2, R(28, 6, 54, 30) + R(6, 34, 98, 44, 'rx="5"') + R(24, 60, 62, 34) + P('M34 70H76M34 78H76M34 86H60', NF)) + K(C(92, 46, 3) + C(82, 46, 3)));
const needle = () => S('0 0 120 60', G(2, P('M6 54L96 12C102 8 108 12 104 17C102 20 98 20 94 20Z') + P('M100 14C124 2 120 40 90 40C60 40 64 58 90 56', NF)));
const tapeStrip = (w: number, h = 9) => S(`0 0 ${w} ${h}`, `${R(0.3, 0.3, w - 0.6, h - 0.6, 'fill="#fff" stroke="#000" stroke-width="0.6"')}${Array.from({ length: Math.floor(w / 2) }, (_, i) => `<path d="M${i * 2 + 1} 0.4V${i % 5 === 0 ? n2(h * 0.62) : i % 5 === 2 ? n2(h * 0.42) : n2(h * 0.3)}" stroke="#000" stroke-width="0.4"/>`).join('')}`);
const veg = (x: number, y: number, s = 4) => [box(x, y, s, s, 0.5), makeShape({ kind: 'ellipse', x: x + s * 0.24, y: y + s * 0.24, w: s * 0.52, h: s * 0.52, fill: BLACK })];
const nonVeg = (x: number, y: number, s = 4) => [box(x, y, s, s, 0.5), icon('triangle', x + s * 0.2, y + s * 0.2, s * 0.6)];
/** A price ticket outline with a hole, pointed on the left. */
const ticket = (w: number, h: number) => S(`0 0 ${w} ${h}`, G(0.6, P(`M${n2(h * 0.3)} 0.4H${w - 0.4}V${h - 0.4}H${n2(h * 0.3)}L0.4 ${n2(h / 2)}Z`) + C(h * 0.3, h / 2, Math.min(1.8, h * 0.08))));
const swingTag = (w: number, h: number) => S(`0 0 ${w} ${h}`, G(0.7, P(`M9 0.5H${w - 9}L${w - 0.5} 11V${h - 0.5}H0.5V11Z`) + C(w / 2, 7, 2.2)));
const hatch = (w: number, h: number, gap = 4) => {
  const d: string[] = [];
  for (let k = gap; k < w + h; k += gap) d.push(`M${n2(Math.max(0, k - h))} ${n2(Math.min(h, k))}L${n2(Math.min(w, k))} ${n2(Math.max(0, k - w))}`);
  return S(`0 0 ${w} ${h}`, P(d.join(''), 'stroke="#000" stroke-width="0.7"'));
};
const starRow = (x: number, y: number, s: number, n = 5, gap = 2) => Array.from({ length: n }, (_, i) => star5(x + i * (s + gap), y, s));

/* ------------------------------------------------------------------ shortcuts */

const CAT = 'Shop & offers' as const;
const SERIF = { font: 'serif' as const };
const COND = { font: 'condensed' as const };
const CAS = { font: 'casual' as const };
/** The UPI link a payment QR holds. Change the UPI ID before printing. */
const UPI = 'upi://pay?pa=yourshop@example&pn=Your%20Shop&cu=INR';
type Row = [string, string];
const list = (rows: Row[], x: number, y: number, w: number, step: number, size: number, o = {}): El[] => rows.flatMap(([a, b], i) => leader(a, b, x, y + i * step, w, size, o));

const LISTS: CanvasTemplate[] = [
  {
    id: 'pro-salon-rates',
    label: 'Salon rate list',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Gents, ladies and package prices with a comb header',
    tags: ['barber', 'hair cut', 'parlour', 'nai', 'rate card', 'unisex salon'],
    build: () =>
      make('a4', 'Salon rate list', [
        art(comb(), 10, 12, 50, undefined, { name: 'Comb' }),
        art(comb(), 150, 12, 50, undefined, { name: 'Comb', flipX: true }),
        art(scissorsArt(), 88, 11, 34, undefined, { name: 'Scissors' }),
        fit('Style Studio', 10, 32, 190, 66, SERIF),
        mid('UNISEX SALON  ·  RATE LIST 2027', 10, 59, 190, 15, { bold: true, letterSpacing: 0.25 }),
        ...slab('GENTS', 10, 73, 92, 12, 18, { letterSpacing: 0.2 }),
        ...slab('LADIES', 108, 73, 92, 12, 18, { letterSpacing: 0.2 }),
        ...list([['Haircut', '₹120'], ['Beard trim', '₹60'], ['Clean shave', '₹60'], ['Haircut and shave', '₹160'], ['Hair colour', '₹300'], ['Head massage', '₹150'], ['Face clean-up', '₹350'], ['Kids’ cut, under 8', '₹80']], 10, 91, 92, 12.2, 15.5),
        ...list([['Haircut, straight', '₹250'], ['Layer or step cut', '₹450'], ['Blow dry', '₹200'], ['Root touch-up', '₹600'], ['Global colour', '₹1,800'], ['Hair spa', '₹900'], ['Keratin', '₹3,500'], ['Threading', '₹40']], 108, 91, 92, 12.2, 15.5),
        vline(105, 73, 114, 0.5),
        ...[
          ['Groom package', '₹2,999', 'Haircut, facial, hair spa,\nmanicure, pedicure'],
          ['Festive glow', '₹1,499', 'Clean-up, threading,\nwaxing, blow dry'],
        ].flatMap(([a, b, c], i) => [
          rbox(10 + i * 98, 194, 92, 46, 5, 1.4),
          t(a, 15 + i * 98, 199, 84, 17, { bold: true }),
          t(c, 15 + i * 98, 208, 84, 13, { lineHeight: 1.25 }),
          t(b, 15 + i * 98, 222, 84, 34, { ...COND, bold: true }),
        ]),
        hline(10, 249, 190, 0.6),
        fit('Tuesday to Sunday, 9 am to 9 pm. Monday closed.', 10, 253, 190, 19),
        mid('Book your time: 98765 43210', 10, 264, 190, 17),
        mid('New blade and fresh towel for every customer.', 10, 275, 190, 14, { ...SERIF, italic: true }),
      ]),
  },
  {
    id: 'pro-bridal-packages',
    label: 'Beauty parlour menu',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Elegant service menu with a bridal package',
    tags: ['bridal makeup', 'facial', 'beauty parlour', 'mehndi', 'waxing', 'spa'],
    build: () =>
      make('a5', 'Beauty menu', [
        box(6, 6, 136, 198, 0.9),
        ...decoCorners(148, 210, 8, 20),
        art(lotus(), 60, 14, 28, undefined, { name: 'Lotus' }),
        fit('Roop Mahal', 24, 31, 100, 36, { ...SERIF, italic: true }),
        mid('Beauty care for ladies', 24, 46, 100, 13, SERIF),
        ...[
          { h: 'Face', y: 57, r: [['Fruit facial', '₹500'], ['Gold facial', '₹1,100'], ['De-tan pack', '₹350'], ['Threading, full', '₹120']] as Row[] },
          { h: 'Hands and feet', y: 93, r: [['Manicure', '₹400'], ['Pedicure', '₹500'], ['Full-arm waxing', '₹250'], ['Mehndi, both hands', '₹600']] as Row[] },
        ].flatMap((g) => [t(g.h, 18, g.y, 60, 17, { ...SERIF, bold: true, italic: true }), ...list(g.r, 18, g.y + 8.5, 112, 6.6, 13, SERIF)]),
        rbox(18, 131, 112, 42, 3, 1.2),
        rbox(20, 133, 108, 38, 2, 0.4),
        mid('The bride’s day', 22, 136, 104, 20, { ...SERIF, bold: true, italic: true }),
        mid('Make-up, hair, saree draping and touch-up\nfor two functions. One trial included.', 22, 146, 104, 12, { ...SERIF, lineHeight: 1.3 }),
        mid('₹14,500', 22, 158, 104, 26, { ...SERIF, bold: true }),
        mid('By appointment, 10 am to 7 pm', 18, 178, 112, 13, { ...SERIF, bold: true }),
        mid('1st floor, Gandhi Chowk, Bilaspur\n98765 43210', 34, 185, 80, 12, { ...SERIF, lineHeight: 1.3 }),
      ]),
  },
  {
    id: 'pro-tailor-rates',
    label: 'Tailor stitching rates',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Measuring-tape borders and a delivery-time column',
    tags: ['darzi', 'silai', 'boutique', 'blouse', 'stitching', 'सिलाई रेट'],
    build: () => {
      const rows = [
        ['Blouse, simple', 'ब्लाउज़', '₹350', '4 days'],
        ['Blouse, with lining', 'अस्तर ब्लाउज़', '₹550', '5 days'],
        ['Salwar suit', 'सलवार सूट', '₹600', '5 days'],
        ['Lehenga and choli', 'लहंगा चोली', '₹1,800', '12 days'],
        ['Shirt', 'कमीज़', '₹400', '4 days'],
        ['Trousers', 'पैंट', '₹450', '4 days'],
        ['Kurta pyjama', 'कुर्ता पजामा', '₹750', '6 days'],
        ['School uniform set', 'स्कूल यूनिफॉर्म', '₹650', '3 days'],
        ['Fall and pico', 'फॉल पीको', '₹100', 'Same day'],
        ['Zip, hook, fitting', 'मरम्मत', '₹30 up', 'Same day'],
      ];
      return make('a4', 'Tailor rates', [
        art(tapeStrip(190, 10), 10, 9, 190, 10, { name: 'Measuring tape' }),
        art(tapeStrip(190, 10), 10, 278, 190, 10, { name: 'Measuring tape', flipY: true }),
        fit('Noor Tailors', 10, 24, 130, 56, { align: 'left' }),
        t('Ladies and gents  ·  सिलाई रेट लिस्ट', 10, 46, 130, 17, { bold: true }),
        art(needle(), 146, 24, 54, undefined, { name: 'Needle and thread' }),
        ...table(10, 60, [66, 52, 36, 36], 15, 10, { header: ['ITEM', 'कपड़ा', 'RATE', 'READY IN'], headerH: 12, size: 13, solid: true }),
        ...rows.flatMap(([a, b, c, d], i) => [t(a, 13, 76.3 + i * 15, 62, 15, { bold: true }), t(b, 79, 76.3 + i * 15, 48, 15), mid(c, 129, 75.8 + i * 15, 34, 17, { bold: true }), mid(d, 165, 76.3 + i * 15, 34, 14)]),
        t('Urgent work: one day, ₹150 extra. Cloth is cut only after 50% advance. Please collect within 30 days and bring your slip.', 10, 228, 190, 14, { lineHeight: 1.35 }),
        hline(10, 244, 190, 0.8),
        t('Open 10 am to 8.30 pm\nFriday closed', 10, 249, 90, 18, { bold: true, lineHeight: 1.3 }),
        t('Shop 8, Jama Market, Bhopal\n98765 43210', 102, 249, 98, 18, { bold: true, align: 'right', lineHeight: 1.3 }),
      ]);
    },
  },
  {
    id: 'pro-tea-stall-menu',
    label: 'Chai stall menu',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Huge readable prices for a tea stall wall',
    tags: ['chai', 'tea stall', 'tapri', 'coffee', 'snacks', 'चाय'],
    build: () =>
      make('a4', 'Chai stall menu', [
        art(kettle(), 10, 10, 62, undefined, { name: 'Kettle' }),
        t('चाय चौक', 78, 13, 122, 60, { bold: true }),
        fit('Garam chai, thandi baatein', 78, 43, 122, 23, { ...CAS, align: 'left' }),
        hline(10, 67, 190, 2.4),
        ...[
          ['Cutting chai', 'कटिंग', '8'],
          ['Full chai', 'फुल चाय', '15'],
          ['Adrak chai', 'अदरक', '18'],
          ['Gur chai', 'गुड़ वाली', '20'],
          ['Lemon tea', 'नींबू', '15'],
          ['Filter coffee', 'कॉफ़ी', '25'],
          ['Bun maska', 'बन मस्का', '25'],
          ['Samosa', 'समोसा', '15'],
        ].flatMap(([a, b, c], i) => [
          t(a, 10, 72 + i * 21.2, 92, 31, { bold: true, h: 13 }),
          t(b, 104, 74 + i * 21.2, 54, 24, { h: 11 }),
          t(`₹${c}`, 154, 70.5 + i * 21.2, 46, 40, { ...COND, bold: true, align: 'right', h: 16 }),
          hline(10, 90.6 + i * 21.2, 190, 0.6),
        ]),
        rbox(10, 246, 190, 26, 6, 1.6),
        fit('10 chai, 1 free! Ask for a card.', 14, 252, 182, 30, CAS),
        mid('Kulhad ₹5 extra. Please put cups in the bin.', 10, 277, 190, 15),
      ]),
  },
  {
    id: 'pro-cafe-menu',
    label: 'Café menu card',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Four framed sections in an art-deco style',
    tags: ['cafe', 'coffee shop', 'menu', 'sandwich', 'pasta', 'restaurant'],
    build: () => {
      const sec = (title: string, x: number, y: number, w: number, h: number, rows: [string, string, string][]): El[] => [
        box(x, y, w, h, 0.9),
        box(x + 1.6, y + 1.6, w - 3.2, h - 3.2, 0.4),
        fill(x + w / 2 - 24, y - 4.5, 48, 10, WHITE),
        fit(title, x + w / 2 - 23, y - 4.6, 46, 22, { ...SERIF }),
        ...rows.flatMap(([a, b, c], i) => [...leader(a, b, x + 6, y + 9 + i * 14.3, w - 12, 14, { ...SERIF, bold: true }), t(c, x + 6, y + 15.2 + i * 14.3, w - 26, 11.5, { ...SERIF, italic: true })]),
      ];
      return make('a4', 'Café menu', [
        ...decoCorners(210, 297, 8, 26),
        art(cup(), 92, 12, 26, undefined, { name: 'Cup' }),
        fit('The Corner Cup', 36, 36, 138, 44, SERIF),
        mid('COFFEE  ·  BREAKFAST  ·  GOOD COMPANY', 30, 54, 150, 11.5, { bold: true, letterSpacing: 0.22 }),
        ...sec('Coffee', 12, 72, 90, 84, [['Espresso', '90', 'single origin, Chikmagalur'], ['Cappuccino', '140', 'with cocoa dust'], ['Filter kaapi', '80', 'in a brass tumbler'], ['Cold brew', '180', 'steeped for 16 hours'], ['Hot chocolate', '170', 'dark, not too sweet']]),
        ...sec('Breakfast', 108, 72, 90, 84, [['Masala omelette', '150', 'three eggs, buttered pav'], ['Poha', '90', 'with sev and lemon'], ['Avocado toast', '240', 'on sourdough'], ['Pancakes', '210', 'banana and honey'], ['Idli sambar', '110', 'four pieces, two chutneys']]),
        ...sec('Plates', 12, 168, 90, 69, [['Veg club sandwich', '190', 'fries on the side'], ['Arrabbiata pasta', '260', 'penne, chilli, basil'], ['Paneer wrap', '180', 'mint and onion'], ['Soup of the day', '140', 'ask us, it changes']]),
        ...sec('Sweet', 108, 168, 90, 69, [['Brownie', '130', 'warm, with walnuts'], ['Carrot cake', '150', 'by the slice'], ['Cookies', '60', 'two big ones'], ['Affogato', '190', 'ice cream and espresso']]),
        mid('Prices in rupees, GST included. Tell us about any allergy before you order.', 20, 244, 170, 12, SERIF),
        mid('Open 8 am to 11 pm  ·  12 Park Street, Kolkata  ·  98765 43210', 36, 253, 138, 12.5, { ...SERIF, bold: true, lineHeight: 1.25 }),
        mid('Wi-Fi: ask at the counter', 50, 271, 110, 12, { ...SERIF, italic: true }),
      ]);
    },
  },
  {
    id: 'pro-thali-menu',
    label: 'Thali menu poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'A full plate drawing with three thali sizes',
    tags: ['thali', 'bhojnalaya', 'dhaba', 'mess', 'lunch', 'tiffin', 'थाली'],
    build: () =>
      make('a4', 'Thali menu', [
        mid('शुद्ध शाकाहारी भोजनालय', 10, 10, 190, 20, { bold: true }),
        fit('Annapurna Thali', 10, 19, 190, 58, SERIF),
        ...veg(14, 12, 7),
        ...veg(189, 12, 7),
        art(thali(), 48, 50, 114, undefined, { name: 'Thali' }),
        ...[
          ['Dal tadka', 10, 72, 'left'],
          ['Seasonal sabzi', 10, 92, 'left'],
          ['4 phulka', 10, 126, 'left'],
          ['Paneer', 164, 72, 'right'],
          ['Dahi', 164, 92, 'right'],
          ['Jeera rice', 164, 126, 'right'],
        ].map(([s, x, y, a]) => t(s as string, x as number, y as number, 36, 15, { bold: true, align: a as 'left' | 'right', lineHeight: 1.1 })),
        ...[
          ['MINI', '₹90', '2 sabzi, dal\n4 phulka, salad'],
          ['FULL', '₹140', '3 sabzi, dal, rice\n6 phulka, sweet'],
          ['SPECIAL', '₹190', 'Paneer, raita, papad\nunlimited phulka'],
        ].flatMap(([a, b, c], i) => {
          const x = 10 + i * 64;
          return [rbox(x, 172, 62, 62, 5, i === 1 ? 2 : 0.9), ...slab(a, x + 9, 168, 44, 10, 16, { letterSpacing: 0.15 }), fit(b, x + 3, 181, 56, 54, COND), mid(c, x + 2, 206, 58, 13.5, { lineHeight: 1.35 })];
        }),
        hline(10, 243, 190, 0.8),
        fit('Lunch 12 to 3.30   ·   Dinner 7.30 to 10.30', 10, 247, 190, 25),
        mid('Monthly tiffin from ₹3,200, two meals a day, Sunday sweet.', 10, 260, 190, 16),
        mid('Station Road, Ajmer  ·  98765 43210', 10, 270, 190, 16, { bold: true }),
      ]),
  },
  {
    id: 'pro-fast-food-menu',
    label: 'Fast food menu board',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Landscape board with combos, veg and non-veg marks',
    tags: ['burger', 'momos', 'chowmein', 'pizza', 'roll', 'food truck', 'street food'],
    build: () => {
      const col = (title: string, x: number, rows: [string, string, boolean][]): El[] => [
        ...slab(title, x, 48, 64, 12, 20, COND),
        ...rows.flatMap(([a, b, v], i) => [...(v ? veg(x, 66 + i * 12.4) : nonVeg(x, 66 + i * 12.4)), ...leader(a, b, x + 7, 64.6 + i * 12.4, 57, 15)]),
      ];
      return make('a4-land', 'Fast food menu', [
        art(burger(), 10, 9, 40, undefined, { name: 'Burger' }),
        fit('CHATPATA CORNER', 56, 6, 180, 74, { ...COND, align: 'left' }),
        ...veg(246, 15, 5),
        t('veg', 253, 14.6, 20, 13),
        ...nonVeg(246, 24, 5),
        t('with egg or meat', 253, 23.6, 36, 13),
        ...col('ROLLS AND MOMOS', 10, [['Veg roll', '₹50', true], ['Paneer roll', '₹80', true], ['Egg roll', '₹60', false], ['Chicken roll', '₹90', false], ['Steam momos', '₹60', true], ['Fried momos', '₹80', true], ['Chicken momos', '₹90', false], ['Tandoori momos', '₹110', true]]),
        ...col('CHOWMEIN', 81, [['Veg chowmein', '₹70', true], ['Hakka', '₹90', true], ['Egg chowmein', '₹90', false], ['Chicken', '₹120', false], ['Fried rice', '₹80', true], ['Manchurian', '₹90', true], ['Chilli paneer', '₹140', true], ['Chilli chicken', '₹170', false]]),
        ...col('BURGERS, PIZZA', 152, [['Aloo tikki', '₹45', true], ['Cheese burger', '₹70', true], ['Chicken burger', '₹99', false], ['French fries', '₹60', true], ['Peri peri fries', '₹80', true], ['Pizza, 7 inch', '₹120', true], ['Corn pizza', '₹150', true], ['Cold drink', '₹20', true]]),
        // Combos down the right side.
        rbox(223, 48, 64, 118, 5, 1.8),
        fit('COMBOS', 227, 51, 56, 32, COND),
        ...[
          ['Burger, fries, drink', '₹110'],
          ['Chowmein, manchurian', '₹140'],
          ['2 rolls, 2 drinks', '₹129'],
        ].flatMap(([a, b], i) => [hline(229, 66 + i * 32.5, 52, 0.6), mid(a, 226, 69 + i * 32.5, 58, 14, { lineHeight: 1.1 }), fit(b, 226, 77 + i * 32.5, 58, 44, COND)]),
        hline(10, 172, 277, 1.6),
        fit('Extra cheese ₹20  ·  Packing ₹5  ·  Half plates on request', 10, 176, 277, 20),
        mid('Order on phone: 98765 43210   ·   Open 4 pm to 11.30 pm   ·   University Road, Patna', 10, 188, 277, 16, { bold: true }),
      ]);
    },
  },
  {
    id: 'pro-sweet-shop-rates',
    label: 'Sweet shop rate card',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Rates for 250 g, 500 g and 1 kg in one table',
    tags: ['mithai', 'halwai', 'laddu', 'kaju katli', 'namkeen', 'मिठाई'],
    build: () => {
      const rows = [
        ['Kaju katli', 'काजू कतली', 980],
        ['Motichoor laddu', 'मोतीचूर लड्डू', 440],
        ['Besan laddu', 'बेसन लड्डू', 520],
        ['Gulab jamun', 'गुलाब जामुन', 400],
        ['Rasgulla', 'रसगुल्ला', 380],
        ['Milk cake', 'मिल्क केक', 560],
        ['Soan papdi', 'सोन पापड़ी', 320],
        ['Ghevar', 'घेवर', 640],
        ['Mixture', 'नमकीन', 280],
      ] as const;
      const f = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
      return make('a4', 'Sweet shop rates', [
        ...bandFrame(210, 297, 8, 8, 'petal', false),
        art(laddu(), 77, 18, 56, undefined, { name: 'Laddu' }),
        fit('Madhur Mishthan', 20, 56, 170, 54, SERIF),
        mid('मधुर मिष्ठान भंडार  ·  Since 1974', 20, 78, 170, 17, { bold: true }),
        ...table(20, 91, [56, 44, 23, 23, 24], 14.4, 9, { header: ['SWEET', 'मिठाई', '250 g', '500 g', '1 kg'], headerH: 11, size: 13 }),
        ...rows.flatMap(([a, b, p], i) => {
          const y = 106.2 + i * 14.4;
          return [t(a, 23, y, 52, 14.5, { bold: true }), t(b, 78, y, 41, 14.5), mid(f(p / 4), 121, y, 21, 14.5), mid(f(p / 2), 144, y, 21, 14.5), mid(f(p), 167, y, 22, 15.5, { bold: true })];
        }),
        mid('Made fresh in our own kitchen. Box weight is never counted.', 20, 238, 170, 15, { ...SERIF, italic: true }),
        ...slab('Wedding and office orders: 10% off above 10 kg', 20, 248, 170, 12, 17),
        mid('Sadar Bazar, Mathura  ·  98765 43210', 20, 265, 170, 16, { bold: true }),
      ]);
    },
  },
  {
    id: 'pro-sabzi-rate-board',
    label: 'Sabzi rate board',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Hindi vegetable names with boxes for today’s rate',
    tags: ['vegetable', 'fruit', 'sabji', 'daily rate', 'bhav', 'आज का भाव', 'kirana'],
    build: () => {
      const veggies = [['आलू', 'Potato'], ['प्याज़', 'Onion'], ['टमाटर', 'Tomato'], ['भिंडी', 'Okra'], ['लौकी', 'Bottle gourd'], ['फूलगोभी', 'Cauliflower'], ['पत्तागोभी', 'Cabbage'], ['बैंगन', 'Brinjal'], ['मटर', 'Peas'], ['गाजर', 'Carrot'], ['पालक', 'Spinach'], ['मिर्च', 'Chilli'], ['अदरक', 'Ginger'], ['नींबू', 'Lemon'], ['केला', 'Banana'], ['सेब', 'Apple'], ['पपीता', 'Papaya'], ['संतरा', 'Orange']];
      return make('a4', 'Sabzi rate board', [
        mid('आज का भाव', 10, 8, 190, 60, { bold: true }),
        art(band(190, 7, 'leaf', 20), 10, 36, 190, 7, { name: 'Leaves' }),
        t('तारीख / Date', 10, 48, 44, 15, { bold: true }),
        hline(46, 54, 60, 0.5),
        t('रेट प्रति किलो, ₹ में', 116, 48, 84, 15, { bold: true, align: 'right' }),
        ...veggies.flatMap(([h, e], i) => {
          const x = 10 + (i % 2) * 97;
          const y = 60 + Math.floor(i / 2) * 22.6;
          return [rbox(x, y, 93, 20, 3, 0.9), t(h, x + 4, y + 3.2, 46, 22, { bold: true, h: 10 }), t(e, x + 4, y + 13.6, 46, 12.5, { h: 5 }), box(x + 52, y + 3, 36, 14, 0.7), t('₹', x + 54, y + 5, 8, 19, { bold: true, h: 8 })];
        }),
        hline(10, 267, 190, 1.4),
        mid('ताज़ी सब्ज़ी, सही तौल।  भाव रोज़ मंडी के हिसाब से बदलता है।', 10, 271, 190, 16, { bold: true }),
        mid('Write with a marker. Print a new sheet each week.', 10, 281, 190, 11),
      ]);
    },
  },
  {
    id: 'pro-kirana-rates',
    label: 'Kirana price bulletin',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Newspaper-style weekly prices, MRP and your price',
    tags: ['grocery', 'kirana store', 'atta', 'dal', 'supermarket', 'weekly offer', 'किराना'],
    build: () => {
      const cols: { h: string; r: [string, string, string][] }[] = [
        { h: 'Atta, rice, dal', r: [['Atta 10 kg', '480', '429'], ['Basmati 5 kg', '650', '559'], ['Sona masoori 10 kg', '720', '655'], ['Toor dal 1 kg', '190', '165'], ['Moong dal 1 kg', '150', '129'], ['Chana 1 kg', '110', '96']] },
        { h: 'Oil, sugar, tea', r: [['Mustard oil 1 L', '185', '164'], ['Sunflower oil 1 L', '165', '148'], ['Cow ghee 1 L', '690', '629'], ['Sugar 5 kg', '240', '219'], ['Tea 500 g', '280', '245'], ['Salt 1 kg', '28', '25']] },
        { h: 'Home care', r: [['Detergent 4 kg', '460', '399'], ['Dish gel 750 ml', '170', '139'], ['Floor cleaner 1 L', '210', '178'], ['Bath soap, 4', '160', '132'], ['Toothpaste 300 g', '190', '159'], ['Agarbatti pack', '60', '49']] },
        { h: 'Snacks', r: [['Biscuits, 6 pack', '60', '51'], ['Namkeen 400 g', '120', '99'], ['Noodles, 12 pack', '168', '149'], ['Ketchup 1 kg', '150', '119'], ['Coffee 100 g', '310', '279'], ['Milk 1 L', '66', '66']] },
      ];
      return make('a4', 'Kirana prices', [
        hline(10, 10, 190, 2),
        fit('The Kirana Times', 10, 12, 190, 62, SERIF),
        hline(10, 38, 190, 0.5),
        t('Week of 5 to 11 April 2027', 10, 40, 80, 12.5, SERIF),
        t('Gupta General Store, Main Market, Alwar', 90, 40, 110, 12.5, { ...SERIF, align: 'right' }),
        hline(10, 47.5, 190, 2),
        fit('BIG STORY: ATTA 10 KG FOR ₹429', 10, 51, 190, 34, COND),
        mid('Save ₹51. One bag for each family while stocks last.', 10, 66, 190, 15, { ...SERIF, italic: true }),
        hline(10, 75, 190, 0.5),
        vline(105, 79, 160, 0.5),
        ...cols.flatMap((c, k) => {
          const x = 10 + (k % 2) * 99;
          const y = 79 + Math.floor(k / 2) * 82;
          return [
            t(c.h, x, y, 52, 19, { ...SERIF, bold: true }),
            t('MRP', x + 52, y + 2.4, 17, 11, { align: 'right' }),
            t('OURS', x + 69, y + 2.4, 21, 11, { align: 'right', bold: true }),
            hline(x, y + 9.5, 91, 1),
            ...c.r.flatMap(([a, m, p], i) => [t(a, x, y + 12 + i * 11, 54, 14), t(m, x + 52, y + 12 + i * 11, 17, 14, { align: 'right' }), t(`₹${p}`, x + 69, y + 11.4 + i * 11, 21, 16, { align: 'right', bold: true }), hline(x, y + 20.2 + i * 11, 91, 0.35)]),
          ];
        }),
        rbox(10, 245, 190, 28, 4, 1.4),
        fit('Free home delivery above ₹500, within 2 km', 14, 249, 182, 25),
        mid('Send your list on WhatsApp: 98765 43210', 14, 261, 182, 18, { bold: true }),
        mid('Prices are in rupees and include all taxes. Offers run for this week only.', 10, 278, 190, 11.5, SERIF),
      ]);
    },
  },
  {
    id: 'pro-mobile-repair-rates',
    label: 'Mobile repair rates',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Cracked phone in the middle, repairs pointing to it',
    tags: ['mobile shop', 'screen change', 'battery', 'phone repair', 'recharge', 'display'],
    build: () =>
      make('a4', 'Mobile repair rates', [
        fit('PHONE TOOTA?', 10, 7, 190, 92, COND),
        mid('We fix it while you wait.', 10, 40, 190, 22, { bold: true }),
        art(phone(), 72, 56, 66, undefined, { name: 'Phone' }),
        ...[
          ['Screen', 'from ₹999', 'about 45 minutes', 74],
          ['Charging port', '₹350', '30 minutes', 108],
          ['Speaker, mic', '₹300', '30 minutes', 142],
        ].flatMap(([a, b, c, y]) => [fit(a as string, 10, y as number, 54, 19, { align: 'left' }), t(b as string, 10, (y as number) + 8, 54, 22, { ...COND, bold: true }), t(c as string, 10, (y as number) + 17.5, 54, 12.5), hline(10, (y as number) + 25, 54, 0.6), makeLine({ x: 64, y: (y as number) + 23.5, w: 13, h: 3, stroke: BLACK, strokeW: 0.6 }), makeShape({ kind: 'ellipse', x: 75.5, y: (y as number) + 23.5, w: 3, h: 3, fill: BLACK })]),
        ...[
          ['Battery', 'from ₹699', '6 months’ warranty', 74],
          ['Camera glass', '₹250', '20 minutes', 108],
          ['Software, unlock', '₹400', 'your data is kept', 142],
        ].flatMap(([a, b, c, y]) => [fit(a as string, 146, y as number, 54, 19, { align: 'right' }), t(b as string, 146, (y as number) + 8, 54, 22, { ...COND, bold: true, align: 'right' }), t(c as string, 146, (y as number) + 17.5, 54, 12.5, { align: 'right' }), hline(146, (y as number) + 25, 54, 0.6), makeLine({ x: 133, y: (y as number) + 23.5, w: 13, h: 3, stroke: BLACK, strokeW: 0.6 }), makeShape({ kind: 'ellipse', x: 131.5, y: (y as number) + 23.5, w: 3, h: 3, fill: BLACK })]),
        ...slab('Water damage? Switch it off. Do not charge it. Come fast.', 10, 190, 190, 15, 20),
        ...['Tempered glass ₹99', 'Covers from ₹149', 'Chargers and cables', 'Recharge, bill pay', 'SIM and port-in', 'Old phones bought'].flatMap((s, i) => [icon('check', 10 + (i % 3) * 64, 213 + Math.floor(i / 3) * 11, 6), t(s, 18 + (i % 3) * 64, 212.6 + Math.floor(i / 3) * 11, 55, 14.5)]),
        hline(10, 237, 190, 1),
        t('Price is told before we open the phone. Please back up your data and remove your SIM. Bring ID to sell a phone.', 10, 241, 190, 13.5, { lineHeight: 1.3 }),
        fit('Raja Mobile Care  98765 43210', 10, 257, 190, 32),
        mid('Opposite bus stand, Salem  ·  10 am to 9 pm', 10, 273, 190, 15),
      ]),
  },
  {
    id: 'pro-laundry-rates',
    label: 'Laundry and ironing rates',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Iron, wash and dry-clean prices for each garment',
    tags: ['dhobi', 'press', 'istri', 'dry clean', 'laundry', 'प्रेस'],
    build: () => {
      const rows = [['Shirt, T-shirt', '8', '25', '70'], ['Trousers, jeans', '8', '30', '80'], ['Kurta, kurti', '10', '30', '90'], ['Saree, cotton', '30', '70', '180'], ['Saree, silk', '50', '–', '260'], ['Suit, 2 piece', '40', '–', '320'], ['Bedsheet, double', '20', '60', '150'], ['Blanket, double', '–', '180', '300'], ['Curtain, each', '20', '60', '140']];
      return make('a4', 'Laundry rates', [
        rbox(8, 8, 194, 52, 6, 1.6),
        art(iron(), 15, 15, 54, undefined, { name: 'Iron' }),
        fit('Ujala Laundry', 76, 13, 120, 52, { align: 'left' }),
        t('Wash  ·  Iron  ·  Dry clean', 77, 35, 118, 19, { bold: true }),
        t('Pick-up and drop at your door', 77, 45, 118, 16),
        ...table(8, 68, [77, 39, 39, 39], 14.6, 9, { header: ['Garment (₹ per piece)', 'IRON', 'WASH + IRON', 'DRY CLEAN'], headerH: 13, size: 12.5, solid: true }),
        ...rows.flatMap((r, i) => r.map((c, k) => (k ? mid(c, 85 + (k - 1) * 39, 84.4 + i * 14.6, 39, 19, { bold: true }) : t(c, 12, 85.2 + i * 14.6, 72, 16)))),
        ...[
          ['By weight', '₹60 a kg', 'wash and fold, 4 kg up'],
          ['Express', '+50%', 'back in 24 hours'],
          ['Monthly', '₹999', '120 pieces ironed'],
        ].flatMap(([a, b, c], i) => [rbox(8 + i * 66, 220, 62, 34, 4, 1), mid(a, 10 + i * 66, 222.5, 58, 14), fit(b, 10 + i * 66, 229, 58, 30, COND), mid(c, 10 + i * 66, 243.5, 58, 13)]),
        t('Check pockets before you give clothes. Tell us about stains. Show this slip number when you collect.', 8, 260, 194, 12, { lineHeight: 1.25, align: 'center' }),
        fit('98765 43210   ·   7 am to 8 pm, all days', 8, 272, 194, 26),
      ]);
    },
  },
  {
    id: 'pro-print-shop-rates',
    label: 'Photocopy and print rates',
    category: CAT,
    audience: ['shop', 'student'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Copy, print, scan and form-filling charges',
    tags: ['xerox', 'photocopy', 'cyber cafe', 'csc', 'printout', 'lamination', 'stationery'],
    build: () =>
      make('a4-land', 'Print shop rates', [
        art(printerArt(), 10, 10, 42, undefined, { name: 'Printer' }),
        fit('PHOTOCOPY  ·  PRINT  ·  SCAN', 58, 8, 229, 62, { ...COND, align: 'left' }),
        t('Send your file, pay and collect. WhatsApp 98765 43210', 58, 34, 229, 18, { bold: true }),
        ...table(10, 54, [58, 29, 29, 29], 15, 7, { header: ['PER PAGE', '1 to 10', '11 to 99', '100+'], headerH: 12, size: 13, solid: true }),
        ...[['A4 black, one side', '₹2', '₹1.50', '₹1'], ['A4 black, both sides', '₹3', '₹2.50', '₹1.80'], ['A4 colour', '₹10', '₹8', '₹6'], ['A3 black', '₹5', '₹4', '₹3'], ['Photo paper, A4', '₹40', '₹35', '₹30'], ['Scan to email', '₹5', '₹3', '₹2'], ['Thesis print', '₹3', '₹2', '₹1.50']].flatMap((r, i) => r.map((c, k) => (k ? mid(c, 68 + (k - 1) * 29, 69.8 + i * 15, 29, 17, { bold: true }) : t(c, 13, 70.2 + i * 15, 54, 14)))),
        ...slab('FINISHING', 163, 54, 58, 12, 16, { letterSpacing: 0.1 }),
        ...list([['Spiral', '₹40'], ['Hard bind', '₹180'], ['Lamination A4', '₹30'], ['Lamination ID', '₹15'], ['Stapling', 'Free']], 163, 71, 58, 11, 14.5),
        ...slab('ONLINE', 229, 54, 58, 12, 16, { letterSpacing: 0.1 }),
        ...list([['Form filling', '₹50'], ['Typing, page', '₹25'], ['Ticket', '₹40'], ['Resume', '₹100'], ['Photo, 8', '₹50']], 229, 71, 58, 11, 14.5),
        rbox(163, 130, 124, 41, 5, 1.4),
        t('Student deal', 169, 134, 112, 22, { bold: true }),
        t('Show your college ID. 200 pages,\nspiral binding and a cover for ₹249.', 169, 145, 112, 16, { lineHeight: 1.35 }),
        hline(10, 179, 277, 1),
        mid('We delete your files after printing. Official fees for forms are extra and a receipt is given.', 10, 183, 277, 15),
        mid('Near Government College gate, Kozhikode  ·  8 am to 9 pm', 10, 192, 277, 15, { bold: true }),
      ]),
  },
  {
    id: 'pro-juice-icecream-menu',
    label: 'Juice and ice cream menu',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'A tall glass and a cone stand beside the prices',
    tags: ['juice', 'ice cream', 'shake', 'falooda', 'kulfi', 'lassi', 'summer'],
    build: () =>
      make('a4', 'Juice and ice cream', [
        fit('Thanda Thanda', 10, 8, 190, 72, CAS),
        mid('Juice  ·  Shakes  ·  Ice cream  ·  Falooda', 10, 41, 190, 19, { ...CAS }),
        art(band(190, 6, 'wave', 28), 10, 52, 190, 6, { name: 'Wave' }),
        art(glass(), 10, 66, 58, undefined, { name: 'Juice glass' }),
        t('Fresh juice', 76, 64, 124, 25, { ...CAS, bold: true }),
        ...list([['Mosambi', '₹50'], ['Orange', '₹60'], ['Pomegranate', '₹90'], ['Watermelon', '₹40'], ['Sugar cane', '₹25'], ['ABC (apple, beet, carrot)', '₹70']], 76, 77, 124, 10.8, 17),
        t('Shakes and lassi', 76, 145, 124, 25, { ...CAS, bold: true }),
        ...list([['Mango shake', '₹80'], ['Banana shake', '₹60'], ['Cold coffee', '₹70'], ['Sweet lassi', '₹50']], 76, 158, 124, 10.8, 17),
        hline(10, 206, 190, 0.7),
        t('Ice cream', 10, 210, 124, 25, { ...CAS, bold: true }),
        ...list([['Kulfi on a stick', '₹30'], ['Single scoop', '₹40'], ['Double scoop', '₹70'], ['Royal falooda', '₹110']], 10, 223, 134, 10.6, 17),
        art(cone(), 157, 210, 37, undefined, { name: 'Ice cream' }),
        mid('No ice, less sugar? Just ask. Juice is pressed after you order.', 10, 273, 150, 13.5, { align: 'left' }),
        t('98765 43210', 150, 279, 50, 15, { bold: true, align: 'right' }),
      ]),
  },
  {
    id: 'pro-cake-orders',
    label: 'Cake order menu',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Flavours and sizes with a tick-box order slip',
    tags: ['bakery', 'home baker', 'birthday cake', 'eggless', 'cake price'],
    build: () =>
      make('a5', 'Cake order menu', [
        ...bandFrame(148, 210, 6, 5, 'loop', false),
        art(cake(), 17, 15, 34, undefined, { name: 'Cake' }),
        fit('Baked by Tara', 54, 17, 78, 30, { ...SERIF, align: 'left' }),
        t('Home-made, eggless on request\nOrder one day before', 54, 31, 78, 13, { lineHeight: 1.3 }),
        ...table(16, 54, [44, 24, 24, 24], 9.4, 6, { header: ['FLAVOUR', '½ kg', '1 kg', '2 kg'], headerH: 9, size: 11.5 }),
        ...[['Vanilla', '350', '650', '1,200'], ['Chocolate truffle', '450', '850', '1,600'], ['Butterscotch', '400', '750', '1,400'], ['Pineapple', '400', '750', '1,400'], ['Red velvet', '550', '1,050', '2,000'], ['Rasmalai', '600', '1,150', '2,200']].flatMap((r, i) => r.map((c, k) => (k ? mid(`₹${c}`, 60 + (k - 1) * 24, 65 + i * 9.4, 24, 13, { bold: true }) : t(c, 18, 65.3 + i * 9.4, 42, 12.5)))),
        t('Photo cake +₹200  ·  Fondant figure +₹250  ·  Cup cakes ₹60 each', 16, 122.5, 116, 11, { align: 'center' }),
        makeLine({ x: 12, y: 129.5, w: 124, h: 3, stroke: BLACK, strokeW: 0.4, dash: true }),
        mid('My order', 16, 134, 116, 17, { ...SERIF, bold: true, italic: true }),
        ...[['Name', 16, 144, 70], ['Phone', 90, 144, 42], ['Needed on', 16, 153, 70], ['Time', 90, 153, 42], ['Write on cake', 16, 162, 116]].flatMap(([l, x, y, w]) => { const lw = (l as string).length * 2.3 + 4; return [t(l as string, x as number, y as number, lw + 3, 12, { bold: true }), hline((x as number) + lw, (y as number) + 5.2, (w as number) - lw, 0.4)]; }),
        ...['½ kg', '1 kg', '2 kg', 'Egg', 'Eggless', 'Candle'].flatMap((s, i) => [box(16 + i * 19.6, 172.5, 4.2, 4.2, 0.6), t(s, 21.4 + i * 19.6, 172.2, 15, 10.5)]),
        mid('Tara Fernandes, Mapusa  ·  98765 43210', 16, 183, 116, 14, { bold: true }),
      ]),
  },
  {
    id: 'pro-gym-plans',
    label: 'Gym membership plans',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Three plans side by side with the best one marked',
    tags: ['gym', 'fitness', 'zumba', 'membership', 'personal trainer', 'yoga studio'],
    build: () =>
      make('a4', 'Gym plans', [
        art(dumbbell(), 50, 10, 110, undefined, { name: 'Dumbbell' }),
        fit('NO EXCUSES.', 10, 54, 190, 104, COND),
        mid('Join before 15 January and the registration is free.', 10, 92, 190, 17),
        ...[
          { n: '1 MONTH', p: '₹1,200', s: '₹40 a day', f: ['Gym floor', 'Locker', 'Diet chart'] },
          { n: '12 MONTHS', p: '₹7,999', s: '₹22 a day', f: ['Gym floor', 'Locker', 'Diet chart', 'Zumba classes', '5 trainer sessions', 'Freeze 30 days'] },
          { n: '3 MONTHS', p: '₹2,999', s: '₹33 a day', f: ['Gym floor', 'Locker', 'Diet chart', 'Zumba classes'] },
        ].flatMap((c, i) => {
          const best = i === 1;
          const y = best ? 104 : 114;
          const h = best ? 118 : 98;
          const x = 10 + i * 64;
          return [
            rbox(x, y, 62, h, 4, best ? 2.2 : 0.9),
            ...(best ? slab('BEST VALUE', x, y + 2, 62, 12, 15, { letterSpacing: 0.15 }) : []),
            mid(c.n, x + 2, y + (best ? 18 : 6), 58, 17, { bold: true }),
            fit(c.p, x + 3, y + (best ? 26 : 14), 56, 44, COND),
            mid(c.s, x + 2, y + (best ? 43 : 31), 58, 14),
            hline(x + 8, y + (best ? 52 : 40), 46, 0.6),
            ...c.f.flatMap((s, k) => [icon('check', x + 5, y + (best ? 57 : 45) + k * 9.6, 5), t(s, x + 12, y + (best ? 56.4 : 44.4) + k * 9.6, 49, 14)]),
          ];
        }),
        ...[
          ['Morning', '5.30 to 11 am'],
          ['Ladies only', '11 am to 1 pm'],
          ['Evening', '4 to 10 pm'],
        ].flatMap(([a, b], i) => [mid(a, 10 + i * 64, 229, 62, 15), mid(b, 10 + i * 64, 236, 62, 17, { bold: true })]),
        hline(10, 248, 190, 1.4),
        fit('Iron House Gym  98765 43210', 10, 253, 190, 34, COND),
        mid('2nd floor, Tilak Nagar, Kanpur. Free trial on any weekday.', 10, 269, 190, 16),
      ]),
  },
  {
    id: 'pro-car-wash-service',
    label: 'Car and bike wash rates',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Wash prices by vehicle size, plus a service checklist',
    tags: ['garage', 'car wash', 'bike service', 'mechanic', 'workshop', 'detailing'],
    build: () =>
      make('a4', 'Car wash rates', [
        ...Array.from({ length: 5 }, (_, i) => icon('drop', 62 + i * 20, 10 + (i % 2) * 5, 6, 9)),
        art(car(), 50, 22, 110, undefined, { name: 'Car' }),
        fit('SPARKLE AUTO WASH', 10, 80, 190, 62, COND),
        ...[
          ['Bike', '₹80', '₹150', '₹600'],
          ['Hatchback', '₹350', '₹650', '₹2,200'],
          ['Sedan', '₹400', '₹750', '₹2,600'],
          ['SUV', '₹500', '₹950', '₹3,200'],
        ].flatMap((r, i) => r.map((c, k) => (k ? mid(c, 60 + (k - 1) * 46.6, 124.5 + i * 15, 46.6, 21, { ...COND, bold: true }) : t(c, 14, 125 + i * 15, 46, 18, { bold: true })))),
        ...table(10, 106, [50, 46.6, 46.7, 46.7], 15, 4, { header: ['', 'FOAM WASH', 'WASH + VACUUM', 'FULL DETAILING'], headerH: 16, size: 13, solid: true }),
        t('Every service includes', 10, 188, 190, 19, { bold: true }),
        ...['Tyre pressure check', 'Dashboard polish', 'Glass cleaning inside', 'Coolant and wiper water', 'Door rubber wipe', 'Battery terminal check'].flatMap((s, i) => [icon('check', 10 + (i % 2) * 96, 199.5 + Math.floor(i / 2) * 11, 6), t(s, 19 + (i % 2) * 96, 199 + Math.floor(i / 2) * 11, 86, 15.5)]),
        rbox(10, 235, 190, 27, 5, 1.6),
        fit('5 washes paid, 6th wash free', 14, 239, 182, 32),
        mid('We reuse 70% of our water.', 14, 253, 182, 13.5),
        mid('Bypass Road, Kota  ·  8 am to 7 pm  ·  98765 43210', 10, 269, 190, 17, { bold: true }),
      ]),
  },
  {
    id: 'pro-clinic-timings',
    label: 'Clinic timings and fees',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Doctor’s sign with OPD hours and charges',
    tags: ['doctor', 'clinic', 'opd', 'dental', 'hospital', 'dawakhana', 'fees'],
    build: () =>
      make('a4', 'Clinic timings', [
        box(8, 8, 194, 281, 1.4),
        icon('plus', 18, 18, 30),
        fit('Aarogya Clinic', 54, 16, 140, 44, { ...SERIF, align: 'left' }),
        t('Family health  ·  Children  ·  Diabetes care', 54, 35, 140, 15, SERIF),
        hline(8, 54, 194, 1),
        fit('Dr. Nandini Rao', 18, 59, 174, 36, { ...SERIF, align: 'left' }),
        t('MBBS, MD (General Medicine)  ·  Reg. No. ________', 18, 75, 174, 15, SERIF),
        ...table(18, 89, [62, 56, 56], 15, 4, { header: ['OPD HOURS', 'MORNING', 'EVENING'], headerH: 12, size: 13, solid: true }),
        ...[['Monday to Friday', '9.30 – 1.00', '5.30 – 9.00'], ['Saturday', '9.30 – 2.00', 'Closed'], ['Sunday', 'By appointment', 'Closed'], ['Vaccination', 'Tue, Thu 10 – 12', '–']].flatMap((r, i) => r.map((c, k) => (k ? mid(c, 80 + (k - 1) * 56, 105.4 + i * 15, 56, 16, { bold: true }) : t(c, 22, 105.4 + i * 15, 57, 16)))),
        t('Charges', 18, 169, 80, 20, { ...SERIF, bold: true }),
        ...list([['First visit', '₹400'], ['Follow-up within 7 days', 'Free'], ['Follow-up after 7 days', '₹250'], ['ECG', '₹300'], ['Blood sugar, random', '₹60'], ['Dressing', '₹100']], 18, 180, 174, 9.8, 16),
        hline(8, 243, 194, 1),
        t('Call for a token\n98765 43210', 18, 248, 84, 20, { bold: true, lineHeight: 1.25 }),
        vline(105, 247, 20, 0.6),
        t('Emergency? Do not wait here.\nCall 112 or 108.', 110, 248, 86, 16, { bold: true, lineHeight: 1.4 }),
        mid('Please bring old reports and the medicines you take now.', 18, 276, 174, 14, { ...SERIF, italic: true }),
      ]),
  },
];

const grid = (n: number, cols: number, fn: (c: number, r: number, i: number) => El[]) => Array.from({ length: n }, (_, i) => fn(i % cols, Math.floor(i / cols), i)).flat();
const cut = (x: number, y: number, len: number, vertical = false): El => (vertical ? vline(x, y, len, 0.4, { dash: true, locked: true }) : makeLine({ x, y: y - 1.5, w: len, h: 3, stroke: BLACK, strokeW: 0.4, dash: true, locked: true }));

const OFFERS: CanvasTemplate[] = [
  {
    id: 'pro-diwali-sale',
    label: 'Diwali sale poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Lamps, rangoli and three ready offers',
    tags: ['diwali offer', 'dhanteras', 'festival sale', 'discount', 'दिवाली सेल'],
    build: () =>
      make('a4', 'Diwali sale', [
        art(toran(194, 7), 8, 8, 194, undefined, { name: 'Toran' }),
        mid('शुभ दीपावली', 10, 46, 190, 28, { bold: true }),
        fit('DIWALI', 10, 56, 190, 104, SERIF),
        fit('DHAMAKA SALE', 10, 94, 190, 54, { ...COND, letterSpacing: 0.06 }),
        ...[14, 168].map((x) => art(diya(), x, 124, 28, undefined, { name: 'Diya' })),
        mid('20 to 31 October 2027', 44, 122, 122, 25, { bold: true }),
        mid('Dhanteras: open till midnight', 44, 134, 122, 17),
        ...[
          ['FLAT', '30%', 'on kurtas and sarees'],
          ['BUY 2', 'GET 1', 'on all kids’ wear'],
          ['GIFT', 'FREE', 'on bills above ₹2,999'],
        ].flatMap(([a, b, c], i) => [
          rbox(10 + i * 64, 152, 62, 52, 5, i === 0 ? 2 : 1),
          mid(a, 12 + i * 64, 157, 58, 18, { bold: true, letterSpacing: 0.12 }),
          fit(b, 13 + i * 64, 164, 56, 56, COND),
          mid(c, 12 + i * 64, 191, 58, 14),
        ]),
        ...slab('RANGOLI FASHION, MG ROAD, NASHIK', 10, 211, 190, 13, 20),
        mid('98765 43210  ·  10 am to 10 pm, all days', 10, 227, 190, 16),
        art(halfMandala(2), 62, 238, 86, 43, { name: 'Rangoli' }),
        t('Offers cannot be\nclubbed.', 10, 268, 50, 12, { lineHeight: 1.25 }),
        t('While stocks last.', 150, 272.6, 50, 12, { align: 'right' }),
      ]),
  },
  {
    id: 'pro-clearance-sale',
    label: 'Clearance sale poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Warning-tape stripes and a falling-price ladder',
    tags: ['stock clearance', 'end of season', 'clearance', 'sale', 'discount'],
    build: () => {
      const tape = S('0 0 194 12', `${Array.from({ length: 16 }, (_, i) => P(`M${n2(i * 12 + 0.3)} 12L${n2(i * 12 + 8)} 0H${n2(i * 12 + 13.7)}L${i * 12 + 6} 12Z`, BF)).join('')}${P('M0 0.4H194V11.6H0Z', 'fill="none" stroke="#000" stroke-width="0.8"')}`);
      return make('a4', 'Clearance sale', [
        art(tape, 8, 10, 194, 12, { name: 'Tape' }),
        art(tape, 8, 275, 194, 12, { name: 'Tape' }),
        fit('CLEARANCE', 10, 26, 190, 130, COND),
        fit('EVERYTHING MUST GO', 10, 73, 190, 60, COND),
        hline(10, 98, 190, 2),
        ...[
          ['Winter jackets', '₹1,999', '₹899'],
          ['School shoes', '₹1,299', '₹649'],
          ['Woollen caps', '₹299', '₹99'],
          ['Bedsheet sets', '₹1,499', '₹699'],
        ].flatMap(([a, b, c], i) => {
          const y = 103 + i * 27;
          return [t(a, 10, y + 5, 84, 26, { bold: true }), t(b, 92, y + 6, 40, 22, { align: 'right' }), makeLine({ x: 131 - b.length * 4.2, y: y + 9, w: b.length * 4.2 + 2, h: 3, stroke: BLACK, strokeW: 0.9, rot: -8 }), fit(c, 138, y - 0.5, 62, 64, { ...COND, align: 'right' }), hline(10, y + 23.5, 190, 0.5)];
        }),
        rbox(10, 214, 190, 32, 5, 2),
        fit('Last day: Sunday 28 February', 15, 218, 180, 38),
        mid('New stock comes on 1 March. Racks must be empty.', 15, 235, 180, 15),
        fit('Chawla Garments, Rajpura  ·  98765 43210', 10, 252, 190, 24),
        mid('Exchange of size within 7 days. Faulty pieces: full refund.', 10, 264, 190, 13.5),
      ]);
    },
  },
  {
    id: 'pro-buy-one-get-one',
    label: 'Buy 1 get 1 sign',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Giant 1 + 1 that reads from across the road',
    tags: ['bogo', 'ek par ek free', '1+1', 'offer', 'free'],
    build: () =>
      make('a4-land', 'Buy one get one', [
        box(8, 8, 281, 194, 2.4),
        mid('एक के साथ एक फ्री', 14, 14, 269, 42, { bold: true }),
        fit('1', 22, 18, 74, 330, { ...COND }),
        fit('+', 104, 38, 50, 200, { ...COND }),
        rbox(162, 46, 112, 92, 46, 2.2, { dash: true }),
        fit('1', 166, 36, 50, 270, { ...COND }),
        fit('FREE', 206, 72, 64, 60, { ...COND }),
        hline(8, 148, 281, 1.4),
        fit('ON ALL SHIRTS, T-SHIRTS AND TOPS', 16, 153, 265, 40, COND),
        mid('The lower-priced piece is free. Till 31 January 2027 or while stocks last.', 16, 173, 265, 17),
        mid('Trendz Mart  ·  Civil Lines, Raipur  ·  98765 43210', 16, 185, 265, 19, { bold: true }),
      ]),
  },
  {
    id: 'pro-grand-opening',
    label: 'Grand opening poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Ribbon cutting with opening-day gifts',
    tags: ['inauguration', 'new shop', 'udghatan', 'opening ceremony', 'shubharambh', 'शुभारंभ'],
    build: () =>
      make('a4', 'Grand opening', [
        art(bunting(190, 11), 10, 9, 190, undefined, { name: 'Bunting' }),
        mid('शुभारंभ', 10, 42, 190, 32, { bold: true }),
        fit('GRAND', 10, 53, 190, 96, SERIF),
        fit('OPENING', 10, 87, 190, 86, SERIF),
        // The ribbon, and the scissors about to cut it.
        fill(10, 128, 86, 15),
        fill(128, 128, 72, 15),
        hline(10, 131, 86, 0.5, { stroke: WHITE }),
        hline(10, 140, 86, 0.5, { stroke: WHITE }),
        hline(128, 131, 72, 0.5, { stroke: WHITE }),
        hline(128, 140, 72, 0.5, { stroke: WHITE }),
        art(scissorsArt(), 86, 120.5, 50, undefined, { name: 'Scissors' }),
        fit('Sharma Electronics and Home', 10, 154.5, 190, 36),
        mid('TVs, fridges, fans, mixers and repair', 10, 168, 190, 18),
        hline(10, 180, 190, 0.8),
        fit('Friday 9 April 2027, 11 am', 10, 184, 190, 34, SERIF),
        mid('Shop 3, Shivaji Complex, Sangli', 10, 199, 190, 18),
        ...[
          ['First 50', 'customers get a\nfree LED bulb'],
          ['10% off', 'everything on\nday one'],
          ['Free check', 'of your old fan\nor mixer'],
        ].flatMap(([a, b], i) => [rbox(10 + i * 64, 213, 62, 40, 5, 1), fit(a, 13 + i * 64, 217, 56, 27), mid(b, 13 + i * 64, 231, 56, 15, { lineHeight: 1.25 })]),
        mid('Tea and sweets for everyone. Please come with your family.', 10, 259, 190, 16, { ...SERIF, italic: true }),
        mid('Ramesh and Anil Sharma  ·  98765 43210', 10, 271, 190, 17, { bold: true }),
      ]),
  },
  {
    id: 'pro-new-arrivals',
    label: 'New arrivals poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Boutique window sign with a dress on a hanger',
    tags: ['boutique', 'fashion', 'collection', 'kurti', 'suit', 'new stock'],
    build: () =>
      make('a4', 'New arrivals', [
        fill(10, 10, 12, 277),
        t('SUMMER 2027', -84, 142, 200, 20, { rot: -90, bold: true, color: WHITE, align: 'center', letterSpacing: 0.5, h: 9 }),
        fit('New', 30, 8, 90, 110, { ...SERIF, align: 'left' }),
        fit('arrivals', 30, 47, 122, 84, { ...SERIF, align: 'left', italic: true, bold: false }),
        hline(30, 85, 76, 1),
        t('Hand-block cottons, mulmul\nkurtas and linen sarees.\nOnly six of each design.', 30, 92, 90, 18, { lineHeight: 1.35 }),
        art(hanger(), 108, 76, 92, undefined, { name: 'Hanger' }),
        art(dress(), 104, 104, 100, undefined, { name: 'Dress' }),
        ...[
          ['Kurtas', 'from ₹799'],
          ['Suit sets', 'from ₹1,899'],
          ['Sarees', 'from ₹1,499'],
          ['Dupattas', 'from ₹349'],
        ].flatMap(([a, b], i) => [hline(30, 128 + i * 29, 70, 0.5), t(a, 30, 133 + i * 29, 70, 23, { ...SERIF, bold: true }), t(b, 30, 143.5 + i * 29, 70, 18)]),
        hline(30, 248, 170, 1),
        t('Mitti Boutique', 30, 252, 110, 26, { ...SERIF, bold: true }),
        t('14 Hazratganj, Lucknow\n11 am to 8 pm, closed on Tuesday', 30, 264, 112, 15, { lineHeight: 1.3 }),
        t('Alterations free\n98765 43210', 142, 262, 58, 16, { bold: true, align: 'right', lineHeight: 1.35 }),
      ]),
  },
  {
    id: 'pro-happy-hours',
    label: 'Happy hours sign',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Big clock face with the offer hours and one price',
    tags: ['happy hours', 'evening offer', 'cafe', 'restaurant', 'time offer'],
    build: () =>
      make('a5', 'Happy hours', [
        rbox(7, 7, 134, 196, 10, 1.6),
        fit('Happy Hours', 14, 14, 120, 50, CAS),
        art(clockArt(4, 0), 39, 40, 70, undefined, { name: 'Clock' }),
        fit('4 pm to 7 pm', 14, 115, 120, 42),
        mid('Monday to Thursday', 14, 131, 120, 17),
        ...slab('ANY SNACK + TEA OR COFFEE', 7, 143, 134, 12, 18),
        fit('₹99', 16, 156, 70, 88, COND),
        t('instead of ₹150\nSamosa, puff, pakoda,\nsandwich or maggi', 88, 162, 48, 13, { lineHeight: 1.35 }),
        mid('Dine-in only  ·  98765 43210', 14, 191, 120, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-big-price-card',
    label: 'Big price card',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a6',
    blurb: 'Shelf or basket card with MRP, price and saving',
    tags: ['shelf talker', 'price card', 'offer tag', 'basket', 'supermarket'],
    build: () =>
      make('a6', 'Big price card', [
        ...slab('TODAY ONLY', 4, 4, 97, 16, 30, { ...COND, letterSpacing: 0.1 }),
        box(4, 4, 97, 140, 1.4),
        fit('Alphonso mango', 8, 25, 89, 32),
        mid('Ratnagiri, one box of 12', 8, 38, 89, 14),
        fit('₹799', 7, 43, 91, 134, COND),
        hline(10, 98, 85, 0.6),
        t('MRP ₹1,050', 10, 102, 44, 18),
        t('YOU SAVE\n₹251', 54, 101, 42, 18, { bold: true, align: 'right', lineHeight: 1.1 }),
        makeCode({ kind: 'barcode', value: 'MANGO-12', x: 14, y: 121, w: 77, h: 18 }),
      ]),
  },
  {
    id: 'pro-combo-deal',
    label: 'Combo deal poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Three things added up to one price',
    tags: ['combo', 'bundle', 'offer', 'school kit', 'hamper', 'set'],
    build: () =>
      make('a4', 'Combo deal', [
        fit('Back to school', 10, 9, 190, 66, CAS),
        fit('3-in-1 COMBO', 10, 39, 190, 80, COND),
        ...[
          [carryBag(), 'School bag', '₹899'],
          [shirt(), 'Uniform set', '₹750'],
          [gift(), 'Stationery kit', '₹350'],
        ].flatMap(([a, b, c], i) => [
          rbox(10 + i * 67, 82, 56, 72, 5, 1),
          art(a, 19 + i * 67, 87, 38, undefined, { name: b }),
          fit(b, 12 + i * 67, 131, 52, 18),
          mid(c, 12 + i * 67, 140, 52, 18),
          ...(i < 2 ? [icon('plus', 67.5 + i * 67, 112, 8)] : []),
        ]),
        t('Together  ₹1,999', 10, 164, 76, 19),
        makeLine({ x: 38, y: 166.5, w: 24, h: 3, stroke: BLACK, strokeW: 1, rot: -6 }),
        t('You pay only', 10, 178, 76, 27, { bold: true }),
        fit('₹1,499', 84, 154, 116, 132, { ...COND, align: 'right' }),
        ...slab('SAVE ₹500 ON EVERY SET', 10, 208, 190, 16, 28, COND),
        ...['All school uniforms in stock, sizes 22 to 40', 'Name printed on the bag free', 'Zip and stitching guarantee for one year'].flatMap((s, i) => [icon('check', 12, 232 + i * 11, 7), t(s, 23, 231.8 + i * 11, 176, 17)]),
        hline(10, 266, 190, 0.8),
        mid('Gyan Book and Uniform Depot, Bareilly  ·  98765 43210', 10, 270, 190, 16, { bold: true }),
      ]),
  },
  {
    id: 'pro-spend-and-save',
    label: 'Shop more, save more',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Staircase of discounts that grow with the bill',
    tags: ['slab discount', 'spend and save', 'bill offer', 'festival', 'mall'],
    build: () =>
      make('a4', 'Spend and save', [
        fit('Shop more.', 10, 9, 190, 74, { align: 'left' }),
        fit('Save more.', 10, 39, 190, 74, { align: 'left', bold: false }),
        ...[
          ['₹999', '₹100'],
          ['₹1,999', '₹300'],
          ['₹3,999', '₹800'],
          ['₹5,999', '₹1,500'],
        ].flatMap(([bill, off], i) => {
          const x = 10 + i * 47.5;
          const top = 176 - i * 30;
          return [
            box(x, top, 47.5, 228 - top, 1.4),
            mid('bill of', x + 2, top + 4, 43.5, 13),
            fit(bill, x + 3, top + 9.5, 41.5, 24),
            hline(x + 8, top + 21, 31.5, 0.5),
            fit(off, x + 2.5, top + 24, 42.5, 46, COND),
            mid('OFF', x + 2, top + 40.5, 43.5, 17, { bold: true, letterSpacing: 0.2 }),
            ...(i ? [art(hatch(41.5, i * 30 - 6), x + 3, 231 - i * 30, 41.5, i * 30 - 6, { name: 'Steps' })] : []),
          ];
        }),
        art(carryBag(), 16, 116, 36, undefined, { name: 'Shopping bag' }),
        fit('Every day till 14 February 2027', 10, 236, 190, 30),
        mid('Discount is given on the final bill, once for each bill.', 10, 251, 190, 15),
        hline(10, 262, 190, 1),
        mid('City Bazaar, Ring Road, Surat  ·  98765 43210', 10, 267, 190, 18, { bold: true }),
      ]),
  },
  {
    id: 'pro-upi-tent-card',
    label: 'UPI table tent',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Fold on the line: a pay sign for both sides of the counter',
    tags: ['upi', 'qr code', 'scan and pay', 'payment', 'counter stand', 'table tent'],
    build: () => {
      // The top half is turned round, so both faces read upright once the sheet is folded.
      const face = (flip: boolean): El[] => {
        const r = (el: El): El => (flip ? { ...el, rot: 180, x: 210 - el.x - el.w, y: 297 - el.y - el.h } : el);
        return [
          rbox(12, 158, 186, 118, 8, 1.8),
          fit('Scan and pay', 20, 164, 96, 42, { align: 'left' }),
          t('Any UPI app', 20, 182, 96, 21),
          hline(20, 195, 88, 0.8),
          t('Your Shop Name', 20, 200, 96, 20, { bold: true }),
          t('UPI ID', 20, 212, 96, 13),
          fit('yourshop@example', 20, 218, 94, 21, { align: 'left' }),
          t('1  Scan the code\n2  Check the name\n3  Enter the amount and your PIN', 20, 232, 96, 14, { lineHeight: 1.4 }),
          box(120, 168, 70, 70, 1.2),
          qr(UPI, 123, 171, 64),
          mid('Show the success screen\nat the counter', 118, 243, 74, 14, { bold: true, lineHeight: 1.3 }),
          ...slab('THANK YOU', 120, 260, 70, 10, 14, { letterSpacing: 0.3 }),
        ].map(r);
      };
      return make('a4', 'UPI table tent', [...face(true), ...face(false), cut(0, 148.5, 210), t('fold here', 92, 142.5, 26, 10.5, { align: 'center' }), cut(0, 12, 210), cut(0, 285, 210), t('fold in and glue', 12, 288, 60, 10.5)]);
    },
  },
  {
    id: 'pro-upi-square-sticker',
    label: 'UPI pay square',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'square',
    blurb: 'Square QR sign in Hindi and English for the till',
    tags: ['upi', 'qr', 'digital payment', 'paise', 'bhugtan', 'यूपीआई'],
    build: () =>
      make('square', 'UPI pay square', [
        rbox(5, 5, 130, 130, 9, 2.4),
        mid('यहाँ स्कैन करें, भुगतान करें', 10, 11, 120, 20, { bold: true }),
        // Corner marks, like a camera frame.
        ...[[33, 24, 0], [97, 24, 1], [33, 88, 2], [97, 88, 3]].flatMap(([x, y, k]) => [hline(x, k > 1 ? y + 10 : y, 10, 1.8), vline(k % 2 ? x + 10 : x, y, 10, 1.8)]),
        qr(UPI, 38, 29, 64),
        fit('Your Shop Name', 12, 102, 116, 26),
        mid('yourshop@example', 12, 113, 116, 16),
        mid('Please check the name before you pay.', 12, 123.5, 116, 11.5),
      ]),
  },
  {
    id: 'pro-exchange-policy',
    label: 'Exchange and refund policy',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Fair, clear rules to put up near the billing counter',
    tags: ['return policy', 'no exchange', 'refund', 'badli', 'warranty', 'बदली'],
    build: () =>
      make('a4', 'Exchange policy', [
        box(10, 10, 190, 277, 1.6),
        fit('Exchange and refund', 18, 17, 174, 50, { align: 'left' }),
        t('How it works in this shop  ·  बदली और रिफंड के नियम', 18, 38, 174, 17),
        hline(10, 51, 190, 1.6),
        ...[
          ['7', 'days to exchange', 'Bring the item unused, with tags and the bill. We change the size, colour or give a credit note of the same value.'],
          ['0', 'questions on a faulty item', 'Damaged or not as shown? We repair, replace or refund, as you choose. Please tell us soon.'],
          ['5', 'days for refunds', 'Money goes back the way you paid: UPI, card or cash. We give you a written receipt.'],
        ].flatMap(([n, h, b], i) => {
          const y = 57 + i * 45;
          return [fit(n, 16, y - 3, 34, 104, COND), t(h, 54, y + 3, 138, 23, { bold: true }), t(b, 54, y + 14, 138, 15.5, { lineHeight: 1.35 }), hline(18, y + 41.5, 174, 0.5)];
        }),
        t('We cannot exchange, unless faulty', 18, 195, 174, 18, { bold: true }),
        ...['Innerwear and socks', 'Cut or stitched fabric', 'Cosmetics once opened', 'Altered garments'].flatMap((s, i) => [icon('cross', 18 + (i % 2) * 90, 207 + Math.floor(i / 2) * 11, 6), t(s, 27 + (i % 2) * 90, 206.5 + Math.floor(i / 2) * 11, 78, 16)]),
        hline(10, 232, 190, 1.6),
        mid('This policy does not take away your rights under consumer law.\nNational Consumer Helpline: 1915', 18, 237, 174, 15.5, { lineHeight: 1.4, bold: true }),
        mid('Manager: ____________________     Phone: 98765 43210', 18, 258, 174, 15),
        mid('Please keep your bill.', 18, 271, 174, 18, { ...SERIF, italic: true }),
      ]),
  },
  {
    id: 'pro-staff-wanted',
    label: 'Staff wanted poster',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Job details with tear-off slips at the foot',
    tags: ['hiring', 'job', 'helper', 'salesman', 'vacancy', 'naukri', 'staff chahiye', 'स्टाफ चाहिए'],
    build: () =>
      make('a4', 'Staff wanted', [
        fill(10, 10, 190, 25),
        mid('स्टाफ चाहिए', 12, 13.6, 186, 44, { bold: true, color: WHITE }),
        fit('WE ARE HIRING', 10, 37, 190, 84, COND),
        ...[
          ['Sales staff', '3 posts', '₹14,000 to ₹18,000', 'Class 10 pass, good with customers'],
          ['Billing operator', '1 post', '₹16,000', 'Computer basics, Tally is a plus'],
          ['Delivery rider', '2 posts', '₹13,000 + petrol', 'Own two-wheeler and licence'],
        ].flatMap(([a, b, c, d], i) => {
          const y = 75 + i * 30;
          return [rbox(10, y, 190, 27, 4, 1), t(a, 16, y + 4, 92, 23, { bold: true }), t(d, 16, y + 15, 106, 14.5), t(b, 124, y + 4, 70, 15, { align: 'right' }), fit(c, 112, y + 12, 82, 22, { align: 'right' })];
        }),
        t('You get', 10, 169, 60, 18, { bold: true }),
        ...['Weekly off', 'Salary on the 1st', 'PF and ESI as per rules', 'Festival bonus', 'Staff discount', 'Tea and snacks'].flatMap((s, i) => [icon('check', 10 + (i % 3) * 64, 180 + Math.floor(i / 3) * 10.5, 6), t(s, 18 + (i % 3) * 64, 179.5 + Math.floor(i / 3) * 10.5, 54, 14)]),
        hline(10, 203, 190, 1.2),
        fit('Walk in, Monday to Friday, 11 am to 4 pm', 10, 207, 190, 26),
        mid('Bring ID proof, two photos and your last salary slip if you have one.\nWe never ask for money to give a job. Age 18 and above.', 10, 220, 190, 14.5, { lineHeight: 1.35 }),
        mid('Apna Mart, Station Road, Gorakhpur', 10, 236, 190, 16, { bold: true }),
        ...tearStrip(210, 246, 51, 10, 'Job at Apna Mart\n98765 43210', 11),
      ]),
  },
  {
    id: 'pro-lucky-draw-slips',
    label: 'Lucky draw slips',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six numbered free-entry slips with a part for the box',
    tags: ['lucky draw', 'raffle', 'coupon', 'inaam', 'free entry', 'token', 'इनाम'],
    build: () =>
      make('a4', 'Lucky draw slips', grid(6, 1, (_, r, i) => {
        const y = 9 + r * 46.5;
        const no = `${2701 + i}`;
        return [
          box(8, y, 194, 43, 1),
          cut(68, y, 43, true),
          t('KEEP THIS IN THE BOX', 11, y + 3, 55, 9.5, { bold: true }),
          t(`No. ${no}`, 11, y + 8.5, 55, 17, { bold: true }),
          ...['Name', 'Phone', 'Flat'].flatMap((s, k) => [t(s, 11, y + 18.5 + k * 7.8, 14, 11), hline(25, y + 23 + k * 7.8, 39, 0.4)]),
          icon('star', 72, y + 5, 12),
          icon('star', 186, y + 5, 12),
          fit('LUCKY DRAW', 86, y + 2, 98, 40, COND),
          mid('Free entry, nothing to buy. Three small prizes.', 72, y + 18.5, 126, 12, { bold: true }),
          hline(74, y + 25, 122, 0.5),
          t('Draw on 5 November 2027, 8 pm\nat the Diwali dinner, Jyoti Enclave, Ambala.', 74, y + 27.5, 84, 11, { lineHeight: 1.35 }),
          box(162, y + 28, 35, 11.5, 0.8),
          mid(no, 162, y + 29, 35, 24, { ...COND, bold: true }),
          ...(r < 5 ? [cut(0, y + 44.75, 210)] : []),
        ];
      })),
  },
  {
    id: 'pro-discount-coupons',
    label: 'Discount coupon sheet',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Eight dashed coupons, each with a different offer',
    tags: ['coupon', 'voucher', 'discount', 'offer coupon', 'next visit'],
    build: () => {
      const off = [['₹50', 'OFF', 'on a bill of ₹499'], ['10%', 'OFF', 'on your next visit'], ['FREE', 'TEA', 'with any breakfast'], ['₹100', 'OFF', 'on a bill of ₹999'], ['BUY 2', 'GET 1', 'on all bakery items'], ['20%', 'OFF', 'on your birthday'], ['FREE', 'DELIVERY', 'within 3 km'], ['₹250', 'OFF', 'on a bill of ₹1,999']];
      return make('a4', 'Discount coupons', [
        ...grid(8, 2, (c, r, i) => {
          const x = 8 + c * 99;
          const y = 8 + r * 71;
          const [a, b, d] = off[i];
          const inv = (c + r) % 2 === 0;
          return [
            rbox(x, y, 95, 67, 3, 0.9, { dash: true }),
            ...(inv ? [fill(x + 3, y + 3, 89, 10)] : [art(band(89, 10, i % 4 === 1 ? 'diamond' : 'star8', 9), x + 3, y + 3, 89, 10, { name: 'Border' })]),
            ...(inv ? [mid('SPECIAL COUPON', x + 3, y + 5.2, 89, 13, { bold: true, color: WHITE, letterSpacing: 0.25 })] : []),
            fit(a, x + 4, y + 15, 50, 60, { ...COND }),
            fit(b, x + 55, y + 20, 36, 32, { ...COND, align: 'left' }),
            mid(d, x + 4, y + 39, 87, 15, { bold: true }),
            hline(x + 4, y + 48, 87, 0.5),
            t('Valid till 31 March 2027\nOne coupon on one bill', x + 5, y + 50, 52, 10, { lineHeight: 1.4 }),
            t('Meera Stores\n98765 43210', x + 52, y + 50, 38, 10.5, { align: 'right', bold: true, lineHeight: 1.35 }),
          ];
        }),
      ]);
    },
  },
  {
    id: 'pro-gift-voucher',
    label: 'Gift voucher',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Three elegant vouchers on a sheet, with blanks to fill',
    tags: ['gift card', 'voucher', 'gift certificate', 'uphaar', 'salon', 'spa'],
    build: () =>
      make('a4', 'Gift vouchers', grid(3, 1, (_, r, i) => {
        const y = 10 + r * 94;
        const [amt, no] = [['₹500', 'GV-0101'], ['₹1,000', 'GV-0102'], ['₹2,000', 'GV-0103']][i];
        return [
          box(10, y, 190, 86, 1.2),
          box(12, y + 2, 186, 82, 0.4),
          art(band(78, 9, i === 1 ? 'petal' : i === 2 ? 'star8' : 'paisley', 9), 24 - 39, y + 43 - 4.5, 78, 9, { rot: -90, name: 'Border' }),
          fit('Gift Voucher', 36, y + 7, 98, 44, { ...SERIF, italic: true, align: 'left' }),
          t('Nakshatra Jewellers and Gifts', 36, y + 25, 100, 13, { ...SERIF, bold: true }),
          fit(amt, 138, y + 8, 54, 50, { ...SERIF }),
          mid(`No. ${no}`, 138, y + 30, 54, 11),
          ...[['To', 36, 92], ['From', 36, 92], ['Date', 138, 54], ['Valid till', 138, 54]].flatMap(([l, x, w], k) => {
            const ly = y + 38 + (k % 2) * 12;
            const lw = (l as string).length * 2.2 + 4;
            return [t(l as string, x as number, ly, lw + 3, 13, { ...SERIF, italic: true }), hline((x as number) + lw, ly + 5.6, (w as number) - lw, 0.4)];
          }),
          hline(140, y + 74.5, 50, 0.4),
          t('Use it once, for anything in the shop. Not exchangeable for cash. Lost vouchers cannot be replaced.', 36, y + 67.5, 92, 10, { lineHeight: 1.3 }),
          mid('Authorised signature', 138, y + 76, 54, 10),
          ...(r < 2 ? [cut(0, y + 90, 210)] : []),
        ];
      })),
  },
  {
    id: 'pro-loyalty-card',
    label: 'Loyalty stamp card',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'card',
    blurb: 'Ten circles to stamp, the tenth one free',
    tags: ['stamp card', 'loyalty', 'chai card', 'cafe', 'free', 'repeat customer'],
    build: () =>
      make('card', 'Loyalty card', [
        rbox(3, 3, 84, 49, 3, 0.8),
        art(cup(), 6, 5, 12, undefined, { name: 'Cup' }),
        fit('Chai Chaska', 20, 4.5, 64, 19, CAS),
        mid('Get 9 stamps, the 10th chai is on us', 20, 12.4, 64, 8.5, { bold: true }),
        ...grid(10, 5, (c, r, i) => {
          const x = 7.5 + c * 15.4;
          const y = 18.5 + r * 14.2;
          return i === 9
            ? [makeShape({ kind: 'burst', x: x - 0.8, y: y - 0.8, w: 14.8, h: 14.8, fill: BLACK }), mid('FREE', x - 0.8, y + 4.7, 14.8, 9, { bold: true, color: WHITE })]
            : [makeShape({ kind: 'ellipse', x, y, w: 13, h: 13, fill: '', stroke: BLACK, strokeW: 0.6 }), mid(`${i + 1}`, x, y + 3.9, 13, 11)];
        }),
        mid('Ashram Road  ·  98765 43210', 6, 47.3, 78, 7.5),
      ]),
  },
  {
    id: 'pro-price-tag-sheet',
    label: 'Price tag sheet',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twenty-one pointed price tickets to cut out',
    tags: ['price tag', 'price label', 'mrp', 'ticket', 'shop tag', 'sticker'],
    build: () => {
      const items = [['Steel bottle', '349', '499'], ['Lunch box', '279', '399'], ['Wall clock', '549', '799'], ['Photo frame', '199', '299'], ['Tea set', '899', '1,299'], ['Night lamp', '449', '650'], ['Key holder', '149', '220'], ['Door mat', '129', '180'], ['Flower vase', '399', '599'], ['Casserole', '749', '999'], ['Cushion', '249', '349'], ['Umbrella', '299', '450'], ['Torch', '179', '250'], ['Idol, brass', '999', '1,499'], ['Mug, pair', '229', '320'], ['Wallet', '499', '799'], ['Toy car', '159', '249'], ['Diary', '120', '150'], ['Belt', '399', '599'], ['Hand fan', '89', '120'], ['Jug', '259', '380']];
      return make('a4', 'Price tags', grid(21, 3, (c, r, i) => {
        const x = 8 + c * 65.3;
        const y = 8.5 + r * 40.2;
        const [n, p, m] = items[i];
        return [art(ticket(63, 37), x, y, 63, 37, { name: 'Tag' }), fit(n, x + 15, y + 3, 45, 16), fit(`₹${p}`, x + 15, y + 9.5, 45, 44, COND), mid(`MRP ₹${m}`, x + 15, y + 28, 45, 12)];
      }));
    },
  },
  {
    id: 'pro-clothing-hang-tags',
    label: 'Clothing hang tags',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twelve boutique tags with size, fabric and care',
    tags: ['hang tag', 'garment tag', 'boutique', 'size label', 'handmade', 'clothes'],
    build: () => {
      const sizes = ['S', 'M', 'L', 'XL'];
      return make('a4', 'Hang tags', grid(12, 4, (c, r, i) => {
        const x = 9 + c * 48.4;
        const y = 8 + r * 95;
        const arts = [lotus(), marigoldArt(), lotus()];
        const w = [22, 13, 22][r];
        return [
          art(swingTag(46, 91), x, y, 46, 91, { name: 'Tag' }),
          art(arts[r], x + 23 - w / 2, y + 12.5, w, undefined, { name: 'Motif' }),
          fit('Dhaaga', x + 3, y + 30, 40, 26, { ...SERIF, italic: true }),
          mid('handmade in Jaipur', x + 2, y + 40, 42, 9, SERIF),
          hline(x + 6, y + 46, 34, 0.5),
          mid(['Block-print kurta', 'Linen shirt', 'Mulmul dupatta'][r], x + 2, y + 48, 42, 11, { bold: true }),
          ...(r === 2 ? [mid('2.5 metres', x + 2, y + 55.5, 42, 12)] : sizes.flatMap((s, k) => [...(k === i % 4 ? [fill(x + 5.5 + k * 9, y + 54.5, 8, 7)] : [box(x + 5.5 + k * 9, y + 54.5, 8, 7, 0.4)]), mid(s, x + 5.5 + k * 9, y + 55.9, 8, 10, { bold: true, color: k === i % 4 ? WHITE : BLACK })])),
          fit(['₹1,250', '₹1,490', '₹650'][r], x + 3, y + 63.5, 40, 28, COND),
          mid(`${['Pure cotton', 'Pure linen', 'Soft cotton'][r]}. Cold wash,\ndry in shade, warm iron.`, x + 2, y + 77, 42, 9, { lineHeight: 1.3 }),
        ];
      }));
    },
  },
  {
    id: 'pro-shelf-strips',
    label: 'Shelf price strips',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Long strips for the edge of a shelf, with barcodes',
    tags: ['shelf label', 'supermarket', 'price strip', 'rack', 'barcode', 'grocery'],
    build: () => {
      const it = [['Basmati rice', '1 kg', '₹129', '₹129 per kg', 'RICE-001'], ['Sunflower oil', '1 L pouch', '₹148', '₹14.80 per 100 ml', 'OIL-014'], ['Toor dal', '1 kg', '₹165', '₹165 per kg', 'DAL-003'], ['Sugar', '5 kg', '₹219', '₹43.80 per kg', 'SUG-005'], ['Tea', '500 g', '₹245', '₹49 per 100 g', 'TEA-021'], ['Wheat flour', '10 kg', '₹429', '₹42.90 per kg', 'ATTA-10'], ['Biscuits', '6 × 100 g', '₹51', '₹8.50 per 100 g', 'BIS-066'], ['Dish gel', '750 ml', '₹139', '₹18.53 per 100 ml', 'GEL-075'], ['Salt', '1 kg', '₹25', '₹25 per kg', 'SALT-01'], ['Ketchup', '1 kg', '₹119', '₹11.90 per 100 g', 'KET-100']];
      return make('a4-land', 'Shelf strips', grid(10, 2, (c, r, i) => {
        const x = 8 + c * 142;
        const y = 8 + r * 39;
        const [n, q, p, u, code] = it[i];
        return [
          box(x, y, 139, 37, 0.8),
          fit(n, x + 4, y + 3.5, 62, 22, { align: 'left' }),
          t(q, x + 4, y + 13.5, 62, 14),
          makeCode({ kind: 'barcode', value: code, x: x + 4, y: y + 22, w: 54, h: 11.5, showText: false }),
          vline(x + 68, y, 37, 0.5),
          fit(p, x + 70, y + 1, 67, 70, COND),
          mid(u, x + 70, y + 29.5, 68, 12),
        ];
      }));
    },
  },
  {
    id: 'pro-fixed-price-sign',
    label: 'Fixed price sign (Hindi)',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Ek daam: polite sign that ends the bargaining',
    tags: ['ek daam', 'fixed rate', 'no bargaining', 'mol bhav', 'एक दाम', 'hindi'],
    build: () =>
      make('a4-land', 'Fixed price sign', [
        ...bandFrame(297, 210, 8, 11, 'tri'),
        mid('एक दाम', 28, 24, 241, 150, { bold: true, lineHeight: 1 }),
        hline(58, 88, 181, 1.6),
        mid('सही दाम, सही माल', 28, 94, 241, 52, { bold: true }),
        mid('कृपया मोल-भाव न करें', 28, 119, 241, 36),
        fit('FIXED PRICE', 48, 140, 201, 58, { ...COND, letterSpacing: 0.08 }),
        mid('One honest price for everyone. Thank you for understanding.', 28, 168, 241, 18),
      ]),
  },
  {
    id: 'pro-no-credit-sign',
    label: 'No credit sign (Hindi)',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Friendly “aaj nagad, kal udhaar” counter sign',
    tags: ['udhaar band', 'no credit', 'cash only', 'kirana', 'उधार बंद है', 'hindi'],
    build: () =>
      make('a4', 'No credit sign', [
        rbox(9, 9, 192, 279, 12, 2.2),
        rbox(13, 13, 184, 271, 9, 0.5),
        art(namaste(), 78, 20, 54, undefined, { name: 'Namaste' }),
        mid('आज नगद', 18, 92, 174, 92, { bold: true, lineHeight: 1 }),
        mid('कल उधार', 18, 128, 174, 92, { bold: true, lineHeight: 1 }),
        art(band(150, 6, 'wave', 22), 30, 170, 150, 6, { name: 'Wave' }),
        mid('उधार देकर हम दोस्त और ग्राहक\nदोनों खोना नहीं चाहते।', 18, 182, 174, 27, { lineHeight: 1.35 }),
        ...slab('CASH  ·  UPI  ·  CARD', 24, 216, 162, 18, 30, { letterSpacing: 0.06 }),
        fit('No credit, please. We value your friendship.', 22, 241, 166, 24),
        mid('धन्यवाद', 18, 257, 174, 34, { bold: true }),
      ]),
  },
  {
    id: 'pro-cctv-sign',
    label: 'CCTV notice sign',
    category: CAT,
    audience: ['shop', 'everyday', 'government'],
    premium: true,
    presetId: 'a5',
    blurb: 'Camera sign in two languages for the door',
    tags: ['cctv', 'camera', 'surveillance', 'security', 'nigrani', 'सीसीटीवी'],
    build: () =>
      make('a5', 'CCTV sign', [
        rbox(7, 7, 134, 196, 8, 2.6),
        art(cctv(), 30, 18, 90, undefined, { name: 'Camera' }),
        fit('SMILE!', 14, 84, 120, 70, COND),
        fit('You are on camera.', 14, 111, 120, 34),
        hline(20, 130, 108, 1),
        mid('आप कैमरे की\nनिगरानी में हैं', 14, 134, 120, 29, { bold: true, lineHeight: 1.3 }),
        hline(20, 167, 108, 1),
        mid('CCTV is used here, 24 hours a day, for the safety of customers and staff.', 20, 171, 108, 13.5, { lineHeight: 1.3 }),
        mid('Questions: Manager, 98765 43210', 14, 188, 120, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-shop-hours',
    label: 'Shop timings sign',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Seven-day opening hours with a lunch break line',
    tags: ['opening hours', 'timing', 'shop time', 'samay', 'door sign', 'दुकान का समय'],
    build: () =>
      make('a5', 'Shop timings', [
        art(band(132, 7, 'leaf', 15), 8, 8, 132, 7, { name: 'Leaves' }),
        mid('Come in, we’re', 10, 20, 128, 17, { ...SERIF, italic: true }),
        fit('Open', 10, 25, 128, 86, SERIF),
        hline(8, 63, 132, 1.2),
        ...[['Monday', '10.00', '8.30'], ['Tuesday', '10.00', '8.30'], ['Wednesday', '10.00', '8.30'], ['Thursday', 'Closed', ''], ['Friday', '10.00', '8.30'], ['Saturday', '10.00', '9.30'], ['Sunday', '11.00', '6.00']].flatMap(([d, a, b], i) => {
          const y = 66 + i * 13;
          const closed = !b;
          return [...(closed ? [fill(8, y - 1.2, 132, 11.6)] : []), t(d, 12, y + 0.8, 60, 19, { ...SERIF, bold: true, color: closed ? WHITE : BLACK }), t(closed ? 'Closed' : `${a} am – ${b} pm`, 70, y + 1.2, 66, 17, { ...SERIF, align: 'right', color: closed ? WHITE : BLACK }), ...(i < 6 && !closed && i !== 2 ? [hline(8, y + 11, 132, 0.4)] : [])];
        }),
        hline(8, 158, 132, 1.2),
        mid('Lunch break 2.00 to 2.45 pm', 10, 163, 128, 16, { ...SERIF, bold: true }),
        mid('Need something after hours? Call us.', 10, 172, 128, 14, { ...SERIF, italic: true }),
        mid('98765 43210', 10, 179, 128, 22, { ...SERIF, bold: true }),
        art(band(132, 7, 'leaf', 15), 8, 195, 132, 7, { name: 'Leaves', flipX: true }),
      ]),
  },
  {
    id: 'pro-review-us-sign',
    label: 'Rate us sign',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Five stars, a review QR and a feedback line',
    tags: ['review', 'rating', 'feedback', 'qr', 'customer'],
    build: () =>
      make('a5', 'Rate us sign', [
        rbox(7, 7, 134, 196, 8, 1),
        ...starRow(19, 17, 19, 5, 3.6),
        fit('Happy with us?', 14, 42, 120, 42),
        mid('Tell the whole city.', 14, 59, 120, 21),
        box(41, 72, 66, 66, 1.2),
        qr('https://example.com/review', 44, 75, 60),
        mid('Scan to write a review. It takes one minute.', 14, 142, 120, 14),
        hline(14, 153, 120, 0.8),
        fit('Not happy? Tell us first.', 14, 157, 120, 28),
        mid('We will put it right today.\nOwner: Joseph Lobo, 98765 43210', 14, 170, 120, 15, { lineHeight: 1.35 }),
        mid('Lobo’s Family Restaurant, Mangaluru', 14, 189, 120, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-holiday-closed',
    label: 'Closed for holiday sign',
    category: CAT,
    audience: ['shop', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Closing and reopening dates as two calendar leaves',
    tags: ['holiday notice', 'shop closed', 'chhutti', 'dukan band', 'reopen', 'दुकान बंद'],
    build: () => {
      const leaf = (x: number, top: string, day: string, month: string, wd: string): El[] => [
        rbox(x, 100, 86, 92, 6, 1.8),
        ...[20, 66].map((d) => makeShape({ kind: 'round', x: x + d - 3, y: 94, w: 6, h: 13, radius: 3, fill: WHITE, stroke: BLACK, strokeW: 1.4 })),
        mid(top, x + 4, 110, 78, 17, { bold: true, letterSpacing: 0.12 }),
        hline(x, 119, 86, 1),
        fit(day, x + 6, 117, 74, 124, COND),
        fit(month, x + 6, 163, 74, 30),
        mid(wd, x + 6, 177, 74, 19),
      ];
      return make('a4', 'Closed for holiday', [
        mid('दुकान बंद रहेगी', 10, 12, 190, 40, { bold: true }),
        fit('We are on a break', 10, 32, 190, 64, { ...SERIF }),
        mid('Happy Holi to you and your family!', 10, 60, 190, 23, { ...SERIF, italic: true }),
        ...[20, 53, 86, 119, 152].map((x, i) => art(splash(i + 3, i % 2 === 1), x + 5, 72, 18, undefined, { name: 'Splash' })),
        ...leaf(12, 'CLOSED FROM', '20', 'MARCH', 'Saturday'),
        ...leaf(112, 'OPEN AGAIN', '24', 'MARCH', 'Wednesday'),
        icon('arrow', 98.5, 138, 13, 14),
        hline(10, 205, 190, 1),
        t('Urgent?', 10, 212, 60, 26, { bold: true }),
        t('Call Farhan for deliveries: 98765 43210\nOr try our other shop on Link Road.', 62, 212, 138, 18, { lineHeight: 1.4 }),
        rbox(10, 238, 190, 26, 5, 1.4),
        fit('See you on Wednesday at 10 am', 14, 244, 182, 32),
        mid('Bharat Hardware, Link Road, Jabalpur', 10, 272, 190, 20, { bold: true }),
      ]);
    },
  },
  {
    id: 'pro-home-delivery',
    label: 'Home delivery flyer',
    category: CAT,
    audience: ['shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Scooter, three steps and delivery charges',
    tags: ['delivery', 'free delivery', 'scooter', 'whatsapp order', 'ghar tak', 'grocery'],
    build: () =>
      make('a5', 'Home delivery', [
        fit('We bring it', 10, 9, 128, 46, { align: 'left' }),
        fit('to your door.', 10, 27, 128, 46, { align: 'left' }),
        art(scooter(), 32, 48, 92, undefined, { name: 'Scooter' }),
        hline(8, 116, 132, 1.6),
        ...[
          ['1', 'Send your list', 'WhatsApp or call'],
          ['2', 'We pack it', 'and send a photo'],
          ['3', 'Pay at home', 'cash or UPI'],
        ].flatMap(([n, a, b], i) => {
          const x = 8 + i * 45;
          return [makeShape({ kind: 'ellipse', x: x + 15, y: 120, w: 12, h: 12, fill: BLACK }), mid(n, x + 15, 121.8, 12, 18, { bold: true, color: WHITE }), fit(a, x, 134, 42, 15), mid(b, x, 141.5, 42, 12)];
        }),
        hline(8, 150, 132, 0.6),
        ...list([['Up to 2 km, bill above ₹300', 'Free'], ['2 to 5 km', '₹30'], ['Express, in 30 minutes', '₹50']], 10, 153.5, 128, 8.2, 14),
        ...slab('98765 43210', 8, 180, 132, 15, 32),
        mid('Patel Provision, Anand  ·  8 am to 9 pm', 8, 197, 132, 13, { bold: true }),
      ]),
  },
  {
    id: 'pro-queue-tokens',
    label: 'Queue token sheet',
    category: CAT,
    audience: ['shop', 'government', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Tokens 1 to 32 to cut and hand out',
    tags: ['token', 'queue', 'number slip', 'clinic', 'canteen', 'line', 'टोकन'],
    build: () =>
      make('a4', 'Queue tokens', grid(32, 4, (c, r, i) => {
        const x = 8 + c * 48.5;
        const y = 8.5 + r * 35;
        return [
          box(x, y, 48.5, 35, 0.5, { dash: true }),
          mid('TOKEN  ·  टोकन', x + 2, y + 2.4, 44.5, 10.5, { bold: true }),
          fit(`${i + 1}`, x + 6, y + 7.4, 36.5, 52, COND),
          mid('Please wait for your number', x + 1, y + 28.6, 46.5, 9),
        ];
      })),
  },
];

export const PRO_SHOP: CanvasTemplate[] = [...LISTS, ...OFFERS];
