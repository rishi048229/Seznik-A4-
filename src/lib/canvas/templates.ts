import { LABEL_PAPER } from '../paper-features';
import { makeCode, makeLine, makeShape } from './factory';
import { newDoc, presetById } from './pages';
import { EXTRA_TEMPLATES } from './templates-extra';
import { EXTRA_STUDY_TEMPLATES } from './templates-extra-study';
import { LEGAL_TEMPLATES } from './templates-legal';
import { OFFICE_TEMPLATES } from './templates-office';
import { PRO_CARDS } from './templates-pro-cards';
import { PRO_CERTIFICATES } from './templates-pro-certificates';
import { PRO_FORMS } from './templates-pro-forms';
import { PRO_KIDS } from './templates-pro-kids';
import { PRO_LEGAL } from './templates-pro-legal';
import { PRO_NOTICES } from './templates-pro-notices';
import { PRO_OFFICE } from './templates-pro-office';
import { PRO_POSTERS } from './templates-pro-posters';
import { PRO_SHOP } from './templates-pro-shop';
import { PRO_STUDY } from './templates-pro-study';
import { PUBLIC_TEMPLATES } from './templates-public';
import { SCHOOL_TEMPLATES } from './templates-school';
import { BLACK, box, fill, GREY, hline, INK2, make, t, WHITE, type Audience, type CanvasTemplate, type TemplateCategory } from './template-kit';
import type { El } from './types';

export type { Audience, CanvasTemplate, TemplateCategory } from './template-kit';

const CLASSIC: CanvasTemplate[] = [
  {
    id: 'sale-ad',
    label: 'Sale ad',
    category: 'Shop & offers',
    audience: ['shop'],
    presetId: 'a4',
    blurb: 'Big discount poster with a QR',
    build: () =>
      make('a4', 'Sale ad', [
        makeShape({ kind: 'rect', x: 0, y: 0, w: 210, h: 70, fill: BLACK }),
        t('MEGA SALE', 10, 14, 190, 58, { bold: true, color: WHITE, align: 'center', letterSpacing: 0.04 }),
        t('This weekend only', 10, 48, 190, 20, { color: WHITE, align: 'center' }),
        makeShape({ kind: 'burst', x: 52, y: 82, w: 106, h: 106, fill: BLACK }),
        t('UP TO', 62, 114, 86, 20, { color: WHITE, align: 'center', bold: true }),
        t('50%', 62, 124, 86, 66, { color: WHITE, align: 'center', bold: true }),
        t('OFF', 62, 154, 86, 28, { color: WHITE, align: 'center', bold: true }),
        t('On all items in store', 10, 198, 190, 24, { align: 'center', bold: true }),
        makeLine({ x: 30, y: 226, w: 150, h: 3, strokeW: 0.8 }),
        t('Shop name · Market road, City', 10, 234, 190, 16, { align: 'center' }),
        t('Call / WhatsApp: 98765 43210', 10, 246, 190, 16, { align: 'center', bold: true }),
        makeCode({ kind: 'qr', value: 'https://', x: 80, y: 258, w: 30, h: 30 }),
        t('Scan for the full offer list', 116, 268, 80, 11, { color: GREY }),
      ]),
  },
  {
    id: 'shop-offer',
    label: 'Shop offer',
    category: 'Shop & offers',
    audience: ['shop'],
    presetId: 'a5',
    blurb: 'Half-sheet offer for the counter',
    build: () =>
      make('a5', 'Shop offer', [
        makeShape({ kind: 'round', x: 6, y: 6, w: 136, h: 198, fill: '', stroke: BLACK, strokeW: 1.6, radius: 8 }),
        t('SPECIAL OFFER', 12, 20, 124, 30, { bold: true, align: 'center' }),
        makeLine({ x: 30, y: 48, w: 88, h: 3 }),
        t('Buy 1', 12, 64, 124, 26, { align: 'center' }),
        t('GET 1', 12, 78, 124, 62, { bold: true, align: 'center' }),
        t('FREE', 12, 112, 124, 44, { bold: true, align: 'center', shadow: true }),
        t('Valid till 31 Dec', 12, 160, 124, 15, { align: 'center', color: GREY }),
        t('Shop name · Phone', 12, 184, 124, 14, { align: 'center', bold: true }),
      ]),
  },
  {
    id: 'menu',
    label: 'Menu card',
    category: 'Shop & offers',
    audience: ['shop'],
    presetId: 'a4',
    blurb: 'Two-column menu with prices',
    build: () => {
      const items = (x: number, y: number, rows: [string, string][]): El[] =>
        rows.flatMap(([name, price], i) => [
          t(name, x, y + i * 15, 62, 15),
          t(price, x + 62, y + i * 15, 24, 15, { align: 'right', bold: true }),
        ]);
      return make('a4', 'Menu', [
        t('THE KITCHEN', 10, 14, 190, 46, { bold: true, align: 'center', font: 'serif' }),
        t('Fresh · Hot · Homemade', 10, 38, 190, 16, { align: 'center', color: GREY, italic: true }),
        makeLine({ x: 20, y: 52, w: 170, h: 3, strokeW: 1.2 }),
        t('STARTERS', 15, 62, 90, 22, { bold: true }),
        ...items(15, 80, [['Paneer tikka', '₹180'], ['Veg spring roll', '₹120'], ['Crispy corn', '₹110'], ['Hara bhara kabab', '₹130']]),
        t('MAINS', 112, 62, 90, 22, { bold: true }),
        ...items(112, 80, [['Dal makhani', '₹160'], ['Paneer butter masala', '₹210'], ['Veg biryani', '₹170'], ['Butter naan', '₹35']]),
        t('DESSERTS', 15, 150, 90, 22, { bold: true }),
        ...items(15, 168, [['Gulab jamun', '₹60'], ['Ice cream', '₹70']]),
        t('DRINKS', 112, 150, 90, 22, { bold: true }),
        ...items(112, 168, [['Masala chai', '₹20'], ['Cold coffee', '₹80']]),
        makeLine({ x: 20, y: 262, w: 170, h: 3 }),
        t('Open daily 11 am – 11 pm · 98765 43210', 10, 270, 190, 14, { align: 'center', color: GREY }),
      ]);
    },
  },
  {
    id: 'event-poster',
    label: 'Event poster',
    category: 'Posters & invites',
    audience: ['everyday', 'teacher', 'student'],
    presetId: 'a4',
    blurb: 'Framed poster with date and venue',
    build: () =>
      make('a4', 'Event poster', [
        makeShape({ kind: 'rect', x: 8, y: 8, w: 194, h: 281, fill: '', stroke: BLACK, strokeW: 2 }),
        makeShape({ kind: 'rect', x: 13, y: 13, w: 184, h: 271, fill: '', stroke: BLACK, strokeW: 0.5 }),
        t('LIVE', 20, 30, 170, 26, { align: 'center', letterSpacing: 0.3 }),
        t('Music Night', 20, 46, 170, 64, { bold: true, align: 'center' }),
        makeShape({ kind: 'star', x: 90, y: 118, w: 30, h: 30, fill: BLACK }),
        t('SATURDAY · 20 DEC · 7 PM', 20, 160, 170, 24, { bold: true, align: 'center' }),
        t('Community hall, Main road', 20, 178, 170, 18, { align: 'center' }),
        makeLine({ x: 50, y: 200, w: 110, h: 3 }),
        t('Entry free · Bring your family', 20, 212, 170, 18, { align: 'center', italic: true }),
        t('For details call 98765 43210', 20, 256, 170, 15, { align: 'center', color: GREY }),
      ]),
  },
  {
    id: 'invitation',
    label: 'Invitation',
    category: 'Posters & invites',
    audience: ['everyday', 'kids'],
    presetId: 'a5',
    blurb: 'Party or function invite',
    build: () =>
      make('a5', 'Invitation', [
        makeShape({ kind: 'round', x: 7, y: 7, w: 134, h: 196, fill: '', stroke: BLACK, strokeW: 1, radius: 10 }),
        t('You are invited', 14, 28, 120, 32, { align: 'center', font: 'serif', italic: true }),
        makeShape({ kind: 'heart', x: 62, y: 62, w: 24, h: 22, fill: BLACK }),
        t("Aarav's Birthday", 14, 92, 120, 36, { bold: true, align: 'center', font: 'serif' }),
        t('Sunday, 21 December', 14, 124, 120, 20, { align: 'center' }),
        t('4:00 pm onwards', 14, 136, 120, 18, { align: 'center' }),
        t('12, Green Park, New Delhi', 14, 152, 120, 16, { align: 'center', color: GREY }),
        t('RSVP 98765 43210', 14, 176, 120, 16, { align: 'center', bold: true }),
      ]),
  },
  {
    id: 'quote-card',
    label: 'Quote card',
    category: 'Posters & invites',
    audience: ['everyday', 'student'],
    presetId: 'square',
    blurb: 'Square quote for sharing or printing',
    build: () =>
      make('square', 'Quote card', [
        makeShape({ kind: 'rect', x: 0, y: 0, w: 140, h: 140, fill: BLACK }),
        t('“', 12, 8, 30, 120, { color: WHITE, font: 'serif', bold: true }),
        t('The best way to predict the future is to create it.', 14, 38, 112, 28, { color: WHITE, align: 'center', bold: true, font: 'serif', lineHeight: 1.25 }),
        makeLine({ x: 55, y: 108, w: 30, h: 3, stroke: WHITE }),
        t('— Your name', 14, 114, 112, 14, { color: WHITE, align: 'center' }),
      ]),
  },
  {
    id: 'business-card',
    label: 'Business card',
    category: 'Cards',
    audience: ['shop', 'everyday'],
    presetId: 'card',
    blurb: 'Print 9 on a sheet and cut',
    build: () =>
      make('card', 'Business card', [
        makeShape({ kind: 'rect', x: 0, y: 0, w: 6, h: 55, fill: BLACK }),
        t('Rohan Sharma', 12, 8, 70, 16, { bold: true }),
        t('Proprietor · Seznik Stores', 12, 17, 70, 9, { color: GREY }),
        t('+91 98765 43210', 12, 31, 56, 9),
        t('hello@yourshop.in', 12, 38, 56, 9),
        t('12 Market road, Delhi', 12, 45, 56, 8, { color: GREY }),
        makeCode({ kind: 'qr', value: 'https://', x: 62, y: 29, w: 22, h: 22 }),
      ]),
  },
  {
    id: 'name-tag',
    label: 'Name tag',
    category: 'Cards',
    audience: ['everyday', 'teacher', 'kids'],
    presetId: 'id-card',
    blurb: 'Hello my name is…',
    build: () =>
      make('id-card', 'Name tag', [
        makeShape({ kind: 'rect', x: 0, y: 0, w: 86, h: 16, fill: BLACK }),
        t('HELLO', 4, 2.5, 78, 16, { color: WHITE, bold: true, align: 'center', letterSpacing: 0.2 }),
        t('my name is', 4, 9, 78, 8, { color: WHITE, align: 'center' }),
        t('Your name', 4, 24, 78, 26, { bold: true, align: 'center', font: 'casual' }),
      ]),
  },
  {
    id: 'price-tag',
    label: 'Price tag',
    category: 'Cards',
    audience: ['shop'],
    presetId: 'label-75x50',
    blurb: 'Product name and big price',
    build: () =>
      make('label-75x50', 'Price tag', [
        makeShape({ kind: 'round', x: 1.5, y: 1.5, w: 72, h: 47, fill: '', stroke: BLACK, strokeW: 0.8, radius: 4 }),
        t('Product name', 5, 5, 65, 13, { bold: true, align: 'center' }),
        t('₹499', 5, 15, 65, 38, { bold: true, align: 'center' }),
        t('MRP ₹599 · Save ₹100', 5, 38, 65, 8, { align: 'center', color: GREY }),
      ]),
  },
  {
    id: 'shipping-label',
    label: 'Shipping label',
    category: 'Cards',
    audience: ['shop', 'everyday'],
    presetId: 'label-100x150',
    blurb: 'From / To with a barcode',
    build: () =>
      make('label-100x150', 'Shipping label', [
        makeShape({ kind: 'rect', x: 2, y: 2, w: 96, h: 146, fill: '', stroke: BLACK, strokeW: 0.8 }),
        t('FROM', 6, 5, 40, 8, { bold: true }),
        t('Your shop name\n12 Market road, Delhi\nPh 98765 43210', 6, 11, 88, 10),
        makeLine({ x: 2, y: 38, w: 96, h: 3 }),
        t('TO', 6, 43, 40, 8, { bold: true }),
        t('Customer name\nHouse no, street, area\nCity - 110001\nPh 90000 00000', 6, 50, 88, 17, { bold: true }),
        makeLine({ x: 2, y: 100, w: 96, h: 3 }),
        makeCode({ kind: 'barcode', value: 'ORDER1234', x: 10, y: 106, w: 80, h: 30 }),
      ]),
  },
  {
    id: 'wifi-sign',
    label: 'Wi-Fi sign',
    category: 'Shop & offers',
    audience: ['shop', 'everyday'],
    presetId: 'a5',
    blurb: 'Network name, password and QR',
    build: () =>
      make('a5', 'Wi-Fi sign', [
        t('FREE Wi-Fi', 10, 16, 128, 46, { bold: true, align: 'center' }),
        makeLine({ x: 34, y: 44, w: 80, h: 3 }),
        t('Network: YourWifiName', 10, 56, 128, 20, { align: 'center' }),
        t('Password: yourpassword', 10, 70, 128, 20, { align: 'center', bold: true }),
        makeCode({ kind: 'qr', value: 'WIFI:T:WPA;S:YourWifiName;P:yourpassword;;', x: 39, y: 96, w: 70, h: 70 }),
        t('Scan to connect', 10, 172, 128, 16, { align: 'center', color: GREY }),
      ]),
  },
  {
    id: 'worksheet',
    label: 'Worksheet header',
    category: 'Study',
    audience: ['teacher', 'student', 'kids'],
    presetId: 'a4',
    blurb: 'Name, date, class and a title',
    build: () =>
      make('a4', 'Worksheet', [
        t('Name:', 12, 12, 20, 13),
        makeLine({ x: 32, y: 17, w: 80 }),
        t('Date:', 120, 12, 18, 13),
        makeLine({ x: 138, y: 17, w: 60 }),
        t('Class:', 12, 26, 20, 13),
        makeLine({ x: 32, y: 31, w: 40 }),
        t('Roll no:', 120, 26, 22, 13),
        makeLine({ x: 142, y: 31, w: 56 }),
        makeShape({ kind: 'round', x: 12, y: 44, w: 186, h: 22, fill: '', stroke: BLACK, strokeW: 1.2, radius: 5 }),
        t('Worksheet title', 12, 50, 186, 26, { bold: true, align: 'center' }),
        t('Instructions: write your answers neatly in the boxes below.', 12, 74, 186, 12, { color: GREY, italic: true }),
      ]),
  },
  {
    id: 'timetable',
    label: 'Class timetable',
    category: 'Study',
    audience: ['student', 'teacher'],
    presetId: 'a4-land',
    blurb: 'Week grid to fill in',
    build: () => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const colW = 38;
      const els: El[] = [t('Weekly timetable', 10, 8, 277, 28, { bold: true, align: 'center' })];
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          els.push(
            makeShape({
              kind: 'rect',
              x: 12 + c * colW,
              y: 30 + r * 24,
              w: colW,
              h: 24,
              fill: r === 0 || c === 0 ? '#E6E6E6' : '',
              stroke: BLACK,
              strokeW: 0.4,
            })
          );
        }
      }
      days.forEach((d, i) => els.push(t(d, 12 + (i + 1) * colW, 38, colW, 14, { align: 'center', bold: true })));
      for (let r = 1; r < 7; r += 1) els.push(t(`P${r}`, 12, 30 + r * 24 + 7, colW, 14, { align: 'center', bold: true }));
      return make('a4-land', 'Timetable', els);
    },
  },
  {
    id: 'resume-header',
    label: 'Resume header',
    category: 'Letterheads & office',
    audience: ['everyday', 'student'],
    presetId: 'a4',
    blurb: 'Name, contacts and section rules',
    build: () =>
      make('a4', 'Resume', [
        t('YOUR NAME', 15, 14, 180, 34, { bold: true, letterSpacing: 0.05 }),
        t('Role · City', 15, 30, 180, 16, { color: GREY }),
        t('+91 98765 43210 · you@email.com', 15, 40, 180, 11, { color: GREY }),
        makeLine({ x: 15, y: 54, w: 180, h: 3, strokeW: 1 }),
        t('EXPERIENCE', 15, 62, 180, 14, { bold: true }),
        makeLine({ x: 15, y: 70, w: 180, h: 2, strokeW: 0.3, stroke: GREY }),
        t('EDUCATION', 15, 132, 180, 14, { bold: true }),
        makeLine({ x: 15, y: 140, w: 180, h: 2, strokeW: 0.3, stroke: GREY }),
        t('SKILLS', 15, 200, 180, 14, { bold: true }),
        makeLine({ x: 15, y: 208, w: 180, h: 2, strokeW: 0.3, stroke: GREY }),
      ]),
  },
  {
    id: 'resume-pro',
    label: 'Professional resume',
    category: 'Letterheads & office',
    audience: ['everyday', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-column resume with sidebar, skills and experience',
    tags: ['cv', 'biodata', 'job'],
    build: () => {
      const side = (label: string, y: number) => [t(label, 12, y, 54, 10, { bold: true, color: WHITE, letterSpacing: 0.2 }), hline(12, y + 6, 50, 0.4, { stroke: WHITE })];
      const main = (label: string, y: number) => [t(label, 78, y, 118, 11, { bold: true, letterSpacing: 0.2 }), hline(78, y + 6.5, 118, 0.8)];
      return make('a4', 'Resume', [
        fill(0, 0, 70, 297),
        box(17, 16, 36, 42, 0.8, { stroke: WHITE }),
        t('PHOTO', 17, 34, 36, 9, { align: 'center', color: WHITE, letterSpacing: 0.3 }),
        ...side('CONTACT', 68),
        t('+91 98765 43210\nyou@email.com\nCity, State\nlinkedin.com/in/you', 12, 77, 54, 9.5, { color: WHITE, lineHeight: 1.6 }),
        ...side('SKILLS', 106),
        t('•  Skill one\n•  Skill two\n•  Skill three\n•  Skill four\n•  Skill five', 12, 115, 54, 10, { color: WHITE, lineHeight: 1.7 }),
        ...side('LANGUAGES', 150),
        t('Hindi · English\n____________', 12, 159, 54, 10, { color: WHITE, lineHeight: 1.6 }),
        ...side('EDUCATION', 178),
        t('Degree, College\n20__ – 20__\n\nClass XII, School\n20__', 12, 187, 54, 9.5, { color: WHITE, lineHeight: 1.45 }),
        t('YOUR NAME', 78, 16, 118, 30, { bold: true, letterSpacing: 0.05 }),
        t('Job title you want', 78, 29, 118, 14, { color: INK2, letterSpacing: 0.1 }),
        ...main('PROFILE', 46),
        t('Two or three lines about what you do best, your experience and what you are looking for next.', 78, 56, 118, 10.5, { lineHeight: 1.5 }),
        ...main('EXPERIENCE', 80),
        ...[90, 132, 174].flatMap((y) => [
          t('Job title  ·  Company', 78, y, 118, 11.5, { bold: true }),
          t('Month 20__ – Present  ·  City', 78, y + 6, 118, 9.5, { color: GREY }),
          t('•  What you achieved, with a number if you can\n•  A second result or responsibility\n•  A third point', 78, y + 12, 118, 10, { lineHeight: 1.5 }),
        ]),
        ...main('ACHIEVEMENTS', 218),
        t('•  Award, certificate or result\n•  Another one', 78, 228, 118, 10, { lineHeight: 1.6 }),
        t('I declare that the above details are true.        Signature ____________', 78, 276, 118, 8.5, { color: GREY }),
      ]);
    },
  },
];

const ALL_TEMPLATES: CanvasTemplate[] = [...OFFICE_TEMPLATES, ...LEGAL_TEMPLATES, ...SCHOOL_TEMPLATES, ...PUBLIC_TEMPLATES, ...CLASSIC, ...EXTRA_TEMPLATES, ...EXTRA_STUDY_TEMPLATES,
  ...PRO_NOTICES, ...PRO_CERTIFICATES, ...PRO_FORMS, ...PRO_LEGAL, ...PRO_STUDY, ...PRO_KIDS, ...PRO_POSTERS, ...PRO_SHOP, ...PRO_CARDS, ...PRO_OFFICE];

/** Label sheets on A4 go with the label sizes. */
const LABEL_SHEETS = ['name-labels', 'file-label-sheet'];
export const TEMPLATES = ALL_TEMPLATES.filter((tpl) => LABEL_PAPER || !(presetById(tpl.presetId)?.group === 'Labels' || LABEL_SHEETS.includes(tpl.id)));

export const TEMPLATE_CATEGORIES: readonly TemplateCategory[] = [
  'Notices & orders',
  'Certificates',
  'Forms & registers',
  'Legal',
  'Study',
  'Kids',
  'Posters & invites',
  'Shop & offers',
  'Cards',
  'Letterheads & office',
];

export const AUDIENCES: { key: Audience; label: string }[] = [
  { key: 'government', label: 'Government' },
  { key: 'advocate', label: 'Advocate' },
  { key: 'police', label: 'Police' },
  { key: 'student', label: 'Student' },
  { key: 'kids', label: 'Kids' },
  { key: 'teacher', label: 'Teacher' },
  { key: 'shop', label: 'Shop' },
  { key: 'everyday', label: 'Everyday' },
];

export type TemplateFilter = { category?: string; audience?: Audience | ''; premium?: boolean; query?: string };

/** Templates matching the browser's filters; search looks at the name, blurb, tags and category. */
export function filterTemplates(f: TemplateFilter, list: CanvasTemplate[] = TEMPLATES) {
  const words = (f.query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((tpl) => {
    if (f.category && f.category !== 'All' && tpl.category !== f.category) return false;
    if (f.audience && !tpl.audience.includes(f.audience)) return false;
    if (f.premium && !tpl.premium) return false;
    if (words.length) {
      const hay = `${tpl.label} ${tpl.blurb} ${tpl.category} ${(tpl.tags ?? []).join(' ')} ${tpl.audience.join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }
    return true;
  });
}

/**
 * A section's ready-made templates (for the hub rows): two free, then one Plus, and so on, so
 * both kinds show even in a short row.
 */
export function sectionTemplates(categories: readonly TemplateCategory[], limit = 16): CanvasTemplate[] {
  const list = TEMPLATES.filter((tpl) => categories.includes(tpl.category));
  const free = list.filter((tpl) => !tpl.premium);
  const plus = list.filter((tpl) => tpl.premium);
  const out: CanvasTemplate[] = [];
  while (out.length < limit && (free.length || plus.length)) {
    for (let i = 0; i < 2 && free.length && out.length < limit; i += 1) out.push(free.shift() as CanvasTemplate);
    if (plus.length && out.length < limit) out.push(plus.shift() as CanvasTemplate);
  }
  return out;
}

export function templateById(id: string | null | undefined) {
  return id ? TEMPLATES.find((tpl) => tpl.id === id) : undefined;
}

/** Built templates, kept so thumbnails and previews do not rebuild them on every render. */
const built = new Map<string, ReturnType<CanvasTemplate['build']>>();
export function templatePreviewDoc(tpl: CanvasTemplate) {
  let doc = built.get(tpl.id);
  if (!doc) {
    doc = tpl.build();
    built.set(tpl.id, doc);
  }
  return doc;
}

export function blankDoc(presetId: string, size?: { w: number; h: number }) {
  const preset = size ? { id: presetId, ...size } : (presetById(presetId) ?? { id: 'a4', w: 210, h: 297 });
  return newDoc(preset);
}
