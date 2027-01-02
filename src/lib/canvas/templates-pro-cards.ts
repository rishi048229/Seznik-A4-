/** Professional templates: Cards (visiting cards, ID cards, passes, greetings, loyalty and table cards). */
import type { CanvasTemplate } from './template-kit';
import { art, BLACK, box, fill, GREY, hline, icon, INK2, makePages, qr, rbox, t, vline, WHITE } from './template-kit';
import { around, at, back, ci, corners, mandala, P, petalD, pf, pic, ps, rc, sprig, starD, svgDoc, vtext } from './templates-pro-certificates';
import { makeCode } from './factory';
import type { El, TextEl } from './types';

const n2 = (n: number) => `${Math.round(n * 100) / 100}`;
const TAU = Math.PI * 2;

/** Centred text in a column. */
const m = (text: string, x: number, y: number, w: number, size: number, o: Partial<TextEl> = {}) => t(text, x, y, w, size, { align: 'center', ...o });
/** Right-aligned text. */
const rt = (text: string, x: number, y: number, w: number, size: number, o: Partial<TextEl> = {}) => t(text, x, y, w, size, { align: 'right', ...o });
/** Upside-down text for the back half of a folded card, centred on a point. */
const flip = (text: string, cx: number, cy: number, w: number, size: number, o: Partial<TextEl> = {}) => vtext(text, cx, cy, w, size, { rot: 180, ...o });

type Spec = Omit<CanvasTemplate, 'category' | 'premium' | 'build'> & { pages: () => El[][] };
const card = ({ pages, ...s }: Spec): CanvasTemplate => ({ ...s, category: 'Cards', premium: true, build: () => makePages(s.presetId, s.label, pages()) });

/* ------------------------------------------------------------------ pictures, 100 x 100 */

const TOOTH = 'M50 20C40 12 26 8 16 18C6 30 12 46 18 58C23 70 22 92 32 94C42 95 40 66 50 66S58 95 68 94C78 92 77 70 82 58C88 46 94 30 84 18C74 8 60 12 50 20Z';
const Q = {
  tap: ps('M6 34H44V24H56V34H66C80 34 88 42 88 56V62H70V56C70 53 68 52 65 52H6ZM50 24V14M34 14H66M38 8H62V14H38Z', 4) + pf('M79 70C84 78 87 82 87 87C87 92 83 95 79 95S71 92 71 87C71 82 74 78 79 70Z'),
  cloche: ps('M12 70C12 44 28 30 50 30S88 44 88 70ZM4 78H96M14 86H86', 4) + ci(50, 24, 5, 4) + ps('M26 62C28 50 34 44 42 41', 3),
  car: ps('M6 66L10 50C12 44 16 42 22 41L34 26C36 24 38 23 41 23H64C68 23 70 24 73 28L82 41C90 43 94 46 94 54V66Z', 4) + ps('M36 41L44 30H54V41ZM60 41V30H66L74 41Z', 3) + ci(28, 68, 10, 4, '#fff') + ci(74, 68, 10, 4, '#fff') + ci(28, 68, 3, 0, '#000') + ci(74, 68, 3, 0, '#000') + ps('M40 23V16H58V23', 3),
  can: ps('M34 12H66V22H34ZM38 22C38 34 24 36 24 50V90C24 93 26 95 29 95H71C74 95 76 93 76 90V50C76 36 62 34 62 22M24 56H76M24 82H76M34 16C22 16 18 26 20 38M66 16C78 16 82 26 80 38', 4),
  dumbbell: ps('M30 44H70V56H30Z', 4) + rc(18, 26, 12, 48, 4, 3, '#000') + rc(70, 26, 12, 48, 4, 3, '#000') + rc(8, 34, 10, 32, 4, 3) + rc(82, 34, 10, 32, 4, 3) + ps('M2 50H8M92 50H98', 4),
  cup: ps('M18 30H74V62C74 76 64 84 54 84H38C28 84 18 76 18 62ZM74 38H82C92 38 92 60 82 60H74M10 92H82', 4) + ps('M34 22C30 16 38 12 34 5M48 22C44 16 52 12 48 5M62 22C58 16 66 12 62 5', 3),
  phone: rc(26, 4, 48, 92, 4, 8) + ps('M42 12H58M44 88H56', 3),
  cake: ps('M14 92V62C14 58 16 56 20 56H80C84 56 86 58 86 62V92ZM26 56V40C26 37 28 35 31 35H69C72 35 74 37 74 40V56M6 94H94', 3.4) + ps('M14 68C20 76 26 76 32 68S44 76 50 68S62 76 68 68S80 76 86 68M26 44C30 50 34 50 38 44S46 50 50 44S58 50 62 44S70 50 74 44', 3) + ps('M38 35V22M50 35V22M62 35V22', 3.4) + pf('M38 6C42 12 42 18 38 18S34 12 38 6ZM50 6C54 12 54 18 50 18S46 12 50 6ZM62 6C66 12 66 18 62 18S58 12 62 6Z'),
  key: ci(28, 50, 20, 6) + ci(28, 50, 6, 4) + ps('M48 50H94V64M80 50V62M68 50V58', 6),
  wheat: ps('M50 98V20', 3) + [0, 1, 2, 3, 4].map((i) => pf(`M50 ${40 + i * 12}C40 ${38 + i * 12} 32 ${30 + i * 12} 32 ${20 + i * 12}C42 ${22 + i * 12} 50 ${30 + i * 12} 50 ${40 + i * 12}ZM50 ${40 + i * 12}C60 ${38 + i * 12} 68 ${30 + i * 12} 68 ${20 + i * 12}C58 ${22 + i * 12} 50 ${30 + i * 12} 50 ${40 + i * 12}Z`)).join('') + pf('M50 26C44 18 44 10 50 2C56 10 56 18 50 26Z'),
  person: ci(50, 32, 18, 3) + ps('M14 96C14 70 28 58 50 58S86 70 86 96', 3),
  wifi: ps('M8 40C32 16 68 16 92 40M22 55C38 39 62 39 78 55M36 70C44 62 56 62 64 70', 7) + ci(50, 84, 6, 0, '#000'),
};
const photo = (x: number, y: number, w: number, h: number): El[] => [box(x, y, w, h, 0.5), pic(Q.person, x + w * 0.16, y + (h - w * 0.68) / 2, w * 0.68, 'Photo goes here')];

/* ------------------------------------------------------------------ the templates */

export const PRO_CARDS: CanvasTemplate[] = [
  card({
    id: 'pro-card-doctor', label: 'Doctor visiting card', audience: ['everyday'], presetId: 'card',
    blurb: 'Heartbeat line across the card with clinic address and timings', tags: ['doctor', 'clinic', 'visiting card', 'physician', 'hospital', 'daktar'],
    pages: () => [[
      back(90, 55, ps('M0 24H48L50.5 20L53.5 29.5L57 17L60.5 28L63 24H90', 0.8), 'Heartbeat'), pic(P.steth, 73, 4, 13, 'Stethoscope'),
      t('Dr. Kavya Raman', 5, 4.5, 66, 16, { bold: true }), t('MBBS, MD (General Medicine)', 5, 12, 50, 8.5, { color: INK2 }),
      t('Raman Clinic', 5, 32, 42, 11, { bold: true }), t('14 Temple Street, Salem\nReg. No. ____________', 5, 37, 42, 8, { lineHeight: 1.25 }), t('98765 43210', 5, 46, 42, 11.5, { bold: true }),
      vline(49, 33, 17, 0.35), t('Mon to Sat\nMorning\nEvening\nSunday', 52, 32.5, 16, 8, { lineHeight: 1.35 }), rt('\n9 am – 1 pm\n5 – 8:30 pm\nClosed', 64, 32.5, 21, 8, { lineHeight: 1.35, bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-dentist', label: 'Dentist card + next visit', audience: ['everyday'], presetId: 'card',
    blurb: 'Two sides: tooth outline front, appointment table on the back', tags: ['dental', 'dentist', 'appointment', 'daant', 'clinic', 'next visit'],
    pages: () => [[
      back(90, 55, at(46, 3.5, 0.46, ps(TOOTH, 2.4) + ps('M30 30C34 24 40 24 44 27', 2)), 'Tooth'),
      t('Dr. Sameer\nKulkarni', 5, 5, 48, 17, { bold: true, lineHeight: 1.05 }), t('BDS, MDS  ·  Dental Surgeon', 5, 19.5, 48, 8, { color: INK2 }), hline(5, 27, 20, 1),
      t('SmileWell Dental Care\nShop 3, FC Road, Pune\n10 am – 2 pm, 5 – 9 pm', 5, 31, 48, 8.5, { lineHeight: 1.35 }), t('98765 43210', 5, 45.5, 48, 12, { bold: true }),
    ], [
      box(3, 3, 84, 49, 0.6), t('Your next visit', 7, 6, 50, 12, { bold: true }), rt('SmileWell Dental', 50, 7, 33, 8), t('Name ___________________________', 7, 13, 76, 9),
      ...['Date', 'Time', 'Treatment'].map((s, i) => t(s, [7, 29, 47][i], 19.5, 34, 8.5, { bold: true })), ...[23.7, 30.2, 36.7, 43.2].map((y) => hline(7, y, 76, 0.35)), vline(27, 19.5, 23.7, 0.35), vline(45, 19.5, 23.7, 0.35), m('Please call one day before if you cannot come.', 5, 45.8, 80, 8),
    ]],
  }),
  card({
    id: 'pro-card-electrician', label: 'Electrician card', audience: ['everyday', 'shop'], presetId: 'card',
    blurb: 'Big lightning bolt, large phone number and a list of jobs', tags: ['electrician', 'bijli mistri', 'wiring', 'repair', 'ac', 'bijli'],
    pages: () => [[
      back(90, 55, ps('M20 3L6 30H16L11 52L31 21H20L27 3Z', 1.4) + pf('M19 7L10 28H19L15.5 43L26.5 23.5H17L23 7Z') + ps('M34 32H87', 0.8), 'Bolt'),
      t('RAVI ELECTRIC\nWORKS', 35, 4, 53, 19, { bold: true, font: 'condensed', lineHeight: 1 }), t('Licensed wireman  ·  18 years of work', 35, 19.5, 53, 8), t('98765 43210', 35, 23.5, 53, 15, { bold: true }),
      t('House wiring  ·  Fan and light\nMCB and meter board\nInverter  ·  Motor  ·  Geyser', 35, 34.5, 53, 8.5, { lineHeight: 1.35 }), t('Ring any time, day or night', 35, 48, 53, 8.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-plumber', label: 'Plumber card', audience: ['everyday', 'shop'], presetId: 'card',
    blurb: 'Pipe runs round the card and ends in a dripping tap', tags: ['plumber', 'nal', 'pipe', 'water tank', 'bathroom', 'mistri'],
    pages: () => [[
      back(90, 55, ps('M3 44H64M3 50H70C75 50 77 48 77 43V16C77 13 75 11 72 11H66M64 44H67C70 44 71 43 71 40V19C71 17.5 70 17 68 17H66', 0.8) + rc(62.5, 9, 3.5, 10, 0.8, 0.8) + rc(69.5, 28, 9, 3.5, 0.8, 0.8, '#fff') + rc(30, 42.5, 3.5, 9, 0.8, 0.8, '#fff') + rc(3, 42.5, 3.5, 9, 0.8, 0.8, '#fff') + ps('M62.5 11H57C53 11 51 13 51 16V18H57V17H62.5M58 11V8M54.5 8H61.5', 0.8) + pf('M54 20.5C55.8 23.2 56.8 24.5 56.8 26A2.8 2.8 0 0 1 51.2 26C51.2 24.5 52.2 23.2 54 20.5Z'), 'Pipe and tap'),
      t('Salim Khan', 5, 5, 46, 17, { bold: true }), t('PLUMBER', 5, 12.5, 44, 12, { bold: true, letterSpacing: 0.2 }), t('98765 43210', 5, 20.5, 46, 14.5, { bold: true }),
      t('Leakage  ·  Tank  ·  Motor pump\nBathroom fitting  ·  Drain cleaning', 5, 30, 62, 8.5, { lineHeight: 1.35 }), t('Idgah Hills, Bhopal', 35.5, 45.4, 30, 8),
      vtext('SINCE 2009', 83, 30, 40, 8.5, { bold: true, letterSpacing: 0.2 }),
    ]],
  }),
  card({
    id: 'pro-card-kirana', label: 'Kirana store card (Hindi)', audience: ['shop'], presetId: 'card',
    blurb: 'Striped shop awning on top, Hindi shop name and home delivery line', tags: ['किराना', 'general store', 'dukan', 'grocery', 'home delivery', 'provision'],
    pages: () => [[
      back(90, 55, Array.from({ length: 12 }, (_, i) => { const x = 3 + i * 7; const d = `M${x} 3H${x + 7}V11A3.5 3.5 0 0 1 ${x} 11Z`; return i % 2 ? ps(d, 0.6) : pf(d); }).join('') + ps('M3 3H87M5 14V52H85V14', 0.8), 'Awning'),
      m('श्री बालाजी किराना स्टोर', 6, 17, 78, 19, { bold: true }), m('आटा, दाल, चावल, मसाले, तेल एवं घर का पूरा राशन', 7, 26.5, 76, 9),
      fill(9, 32, 72, 6.5), m('फ्री होम डिलीवरी  ·  रु. 300 से ऊपर', 9, 33.3, 72, 9.5, { bold: true, color: WHITE }),
      t('प्रो. राजेश गुप्ता', 9, 41, 36, 9.5, { bold: true }), rt('98765 43210', 43, 40.4, 38, 12, { bold: true }), m('बस स्टैंड के सामने, सीहोर  ·  सुबह 7 से रात 10', 7, 46.5, 76, 8.5),
    ]],
  }),
  card({
    id: 'pro-card-tuition', label: 'Home tuition card', audience: ['teacher', 'student'], presetId: 'card',
    blurb: 'Looks like a page from a spiral notebook with ruled lines and a margin', tags: ['tuition', 'coaching', 'teacher', 'classes', 'maths tutor', 'home tutor'],
    pages: () => [[
      back(90, 55, rc(3, 7, 84, 45, 0.8, 2) + Array.from({ length: 14 }, (_, i) => ci(8 + i * 5.7, 11, 1.1, 0.5) + ps(`M${n2(8 + i * 5.7)} 11V4.5A1.5 1.5 0 0 1 ${n2(11 + i * 5.7)} 4.5`, 0.6)).join('') + [22, 27.5, 33, 38.5, 44, 49].map((y) => ps(`M3 ${y}H87`, 0.35)).join('') + ps('M17 14V52', 0.5), 'Notebook'),
      t('Anita Ma’am’s Maths Class', 19.5, 14.5, 67, 14, { bold: true }), t('Class 6 to 10  ·  All boards  ·  English and Hindi', 19.5, 23.2, 67, 8.5), t('Small batches of 8 students only', 19.5, 28.7, 67, 8.5, { bold: true }),
      t('Batches: 4 pm, 5:30 pm and 7 pm', 19.5, 34.2, 67, 8.5), t('M.Sc., B.Ed., 14 years of teaching', 19.5, 39.7, 67, 8.5), t('98765 43210  ·  Lane 4, Ashok Nagar', 19.5, 44.9, 67, 8.5, { bold: true }),
      ...[23.2, 28.7, 34.2, 39.7].map((y, i) => m(`${i + 1}.`, 5, y, 11, 8.5)), icon('star', 8.3, 15.5, 5, 5),
    ]],
  }),
  card({
    id: 'pro-card-beauty', label: 'Beauty parlour card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Delicate leaf ring in the centre with services listed on both sides', tags: ['parlour', 'salon', 'mehndi', 'bridal', 'makeup', 'ब्यूटी पार्लर'],
    pages: () => [[
      back(90, 55, rc(3, 3, 84, 49, 0.5) + Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; return at(45 + 17 * Math.cos(a), 24 + 17 * Math.sin(a), 0.44, ps(i % 2 ? 'M-4.5 0C-3 -5 2 -6 5 -4C4 0 0 1.5 -4.5 0Z' : 'M-4.5 0C-3 5 2 6 5 4C4 0 0 -1.5 -4.5 0Z', 1), (a * 180) / Math.PI + 90); }).join('') + ci(45, 24, 17, 0.4) + ci(45, 24, 14.8, 0.4) + ps('M3 46H87', 0.4), 'Leaf ring'),
      m('Roop', 29, 14.8, 32, 24, { font: 'serif', italic: true, bold: true }), m('BEAUTY\nPARLOUR', 30, 24.6, 30, 8, { bold: true, letterSpacing: 0.14, lineHeight: 1.15 }),
      rt('Facial\nThreading\nHair spa\nWaxing', 5, 15.5, 19, 9, { lineHeight: 1.45 }), t('Bridal\nMehndi\nHair colour\nMake-up', 66.5, 15.5, 20, 9, { lineHeight: 1.45 }), 
      m('Ladies only  ·  Neha Chauhan  ·  98765 43210', 4, 47.3, 82, 8.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-photographer', label: 'Photographer card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Camera viewfinder corners with a focus frame round the name', tags: ['photography', 'videographer', 'wedding', 'studio', 'camera', 'shaadi'],
    pages: () => [[
      back(90, 55, corners(90, 55, ps('M4 13V4H13', 1.1)) + corners(90, 55, ps('M17 21V16.5H21.5', 0.6)) + Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU; const b = a + TAU / 5; return ps(`M${n2(45 + 5 * Math.cos(a))} ${n2(9.5 + 5 * Math.sin(a))}L${n2(45 + 2.4 * Math.cos(b))} ${n2(9.5 + 2.4 * Math.sin(b))}`, 0.5); }).join('') + ci(45, 9.5, 5, 0.7) + rc(74, 6.5, 8, 4, 0.6, 0.7) + rc(75, 7.5, 4, 2, 0, 0, '#000') + rc(82.4, 7.6, 1, 1.8, 0, 0, '#000'), 'Viewfinder'),
      icon('ellipse', 8, 7, 3, 3), t('REC', 12, 6.6, 12, 8, { bold: true }), m('Karan Bedi', 18, 19, 54, 20, { bold: true }), m('PHOTOGRAPHY AND FILMS', 18, 28.2, 54, 8, { letterSpacing: 0.12, bold: true }),
      m('Weddings  ·  Pre-wedding  ·  Baby  ·  Product', 6, 41.5, 78, 8.5), m('98765 43210  ·  karan@example.com', 12, 46, 66, 8.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-accountant', label: 'CA / tax consultant card', audience: ['everyday', 'shop', 'advocate'], presetId: 'card',
    blurb: 'Quiet serif layout with an oversized ampersand and three service columns', tags: ['chartered accountant', 'gst', 'income tax', 'tax consultant', 'audit', 'accounts'],
    pages: () => [[
      t('&', 52, 3, 32, 80, { font: 'serif', italic: true, lineHeight: 1, align: 'right' }), t('Mehta', 5, 5, 58, 25, { font: 'serif', bold: true }), t('& Associates', 5, 15.5, 58, 14, { font: 'serif', italic: true }), t('Tax and accounts consultants', 5, 23, 56, 8.5, { color: INK2 }),
      hline(5, 34, 80, 0.4), t('GST returns\nRegistration', 5, 36, 26, 8, { lineHeight: 1.3 }), t('Income tax\nAudit support', 33, 36, 27, 8, { lineHeight: 1.3 }), t('Company and\nfirm set-up', 62, 36, 25, 8, { lineHeight: 1.3 }), hline(5, 44, 80, 0.4),
      t('Bhavesh Mehta  ·  98765 43210', 5, 46.3, 54, 8.5, { bold: true }), rt('Ring Road, Surat', 55, 46.3, 30, 8.5),
    ]],
  }),
  card({
    id: 'pro-card-tailor', label: 'Tailor / boutique card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Measuring tape bends round two edges; with a line for the bill number', tags: ['tailor', 'darzi', 'boutique', 'silai', 'blouse', 'दर्ज़ी'],
    pages: () => {
      let tk = '';
      for (let i = 0; i < 40; i += 1) tk += `M${4 + i * 2.1} 52V${i % 5 ? 50 : 47.8}`;
      for (let i = 0; i < 22; i += 1) tk += `M3 ${3.5 + i * 2.1}H${i % 5 ? 5 : 7.2}`;
      return [[
        back(90, 55, ps('M3 3H11V44H87V52H3Z', 0.7) + ps(tk, 0.35) + ps('M70 9L62 31M68 8C67 11 71 12 72 9.5C72.5 7 69 5.5 68 8Z', 0.8) + pf('M62 31L63.8 26.5L64.8 26.9Z') + ps('M71.5 9C80 4 82 16 76 18S70 26 78 27', 0.5), 'Tape and needle'),
        ...[1, 2, 3, 4, 5, 6, 7].map((v) => m(`${v}`, 1.5 + v * 10.5, 44.3, 5, 7.5, { bold: true })),
        t('Zari', 15, 4, 50, 30, { font: 'serif', bold: true }), t('LADIES TAILOR AND BOUTIQUE', 15.5, 17, 48, 8, { bold: true }), t('Blouse  ·  Lehenga  ·  Suit  ·  Fall', 15.5, 23, 50, 8), 
        t('Master Yusuf  ·  98765 43210', 15.5, 32.5, 62, 10, { bold: true }), t('Chowk Bazaar, Lucknow  ·  11 am to 9 pm', 15.5, 37.5, 68, 8.5),
      ]];
    },
  }),
  card({
    id: 'pro-card-caterer', label: 'Caterer / halwai card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Steaming dish cover between wavy borders, English and Hindi', tags: ['catering', 'halwai', 'हलवाई', 'shaadi', 'food', 'party order'],
    pages: () => {
      const wave = (y: number) => ps('M3 ' + y + Array.from({ length: 21 }, () => 'q1 -2 2 0t2 0').join(''), 0.7);
      return [[
        back(90, 55, wave(4.5) + wave(6.7) + wave(49.5) + wave(51.7), 'Waves'), pic(Q.cloche, 5, 10.5, 27, 'Dish cover'), vline(35, 11, 25, 0.5),
        t('Annapurna', 38, 9, 50, 21, { bold: true, font: 'serif' }), t('CATERERS  ·  कैटरर्स', 38, 18.8, 50, 9.5, { bold: true }), t('Pure vegetarian food for\n50 to 2,000 guests', 38, 24, 48, 8.5, { lineHeight: 1.25 }), t('Ramesh Maharaj', 38, 32, 48, 9, { bold: true }),
        m('शादी  ·  तिलक  ·  जन्मदिन  ·  भंडारा', 4, 38.5, 50, 9.5), rt('98765 43210', 50, 37.8, 36, 13, { bold: true }), m('Jhotwara, Jaipur', 4, 43.5, 82, 8),
      ]];
    },
  }),
  card({
    id: 'pro-card-mobile-repair', label: 'Mobile repair card', audience: ['shop'], presetId: 'card',
    blurb: 'Phone outline with a QR code on its screen: scan to chat or find the shop', tags: ['mobile', 'phone repair', 'screen', 'recharge', 'accessories', 'laptop'],
    pages: () => [[
      back(90, 55, rc(4, 3, 29, 49, 1, 4) + ps('M14 6.2H23M15 49H22', 0.8) + ps('M4 9.5H33M4 46H33', 0.4) + ps('M40 25H86', 0.5), 'Phone'), qr('https://example.com/fixit', 6.5, 16, 24), m('SCAN TO CHAT', 4.5, 11.3, 28, 7.5, { bold: true }), m('FixIt', 4.5, 40.6, 28, 9.5, { bold: true }),
      t('FixIt Mobiles', 39, 4, 50, 19, { bold: true }), t('Screen, battery and charging port\nchanged in 30 minutes', 39.5, 12.8, 48, 8.5, { lineHeight: 1.3 }),
      ...['New and used phones', 'Covers, glass, chargers', 'Laptop service', 'SIM and recharge'].flatMap((s, i) => [icon('check', 39.5, 27.2 + i * 4, 3, 3), t(s, 44, 27 + i * 4, 43, 8.5)]), t('98765 43210', 39.5, 44.5, 48, 13.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-taxi', label: 'Taxi and travels card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Checkered cab stripes, car drawing and local and outstation rates', tags: ['taxi', 'cab', 'driver', 'tour', 'travels', 'gaadi', 'airport'],
    pages: () => [[
      back(90, 55, Array.from({ length: 56 }, (_, i) => ((i + Math.floor(i / 28)) % 2 ? '' : rc(3 + (i % 28) * 3, 3 + Math.floor(i / 28) * 2.5, 3, 2.5, 0, 0, '#000') + rc(3 + (i % 28) * 3, 47 + Math.floor(i / 28) * 2.5, 3, 2.5, 0, 0, '#000'))).join(''), 'Checks'), pic(Q.car, 58, 6.8, 28, 'Taxi'),
      t('Himgiri\nTravels', 5, 10, 54, 19, { bold: true, font: 'condensed', lineHeight: 1 }), t('Cars with driver, day and night', 5, 24.5, 50, 8.5), box(5, 30, 80, 8.5, 0.5), vline(31.7, 30, 8.5, 0.4), vline(58.3, 30, 8.5, 0.4),
      ...['Local  8 hours', 'Airport drop', 'Hill station tour'].map((s, i) => m(s, 5 + i * 26.7, 32.5, 26.6, 8.5, { bold: true })), t('Vijay Thakur, Dehradun', 5, 41.3, 42, 9), rt('98765 43210', 45, 40.3, 40, 13, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-property', label: 'Property dealer card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'City skyline in fine lines along the foot, name set large above', tags: ['real estate', 'property', 'builder', 'plot', 'flat', 'makaan', 'rent'],
    pages: () => {
      const b: [number, number, number][] = [[3, 9, 10], [12, 8, 16], [20, 10, 12], [30, 7, 20], [37, 11, 14], [48, 8, 9], [56, 9, 18], [65, 7, 12], [72, 9, 15], [81, 6, 8]];
      const sky = b.map(([x, w, h], i) => rc(x, 52 - h, w, h, 0.6, 0, '#fff') + Array.from({ length: Math.floor((h - 2) / 3) }, (_, r) => Array.from({ length: Math.floor((w - 1) / 2.4) }, (__, k) => rc(x + 1.2 + k * 2.4, 52 - h + 1.8 + r * 3, 1.2, 1.3, 0, 0, (k + r + i) % 3 ? '#000' : '#fff')).join('')).join('')).join('');
      return [[
        back(90, 55, sky + ps('M3 52H87M33.5 32V29M60.5 34V29.5M58.5 34L60.5 30L62.5 34', 0.6), 'Skyline'), pic(Q.key, 72, 2, 14, 'Key'),
        t('Arora Properties', 5, 4.5, 68, 17, { bold: true }), t('Sale  ·  Purchase  ·  Rent  ·  Home loan help', 5, 12, 66, 8.5), t('Harpreet Arora', 5, 19, 34, 10, { bold: true }), rt('98765 43210', 46, 18.3, 39, 12.5, { bold: true }), t('SCO 41, Sector 70, Mohali', 5, 24, 50, 8.5),
      ]];
    },
  }),
  card({
    id: 'pro-card-dairy', label: 'Dairy and farm card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Milk can between wheat ears, with product prices and morning delivery time', tags: ['dairy', 'doodh', 'दूध', 'farm', 'kisan', 'ghee', 'organic'],
    pages: () => [[
      back(90, 55, rc(3, 3, 84, 49, 0.8, 5), 'Frame'), pic(Q.can, 11, 7, 17, 'Milk can'), pic(Q.wheat, 3.5, 9, 13, 'Wheat'), pic(Q.wheat, 22.5, 9, 13, 'Wheat'),
      t('Gopal Dairy Farm', 38, 6, 49, 15, { bold: true }), t('गाय और भैंस का ताज़ा दूध', 38, 13, 48, 10.5), t('At your door by 6:30 every morning', 38, 19, 48, 8),
      hline(7, 27, 76, 0.5), ...[['Cow milk', '62 / L'], ['Buffalo milk', '74 / L'], ['Paneer', '380 / kg'], ['Desi ghee', '720 / kg']].flatMap(([a, b], i) => [m(a, 7 + i * 19, 29, 19, 8), m(b, 7 + i * 19, 32.3, 19, 9.5, { bold: true }), ...(i ? [vline(7 + i * 19, 28.8, 7.8, 0.35)] : [])]), hline(7, 38.3, 76, 0.5),
      t('Gopal Yadav, Karnal', 7, 42.5, 40, 9), rt('98765 43210', 44, 41.3, 39, 13, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-carpenter', label: 'Carpenter / interior card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Wood-grain plank down the side with a jointed edge', tags: ['carpenter', 'furniture', 'badhai', 'interior', 'modular kitchen', 'wood'],
    pages: () => {
      const g = [0, 1, 2, 3, 4].map((i) => ps(`M${63 + i * 5} 3C${60 + i * 5} 14 ${67 + i * 5} 20 ${64 + i * 5} 28S${61 + i * 5} 44 ${64 + i * 5} 52`, 0.5)).join('');
      const knot = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="7" fill="#fff" stroke="#000" stroke-width="0.5"/><ellipse cx="${x}" cy="${y}" rx="2.8" ry="4.6" fill="none" stroke="#000" stroke-width="0.5"/><ellipse cx="${x}" cy="${y}" rx="1.1" ry="2.2" fill="#000"/>`;
      return [[
        back(90, 55, ps('M60 3H87V52H60V45H54V38H60V31H54V24H60V17H54V10H60Z', 0.9) + g + knot(75, 19) + knot(69, 39), 'Wood grain'),
        t('Vishwakarma\nWood Works', 5, 4.5, 50, 16, { bold: true, lineHeight: 1.05 }), t('Doors  ·  Beds  ·  Wardrobes', 5, 19.5, 47, 8.5), t('Modular kitchens', 5, 23.6, 46, 8.5), t('False ceiling and polish', 5, 27.7, 46, 8.5), hline(5, 34, 24, 0.9),
        t('Mahesh Suthar', 5, 37, 46, 10, { bold: true }), t('98765 43210', 5, 41.5, 46, 13, { bold: true }), t('Gandhidham, Kutch', 5, 48, 46, 8),
      ]];
    },
  }),
  card({
    id: 'pro-card-developer', label: 'Software / freelancer card', audience: ['everyday', 'student'], presetId: 'card',
    blurb: 'Your details written like code inside an editor window', tags: ['developer', 'freelancer', 'software', 'website', 'it', 'designer'],
    pages: () => [[
      back(90, 55, rc(3, 3, 84, 49, 0.8, 2.5) + ps('M3 10.5H87M13 10.5V52', 0.5) + ci(7.5, 6.8, 1.3, 0.6) + ci(12, 6.8, 1.3, 0.6) + ci(16.5, 6.8, 1.3, 0, '#000'), 'Editor window'), m('farhan.js', 25, 4.8, 40, 8.5, { font: 'mono' }),
      m('1\n2\n3\n4\n5\n6\n7', 3.5, 14, 9, 9, { font: 'mono', lineHeight: 1.43, color: INK2 }), t('const hello = {\n  name: “Farhan Ali”,\n  makes: “websites, apps”,\n  city: “Hyderabad”,\n  call: “98765 43210”,\n  mail: “farhan@example.com”\n};', 16, 14, 70, 9, { font: 'mono', bold: true, lineHeight: 1.43 }),
    ]],
  }),
  card({
    id: 'pro-card-officer', label: 'Officer visiting card', audience: ['government', 'police'], presetId: 'card',
    blurb: 'Formal centred card in two scripts with office, residence and email lines', tags: ['officer', 'sarkari', 'government', 'अधिकारी', 'official', 'block office'],
    pages: () => [[
      back(90, 55, rc(3, 3, 84, 49, 0.9) + rc(4.5, 4.5, 81, 46, 0.35), 'Double frame'), m('मनीषा चौधरी', 6, 6.5, 78, 13, { bold: true }), m('MANISHA CHOUDHARY', 6, 13, 78, 12.5, { bold: true, letterSpacing: 0.08 }), m('खंड विकास अधिकारी  ·  Block Development Officer', 5, 19.5, 80, 8.5), hline(30, 25.5, 30, 0.6),
      m('Office of the Block Development Officer\nDevgarh, District Rajsamand, Rajasthan', 6, 27.5, 78, 8.5, { lineHeight: 1.3 }), hline(8, 36.5, 74, 0.35), vline(45, 37.5, 11.5, 0.35),
      m('Office 01234-567890\nbdo@example.com', 6, 38.7, 38, 8.5, { lineHeight: 1.35 }), m('Mobile 98765 43210\n10 am to 6 pm', 46, 38.7, 38, 8.5, { lineHeight: 1.35 }),
    ]],
  }),
  card({
    id: 'pro-card-pandit', label: 'Pandit ji / astrologer card', audience: ['everyday'], presetId: 'card',
    blurb: 'Om in a rising mandala with list of pujas in Hindi', tags: ['pandit', 'पंडित', 'jyotish', 'puja', 'kundli', 'vastu', 'astrologer'],
    pages: () => [[
      back(90, 55, `<defs><clipPath id="pj"><rect x="3" y="3" width="84" height="49"/></clipPath></defs><g clip-path="url(#pj)">${mandala(7, 27.5, 31, 0.45)}</g>` + ci(7, 27.5, 15, 0, '#fff') + rc(3, 3, 84, 49, 0.6), 'Mandala'), m('ॐ', 2.5, 19.5, 18, 32, { bold: true }),
      t('पं. दिनेश शास्त्री', 41, 6, 46, 16.5, { bold: true }), t('ज्योतिषाचार्य एवं कर्मकांडी', 41, 14, 46, 9), hline(41, 20, 43, 0.5), t('गृह प्रवेश  ·  विवाह\nसत्यनारायण कथा\nकुंडली मिलान  ·  वास्तु', 41, 22, 46, 9.5, { lineHeight: 1.4 }),
      t('98765 43210', 41, 38, 46, 13, { bold: true }), t('रामघाट, उज्जैन', 41, 45, 44, 9),
    ]],
  }),
  card({
    id: 'pro-card-dj', label: 'DJ and events card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Sound-wave bars run edge to edge behind a bold name strip', tags: ['dj', 'sound', 'event', 'light', 'shaadi', 'party', 'dholak'],
    pages: () => [[
      back(90, 55, Array.from({ length: 42 }, (_, i) => { const h = 3 + Math.abs(Math.sin(i * 0.55) * 9 + Math.sin(i * 1.7) * 4) * (0.55 + 0.45 * Math.sin((i / 41) * Math.PI)); return rc(3.4 + i * 2, 18 - h, 1.1, h * 2, 0, 0.5, '#000'); }).join(''), 'Sound wave'),
      rbox(13, 11, 64, 14, 7, 1, { fill: WHITE }), m('DJ THUNDER', 13, 13.2, 64, 21, { bold: true, font: 'condensed', letterSpacing: 0.08 }), m('Sound  ·  LED wall  ·  Truss lights  ·  Dhol', 4, 35.5, 82, 9), m('Birthday, baraat, garba and college nights', 4, 39.8, 82, 8.5, { color: INK2 }), t('Bobby, Vadodara', 5, 46.5, 40, 9.5, { bold: true }), rt('98765 43210', 45, 45.5, 40, 13, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-gym-trainer', label: 'Gym trainer card', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Slanted speed lines, dumbbell and free trial day offer', tags: ['gym', 'fitness', 'trainer', 'yoga', 'health', 'kasrat'],
    pages: () => [[
      back(90, 55, `<defs><clipPath id="gt"><path d="M62 3H87V52H46Z"/></clipPath></defs><g clip-path="url(#gt)">${ps(Array.from({ length: 24 }, (_, i) => `M${40 + i * 3} 56L${58 + i * 3} 0`).join(''), 0.6)}</g>` + ps('M62 3L46 52', 1.4) + ci(71, 21, 14, 1, '#fff') + rc(54, 41.5, 31, 7.5, 0.8, 3.7, '#fff'), 'Speed lines'), pic(Q.dumbbell, 59.5, 9.5, 23, 'Dumbbell'),
      t('IRON\nADDA', 5, 4, 50, 32, { bold: true, font: 'condensed', lineHeight: 0.95 }), t('Gym and personal training', 5, 27.5, 46, 8.5), t('Coach Amit Hooda', 5, 34.5, 44, 10, { bold: true }), t('98765 43210', 5, 39, 42, 13, { bold: true }), t('Model Town, Rohtak', 5, 46.5, 40, 8.5), m('3 DAYS FREE', 54, 43, 31, 10, { bold: true }),
    ]],
  }),

  /* ---------------- ID cards and passes ---------------- */
  card({
    id: 'pro-card-student-id', label: 'School ID card, two sides', audience: ['student', 'teacher'], presetId: 'id-card',
    blurb: 'Photo, class and barcode in front; parent, bus and blood group on the back', tags: ['student id', 'school i-card', 'identity', 'parichay patra', 'barcode', 'pehchan'],
    pages: () => [[
      back(86, 54, rc(1.5, 1.5, 83, 51, 0.7, 3) + ps('M1.5 14H84.5', 1) + ps('M1.5 15.5H84.5', 0.35), 'Frame'), pic(P.cap, 4, 3, 10, 'School crest'), t('NAVYUG PUBLIC SCHOOL', 16, 3, 67, 11.5, { bold: true }), t('Shastri Nagar, Kanpur  ·  Session 2027 – 28', 16, 8.6, 67, 8),
      ...photo(4, 18, 21, 26), t('Vaishnavi Dixit', 28, 17, 55, 13, { bold: true }), t('Class\nRoll no.\nBirth date\nBus route', 28, 23.5, 20, 8.5, { lineHeight: 1.35 }), t('VI – C\n14\n11.09.2015\n7, Kakadeo', 47, 23.5, 36, 8.5, { lineHeight: 1.35, bold: true }),
      makeCode({ kind: 'barcode', symbology: 'code128', value: 'NPS270614', x: 28, y: 41, w: 34, h: 9, showText: false }), m('Principal', 64, 46.5, 19, 8), hline(65, 46, 17, 0.35), m('NPS270614', 3, 46, 23, 8, { bold: true }),
    ], [
      back(86, 54, rc(1.5, 1.5, 83, 51, 0.7, 3) + ps('M1.5 40H84.5', 0.5), 'Frame'), t('Father\nMother\nAddress', 5, 4.5, 18, 8.5, { lineHeight: 1.4 }), t('Alok Dixit, 98765 43210\nRachna Dixit, 98765 43210\n117/H-2, Pandu Nagar, Kanpur', 21, 4.5, 62, 8.5, { lineHeight: 1.4, bold: true }),
      hline(5, 19.5, 76, 0.35), t('Blood group', 5, 21.5, 24, 8.5), t('O+', 5, 25, 24, 22, { bold: true }), vline(30, 21.5, 15, 0.35), t('1.  Wear this card every day in school.\n2.  It cannot be given to anyone else.\n3.  Tell the office at once if it is lost.', 33, 21.8, 51, 8, { lineHeight: 1.45 }),
      m('If found, please return to the school office\n01234-567890  ·  office@example.com', 4, 42.5, 78, 8.5, { lineHeight: 1.3, bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-staff-id', label: 'Staff ID with QR', audience: ['everyday', 'shop', 'government'], presetId: 'id-card',
    blurb: 'Patterned side strip, photo on the right and a large first name', tags: ['employee id', 'office i-card', 'staff', 'company card', 'karmchari'],
    pages: () => {
      let d = '';
      for (let y = 0; y < 12; y += 1) for (let x = 0; x < 3; x += 1) d += at(5 + x * 4, 5.5 + y * 3.9, 1, (x + y) % 2 ? ps('M-2 0A2 2 0 0 1 2 0M-1 0A1 1 0 0 1 1 0', 0.45) : ps('M-2 0A2 2 0 0 0 2 0', 0.45) + ci(0, 0, 0.5, 0, '#000'));
      return [[
        back(86, 54, d + ps('M15.7 3V51', 0.7), 'Side pattern'), t('SUNRISE LOGISTICS', 18, 3, 50, 9.5, { bold: true, letterSpacing: 0.06 }), t('Gurugram', 18, 7.3, 40, 8, { color: INK2 }),
        t('Pradeep', 17.7, 13.5, 42, 23, { bold: true }), t('Nair', 18, 22.8, 42, 13), t('Warehouse Executive', 18, 30, 42, 9, { bold: true }), hline(18, 36, 38, 0.5),
        t('Employee no.\nBlood group\nValid till', 18, 38, 21, 8, { lineHeight: 1.4 }), t('SL-0482\nA+\n31.12.2028', 38, 38, 22, 8, { lineHeight: 1.4, bold: true }), ...photo(60, 4, 22, 27), qr('SL-0482', 62.5, 33.5, 17),
      ]];
    },
  }),
  card({
    id: 'pro-card-society-pass', label: 'Society helper pass', audience: ['everyday', 'police'], presetId: 'id-card',
    blurb: 'For maids, drivers and milkmen: photo, flats served and monthly renewal boxes', tags: ['maid', 'domestic help', 'society', 'apartment', 'security', 'gate', 'kaamwali'],
    pages: () => [[
      back(86, 54, rc(1.5, 1.5, 83, 51, 0.9) + rc(1.5, 1.5, 83, 8.5, 0, 0, '#000') + ps('M1.5 42H84.5', 0.5) + Array.from({ length: 11 }, (_, i) => ps(`M${n2(8.4 + i * 6.92)} 42V52.5`, 0.35)).join(''), 'Frame'), t('GREENWOOD HEIGHTS, THANE', 4, 3.5, 54, 9.5, { bold: true, color: WHITE }), rt('No. 217', 58, 3.5, 24, 9.5, { bold: true, color: WHITE }),
      ...photo(4, 12, 22, 27), t('Sushila Kamble', 29, 11.5, 54, 13, { bold: true }), t('Work\nFlats\nEntry\nIn case of need', 29, 18, 25, 8.5, { lineHeight: 1.4 }), t('House help\nB-304, B-702, C-101\n6 am to 2 pm\n98765 43210', 52, 18, 32, 8.5, { lineHeight: 1.4, bold: true }), t('Valid only with this month’s stamp below', 29, 36.8, 55, 7.5),
      ...['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((x, i) => m(x, 1.5 + i * 6.92, 42.8, 6.92, 8, { bold: true })),
    ]],
  }),
  card({
    id: 'pro-card-library', label: 'Library card with issue list', audience: ['student', 'teacher', 'everyday'], presetId: 'id-card',
    blurb: 'Row of books in front; a book issue and return table at the back', tags: ['library', 'pustakalaya', 'books', 'reading room', 'member', 'पुस्तकालय'],
    pages: () => {
      const w = [5, 4, 6, 4.5, 5.5, 4, 5, 6, 4.5, 5, 4, 6, 5, 4.5, 5.5, 4];
      const hs = [14, 17, 12, 16, 13, 18, 15, 12, 17, 14, 16, 13, 17, 12, 15, 18];
      let x = 3;
      let b = '';
      w.forEach((v, i) => { b += rc(x, 51 - hs[i], v, hs[i], 0.6, 0.5, i % 5 === 1 ? '#000' : '#fff') + (i % 5 === 1 ? '' : ps(`M${x} ${51 - hs[i] + 3}H${x + v}M${x} 47H${x + v}`, 0.4)); x += v; });
      return [[
        back(86, 54, b + ps('M2 51.5H84', 1), 'Books'), t('JAN PUSTAKALAYA', 4, 3, 60, 14, { bold: true, font: 'serif' }), t('Public Library and Reading Room, Ranchi', 4, 9.3, 60, 8), hline(4, 14.5, 54, 0.5),
        t('Member\nCard no.\nValid till', 4, 16.5, 15, 8.5, { lineHeight: 1.35 }), t('Rohit Oraon\nJP/1126\n31 March 2028', 20, 16.5, 40, 8.5, { lineHeight: 1.35, bold: true }), qr('JP/1126', 65, 4, 17), m('Issue limit: 3', 62, 22, 23, 8, { bold: true }),
      ], [
        box(2, 2, 82, 50, 0.6), ...[['Book name', 2, 42], ['Issued', 44, 14], ['Return by', 58, 15], ['Sign', 73, 11]].map(([a, xx, ww]) => m(a as string, xx as number, 3.3, ww as number, 8.5, { bold: true })), ...[0, 1, 2, 3, 4, 5, 6].map((i) => hline(2, 8 + i * 5.3, 82, i ? 0.35 : 0.6)), vline(44, 2, 37.8, 0.35), vline(58, 2, 37.8, 0.35), vline(73, 2, 37.8, 0.35),
        m('Books are for 14 days. Late fee Re. 1 a day.\nOpen 9 am to 8 pm, closed on Monday.', 3, 42.5, 80, 8.5, { lineHeight: 1.3 }),
      ]];
    },
  }),
  card({
    id: 'pro-card-gym-member', label: 'Gym membership card', audience: ['shop', 'everyday'], presetId: 'id-card',
    blurb: 'Member number, plan and twelve month dots to punch as fees are paid', tags: ['gym', 'membership', 'fitness club', 'fees card', 'member', 'punch'],
    pages: () => [[
      back(86, 54, ps('M2 2H84M2 52H84', 2) + Array.from({ length: 12 }, (_, i) => ci(7 + i * 6.55, 43.5, 2.7, 0.7)).join(''), 'Punch dots'), pic(Q.dumbbell, 66, 5, 16, 'Dumbbell'), t('POWERHOUSE', 4, 5, 62, 21, { bold: true, font: 'condensed' }), t('MEMBERSHIP CARD  ·  AGRA', 4, 13.5, 60, 8, { bold: true, letterSpacing: 0.08 }),
      t('Aditya Chaturvedi', 4, 20, 60, 13, { bold: true }), ...[['Member no.', 'PH-0391'], ['Plan', '12 months'], ['Starts', '01.04.2027'], ['Batch', '6 am']].flatMap(([a, b], i) => [t(a, 4 + i * 20.5, 27.5, 20, 7.5, { color: INK2 }), t(b, 4 + i * 20.5, 30.8, 20.5, 9, { bold: true })]),
      ...['A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D', 'J', 'F', 'M'].map((x, i) => m(x, 4 + i * 6.55, 37, 6, 7.5, { bold: true })), m('A dot is punched when the month’s fee is paid', 4, 47.2, 78, 7.5),
    ]],
  }),
  card({
    id: 'pro-card-emergency', label: 'Medical emergency card', audience: ['everyday', 'police'], presetId: 'id-card',
    blurb: 'Keep in your wallet: blood group, allergies, medicines and who to call', tags: ['emergency', 'blood group', 'wallet card', 'senior citizen', 'medical', 'sos', 'apatkal'],
    pages: () => [[
      back(86, 54, rc(1.5, 1.5, 83, 51, 1.2, 3) + ps('M28 1.5V52.5', 0.6), 'Frame'), pic(ps('M36 6H64V36H94V64H64V94H36V64H6V36H36Z', 6), 7.5, 5, 14, 'Cross'), m('BLOOD GROUP', 2, 23, 26, 7.5, { bold: true }), m('AB+', 2, 26, 26, 26, { bold: true }), m('Call 112 first', 2, 44, 26, 8.5, { bold: true }),
      t('IN AN EMERGENCY', 31, 4, 52, 12.5, { bold: true }), t('please help me and call my family', 31, 9.6, 52, 8), hline(31, 15, 50, 0.5), t('Ramchandra Pai', 31, 17, 52, 12.5, { bold: true }), t('Age 68  ·  Mangaluru', 31, 23, 52, 8.5),
      t('Wife Vasanti', 31, 30.5, 24, 9), rt('98765 43210', 52, 30, 29, 11, { bold: true }), hline(31, 36, 50, 0.35), t('Son Gautam', 31, 38, 24, 9), rt('98765 43210', 52, 37.5, 29, 11, { bold: true }), hline(31, 43.5, 50, 0.35), t('More details on the other side', 31, 45.5, 50, 8),
    ], [
      box(1.5, 1.5, 83, 51, 1), ...[['Illness', 'Diabetes, high B.P.'], ['Allergy', 'Penicillin'], ['Daily medicine', '________________________________'], ['Past surgery', 'Left knee, 2021'], ['Doctor', '________________________________'], ['Hospital', '________________________________'], ['Insurance no.', '________________________________']].flatMap(([a, b], i) => [t(a, 5, 4.3 + i * 6.8, 24, 8.5), t(b, 29, 4.3 + i * 6.8, 54, 8.5, { bold: true }), ...(i < 6 ? [hline(1.5, 9.4 + i * 6.8, 83, 0.35)] : [])]),
    ]],
  }),
  card({
    id: 'pro-card-crew-pass', label: 'Event crew pass', audience: ['everyday', 'student', 'police'], presetId: 'a6',
    blurb: 'Lanyard badge with huge CREW lettering, photo and zones allowed', tags: ['volunteer', 'event pass', 'lanyard', 'all access', 'mela', 'festival', 'badge'],
    pages: () => [[
      back(105, 148, rc(4, 4, 97, 140, 1.2, 5) + rc(42.5, 8, 20, 4.5, 0.8, 2.2) + Array.from({ length: 17 }, (_, i) => pf(`M${4 + i * 5.7} 134L${6.85 + i * 5.7} 129L${9.7 + i * 5.7} 134Z`)).join('') + ps('M4 134H101', 0.8), 'Badge'),
      m('UTSAV COLLEGE FEST 2027', 8, 17, 89, 12, { bold: true, letterSpacing: 0.08 }), m('CREW', 6, 25.5, 93, 76, { bold: true, font: 'condensed', lineHeight: 1 }), ...photo(36.5, 54, 32, 36), m('Ritwik Banerjee', 7, 92, 91, 19, { bold: true }), m('Stage and sound team', 7, 100.5, 91, 11),
      ...['GATE', 'STAGE', 'GREEN\nROOM', 'FOOD', 'PRESS'].flatMap((z, i) => [box(9 + i * 17.6, 109, 16.2, 12, i < 4 ? 1.1 : 0.4), m(z, 9 + i * 17.6, i === 2 ? 111 : 113, 16.2, 9, { bold: true, lineHeight: 1.1, color: i < 4 ? BLACK : GREY })]), m('Pass no. 046   ·   12 to 14 February', 7, 123.5, 91, 9.5), m('Wear it at all times', 7, 136.5, 91, 10, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-conference-badge', label: 'Conference name badge', audience: ['everyday', 'government', 'advocate', 'teacher'], presetId: 'a6',
    blurb: 'Large first name to read from far, with the day’s programme on the back', tags: ['seminar', 'delegate', 'conference', 'name badge', 'workshop', 'speaker'],
    pages: () => {
      const geo = Array.from({ length: 12 }, (_, i) => Array.from({ length: 3 }, (__, r) => { const x = 4.5 + i * 8, y = 4 + r * 8, k = (i * 2 + r * 3) % 4; return k === 0 ? pf(`M${x} ${y}A8 8 0 0 1 ${x + 8} ${y + 8}H${x}Z`) : k === 1 ? ps(`M${x} ${y + 8}A8 8 0 0 1 ${x + 8} ${y}M${x + 4} ${y + 8}A4 4 0 0 1 ${x + 8} ${y + 4}`, 0.6) : k === 2 ? ci(x + 4, y + 4, 3, 0.7) : ps(`M${x} ${y}L${x + 8} ${y + 8}M${x + 4} ${y}L${x + 8} ${y + 4}M${x} ${y + 4}L${x + 4} ${y + 8}`, 0.6); }).join('')).join('');
      return [[
        back(105, 148, geo + ps('M4.5 30H100.5M4.5 144H100.5', 0.8), 'Geometric band'), t('NATIONAL SEMINAR ON\nWATER AND FARMING', 7, 35, 92, 13, { bold: true, lineHeight: 1.2 }), t('Dharwad  ·  17 and 18 September 2027', 7, 48, 92, 10.5), hline(7, 56, 91, 0.5),
        t('Savitri', 6, 62, 95, 48, { bold: true }), t('Hiremath', 7, 81, 92, 24), t('Assistant Professor, Soil Science\nKrishna Agricultural College, Bagalkot', 7, 94, 92, 11, { lineHeight: 1.35 }), rbox(7, 113, 44, 12, 6, 1.1), m('SPEAKER', 7, 116, 44, 14, { bold: true, letterSpacing: 0.1 }), t('Seat  A – 12\nLunch  Hall 2', 7, 129, 50, 12, { bold: true, lineHeight: 1.3 }), qr('SWF-2027-012', 68, 110, 30),
      ], [
        box(4.5, 4, 96, 140, 0.8), m('Programme, Day 1', 7, 9, 91, 20, { bold: true, font: 'serif' }), hline(4.5, 20, 96, 0.8),
        ...[['9:00', 'Registration and tea'], ['9:45', 'Opening session, Main Hall'], ['10:30', 'Talk: Saving every drop'], ['11:30', 'Tea break'], ['11:45', 'Panel: Farm ponds that work'], ['1:15', 'Lunch, Hall 2'], ['2:15', 'Group work and posters'], ['4:00', 'Field visit, buses at Gate 1'], ['7:30', 'Dinner and folk music']].flatMap(([a, b], i) => [rt(a, 6, 24 + i * 10.6, 15, 12, { bold: true }), t(b, 25, 24 + i * 10.6, 74, 12), hline(4.5, 31.2 + i * 10.6, 96, 0.35)]), vline(23, 20, 96, 0.35),
        t('Help desk  98765 43210\nWi-Fi  SEMINAR-GUEST', 9, 121, 88, 12, { bold: true, lineHeight: 1.45 }), t('Please return this badge at the exit.', 9, 135, 88, 10),
      ]];
    },
  }),
  card({
    id: 'pro-card-parking-pass', label: 'Vehicle parking pass', audience: ['everyday', 'government', 'police', 'shop'], presetId: 'greeting',
    blurb: 'Windscreen pass with a huge P, vehicle number and slot to read from far', tags: ['parking', 'vehicle pass', 'car', 'sticker', 'society', 'office gate'],
    pages: () => [[
      back(148, 105, rc(5, 5, 138, 95, 1.6, 6) + rc(11, 12, 46, 46, 3, 7) + ps('M64 12V93', 0.5) + Array.from({ length: 8 }, (_, i) => ps(`M${11 + i * 6} 78L${14 + i * 6} 92`, 2)).join('') + ps('M10 76H58', 0.8), 'Parking sign'), m('P', 11, 11.5, 46, 120, { bold: true, lineHeight: 1 }), m('SLOT  B2 – 47', 8, 62.5, 52, 19, { bold: true }),
      t('LAKEVIEW RESIDENTS’ COLONY', 69, 12, 72, 11, { bold: true }), t('Resident Parking 2027', 69, 18, 72, 15.5, { bold: true, font: 'serif' }), hline(69, 28, 68, 0.6), box(69, 33, 68, 19, 1.4), m('KA 05 AB 1234', 69, 37.5, 68, 24, { bold: true, font: 'condensed', letterSpacing: 0.04 }),
      ...[['Name', 'H. S. Manjunath'], ['Flat', '12, Block C'], ['Vehicle', 'White hatchback']].flatMap(([a, b], i) => [t(a, 69, 57 + i * 7.5, 18, 11), t(b, 88, 57 + i * 7.5, 50, 12, { bold: true })]), t('Valid till 31.12.2027', 69, 82, 46, 12.5, { bold: true }), t('Keep on the dashboard', 69, 89, 44, 9.5), qr('B2-47', 118, 78, 19),
    ]],
  }),
  card({
    id: 'pro-card-early-leave', label: 'School early-leave gate pass', audience: ['teacher', 'student'], presetId: 'greeting',
    blurb: 'Tear-off pass: one part stays in the office, one part goes to the guard', tags: ['gate pass', 'half day', 'short leave', 'chutti', 'school', 'counterfoil'],
    pages: () => [[
      back(148, 105, rc(4, 4, 140, 97, 0.9, 3) + ps('M52 4V101', 0.6, 'stroke-dasharray="1.5 1.8"') + `<path d="M49.5 4A2.5 2.5 0 0 0 54.5 4ZM49.5 101A2.5 2.5 0 0 1 54.5 101Z" fill="#fff" stroke="#000" stroke-width="0.9"/>`, 'Ticket'),
      t('OFFICE COPY', 8, 9, 42, 9.5, { bold: true, letterSpacing: 0.1 }), t('No. 0385', 8, 14, 42, 15, { bold: true }), ...['Student', 'Class', 'Out time', 'Taken by', 'Phone', 'Signature'].flatMap((a, i) => [t(a, 8, 25 + i * 12.3, 40, 9), hline(8, 34.5 + i * 12.3, 40, 0.35)]),
      t('GATE PASS', 59, 8, 60, 27, { bold: true, font: 'condensed' }), rt('No. 0385', 110, 10.5, 29, 13, { bold: true }), t('Permission to leave early', 59, 19, 80, 11), hline(59, 26, 80, 1.2),
      ...[['Student’s name', 59, 30, 80], ['Class and section', 59, 41.5, 38], ['Admission no.', 101, 41.5, 38], ['Date', 59, 53, 38], ['Time of leaving', 101, 53, 38], ['Reason', 59, 64.5, 80]].flatMap(([a, x, y, w]) => [t(a as string, x as number, y as number, w as number, 9), hline(x as number, (y as number) + 9.5, w as number, 0.35)]),
      t('Going with', 59, 77, 20, 9.5), ...['Father', 'Mother', 'Other'].flatMap((a, i) => [box(79 + i * 21, 77, 4, 4, 0.5), t(a, 84.5 + i * 21, 77, 16, 9.5)]), hline(59, 93, 24, 0.35), hline(87, 93, 24, 0.35), hline(115, 93, 24, 0.35), m('Parent', 59, 94, 24, 8.5), m('Class teacher', 87, 94, 24, 8.5), m('Principal', 115, 94, 24, 8.5),
    ]],
  }),

  /* ---------------- thank-you, loyalty and service cards ---------------- */
  card({
    id: 'pro-card-thank-you-order', label: 'Thank-you card for orders', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Slip into every parcel: thanks in front, rating stars and next-order offer behind', tags: ['small business', 'packaging', 'parcel', 'online shop', 'review', 'thank you', 'dhanyavaad'],
    pages: () => [[
      back(90, 55, ((g: string) => g + `<g transform="translate(90 55) rotate(180)">${g}</g>`)(at(6, 49, 0.75, sprig(5, 6.5, 6), -90) + at(6, 49, 0.75, sprig(5, 6.5, 6), 0) + ci(6, 49, 1.8, 0.6, '#fff')), 'Leaves'), m('Thank you', 8, 12.5, 74, 32, { font: 'serif', italic: true, bold: true }), m('for supporting a small Indian business', 10, 28.5, 70, 9.5), m('packed with care by Tara', 26, 34.5, 44, 9, { italic: true, font: 'serif' }),
    ], [
      box(3, 3, 84, 49, 0.6), m('Happy with your order?', 5, 6, 80, 13, { bold: true }), ...[0, 1, 2, 3, 4].map((i) => icon('star', 25.5 + i * 8, 13, 7, 7, { fill: '', stroke: BLACK, strokeW: 0.5 })), m('Colour the stars, take a photo and tag us.', 5, 21.5, 80, 8.5),
      rbox(9, 27, 72, 11, 2, 0.9, { dash: true }), m('10% OFF  ·  code TARA10', 9, 29.6, 72, 13.5, { bold: true }), m('on your next order, till 31 December 2027', 5, 39.3, 80, 8), m('Any problem? Message 98765 43210 before returning', 5, 44.5, 80, 8.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-loyalty', label: 'Chai / coffee loyalty card', audience: ['shop'], presetId: 'card',
    blurb: 'Ten cups to stamp, the tenth one is free', tags: ['loyalty', 'punch card', 'cafe', 'chai', 'stamp card', 'free cup'],
    pages: () => [[
      back(90, 55, rc(3, 3, 84, 49, 0.8, 4), 'Frame'), t('Kulhad & Co.', 7, 5.5, 50, 16, { bold: true, font: 'serif' }), rt('9 cups, then\n1 free!', 54, 5.5, 29, 9.5, { bold: true, lineHeight: 1.15 }), 
      ...Array.from({ length: 10 }, (_, i) => { const x = 7 + (i % 5) * 15.5, y = 16 + Math.floor(i / 5) * 15; return [art(svgDoc(100, 100, i === 9 ? pf('M14 26H86L76 90C75 94 72 96 68 96H32C28 96 25 94 24 90Z') + ps('M10 18H90', 7) : ps('M14 26H86L76 90C75 94 72 96 68 96H32C28 96 25 94 24 90Z', 4) + ps('M10 18H90', 5)), x, y, 13.5, 13.5, { name: 'Cup' }), m(i === 9 ? 'FREE' : `${i + 1}`, x, y + (i === 9 ? 5.7 : 4.8), 13.5, i === 9 ? 8 : 11, { bold: true, color: i === 9 ? WHITE : BLACK })]; }).flat(),
      m('One stamp for each cup  ·  Sector 17, Chandigarh', 5, 47, 80, 8),
    ]],
  }),
  card({
    id: 'pro-card-tiffin', label: 'Monthly tiffin / milk card', audience: ['shop', 'everyday'], presetId: 'a6',
    blurb: '31 day boxes for lunch and dinner ticks, rate and amount due', tags: ['tiffin', 'mess', 'doodh ka hisaab', 'milk card', 'newspaper', 'monthly', 'dabba'],
    pages: () => [[
      back(105, 148, rc(4, 4, 97, 140, 1, 4) + ps('M4 32H101M4 112.5H101', 0.7), 'Frame'), art(svgDoc(100, 100, ps('M22 30H78V48H22ZM20 48H80V68H20ZM22 68H78V90H22ZM26 30C26 20 74 20 74 30M16 36V80M84 36V80M16 80H22M84 80H78M36 20V10H64V20', 4)), 9, 8, 20, 20, { name: 'Tiffin' }), t('Maa Ki Rasoi', 33, 8, 66, 21, { bold: true, font: 'serif' }), t('Ghar ka khana  ·  98765 43210', 33, 17.5, 66, 10.5), t('Month ______________  20____', 33, 24, 66, 10.5, { bold: true }),
      ...Array.from({ length: 31 }, (_, i) => { const x = 8 + (i % 6) * 15, y = 36 + Math.floor(i / 6) * 12.5; return [box(x, y, 14, 11.5, 0.45), t(`${i + 1}`, x + 0.8, y + 0.9, 6, 10, { bold: true }), box(x + 8.4, y + 1.3, 4.6, 3.8, 0.35), box(x + 8.4, y + 6.2, 4.6, 3.8, 0.35), t('L', x + 6, y + 1.5, 4, 7.5), t('D', x + 5.8, y + 6.4, 4, 7.5)]; }).flat(), t('L = lunch\nD = dinner\nPut a cross on leave days', 25, 99, 72, 8.5, { lineHeight: 1.25 }),
      t('Name ________________________________', 9, 116, 90, 11), t('Meals ______  x  Rs. ______  =  Rs. __________', 9, 124.5, 90, 11), t('Paid on ____________      Sign ____________', 9, 133, 90, 11),
    ]],
  }),
  card({
    id: 'pro-card-service-reminder', label: 'Vehicle service reminder', audience: ['shop', 'everyday'], presetId: 'card',
    blurb: 'Garage card with kilometre dial and what to change at the next service', tags: ['garage', 'bike service', 'mechanic', 'oil change', 'car wash', 'gaadi'],
    pages: () => [[
      back(90, 55, ps('M6 37A18 18 0 1 1 36 37', 1.4) + Array.from({ length: 11 }, (_, i) => { const a = ((146 + i * 24.8) * Math.PI) / 180; return ps(`M${n2(21 + 15.5 * Math.cos(a))} ${n2(27 + 15.5 * Math.sin(a))}L${n2(21 + (i % 5 ? 13.5 : 12) * Math.cos(a))} ${n2(27 + (i % 5 ? 13.5 : 12) * Math.sin(a))}`, 0.7); }).join('') + ps('M21 27L31 20', 1.3) + ci(21, 27, 2.2, 0, '#000') + ps('M42 5V50', 0.5), 'Dial'), m('NEXT SERVICE AT', 3, 39, 36, 8, { bold: true }), m('________ km', 3, 43.5, 36, 12, { bold: true }),
      t('Singh Auto Garage', 45, 4.5, 43, 12.5, { bold: true }), t('Two and four wheelers, Patiala', 45, 10, 43, 7.5), t('Vehicle no. _______________\nDone on ____ / ____ / 20____\nKm now ________________', 45, 15.5, 42, 8.5, { lineHeight: 1.5 }),
      ...['Engine oil', 'Filter', 'Brakes', 'Battery', 'Tyre air', 'Wash'].flatMap((a, i) => [box(45 + (i % 2) * 21, 31.5 + Math.floor(i / 2) * 4.4, 3, 3, 0.4), t(a, 49.5 + (i % 2) * 21, 31.2 + Math.floor(i / 2) * 4.4, 17, 8.5)]), t('98765 43210', 45, 45.5, 42, 12.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-pet-health', label: 'Pet vaccination card', audience: ['everyday', 'shop'], presetId: 'a6',
    blurb: 'Pet details with a vaccine, date and next-due table for the vet to sign', tags: ['pet', 'dog vaccine', 'cat', 'vet', 'rabies', 'deworming', 'pashu chikitsa'],
    pages: () => [[
      back(105, 148, rc(4, 4, 97, 140, 1.1, 6), 'Frame'), pic(P.paw, 9, 9, 20, 'Paw'), t('Pet Health Card', 33, 9, 66, 22, { bold: true, font: 'serif' }), t('Dr. Paws Clinic, Coimbatore\n98765 43210', 33, 18.5, 66, 10, { lineHeight: 1.3 }),
      box(74, 33, 23, 27, 0.5), m('Photo', 74, 44.5, 23, 10, { color: INK2 }), ...[['Name', 'Bruno'], ['Breed', 'Labrador, male'], ['Born', '12 January 2027'], ['Owner', 'Karthik Selvam']].flatMap(([a, b], i) => [t(a, 9, 34 + i * 7, 16, 10.5), t(b, 25, 33.8 + i * 7, 48, 11, { bold: true }), hline(25, 39 + i * 7, 46, 0.35)]),
      fill(8, 65, 89, 8), ...[['Vaccine', 8, 31], ['Given on', 39, 20], ['Next due', 59, 20], ['Vet sign', 79, 18]].map(([a, x, w]) => m(a as string, x as number, 66.7, w as number, 10, { bold: true, color: WHITE })), box(8, 65, 89, 64, 0.7), ...[39, 59, 79].map((x) => vline(x, 73, 56, 0.35)), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => (i ? [hline(8, 73 + i * 8, 89, 0.35)] : [])), ...['Anti-rabies', 'Multi-vaccine 1', 'Multi-vaccine 2', 'Booster', 'Deworming', '', ''].filter(Boolean).map((a, i) => t(a, 10, 75 + i * 8, 29, 10.5)),
      m('Your vet will decide the right vaccines and dates.', 8, 132, 89, 9.5), m('Weight today  ________ kg', 8, 137, 89, 10, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-recipe', label: 'Recipe card', audience: ['everyday', 'kids'], presetId: 'photo-4x6',
    blurb: 'Kitchen tile border with time, serves, ingredients and steps', tags: ['recipe', 'khana', 'cooking', 'rasoi', 'kitchen', 'vyanjan'],
    pages: () => {
      const tile = (x: number, y: number) => at(x, y, 1, rc(-4, -4, 8, 8, 0.4) + `<path d="${petalD(0, 0, 0.4, 3.4, 4, 1, Math.PI / 4)}" fill="#000"/>` + ci(0, 0, 0.9, 0, '#fff') + ps('M-4 0A4 4 0 0 0 0 -4M4 0A4 4 0 0 1 0 4', 0.35));
      return [[
        back(102, 152, Array.from({ length: 12 }, (_, i) => tile(7 + i * 8, 8) + tile(7 + i * 8, 144)).join('') + rc(3, 12, 96, 128, 0.5), 'Tiles'), pic(Q.cloche, 8, 16, 18, 'Dish'), t('Dadi’s Rajma', 29, 16, 69, 23, { bold: true, font: 'serif' }), t('from the kitchen of  Pushpa Malhotra', 29, 26.5, 69, 9.5, { italic: true, font: 'serif' }),
        ...[['Soak', 'overnight'], ['Cook', '50 min'], ['Serves', '4']].flatMap(([a, b], i) => [box(8 + i * 29, 36, 28, 11, 0.45), m(a, 8 + i * 29, 37, 28, 8.5), m(b, 8 + i * 29, 40.8, 28, 11, { bold: true })]),
        t('You need', 8, 51, 38, 13, { bold: true }), t('1½ cups rajma\n2 onions, chopped\n3 tomatoes, puree\n1 tbsp ginger-garlic\n2 tsp rajma masala\n1 tsp jeera\n3 tbsp oil or ghee\nSalt, red chilli\nFresh coriander', 8, 58, 39, 10.5, { lineHeight: 1.5 }), vline(48, 52, 64, 0.35),
        t('Method', 51, 51, 46, 13, { bold: true }), t('1. Pressure cook soaked rajma with salt till very soft.\n2. Brown the onions in hot ghee with jeera.\n3. Add ginger-garlic, then tomato and spices. Cook till oil shows.\n4. Add rajma with its water and mash a few.\n5. Simmer 20 minutes.', 51, 58, 46, 10, { lineHeight: 1.38 }),
        rbox(8, 120, 86, 15, 2, 0.5, { dash: true }), t('Secret: one tea bag in the cooker gives a deep brown colour. Serve with jeera rice.', 11, 122.5, 80, 9.5, { lineHeight: 1.35, italic: true, font: 'serif' }),
      ]];
    },
  }),

  /* ---------------- table cards ---------------- */
  card({
    id: 'pro-card-place-tent', label: 'Folded name place card', audience: ['everyday', 'government'], presetId: 'a6',
    blurb: 'Fold on the line to stand on a wedding or meeting table, name on both sides', tags: ['place card', 'name plate', 'seating', 'wedding table', 'tent card', 'dinner'],
    pages: () => {
      const half = ps('M10 84H95V138H10Z', 0.5) + at(52.5, 91, 0.62, sprig(5, 7, 7), 0) + at(52.5, 91, 0.62, sprig(5, 7, 7), 180) + ci(52.5, 91, 2, 0.6, '#fff') + at(52.5, 131, 0.62, sprig(5, 7, 7), 0) + at(52.5, 131, 0.62, sprig(5, 7, 7), 180) + ci(52.5, 131, 2, 0.6, '#fff') + ps('M13 87H24M13 87V98M92 87H81M92 87V98M13 135H24M13 135V124M92 135H81M92 135V124', 0.9);
      return [[
        back(105, 148, half + `<g transform="rotate(180 52.5 74)">${half}</g>` + ps('M0 74H6M99 74H105', 0.5) + ps('M8 74H97', 0.4, 'stroke-dasharray="2 2"'), 'Fold card'), m('Sunita Mausi', 13, 101.5, 79, 27, { font: 'serif', italic: true, bold: true }), m('Table 4  ·  Bride’s family', 13, 115.5, 79, 10.5), flip('Sunita Mausi', 52.5, 148 - 107.3, 79, 27, { font: 'serif', italic: true, bold: true }), flip('Table 4  ·  Bride’s family', 52.5, 148 - 117.6, 79, 10.5),
      ]];
    },
  }),
  card({
    id: 'pro-card-table-number', label: 'Restaurant table number', audience: ['shop'], presetId: 'a6',
    blurb: 'Large table number in a cornered frame, with a QR code for the menu', tags: ['restaurant', 'table number', 'dhaba', 'menu qr', 'cafe', 'hotel'],
    pages: () => [[
      back(105, 148, rc(5, 5, 95, 138, 1.4) + ps('M9 16V9H16M96 16V9H89M9 132V139H16M96 132V139H89', 0.9) + ps('M12 92H93', 0.5), 'Frame'), m('TABLE', 10, 14, 85, 20, { bold: true, letterSpacing: 0.5 }), m('7', 10, 27.5, 85, 176, { bold: true, font: 'condensed', lineHeight: 1 }),
      qr('https://example.com/menu', 12, 99, 35), t('Scan for\nthe menu', 52, 100, 44, 19, { bold: true, lineHeight: 1.1 }), t('Call the waiter and tell\nyour table number', 52, 117, 44, 10.5, { lineHeight: 1.3 }), t('Spice Courtyard, Kochi', 52, 128, 44, 9.5, { bold: true }),
    ]],
  }),
  card({
    id: 'pro-card-reserved', label: 'Reserved table tent', audience: ['shop', 'everyday', 'government'], presetId: 'greeting',
    blurb: 'Folds into a long tent: RESERVED on both sides with name and time', tags: ['reserved', 'booking', 'arakshit', 'restaurant', 'function', 'vip seat'],
    pages: () => {
      const side = rc(6, 58, 136, 41, 1.2) + rc(8, 60, 132, 37, 0.4) + [0, 1].map((i) => `<g transform="${i ? 'translate(148 0) scale(-1 1)' : ''}">${[0, 1, 2, 3].map((k) => ps(`M8 ${n2(78.5 - 16 + k * 4)}L${n2(24 - k * 4)} 78.5L8 ${n2(78.5 + 16 - k * 4)}`, 0.7)).join('')}</g>`).join('');
      return [[
        back(148, 105, side + `<g transform="rotate(180 74 52.5)">${side}</g>` + ps('M0 52.5H148', 0.4, 'stroke-dasharray="2 2"'), 'Tent'), m('RESERVED', 24, 65, 100, 36, { bold: true, font: 'serif', letterSpacing: 0.08 }), m('Dr. Pillai and family  ·  8:30 pm  ·  6 guests', 26, 84.5, 96, 12), flip('RESERVED', 74, 105 - 72.3, 100, 36, { bold: true, font: 'serif', letterSpacing: 0.08 }), flip('Dr. Pillai and family  ·  8:30 pm  ·  6 guests', 74, 105 - 86.9, 96, 12),
      ]];
    },
  }),
  card({
    id: 'pro-card-wifi', label: 'Guest Wi-Fi card', audience: ['shop', 'everyday'], presetId: 'a6',
    blurb: 'For hotels, clinics and homes: join by QR code or read the password', tags: ['wifi', 'internet', 'password', 'homestay', 'hotel', 'cafe'],
    pages: () => [[
      back(105, 148, rc(5, 5, 95, 138, 0.6, 8) + [44, 33, 22].map((q) => ps(`M${n2(52.5 - q * 0.766)} ${n2(58 - q * 0.643)}A${q} ${q} 0 0 1 ${n2(52.5 + q * 0.766)} ${n2(58 - q * 0.643)}`, 4)).join('') + ci(52.5, 52, 4.5, 0, '#000'), 'Wi-Fi waves'),
      m('Free Wi-Fi', 8, 60, 89, 32, { bold: true }), qr('WIFI:T:WPA;S:Palm Grove Guest;P:coconut2027;;', 33, 76, 39), rbox(12, 118, 81, 20, 3, 0.9), t('Name\nPassword', 16, 120.5, 22, 11.5, { lineHeight: 1.6 }), t('Palm Grove Guest\ncoconut2027', 39, 120.5, 53, 12.5, { bold: true, lineHeight: 1.47 }),
    ]],
  }),

  /* ---------------- greeting cards ---------------- */
  card({
    id: 'pro-card-diwali', label: 'Diwali greeting card', audience: ['everyday', 'shop', 'kids'], presetId: 'greeting',
    blurb: 'Half rangoli with a row of lit diyas and hanging lanterns', tags: ['diwali', 'deepavali', 'दीपावली', 'diya', 'rangoli', 'festival', 'tyohar'],
    pages: () => {
      const d = P.diya;
      const lantern = (x: number, l: number) => ps(`M${x} 6V${6 + l}`, 0.5) + at(x, 6 + l, 1, ps('M-3 0H3L6 6L3 12H-3L-6 6ZM-3 0L0 6L-3 12M3 0L0 6L3 12M-6 6H6M-2 12V16M0 12V17.5M2 12V16', 0.6));
      return [[
        back(148, 105, `<defs><clipPath id="dw"><rect x="6" y="6" width="136" height="93"/></clipPath></defs><g clip-path="url(#dw)">${mandala(74, 99, 42, 0.45)}</g>` + ci(74, 99, 21, 0, '#fff') + rc(6, 6, 136, 93, 0.9) + [[17, 9], [30, 20], [118, 20], [131, 9]].map(([x, l]) => lantern(x, l)).join('') + at(61.5, 74, 0.25, d) + at(33 - 17, 82, 0.15, d) + at(117, 82, 0.15, d), 'Rangoli and diyas'),
        m('शुभ दीपावली', 36, 11, 76, 33, { bold: true, font: 'serif' }), m('May your home be full of light, sweets and laughter', 44, 29, 60, 11.5, { lineHeight: 1.3 }), m('With love, the Bansal family', 34, 43, 80, 11, { italic: true, font: 'serif', bold: true }),
      ]];
    },
  }),
  card({
    id: 'pro-card-eid', label: 'Eid greeting card', audience: ['everyday', 'shop'], presetId: 'greeting',
    blurb: 'Domes, minarets and a crescent under an arch with hanging lamps', tags: ['eid', 'eid mubarak', 'ramzan', 'id', 'festival', 'mubarak'],
    pages: () => {
      const dome = (x: number, w: number, y: number, h: number) => ps(`M${x - w / 2} ${y}C${x - w * 0.72} ${y - h * 0.55} ${x - w * 0.12} ${y - h * 0.75} ${x} ${y - h}C${x + w * 0.12} ${y - h * 0.75} ${x + w * 0.72} ${y - h * 0.55} ${x + w / 2} ${y}Z`, 0.9) + ps(`M${x} ${y - h}V${y - h - 4}`, 0.7);
      const arch = (x: number, y: number, w: number, h: number) => ps(`M${x} ${y}V${y - h * 0.6}C${x} ${y - h * 0.85} ${x + w * 0.4} ${y - h * 0.9} ${x + w / 2} ${y - h}C${x + w * 0.6} ${y - h * 0.9} ${x + w} ${y - h * 0.85} ${x + w} ${y - h * 0.6}V${y}Z`, 0.7);
      const tower = (x: number) => rc(x - 2.5, 50, 5, 44, 0.9) + ps(`M${x - 4} 62H${x + 4}M${x - 4} 50H${x + 4}M${x - 2.5} 78H${x + 2.5}`, 0.9) + dome(x, 5, 50, 7);
      return [[
        back(148, 105, rc(6, 6, 136, 93, 0.5) + rc(8.5, 8.5, 131, 88, 1) + rc(20, 74, 46, 20, 0.9) + dome(43, 24, 74, 18) + dome(26.5, 9, 74, 8) + dome(59.5, 9, 74, 8) + arch(37, 94, 12, 15) + arch(24, 94, 7, 11) + arch(55, 94, 7, 11) + tower(15) + tower(71) + ps('M8.5 94H82', 1) + pf('M47 14A12 12 0 1 0 56 33A10 10 0 1 1 47 14Z') + pf(starD(57, 19, 3, 1.3)) + [[96, 10], [116, 16], [131, 8]].map(([x, l]) => ps(`M${x} 8.5V${8.5 + l}`, 0.5) + at(x, 8.5 + l, 1, ps('M-2 0H2L4.5 4L3 11H-3L-4.5 4ZM-4.5 4H4.5M0 4V11M-2 11L0 14L2 11', 0.6))).join(''), 'Mosque skyline'),
        m('Eid\nMubarak', 79, 39, 60, 29, { bold: true, font: 'serif', lineHeight: 1.02 }), hline(99, 66, 20, 0.7), m('Wishing you peace, good health and a table full of seviyan.', 84, 70, 50, 10.5, { lineHeight: 1.3 }), m('Ayaan and Zoya', 84, 86.5, 50, 10.5, { bold: true }),
      ]];
    },
  }),
  card({
    id: 'pro-card-birthday', label: 'Birthday greeting card', audience: ['everyday', 'kids'], presetId: 'greeting',
    blurb: 'Layered cake with candles, balloons and confetti, ready for a name', tags: ['birthday', 'janamdin', 'cake', 'happy birthday', 'wish', 'balloon'],
    pages: () => {
      const bal = (x: number, y: number, s: number, f: boolean) => ps(`M${x} ${y + 9 * s}C${x - 4} ${y + 16 * s} ${x + 4} ${y + 20 * s} ${x} ${y + 30 * s}`, 0.5) + `<ellipse cx="${x}" cy="${y}" rx="${7 * s}" ry="${9 * s}" fill="${f ? '#000' : '#fff'}" stroke="#000" stroke-width="0.8"/>` + ps(`M${x - 3.5 * s} ${y - 3 * s}C${x - 3 * s} ${y - 5 * s} ${x - 1.5 * s} ${y - 6 * s} ${x} ${y - 6 * s}`, 0.7).replace(/#000/g, f ? '#fff' : '#000');
      let conf = '';
      for (let i = 0; i < 46; i += 1) { const x = 9 + ((i * 37) % 130), y = 9 + ((i * 53) % 18); conf += i % 3 === 0 ? ci(x, y, 0.8, 0, '#000') : at(x, y, 1, i % 3 === 1 ? ps('M-1.5 0H1.5', 0.8) : ps('M-1.5 0Q-0.7 -1.5 0 0T1.5 0', 0.5), i * 41); }
      return [[
        back(148, 105, conf + bal(17, 48, 1.1, false) + bal(31, 42, 0.95, true) + bal(42, 52, 0.85, false) + ps('M6 99H142', 1.1), 'Balloons and confetti'), pic(Q.cake, 90, 41, 56, 'Cake'),
        m('Happy', 50, 33, 46, 28, { bold: true, font: 'casual' }), m('Birthday', 48, 45, 50, 28, { bold: true, font: 'casual' }), m('Aarush!', 50, 58.5, 46, 24, { font: 'casual' }), t('You are 6 today. Eat cake first, count later.', 8, 83, 84, 11.5), t('Love, Nani and Nanu', 8, 91, 70, 12, { bold: true }),
      ]];
    },
  }),
  card({
    id: 'pro-card-rakhi', label: 'Raksha Bandhan card', audience: ['everyday', 'kids'], presetId: 'greeting',
    blurb: 'A large decorated rakhi with its thread tied across the card', tags: ['rakhi', 'raksha bandhan', 'रक्षाबंधन', 'bhai', 'behen', 'brother', 'sister'],
    pages: () => {
      const thread = (s: number) => ps(`M74 ${40 + s}C50 ${34 + s} 30 ${46 + s} 6 ${40 + s}M74 ${40 + s}C98 ${46 + s} 118 ${34 + s} 142 ${40 + s}`, 0.8);
      const beads = [22, 30, 38, 110, 118, 126].map((x) => ci(x, 40, 2.6, 0.8, '#fff') + ci(x, 40, 0.9, 0, '#000')).join('');
      return [[
        back(148, 105, rc(6, 6, 136, 93, 0.5, 5) + thread(-1.5) + thread(0) + thread(1.5) + beads + ci(74, 40, 27, 0, '#fff') + mandala(74, 40, 27, 0.5) + [0, 1, 2, 3, 4, 5].map((i) => ps(`M${12.5 + i * 1.5} 52L${11.5 + i * 1.5} 60M${128 + i * 1.5} 52L${129 + i * 1.5} 60`, 0.5)).join('') + ps('M16.2 41.5V49M131.8 38.5V49', 0.8) + rc(12, 49, 8.5, 3, 0.7) + rc(127.5, 49, 8.5, 3, 0.7), 'Rakhi'),
        m('Raksha Bandhan', 10, 70, 128, 29, { bold: true, font: 'serif', italic: true }), m('प्यारे भैया, धागा कच्चा है पर रिश्ता पक्का है।', 12, 83, 124, 13), m('तुम्हारी बहन, गुड़िया', 12, 90.5, 124, 11.5, { bold: true }),
      ]];
    },
  }),
  card({
    id: 'pro-card-congratulations', label: 'Congratulations card', audience: ['everyday', 'student', 'teacher'], presetId: 'greeting',
    blurb: 'Sunburst lines exploding from a bold title, for results, jobs and new homes', tags: ['congratulations', 'badhai', 'बधाई', 'result', 'new job', 'promotion'],
    pages: () => {
      const rays = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * TAU; const c = Math.cos(a), sn = Math.sin(a); const edge = Math.min(68 / Math.max(0.001, Math.abs(c)), 46.5 / Math.max(0.001, Math.abs(sn))); const r0 = 1 / Math.sqrt((c / 57) ** 2 + (sn / 27) ** 2); const r1 = i % 2 ? edge : r0 + (edge - r0) * 0.55; return r1 > r0 ? `M${n2(74 + r0 * c)} ${n2(52.5 + r0 * sn)}L${n2(74 + r1 * c)} ${n2(52.5 + r1 * sn)}` : ''; }).join('');
      return [[
        back(148, 105, ps(rays, 0.9) + '<ellipse cx="74" cy="52.5" rx="54" ry="24.5" fill="none" stroke="#000" stroke-width="1.2"/>', 'Sunburst'), m('बधाई हो!', 28, 32.5, 92, 20, { bold: true }), m('CONGRATULATIONS', 21, 43, 106, 30, { bold: true, font: 'condensed', letterSpacing: 0.03 }), m('Pallavi, you cleared it! So proud of you.', 28, 57, 92, 12.5), m('From everyone at home', 40, 64.5, 68, 11, { italic: true, font: 'serif' }),
      ]];
    },
  }),
  card({
    id: 'pro-card-new-year', label: 'New Year greeting card', audience: ['everyday', 'shop', 'government'], presetId: 'greeting',
    blurb: 'Fireworks over giant year numbers, also fits a shop’s customer greeting', tags: ['new year', 'naya saal', 'नव वर्ष', '2028', 'firework', 'greeting'],
    pages: () => {
      const fw = (x: number, y: number, R: number, n: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const q = i % 2 ? R : R * 0.72; return ps(`M${n2(x + R * 0.25 * Math.cos(a))} ${n2(y + R * 0.25 * Math.sin(a))}L${n2(x + q * Math.cos(a))} ${n2(y + q * Math.sin(a))}`, 0.6) + ci(x + (q + 1.3) * Math.cos(a), y + (q + 1.3) * Math.sin(a), 0.6, 0, '#000'); }).join('');
      return [[
        back(148, 105, fw(30, 25, 13, 20) + fw(74, 20, 10, 16) + fw(118, 25, 13, 22) + fw(54, 32, 6, 12) + fw(94, 34, 6, 12) + ps('M6 99H142', 1.2), 'Fireworks'), m('2028', 6, 37, 136, 118, { bold: true, font: 'condensed', lineHeight: 1, letterSpacing: 0.04 }), m('नव वर्ष की शुभकामनाएँ  ·  Happy New Year', 8, 82, 132, 14, { bold: true }), m('Thank you for your trust. Wishing you a year of good health and good business.', 8, 90, 132, 10.5),
      ]];
    },
  }),
  card({
    id: 'pro-card-condolence', label: 'Condolence card', audience: ['everyday', 'government'], presetId: 'greeting',
    blurb: 'A single lily and quiet wording for a family in grief', tags: ['condolence', 'shradhanjali', 'श्रद्धांजलि', 'shok sandesh', 'sympathy', 'rip'],
    pages: () => {
      const lily = ps('M30 97C31 78 33 62 38 46M38 46C28 42 22 30 24 16C33 20 39 32 38 46ZM38 46C37 32 41 20 48 11C53 22 48 38 38 46ZM38 46C44 34 54 27 65 27C63 39 50 47 38 46ZM38 46C27 50 17 47 12 39C22 34 33 38 38 46ZM38 46L46 33M38 46L42 30M38 46L50 37', 0.7) + ci(46.5, 32, 1, 0, '#000') + ci(42.3, 29, 1, 0, '#000') + ci(51, 36.3, 1, 0, '#000') + ps('M31 82C40 80 50 70 54 58C42 60 33 70 31 82ZM31 82C38 76 45 68 54 58M30.5 90C22 86 15 77 13 66C23 69 30 79 30.5 90ZM30.5 90C25 82 19 74 13 66', 0.7);
      return [[
        back(148, 105, lily + ps('M74 20V88', 0.5), 'Lily'), t('With deepest\nsympathy', 82, 20, 60, 24, { font: 'serif', italic: true, lineHeight: 1.15 }), t('We share your sorrow at the passing of', 82, 42, 58, 11, { lineHeight: 1.4 }), t('Shri Gopinath Menon', 82, 54, 60, 15, { bold: true, font: 'serif' }), t('May his kindness stay with you and give you strength in the days ahead.', 82, 62.5, 57, 11, { lineHeight: 1.4 }), t('The Warrier family', 82, 83, 58, 11, { bold: true }),
      ]];
    },
  }),
  card({
    id: 'pro-card-shagun', label: 'Shagun / wedding gift card', audience: ['everyday', 'shop'], presetId: 'greeting',
    blurb: 'Kalash with coconut and mango leaves, blessing in Hindi and a line for the amount', tags: ['shagun', 'शगुन', 'wedding gift', 'lifafa', 'shaadi', 'ashirwad', 'vivah'],
    pages: () => {
      const kalash = ps('M30 52C14 60 14 84 34 92H66C86 84 86 60 70 52ZM32 52C32 47 34 46 30 42H70C66 46 68 47 68 52M36 92V97H64V92M20 68H80M21 76H79', 2.4) + [-60, -36, -12, 12, 36, 60].map((a) => at(50, 42, 1, ps('M0 0C-6 -8 -6 -18 0 -27C6 -18 6 -8 0 0ZM0 0V-22', 2), a)).join('') + `<path d="M50 4C60 10 63 20 60 30C57 36 43 36 40 30C37 20 40 10 50 4Z" fill="#fff" stroke="#000" stroke-width="2.4"/>` + ps('M50 4L48 0M50 4L53 0M45 14C44 20 44 24 45 29M55 14C56 20 56 24 55 29', 1.8) + pf(petalD(50, 72, 0.5, 3.6, 8, 1));
      return [[
        back(148, 105, rc(5, 5, 138, 95, 0.5) + around(148, 105, 8.5, 5, (x, y, a, i) => at(x, y, 1, i % 2 ? pf('M-1.7 0L0 -1.7L1.7 0L0 1.7Z') : ci(0, 0, 1.3, 0.5), a), 1) + rc(12, 12, 124, 81, 1), 'Gota border'), pic(kalash, 17, 27, 50, 'Kalash'),
        m('शुभ विवाह', 68, 18, 66, 29, { bold: true, font: 'serif' }), hline(86, 34, 30, 0.6), m('सदा सुखी रहो, साथ रहो,\nहँसते-मुस्कुराते रहो।', 68, 37.5, 66, 13, { lineHeight: 1.4 }), t('To      Megha and Siddharth', 74, 56, 60, 11.5, { bold: true }), hline(74, 62.5, 57, 0.35), t('From  Chachaji and Chachiji', 74, 66, 60, 11.5, { bold: true }), hline(74, 72.5, 57, 0.35), rbox(74, 77, 57, 11, 5.5, 0.9), m('Shagun  Rs. 1,101 /-', 74, 79.7, 57, 13, { bold: true }),
      ]];
    },
  }),
];
