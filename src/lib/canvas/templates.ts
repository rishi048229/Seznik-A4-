import { estimateTextHeight, INK, makeCode, makeLine, makeShape, makeText } from './factory';
import { newDoc, newPage, presetById } from './pages';
import type { Doc, El, TextEl } from './types';

export type CanvasTemplate = {
  id: string;
  label: string;
  category: 'Ads & offers' | 'Posters & invites' | 'Cards & tags' | 'Study & kids' | 'Office';
  presetId: string;
  blurb: string;
  build: () => Doc;
};

type TextOpts = Partial<TextEl>;

function t(text: string, x: number, y: number, w: number, size: number, o: TextOpts = {}): TextEl {
  const el = makeText({ text, x, y, w, size, ...o });
  return { ...el, h: o.h ?? estimateTextHeight(el) };
}

function make(presetId: string, name: string, elements: El[], bg = '#FFFFFF'): Doc {
  const preset = presetById(presetId) ?? { id: presetId, w: 210, h: 297 };
  const doc = newDoc(preset, name);
  return { ...doc, pages: [{ ...newPage(bg), elements }] };
}

const BLACK = '#000000';
const WHITE = '#FFFFFF';
const GREY = '#666666';

export const TEMPLATES: CanvasTemplate[] = [
  {
    id: 'sale-ad',
    label: 'Sale ad',
    category: 'Ads & offers',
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
    category: 'Ads & offers',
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
    category: 'Ads & offers',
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
    category: 'Cards & tags',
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
    category: 'Cards & tags',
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
    category: 'Cards & tags',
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
    category: 'Cards & tags',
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
    category: 'Cards & tags',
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
    category: 'Study & kids',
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
    category: 'Study & kids',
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
    category: 'Office',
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
    id: 'notice',
    label: 'Notice board',
    category: 'Office',
    presetId: 'a4',
    blurb: 'Notice with heading and date',
    build: () =>
      make('a4', 'Notice', [
        makeShape({ kind: 'rect', x: 15, y: 15, w: 180, h: 30, fill: BLACK }),
        t('NOTICE', 15, 19, 180, 40, { color: WHITE, bold: true, align: 'center', letterSpacing: 0.15 }),
        t('Date: ____ / ____ / ______', 15, 54, 180, 14),
        t('Subject: ______________________________', 15, 68, 180, 14, { bold: true }),
        t('Write the notice here…', 15, 90, 180, 16, { color: GREY, italic: true }),
        t('Signature\nAuthorised signatory', 120, 240, 75, 12, { align: 'center' }),
      ], '#FFFFFF'),
  },
];

export const TEMPLATE_CATEGORIES = ['Ads & offers', 'Posters & invites', 'Cards & tags', 'Study & kids', 'Office'] as const;

export function blankDoc(presetId: string, size?: { w: number; h: number }) {
  const preset = size ? { id: presetId, ...size } : (presetById(presetId) ?? { id: 'a4', w: 210, h: 297 });
  return newDoc(preset);
}

void INK;
