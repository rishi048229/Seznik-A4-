/** Posters, shop signs and cards: public notices, offers, passes and labels. */
import { phoneArt, personArt, scalesArt, scissorsArt, sealArt, shieldArt, tickBadgeArt, warningArt } from './ornaments';
import {
  art,
  BLACK,
  box,
  decoCorners,
  divider,
  doubleFrame,
  fill,
  GREY,
  hline,
  icon,
  INK2,
  make,
  makePages,
  qr,
  rbox,
  signature,
  t,
  table,
  vline,
  WHITE,
  rowLabels,
  type CanvasTemplate,
} from './template-kit';
import { makeCode } from './factory';
import type { El } from './types';

const W = 210;
const H = 297;

export const PUBLIC_TEMPLATES: CanvasTemplate[] = [
  /* ---------------- posters ---------------- */
  {
    id: 'missing-person',
    label: 'Missing person poster',
    category: 'Posters & invites',
    audience: ['police', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Photo, description, last seen details and who to call',
    tags: ['lapata', 'missing', 'police', 'appeal'],
    build: () =>
      make('a4', 'Missing person', [
        fill(0, 0, W, 46),
        t('MISSING', 0, 2, W, 92, { bold: true, align: 'center', color: WHITE, font: 'condensed', letterSpacing: 0.06 }),
        t('PLEASE HELP US FIND', 14, 52, 182, 14, { bold: true, align: 'center', letterSpacing: 0.3 }),
        box(14, 64, 78, 98, 1.6),
        art(personArt(), 33, 82, 40, undefined, { name: 'Photo placeholder' }),
        t('Paste photo here', 14, 150, 78, 10, { align: 'center', color: GREY }),
        t('Full Name', 98, 64, 98, 26, { bold: true }),
        ...table(98, 78, [34, 64], 10.5, 8, { size: 10.5, align: 'left' }),
        ...rowLabels(['Age', 'Height', 'Complexion', 'Build', 'Hair', 'Wearing', 'Last seen', 'On date'], 100, 78, 10.5, 32, 10.5),
        t('Identification marks: ____________________________________________', 14, 170, 182, 12, { bold: true }),
        t('Speaks ____________. May be confused or unwell. Please do not ignore.', 14, 179, 182, 12, { color: INK2 }),
        fill(14, 192, 182, 54),
        t('IF SEEN, PLEASE INFORM', 14, 197, 182, 15, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.25 }),
        art(phoneArt(), 26, 210, 18, 18, { name: 'Phone', invert: true }),
        t('112', 46, 207, 50, 40, { bold: true, color: WHITE }),
        t('Police Station ____________\n0000-000000\nFamily: 98765 43210', 98, 209, 92, 12.5, { bold: true, color: WHITE, lineHeight: 1.4 }),
        t('Missing since ____/____/20____ · FIR / DD No. ________', 14, 254, 182, 11, { align: 'center' }),
        art(shieldArt(), 96, 264, 18, undefined, { name: 'Badge' }),
      ]),
  },
  {
    id: 'cyber-awareness',
    label: 'Cyber fraud awareness',
    category: 'Posters & invites',
    audience: ['police', 'government', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six safety tips with a warning sign and the 1930 helpline',
    tags: ['cyber crime', 'otp', 'fraud', 'awareness', 'jagrukta'],
    build: () => {
      const tips = [
        'Never share your OTP, PIN or CVV with anyone, not even the “bank”.',
        'Do not click links in SMS or WhatsApp that promise prizes or refunds.',
        'Do not install screen-sharing apps when a stranger asks you to.',
        'Check the UPI request: you never enter your PIN to RECEIVE money.',
        'Video call from “police” asking for money? It is a scam. Hang up.',
        'Use strong passwords and turn on two-step login on every account.',
      ];
      const els: El[] = [
        art(warningArt(), 14, 14, 40, undefined, { name: 'Warning' }),
        t('BEWARE OF', 60, 14, 136, 22, { bold: true, letterSpacing: 0.25 }),
        t('CYBER FRAUD', 60, 24, 136, 46, { bold: true, font: 'condensed' }),
        hline(14, 58, 182, 2),
        t('Stay alert. Stay safe.', 14, 62, 182, 14, { italic: true, align: 'center', font: 'serif' }),
      ];
      tips.forEach((tip, i) => {
        const y = 78 + i * 26;
        els.push(art(tickBadgeArt(), 18, y + 1, 12, 12, { name: 'Tick' }), t(tip, 36, y, 158, 13.5, { lineHeight: 1.3 }));
        if (i < tips.length - 1) els.push(hline(36, y + 22, 158, 0.2));
      });
      els.push(
        fill(14, 236, 182, 40),
        t('Lost money online? Report within the first hour.', 14, 240, 182, 13, { align: 'center', color: WHITE }),
        t('CALL 1930', 14, 248, 182, 34, { align: 'center', bold: true, color: WHITE, letterSpacing: 0.08 }),
        t('or report at cybercrime.gov.in', 14, 265, 182, 12, { align: 'center', color: WHITE }),
        t('Issued in public interest by Police Station ____________', 14, 281, 182, 10, { align: 'center', color: INK2 })
      );
      return make('a4', 'Cyber fraud awareness', els);
    },
  },
  {
    id: 'ornate-invite',
    label: 'Function invitation',
    category: 'Posters & invites',
    audience: ['everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Art-deco corners and serif lettering for weddings and pujas',
    tags: ['wedding', 'shaadi', 'griha pravesh', 'puja', 'invitation card'],
    build: () =>
      make('a5', 'Function invitation', [
        box(6, 6, 136, 198, 0.4),
        ...decoCorners(148, 210, 9, 24),
        t('With the blessings of the elders', 16, 26, 116, 11, { align: 'center', italic: true, font: 'serif', color: INK2 }),
        t('we joyfully invite you to the wedding of', 16, 34, 116, 11, { align: 'center', italic: true, font: 'serif' }),
        t('Priya', 16, 50, 116, 40, { align: 'center', font: 'serif', bold: true }),
        t('&', 16, 66, 116, 24, { align: 'center', font: 'serif', italic: true }),
        t('Rahul', 16, 76, 116, 40, { align: 'center', font: 'serif', bold: true }),
        divider(74, 98, 64),
        t('SATURDAY', 16, 110, 116, 12, { align: 'center', letterSpacing: 0.4 }),
        t('14 · February · 2026', 16, 117, 116, 20, { align: 'center', bold: true, font: 'serif' }),
        t('at 7 o’clock in the evening', 16, 128, 116, 11, { align: 'center', italic: true, font: 'serif' }),
        hline(44, 142, 60, 0.3),
        t('Hotel / venue name\nAddress line, City', 16, 147, 116, 12, { align: 'center', lineHeight: 1.4 }),
        t('Dinner to follow · RSVP 98765 43210', 16, 176, 116, 10, { align: 'center', letterSpacing: 0.1, color: INK2 }),
      ]),
  },
  {
    id: 'seminar-poster',
    label: 'Seminar poster',
    category: 'Posters & invites',
    audience: ['teacher', 'government', 'student'],
    presetId: 'a4',
    blurb: 'Topic, speaker, date and a QR to register',
    tags: ['workshop', 'talk', 'webinar', 'camp'],
    build: () =>
      make('a4', 'Seminar poster', [
        fill(0, 0, W, 108),
        t('DEPARTMENT OF ____________ PRESENTS', 16, 16, 178, 11, { color: WHITE, letterSpacing: 0.25 }),
        t('Seminar on', 16, 30, 178, 22, { color: WHITE, italic: true, font: 'serif' }),
        t('Topic of the Seminar Goes Here', 16, 42, 178, 38, { color: WHITE, bold: true, lineHeight: 1.05 }),
        t('KEY SPEAKER', 16, 120, 100, 10, { bold: true, letterSpacing: 0.25, color: INK2 }),
        t('Dr. Speaker Name', 16, 126, 178, 24, { bold: true }),
        t('Designation, Institution', 16, 137, 178, 12, { color: INK2 }),
        ...table(16, 156, [50, 128], 13, 3, { size: 12 }),
        ...rowLabels(['DATE', 'TIME', 'VENUE'], 19, 156, 13, 44, 12),
        qr('https://', 16, 212, 38),
        t('Scan to register\nSeats are limited', 58, 220, 80, 13, { bold: true, lineHeight: 1.4 }),
        t('Contact: 98765 43210', 16, 262, 178, 11, { color: INK2 }),
      ]),
  },
  {
    id: 'blood-camp',
    label: 'Blood donation camp',
    category: 'Posters & invites',
    audience: ['government', 'police', 'everyday', 'teacher'],
    presetId: 'a4',
    blurb: 'Camp poster with heart, date and venue',
    tags: ['rakt daan', 'health camp', 'donate'],
    build: () =>
      make('a4', 'Blood donation camp', [
        ...doubleFrame(W, H, 9),
        icon('heart', 75, 24, 60, 54),
        icon('plus', 95, 38, 20, 20, { fill: WHITE }),
        t('BLOOD DONATION', 20, 88, 170, 30, { bold: true, align: 'center' }),
        t('CAMP', 20, 104, 170, 50, { bold: true, align: 'center', letterSpacing: 0.4 }),
        divider(105, 128, 80),
        t('Donate blood · Save lives', 20, 138, 170, 16, { italic: true, align: 'center', font: 'serif' }),
        t('Date: ____/____/20____\nTime: 9 am – 3 pm\nVenue: ______________________', 20, 160, 170, 15, { align: 'center', lineHeight: 1.6, bold: true }),
        t('Age 18–65 · Weight above 45 kg · Eat before you come', 20, 214, 170, 11.5, { align: 'center', color: INK2 }),
        t('Organised by ____________________\nContact 98765 43210', 20, 246, 170, 12, { align: 'center', lineHeight: 1.5 }),
      ]),
  },

  /* ---------------- shop ---------------- */
  {
    id: 'price-list',
    label: 'Price list',
    category: 'Shop & offers',
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-column rate card with shop header and notes',
    tags: ['rate list', 'menu', 'services', 'rate card'],
    build: () => {
      const els: El[] = [
        fill(0, 0, W, 44),
        t('SHOP NAME', 14, 10, 182, 34, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.12 }),
        t('PRICE LIST  ·  Valid from ____/____/20____', 14, 28, 182, 11, { align: 'center', color: WHITE, letterSpacing: 0.2 }),
      ];
      for (const x of [14, 110]) {
        els.push(...table(x, 54, [62, 24], 11, 18, { header: ['Item', 'Price ₹'], headerH: 10, size: 11 }));
      }
      els.push(t('All prices include GST · Subject to change without notice', 14, 266, 182, 10, { align: 'center', italic: true, color: INK2 }), t('Address line, City  ·  98765 43210', 14, 276, 182, 11, { align: 'center', bold: true }));
      return make('a4', 'Price list', els);
    },
  },
  {
    id: 'open-closed',
    label: 'Open / closed sign',
    category: 'Shop & offers',
    audience: ['shop', 'government'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Two pages: OPEN on one, CLOSED on the other, with hours',
    tags: ['door sign', 'timings', 'hours'],
    build: () => {
      const page = (word: string, line: string): El[] => [
        ...decoCorners(297, 210, 10, 30),
        box(10, 10, 277, 190, 0.6),
        t(line, 40, 32, 217, 22, { align: 'center', italic: true, font: 'serif' }),
        t(word, 20, 48, 257, 150, { align: 'center', bold: true, font: 'condensed', letterSpacing: 0.04 }),
        divider(148.5, 140, 100),
        t('Mon – Sat  10:00 am – 8:00 pm\nSunday  closed', 40, 150, 217, 16, { align: 'center', lineHeight: 1.45 }),
        t('SHOP NAME · 98765 43210', 40, 178, 217, 12, { align: 'center', letterSpacing: 0.3 }),
      ];
      return makePages('a4-land', 'Open / closed sign', [page('OPEN', 'Come in, we’re'), page('CLOSED', 'Sorry, we’re')]);
    },
  },
  {
    id: 'festive-offer',
    label: 'Festive offer',
    category: 'Shop & offers',
    audience: ['shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Festival sale with seal discount and a cut-out coupon',
    tags: ['diwali', 'holi', 'eid', 'festival sale', 'coupon'],
    build: () =>
      make('a4', 'Festive offer', [
        ...decoCorners(W, H, 8, 26),
        t('FESTIVE', 20, 20, 170, 46, { bold: true, align: 'center', letterSpacing: 0.25, font: 'serif' }),
        t('SALE', 20, 38, 170, 80, { bold: true, align: 'center', font: 'condensed' }),
        art(sealArt(false), 64, 76, 82, undefined, { name: 'Seal' }),
        fill(82, 94, 46, 38, WHITE),
        t('FLAT', 82, 96, 46, 14, { bold: true, align: 'center', letterSpacing: 0.2 }),
        t('30%', 82, 102, 46, 40, { bold: true, align: 'center' }),
        t('OFF', 82, 118, 46, 14, { bold: true, align: 'center', letterSpacing: 0.2 }),
        t('On clothes, gifts, sweets and more', 20, 158, 170, 15, { align: 'center' }),
        t('Offer valid ____/____ to ____/____', 20, 168, 170, 12, { align: 'center', color: INK2 }),
        art(scissorsArt(), 18, 188, 12, undefined, { name: 'Scissors' }),
        rbox(32, 186, 146, 48, 4, 0.6, { dash: true }),
        t('COUPON', 38, 192, 70, 13, { bold: true, letterSpacing: 0.3 }),
        t('Extra ₹100 off on bills above ₹999', 38, 200, 92, 12, { lineHeight: 1.3 }),
        t('Code: FEST100', 38, 220, 92, 12, { bold: true, font: 'mono' }),
        qr('https://', 140, 192, 34),
        t('SHOP NAME  ·  Market road  ·  98765 43210', 20, 256, 170, 12, { align: 'center', bold: true }),
      ]),
  },
  {
    id: 'upi-sign',
    label: 'Scan & pay (UPI)',
    category: 'Shop & offers',
    audience: ['shop', 'everyday'],
    presetId: 'a5',
    blurb: 'Counter sign with a UPI QR and your UPI id',
    tags: ['upi', 'qr', 'payment', 'paytm', 'phonepe', 'gpay'],
    build: () =>
      make('a5', 'Scan & pay', [
        rbox(6, 6, 136, 198, 8, 1.6),
        t('SCAN & PAY', 14, 18, 120, 30, { bold: true, align: 'center', letterSpacing: 0.1 }),
        t('with any UPI app', 14, 31, 120, 13, { align: 'center', color: INK2 }),
        rbox(29, 44, 90, 90, 4, 0.6),
        makeCode({ kind: 'qr', value: 'upi://pay?pa=yourname@bank&pn=Shop%20Name&cu=INR', x: 34, y: 49, w: 80, h: 80, ec: 'M' }),
        t('UPI ID', 14, 142, 120, 10, { align: 'center', letterSpacing: 0.3, color: INK2 }),
        t('yourname@bank', 14, 148, 120, 17, { align: 'center', bold: true, font: 'mono' }),
        hline(30, 164, 88, 0.4),
        t('SHOP NAME', 14, 170, 120, 16, { align: 'center', bold: true }),
        t('Show the payment screen at the counter', 14, 182, 120, 10, { align: 'center', italic: true, color: GREY }),
      ]),
  },

  /* ---------------- cards & labels ---------------- */
  {
    id: 'id-card',
    label: 'ID card',
    category: 'Cards & labels',
    audience: ['government', 'student', 'everyday', 'shop'],
    premium: true,
    presetId: 'id-card',
    blurb: 'Photo, name, ID number and QR; print 10 on a sheet',
    tags: ['identity card', 'employee id', 'student id', 'i-card'],
    build: () =>
      make('id-card', 'ID card', [
        fill(0, 0, 86, 13),
        t('ORGANISATION NAME', 3, 2.2, 80, 9.5, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.12 }),
        t('IDENTITY CARD', 3, 7.6, 80, 6, { align: 'center', color: WHITE, letterSpacing: 0.4 }),
        box(4, 16, 22, 27, 0.6),
        art(personArt(), 8, 20, 14, undefined, { name: 'Photo placeholder' }),
        t('Full Name', 29, 15.5, 54, 11, { bold: true }),
        t('Designation / Class', 29, 21, 54, 7.5, { color: INK2 }),
        t('ID No.  EMP-0001\nDept.   __________\nValid   12/2026', 29, 26.5, 38, 7, { lineHeight: 1.35, font: 'mono' }),
        qr('EMP-0001', 67, 27, 16),
        fill(0, 47, 86, 7),
        t('If found, return to: Address · 98765 43210', 2, 48.5, 82, 5.6, { align: 'center', color: WHITE }),
      ]),
  },
  {
    id: 'visitor-pass',
    label: 'Visitor pass',
    category: 'Cards & labels',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'card',
    blurb: 'Numbered pass: name, to meet, date, time and signature',
    tags: ['gate pass', 'entry pass', 'visitor slip'],
    build: () =>
      make('card', 'Visitor pass', [
        box(1.5, 1.5, 87, 52, 0.9),
        art(shieldArt(), 4, 4, 10, undefined, { name: 'Badge' }),
        t('VISITOR PASS', 16, 4, 52, 13, { bold: true, letterSpacing: 0.12 }),
        t('Office ____________', 16, 10, 52, 7, { color: INK2 }),
        rbox(68, 4, 18, 10, 1.5, 0.6),
        t('No.\n____', 68, 4.6, 18, 6.5, { align: 'center', bold: true, lineHeight: 1.15 }),
        hline(4, 17, 82, 0.5),
        t('Name  ______________________\nTo meet  ____________________\nPurpose  ____________________\nDate ____/____  In ____  Out ____', 4, 19.5, 82, 7.8, { lineHeight: 1.55 }),
        t('Issued by: __________', 4, 47.5, 50, 6.5, { color: INK2 }),
        t('Return at exit', 56, 47.5, 30, 6.5, { align: 'right', bold: true }),
      ]),
  },
  {
    id: 'advocate-card',
    label: 'Advocate visiting card',
    category: 'Cards & labels',
    audience: ['advocate'],
    premium: true,
    presetId: 'card',
    blurb: 'Scales emblem, name, court and chamber; 9 on a sheet',
    tags: ['visiting card', 'lawyer', 'business card'],
    build: () =>
      make('card', 'Advocate card', [
        art(scalesArt(), 5, 6, 16, 16, { name: 'Scales of justice' }),
        vline(25, 6, 18, 0.5),
        t('ADV. YOUR NAME', 28, 6, 60, 12, { bold: true, font: 'serif' }),
        t('B.A., LL.B. · Advocate', 28, 12.5, 60, 7.5, { color: INK2 }),
        t('High Court & District Courts', 28, 17, 60, 7.5, { color: INK2 }),
        hline(5, 28, 80, 1),
        hline(5, 29.6, 80, 0.3),
        t('Chamber No. ____, District Courts, City\n+91 98765 43210  ·  adv@email.com', 5, 33, 80, 7.5, { lineHeight: 1.45 }),
        t('Civil · Criminal · Family · Property', 5, 46, 80, 7, { bold: true, letterSpacing: 0.06 }),
      ]),
  },
  {
    id: 'file-label',
    label: 'File label',
    category: 'Cards & labels',
    audience: ['government', 'advocate'],
    presetId: 'label-100x50',
    blurb: 'File no., subject, section and year; repeat to fill a sheet',
    tags: ['folder label', 'record', 'spine'],
    build: () =>
      make('label-100x50', 'File label', [
        box(1.5, 1.5, 97, 47, 1),
        fill(1.5, 1.5, 22, 47),
        t('FILE', 1.5, 18, 22, 11, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.2 }),
        t('File No.  ____________\nSubject  ____________\nSection  ____________\nYear       20____', 27, 6, 70, 10, { lineHeight: 1.6, bold: true }),
      ]),
  },
  {
    id: 'gift-tag',
    label: 'Gift tag',
    category: 'Cards & labels',
    audience: ['everyday', 'kids', 'shop'],
    presetId: 'tag',
    blurb: 'To / from hang tag with a heart',
    tags: ['gift', 'hang tag', 'present'],
    build: () =>
      make('tag', 'Gift tag', [
        rbox(1.5, 1.5, 37, 67, 4, 0.8),
        makeShape_hole(),
        icon('heart', 13, 16, 14, 12),
        t('For', 4, 32, 32, 9, { align: 'center', italic: true, font: 'serif' }),
        hline(6, 42, 28, 0.3),
        t('From', 4, 46, 32, 9, { align: 'center', italic: true, font: 'serif' }),
        hline(6, 56, 28, 0.3),
      ]),
  },
];

function makeShape_hole(): El {
  return { ...rbox(15.5, 5, 9, 9, 4.5, 0.6), kind: 'ellipse' } as El;
}

void BLACK;
void signature;
