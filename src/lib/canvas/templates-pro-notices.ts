/**
 * Professional templates: Notices & orders. Government and police orders, housing society and
 * school notices, and door notices, filled with invented sample details. Uses the measuring layout
 * kit in templates-pro-legal.ts.
 */
import { bellArt, houseArt, personArt, scalesArt, scissorsArt, shieldArt, stampArt, warningArt } from './ornaments';
import { art, box, decoCorners, divider, doubleFrame, fill, hline, icon, make, qr, rbox, signature, vline, WHITE, type CanvasTemplate } from './template-kit';
import { column, day, grid, tx } from './templates-pro-legal';
import type { El } from './types';

const C = { align: 'center' as const };
const R = { align: 'right' as const };
const B = { bold: true };
const W = { color: WHITE };
const SE = 'serif' as const;

/* ------------------------------------------------------------------ art */

const svg = (vb: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
const line = (d: string, w = 4) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** A clock face showing h:m. */
function clockArt(h: number, m: number) {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const r = i % 3 ? 38 : 35;
    return `M${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)} L${(50 + 42 * Math.sin(a)).toFixed(1)} ${(50 - 42 * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
  const ha = ((h % 12) + m / 60) * (Math.PI / 6);
  const ma = (m / 30) * Math.PI;
  return svg(
    '0 0 100 100',
    `<circle cx="50" cy="50" r="47" fill="none" stroke="#000" stroke-width="4"/>${line(ticks, 2.4)}${line(`M50 50 L${(50 + 21 * Math.sin(ha)).toFixed(1)} ${(50 - 21 * Math.cos(ha)).toFixed(1)}`, 5.5)}${line(`M50 50 L${(50 + 32 * Math.sin(ma)).toFixed(1)} ${(50 - 32 * Math.cos(ma)).toFixed(1)}`, 3.4)}<circle cx="50" cy="50" r="4" fill="#000"/>`
  );
}

const TAP = svg(
  '0 0 120 120',
  `<path d="M8 44 H46 V36 H54 V24 H44 V16 H84 V24 H74 V36 H82 V44 C102 44 112 54 112 74 V80 H90 V74 C90 68 88 66 82 66 H8Z" fill="#000"/><rect x="2" y="38" width="8" height="34" fill="#000"/><path d="M101 88 C107 97 110 101 110 106 A9 9 0 0 1 92 106 C92 101 95 97 101 88Z" fill="none" stroke="#000" stroke-width="3.4"/>`
);
const LIFT = svg(
  '0 0 100 130',
  `<rect x="4" y="4" width="92" height="122" fill="none" stroke="#000" stroke-width="5"/><path d="M50 22 V126" stroke="#000" stroke-width="3"/><path d="M4 22 H96" stroke="#000" stroke-width="3"/><path d="M32 9 L38 17 H26Z M68 17 L74 9 H62Z" fill="#000"/><circle cx="27" cy="52" r="8" fill="#000"/><path d="M15 64 H39 V90 H34 V116 H20 V90 H15Z" fill="#000"/><circle cx="73" cy="52" r="8" fill="#000"/><path d="M61 64 H85 L88 94 H80 V116 H66 V94 H58Z" fill="#000"/>`
);
const CCTV = svg(
  '0 0 160 110',
  `<path d="M22 22 L128 6 L146 44 L40 66Z" fill="none" stroke="#000" stroke-width="6" stroke-linejoin="round"/><path d="M128 6 L146 44 L156 41 L139 4Z" fill="#000"/><circle cx="50" cy="42" r="6" fill="#000"/><path d="M84 58 L90 78 H40" fill="none" stroke="#000" stroke-width="8" stroke-linejoin="round"/><rect x="24" y="60" width="12" height="40" fill="#000"/>`
);
const DIYA = svg(
  '0 0 120 110',
  `<path d="M60 4 C74 24 76 34 70 44 C67 49 53 49 50 44 C44 34 46 24 60 4Z" fill="none" stroke="#000" stroke-width="3.4"/><path d="M60 24 C66 33 66 38 60 42 C54 38 54 33 60 24Z" fill="#000"/><path d="M60 46 V56" stroke="#000" stroke-width="4"/><path d="M8 54 H112 C106 82 84 92 60 92 C36 92 14 82 8 54Z" fill="#000"/><path d="M18 61 H102" stroke="#fff" stroke-width="2.4"/><path d="M26 69 C40 82 80 82 94 69" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/><path d="M40 98 H80 L86 106 H34Z" fill="#000"/>`
);
const GAVEL = svg(
  '0 0 120 110',
  `<g transform="rotate(-38 60 48)"><rect x="36" y="14" width="42" height="34" fill="#000"/><rect x="28" y="10" width="10" height="42" rx="2" fill="#000"/><rect x="76" y="10" width="10" height="42" rx="2" fill="#000"/><rect x="53" y="48" width="9" height="54" rx="3" fill="#000"/><path d="M42 22 H72" stroke="#fff" stroke-width="2.4"/></g><rect x="6" y="92" width="58" height="10" rx="2" fill="#000"/>`
);
const HORN = svg(
  '0 0 120 100',
  `<path d="M14 38 H42 L90 12 V84 L42 60 H14Z" fill="none" stroke="#000" stroke-width="6" stroke-linejoin="round"/><path d="M22 62 L30 92 H44 L38 62" fill="#000"/><path d="M42 38 V60" stroke="#000" stroke-width="4"/>${line('M100 34 L112 26 M102 48 H116 M100 62 L112 70', 5)}`
);
const BUS = svg(
  '0 0 160 90',
  `<path d="M8 12 H134 C146 12 152 28 152 44 V70 H8Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/>${[0, 1, 2, 3].map((i) => `<rect x="${18 + i * 27}" y="22" width="20" height="18" fill="none" stroke="#000" stroke-width="3.4"/>`).join('')}<path d="M128 22 H138 C142 28 143 34 143 40 H128Z" fill="none" stroke="#000" stroke-width="3.4"/><path d="M8 51 H152" stroke="#000" stroke-width="3"/><circle cx="40" cy="72" r="13" fill="#000"/><circle cx="40" cy="72" r="5" fill="#fff"/><circle cx="120" cy="72" r="13" fill="#000"/><circle cx="120" cy="72" r="5" fill="#fff"/>`
);
const CAR = svg(
  '0 0 140 80',
  `<path d="M8 58 V42 L26 36 L40 14 H92 L112 36 L132 42 V58Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M44 20 H64 V35 H34Z M70 20 H89 L102 35 H70Z" fill="none" stroke="#000" stroke-width="3"/><circle cx="36" cy="60" r="12" fill="#000"/><circle cx="36" cy="60" r="4.6" fill="#fff"/><circle cx="104" cy="60" r="12" fill="#000"/><circle cx="104" cy="60" r="4.6" fill="#fff"/>`
);
const BIKE = svg(
  '0 0 130 80',
  `<circle cx="26" cy="54" r="19" fill="none" stroke="#000" stroke-width="5"/><circle cx="104" cy="54" r="19" fill="none" stroke="#000" stroke-width="5"/><path d="M26 54 L44 34 H78 L92 22 M78 34 L104 54 M44 34 L60 56 H74 L82 34" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M30 28 H60 L56 36 H38Z" fill="#000"/><path d="M84 14 L96 24" stroke="#000" stroke-width="5" stroke-linecap="round"/>`
);
const FLAME = svg('0 0 80 100', `<path d="M42 4 C48 26 72 38 72 64 A32 32 0 0 1 8 64 C8 48 18 42 20 28 C28 34 30 40 30 46 C40 36 44 22 42 4Z" fill="#000"/><path d="M42 54 C46 64 54 68 54 78 A14 14 0 0 1 26 78 C26 70 34 66 42 54Z" fill="#fff"/>`);
const HAND = svg('0 0 100 120', `<path d="M26 62 V26 A6 6 0 0 1 38 26 V54 V14 A6 6 0 0 1 50 14 V54 V18 A6 6 0 0 1 62 18 V56 V30 A6 6 0 0 1 74 30 V80 C74 102 62 114 46 114 C34 114 26 106 20 94 L8 70 C4 62 14 56 20 64 L26 74Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/>`);
const PHONE_OFF = svg('0 0 80 110', `<rect x="14" y="6" width="52" height="98" rx="8" fill="none" stroke="#000" stroke-width="5"/><path d="M22 20 H58 V84 H22Z" fill="none" stroke="#000" stroke-width="3"/><circle cx="40" cy="94" r="4" fill="#000"/><path d="M4 96 L76 14" stroke="#000" stroke-width="7" stroke-linecap="round"/>`);

/* ------------------------------------------------------------------ headers */

/** Plain office letterhead: name centred between rules. */
function office(name: string, sub: string, y = 12): El[] {
  return [tx(name, 16, y, 178, 17, { ...B, ...C, letterSpacing: 0.03 }), tx(sub, 16, y + 8.6, 178, 11, C), hline(16, y + 16, 178, 1.3), hline(16, y + 17.8, 178, 0.4)];
}
const ref = (no: string, date: string, y: number, x = 16, w = 178): El[] => [tx(no, x, y, w * 0.6, 11, B), tx(date, x + w * 0.5, y, w * 0.5, 11, { ...B, ...R })];
const tick = (x: number, y: number, label: string, w: number, size = 11): El[] => [box(x, y, 4.8, 4.8, 0.5), tx(label, x + 8, y, w, size)];
const cut = (y: number, x = 8, w = 194): El[] => [hline(x + 9, y, w - 9, 0.5, { dash: true }), art(scissorsArt(), x, y - 2.2, 7.4, undefined, { name: 'Scissors' })];
const oval = (x: number, y: number, w: number, h: number, sw = 0.8, f = ''): El => ({ ...rbox(x, y, w, h, 3, sw, { fill: f }), kind: 'ellipse' }) as El;

/* ------------------------------------------------------------------ templates */

export const PRO_NOTICES: CanvasTemplate[] = [
  {
    id: 'pro-holiday-list-2027',
    label: 'Holiday list 2027',
    category: 'Notices & orders',
    audience: ['government', 'teacher', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Year’s holiday list with dates, days and a note that festival dates may change',
    tags: ['chhutti', 'avkash suchi', 'holidays', 'gazetted holiday', 'calendar 2027'],
    build: () => {
      const H: [string, number, number][] = [['Republic Day', 1, 26], ['Id-ul-Fitr', 3, 10], ['Holi', 3, 23], ['Good Friday', 3, 26], ['Ram Navami', 4, 15], ['Mahavir Jayanti', 4, 19], ['Id-ul-Zuha (Bakrid)', 5, 17], ['Buddha Purnima', 5, 20], ['Muharram', 6, 16], ['Independence Day', 8, 15], ['Milad-un-Nabi', 8, 15], ['Janmashtami', 8, 25], ['Gandhi Jayanti', 10, 2], ['Dussehra', 10, 9], ['Diwali', 10, 29], ['Guru Nanak Jayanti', 11, 14], ['Christmas Day', 12, 25]];
      const rows = H.map(([n, m, d], i) => {
        const [wk, rest] = day(2027, m, d).split(', ');
        return [`${i + 1}`, n, rest.replace(' 2027', ''), wk];
      });
      return make('a4', 'Holiday list 2027', [
        tx('2027', 14, 10, 90, 74, { ...B, letterSpacing: -0.02 }),
        tx('LIST OF\nHOLIDAYS', 108, 15, 88, 27, { ...B, lineHeight: 1.05 }),
        hline(14, 42, 182, 2),
        tx('Name of office / school: ______________________________________', 14, 47, 182, 12, B),
        ...grid(14, 182, [12, 76, 50, 44], ['', 'Holiday', 'Date', 'Day'], rows, { size: 12, style: 'lines', align: ['center', 'left', 'left', 'left'], pad: 2.35 }).els(57),
        tx('Dates of festivals that depend on the moon may change. Any change will be notified separately. Weekly off: Sunday and second Saturday.', 14, 249, 118, 10.5, { lineHeight: 1.4 }),
        ...signature(140, 264, 56, 'Head of Office', 'Seal and date', 11),
        tx('Based on the gazetted holiday list for Central Government offices in Delhi. Check your State’s list before you print.', 14, 280, 182, 9.5),
      ]);
    },
  },
  {
    id: 'pro-transfer-order',
    label: 'Transfer and posting order',
    category: 'Notices & orders',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Transfer order with a from-to table, joining time and endorsement list',
    tags: ['tabadla', 'sthanantaran', 'transfer', 'posting', 'aadesh'],
    build: () => {
      const a = column(16, 178, { size: 11.5, lh: [1.3, 1.7] });
      a.p('In the interest of work and with the approval of the competent authority, the following officials are transferred and posted as shown against their names with immediate effect:')
        .part(
          grid(16, 178, [10, 48, 32, 42, 46], ['', 'Name', 'Post', 'From', 'To'], [
            ['1', 'Shri Ramakant Dubey', 'Head Clerk', 'Tehsil Office, Sadar', 'Collectorate, Records Section'],
            ['2', 'Smt. Geeta Rawat', 'Senior Assistant', 'Collectorate, Nazarat', 'Tehsil Office, Sadar'],
            ['3', 'Shri Asif Ali', 'Junior Assistant', 'Records Section', 'Election Section'],
            ['4', 'Shri Dinesh Kol', 'Driver', 'Vehicle Pool', 'SDM Office, Ramnagari'],
          ], { size: 11, style: 'solid', align: ['center', 'left', 'left', 'left', 'left'], pad: 2.4 })
        )
        .list([
          'The officials shall be relieved by 20.01.2027 and shall report at the new place of posting within the admissible joining time.',
          'Officials at serial nos. 1 and 2 shall hand over charge to each other and send the charge report to this office.',
          'Transfers at serial nos. 3 and 4 are on own request; no travelling allowance shall be admissible for them.',
        ])
        .raw(30, (y) => [tx('By order', 130, y, 64, 11.5, { ...C, italic: true, font: SE }), ...signature(130, y + 17, 64, '(Anuradha Singh)', 'Additional Collector', 11.5)])
        .raw(0.5, (y) => [hline(16, y, 178, 0.4)])
        .p('Endst. No. Estt./2027/118-124                                        Dated: 11.01.2027', B)
        .p('Copy for information and necessary action to:\n1.  The Treasury Officer, Sundarpur\n2.  The Sub-Divisional Magistrates concerned\n3.  The officials concerned\n4.  Personal file / Guard file', { lineHeight: 1.4, size: 11 });
      return make('a4', 'Transfer order', [
        ...office('OFFICE OF THE COLLECTOR', 'District Sundarpur, Madhya Pradesh'),
        ...ref('Order No. Estt./2027/117', 'Date: 11.01.2027', 34),
        rbox(50, 44, 110, 14, 7, 1),
        tx('TRANSFER ORDER', 50, 47, 110, 18, { ...B, ...C, letterSpacing: 0.08 }),
        ...a.fit(65, 283),
      ]);
    },
  },
  {
    id: 'pro-corrigendum',
    label: 'Corrigendum',
    category: 'Notices & orders',
    audience: ['government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Correction notice with “For” and “Read” boxes that nobody can miss',
    tags: ['shuddhi patra', 'correction', 'amendment', 'tender', 'sanshodhan'],
    build: () => {
      const a = column(18, 174, { size: 12, lh: [1.35, 1.7] });
      a.p('All other terms and conditions of the notice remain the same. Bidders who have already submitted their offers may revise them up to the new last date.')
        .p('This corrigendum shall be read as a part of the original notice.')
        .raw(34, (y) => signature(126, y + 18, 66, '(Prakash Hembram)', 'Executive Engineer', 12))
        .p('Copy to:  1. Notice board   2. Website in-charge   3. Accounts Section   4. All empanelled contractors', { size: 11 });
      return make('a4', 'Corrigendum', [
        ...office('RURAL WORKS DIVISION', 'Shyamdanga, Jharkhand'),
        ...ref('No. RWD/NIT/07/2027/Corr-1', 'Date: 9 February 2027', 34),
        tx('CORRIGENDUM', 16, 45, 178, 36, { ...B, ...C, font: SE, letterSpacing: 0.06 }),
        tx('to Notice Inviting Tender No. RWD/NIT/07/2027 dated 27.01.2027', 16, 62, 178, 12, C),
        divider(105, 71, 80),
        tx('The following corrections are made in the above notice:', 18, 84, 174, 12),
        ...[0, 1].flatMap((i) => {
          const y = 97 + i * 48;
          const v = [['Clause 4, last date for submission', '12.02.2027, up to 3:00 pm', '22.02.2027, up to 3:00 pm'], ['Clause 7, estimated cost', '₹14,80,000', '₹18,40,000']][i];
          return [
            tx(`${i + 1}.  ${v[0]}`, 18, y, 174, 12.5, B),
            box(18, y + 8, 78, 32, 0.6),
            box(114, y + 8, 78, 32, 1.8),
            tx('FOR', 23, y + 12, 40, 11, { ...B, letterSpacing: 0.2 }),
            tx('READ', 119, y + 12, 40, 11, { ...B, letterSpacing: 0.2 }),
            tx(v[1], 23, y + 21, 70, i ? 20 : 14, {}),
            tx(v[2], 119, y + 21, 70, i ? 20 : 14, B),
            icon('arrow', 99, y + 19, 12, 9),
          ];
        }),
        ...a.fit(197, 283),
      ]);
    },
  },
  {
    id: 'pro-bilingual-notification',
    label: 'Hindi–English notification',
    category: 'Notices & orders',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'अधिसूचना: same notification in two columns, Hindi on the left and English on the right',
    tags: ['adhisuchna', 'अधिसूचना', 'bilingual', 'gazette', 'rajbhasha', 'notification'],
    build: () => {
      const hi = column(16, 84, { size: 12, lh: [1.45, 1.75] });
      hi.p('सं. प्रशा./15/2027: सर्वसाधारण को सूचित किया जाता है कि नगर परिषद, कमलपुरा के क्षेत्र में स्थित सब्ज़ी मण्डी दिनांक 1 मार्च 2027 से नये परिसर, बाईपास रोड पर संचालित होगी।')
        .n('2.', 'पुराने परिसर में उक्त तिथि के पश्चात् कोई क्रय-विक्रय नहीं किया जाएगा।')
        .n('3.', 'दुकानों का आवंटन पूर्व में जारी सूची के अनुसार रहेगा। आवंटी अपना परिचय-पत्र साथ लाएँ।')
        .n('4.', 'मण्डी का समय प्रातः 5 बजे से दोपहर 12 बजे तक रहेगा।')
        .n('5.', 'किसी भी जानकारी के लिए परिषद कार्यालय के कक्ष सं. 4 में सम्पर्क करें।');
      const en = column(110, 84, { size: 11.5, font: SE, lh: [1.35, 1.75] });
      en.p('No. Admn./15/2027: It is notified for general information that the vegetable market in the area of the Municipal Council, Kamalpura shall function from the new premises on Bypass Road with effect from 1 March 2027.')
        .n('2.', 'No sale or purchase shall take place in the old premises after the said date.')
        .n('3.', 'Shops shall remain allotted as per the list already issued. Allottees shall bring their identity cards.')
        .n('4.', 'The market shall be open from 5 am to 12 noon.')
        .n('5.', 'For any information, contact Room No. 4 of the Council office.');
      return make('a4', 'Bilingual notification', [
        box(10, 10, 190, 277, 0.5),
        tx('कार्यालय नगर परिषद, कमलपुरा', 14, 16, 182, 20, { ...B, ...C }),
        tx('OFFICE OF THE MUNICIPAL COUNCIL, KAMALPURA', 14, 27, 182, 14, { ...B, ...C, font: SE }),
        hline(10, 37, 190, 0.5),
        fill(10, 37, 95, 17),
        tx('अधिसूचना', 10, 40, 95, 24, { ...B, ...C, ...W }),
        tx('NOTIFICATION', 105, 41.5, 95, 18, { ...B, ...C, font: SE, letterSpacing: 0.1 }),
        hline(10, 54, 190, 0.5),
        tx('कमलपुरा, 12 फरवरी 2027', 16, 58, 84, 11.5, B),
        tx('Kamalpura, 12 February 2027', 110, 58, 84, 11.5, { ...B, font: SE }),
        vline(105, 37, 185, 0.5),
        ...hi.fit(69, 218),
        ...en.fit(69, 218),
        hline(10, 222, 190, 0.5),
        ...signature(120, 246, 70, '(मोहनलाल शर्मा / Mohan Lal Sharma)', 'आयुक्त / Commissioner', 11),
        oval(22, 228, 32, 32, 0.6),
        tx('कार्यालय\nमुहर / Seal', 22, 239, 32, 10, { ...C, lineHeight: 1.3 }),
        hline(10, 266, 190, 0.5),
        tx('प्रतिलिपि / Copy to:  1. जिला कलक्टर / District Collector   2. मण्डी समिति / Market Committee   3. सूचना पट्ट / Notice board', 16, 270, 178, 10.5, { lineHeight: 1.45 }),
      ]);
    },
  },
  {
    id: 'pro-show-cause',
    label: 'Show cause memo (staff)',
    category: 'Notices & orders',
    audience: ['government', 'teacher', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Show cause to an employee with absence record, reply deadline and acknowledgement',
    tags: ['karan batao', 'kaaran bataao', 'memo', 'warning', 'absent', 'discipline'],
    build: () => {
      const a = column(16, 178, { size: 11.5, lh: [1.3, 1.65] });
      a.p('To\nShri Manish Solanki, Store Assistant\nEmployee Code 0418, Central Store', { lineHeight: 1.4 })
        .p('It is noticed from the attendance record that you were absent from duty without leave or information on the dates given below:')
        .part(
          grid(16, 178, [38, 38, 102], ['Date', 'Day', 'Remarks'], [
            ['05.07.2027', 'Monday', 'No leave application received'],
            ['06.07.2027', 'Tuesday', 'Two phone calls made; no answer'],
            ['12.07.2027', 'Monday', 'Left the office at 1:15 pm without permission'],
          ], { size: 11.5, style: 'lines', align: ['left', 'left', 'left'], pad: 2.3 })
        )
        .list(['Your absence held up the issue of material to three sections and caused inconvenience to the public.', 'This amounts to neglect of duty and a breach of the conduct rules of this office.', 'You are therefore directed to show cause in writing why disciplinary action should not be taken against you.'])
        .raw(25, (y) => [
          box(16, y, 178, 25, 1.4),
          tx('REPLY MUST REACH THIS OFFICE BY', 22, y + 4.5, 100, 10.5, { ...B, letterSpacing: 0.06 }),
          tx('Friday, 23 July 2027, 5:00 pm', 22, y + 11.5, 120, 20, B),
          art(clockArt(5, 0), 170, y + 4, 17),
        ])
        .p('If no reply is received by this date, it shall be presumed that you have nothing to say, and action shall be taken on the basis of the record.')
        .raw(27, (y) => signature(130, y + 15, 64, '(Kalpana Wagh)', 'Administrative Officer', 11.5));
      return make('a4', 'Show cause memo', [
        ...office('DISTRICT HEALTH STORES', 'Civil Hospital Campus, Madhavpura'),
        ...ref('Memo No. DHS/Estt/2027/62', 'Date: 14 July 2027', 34),
        tx('SHOW CAUSE NOTICE', 16, 43, 178, 21, { ...B, ...C, letterSpacing: 0.06 }),
        hline(66, 54, 78, 0.9),
        ...a.fit(61, 256),
        ...cut(262),
        tx('ACKNOWLEDGEMENT: Received Memo No. DHS/Estt/2027/62 on ____ / ____ / 2027 at ______', 16, 267, 178, 11),
        tx('Name: ____________________________          Signature: ____________________________', 16, 277, 178, 11),
      ]);
    },
  },
  {
    id: 'pro-relieving-order',
    label: 'Relieving order',
    category: 'Notices & orders',
    audience: ['government', 'teacher', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Relieving order with service particulars and a no-dues grid for each section',
    tags: ['karyamukt', 'relieving', 'no dues', 'charge handover', 'lpc'],
    build: () => {
      const a = column(20, 170, { size: 11.5, font: SE, lh: [1.35, 1.7] });
      a.p('In compliance with Order No. DEO/Trf/2027/304 dated 22.03.2027, Smt. Vandana Thakur, TGT (Science), is relieved of her duties in this school in the afternoon of 31.03.2027. She is directed to report to the Principal, Government Senior Secondary School, Nandanpura.')
        .part(
          grid(20, 170, [46, 39, 46, 39], null, [
            ['Date of joining here', '11.07.2021', 'Employee code', 'HP-30917'],
            ['Date of relieving', '31.03.2027 (A.N.)', 'Joining time admissible', '10 days'],
            ['Casual leave taken', '3 days in 2027', 'Earned leave balance', '84 days'],
          ], { size: 11, font: SE, pad: 2.2 })
        )
        .h('NO DUES CERTIFICATE', { font: 'switzer', size: 11.5, letterSpacing: 0.1 })
        .part(
          grid(20, 170, [56, 38, 38, 38], ['Section', 'Dues, if any', 'Signature', 'Date'], ['Library', 'Science laboratory', 'Examination records', 'Accounts and mid-day meal', 'Identity card and keys'].map((s) => [s, 'Nil', '', '']), { size: 11, font: SE, minH: 9.4, align: ['left', 'center', 'center', 'center'] })
        )
        .p('The school places on record its appreciation of her sincere work and wishes her success in the new posting.', { italic: true })
        .raw(28, (y) => [...signature(20, y + 16, 62, 'Smt. Vandana Thakur', 'Official relieved', 11), ...signature(128, y + 16, 62, '(Rajesh Negi)', 'Principal', 11)])
        .p('Copy to:  1. District Education Officer   2. Principal, GSSS Nandanpura   3. Treasury Office   4. Service book', { size: 10.5 });
      return make('a4', 'Relieving order', [
        ...doubleFrame(210, 297, 9, 0.5, 0.9, 1),
        tx('GOVERNMENT HIGH SCHOOL, DEVGAON KHURD', 20, 17, 170, 17, { ...B, ...C, font: SE }),
        tx('District Nandanpura, Himachal Pradesh', 20, 25.5, 170, 11.5, { ...C, font: SE }),
        hline(20, 34, 170, 0.8),
        ...ref('No. GHS/Estt/2027/41', 'Dated: 31.03.2027', 38, 20, 170),
        tx('RELIEVING ORDER', 20, 48, 170, 20, { ...B, ...C, font: SE, letterSpacing: 0.12 }),
        ...a.fit(63, 280),
      ]);
    },
  },
  {
    id: 'pro-duty-allocation',
    label: 'Work allocation order',
    category: 'Notices & orders',
    audience: ['government', 'teacher', 'police'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Who does what: six name cards with duties, phone and link officer, on a landscape sheet',
    tags: ['karya vibhajan', 'duty list', 'staff', 'responsibility', 'link officer'],
    build: () => {
      const people: [string, string, string, string][] = [
        ['Smt. Rekha Pandit', 'Section Officer', 'Overall charge; court cases; audit replies', 'Shri Ajay'],
        ['Shri Ajay Mandal', 'Senior Assistant', 'Salary bills, GPF, pension papers', 'Smt. Rekha'],
        ['Km. Farida Begum', 'Assistant', 'Dak receipt and despatch; RTI register', 'Shri Tapan'],
        ['Shri Tapan Ghosh', 'Assistant', 'Purchase, stock register, AMC of machines', 'Km. Farida'],
        ['Shri Bikash Roy', 'Data Operator', 'Website, e-office, monthly reports', 'Shri Tapan'],
        ['Shri Sukumar Das', 'Peon', 'Opening and closing; file movement; photocopy', 'Shri Bikash'],
      ];
      return make('a4-land', 'Work allocation order', [
        tx('WORK ALLOCATION ORDER', 14, 12, 180, 24, B),
        tx('General Section, Block Development Office, Shyamdanga', 14, 23.5, 180, 12),
        tx('Order No. BDO/GS/2027/09\nDate: 4 January 2027', 203, 13, 80, 11.5, { ...R, ...B, lineHeight: 1.5 }),
        hline(14, 32, 269, 1.6),
        tx('The work of the section is distributed as follows with immediate effect. This cancels all earlier orders on the subject.', 14, 36, 269, 12),
        ...people.flatMap(([n, p, w, l], i) => {
          const x = 14 + (i % 3) * 91;
          const y = 46 + Math.floor(i / 3) * 60;
          return [
            rbox(x, y, 87, 56, 2.5, 0.7),
            oval(x + 5, y + 5, 12, 12, 0.9),
            tx(`${i + 1}`, x + 5, y + 7.8, 12, 14, { ...B, ...C }),
            tx(n, x + 21, y + 5, 63, 13.5, B),
            tx(p, x + 21, y + 11.5, 63, 11),
            hline(x + 5, y + 20.5, 77, 0.4),
            tx(w, x + 5, y + 24, 77, 12, { lineHeight: 1.4 }),
            hline(x + 5, y + 45.5, 77, 0.35, { dash: true }),
            tx(`When absent:  ${l}`, x + 5, y + 48, 77, 10.5),
          ];
        }),
        tx('1.  No file shall be kept pending for more than three working days.\n2.  The link officer shall attend to urgent work when the official is on leave.', 14, 172, 170, 11.5, { lineHeight: 1.55 }),
        ...signature(213, 185, 70, '(Sourav Chatterjee)', 'Block Development Officer', 12),
      ]);
    },
  },
  {
    id: 'pro-walk-in-interview',
    label: 'Walk-in interview notice',
    category: 'Notices & orders',
    audience: ['government', 'teacher', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Vacancy notice with posts table, date block and list of papers to bring',
    tags: ['bharti', 'naukri', 'vacancy', 'job notice', 'recruitment', 'saakshatkar'],
    build: () =>
      make('a4', 'Walk-in interview', [
        tx('SHANTI DEVI MEMORIAL HOSPITAL', 14, 13, 182, 16, { ...B, letterSpacing: 0.02 }),
        tx('Station Road, Sundarpur  ·  Advt. No. 03/2027', 14, 21, 182, 11.5),
        hline(14, 29, 182, 0.5),
        tx('WALK-IN\nINTERVIEW', 14, 34, 120, 50, { ...B, lineHeight: 1 }),
        rbox(140, 35, 56, 40, 3, 1.6),
        fill(140, 35, 56, 10),
        tx('MARCH 2027', 140, 37.4, 56, 12, { ...B, ...C, ...W, letterSpacing: 0.08 }),
        tx('18', 140, 46, 56, 50, { ...B, ...C, lineHeight: 1.05 }),
        tx('Thursday, 10 am to 1 pm', 140, 67.5, 56, 10.5, C),
        tx('for contract posts of one year, extendable on good performance', 14, 73, 120, 11.5),
        ...grid(14, 182, [54, 16, 74, 38], ['Post', 'Nos.', 'Qualification and experience', 'Pay per month'], [
          ['Staff Nurse', '6', 'GNM or B.Sc. Nursing with valid registration; 1 year in a ward', '₹22,000'],
          ['Laboratory Technician', '2', 'DMLT; 2 years in a hospital laboratory', '₹18,000'],
          ['Pharmacist', '1', 'D.Pharm with State registration', '₹20,000'],
          ['Ward Attendant', '4', 'Class 8 pass; able to work in shifts', '₹12,500'],
        ], { size: 11.5, style: 'solid', align: ['left', 'center', 'left', 'right'], pad: 2.8 }).els(84),
        tx('BRING WITH YOU', 14, 162, 90, 12, { ...B, letterSpacing: 0.1 }),
        ...['Bio-data with phone number', 'Two passport photographs', 'Original certificates and one set of copies', 'Aadhaar card or other photo ID', 'Experience certificate, if any'].flatMap((l, i) => tick(14, 171 + i * 9, l, 86, 11.5)),
        vline(106, 162, 54, 0.5),
        tx('PLEASE NOTE', 112, 162, 84, 12, { ...B, letterSpacing: 0.1 }),
        tx('Registration closes at 11:30 am.\nAge limit: 40 years on 1 March 2027.\nNo travel allowance will be paid.\nThe hospital may increase or reduce the number of posts.\nNo fee is charged at any stage.', 112, 171, 84, 11.5, { lineHeight: 1.6 }),
        fill(14, 226, 182, 24),
        tx('Venue:  Conference Hall, 2nd Floor, Administrative Block', 20, 230, 170, 14, { ...B, ...W }),
        tx('Help desk: 98765 43210, 10 am to 5 pm', 20, 239.5, 170, 12, W),
        ...signature(130, 272, 66, 'Medical Superintendent', undefined, 11.5),
        tx('Date: 3 March 2027', 14, 273, 80, 11.5),
      ]),
  },
  {
    id: 'pro-auction-notice',
    label: 'Auction notice (Nilami)',
    category: 'Notices & orders',
    audience: ['government', 'police', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Public auction of old items: lot table with reserve price, inspection dates and terms',
    tags: ['nilami', 'neelami', 'auction', 'scrap', 'kabad', 'old furniture'],
    build: () => {
      const a = column(16, 178, { size: 11.5, lh: [1.3, 1.6] });
      a.part(
        grid(16, 178, [16, 84, 24, 54], ['Lot', 'Particulars', 'Qty', 'Reserve price (₹)'], [
          ['1', 'Broken steel almirahs and racks', '14', '18,000'],
          ['2', 'Old wooden desks and benches', '60', '24,000'],
          ['3', 'Unserviceable desktop computers and printers', '22', '15,500'],
          ['4', 'Ceiling fans, not in working order', '35', '7,000'],
          ['5', 'Waste paper and old answer books (by weight)', 'approx. 900 kg', '₹14 per kg'],
        ], { size: 11.5, align: ['center', 'left', 'center', 'right'], pad: 2.3 })
      )
        .h('TERMS', { size: 12, letterSpacing: 0.1 })
        .list([
          'Items may be inspected on 20 and 21 April 2027 between 11 am and 4 pm.',
          'Each bidder shall deposit ₹2,000 as earnest money before the auction. It will be returned to unsuccessful bidders the same day.',
          'The highest bidder shall pay 25% at the fall of the hammer and the balance with GST, as applicable, within three days.',
          'Items shall be lifted within seven days at the bidder’s own cost. After that, ground rent of ₹200 per day will be charged.',
          'Items are sold on “as is where is” basis. The Auction Committee may accept or reject any bid and record its reasons.',
        ])
        .raw(28, (y) => signature(130, y + 16, 64, 'Chairman, Auction Committee', 'Government Polytechnic, Ratanpura', 11.5));
      return make('a4', 'Auction notice', [
        tx('GOVERNMENT POLYTECHNIC, RATANPURA', 16, 13, 178, 14, { ...B, letterSpacing: 0.04 }),
        tx('No. GPJ/Store/2027/55  ·  Dated 8 April 2027', 16, 20, 178, 11),
        fill(16, 28, 178, 44),
        art(GAVEL, 24, 33, 36, undefined, { name: 'Hammer', invert: true }),
        tx('PUBLIC AUCTION', 68, 34, 122, 32, { ...B, ...W }),
        tx('of unserviceable stores and furniture', 68, 48, 122, 13, W),
        tx('Saturday, 24 April 2027  ·  11:00 am', 68, 57, 122, 16, { ...B, ...W }),
        tx('Place: Workshop compound, near Gate No. 2', 16, 77, 178, 12.5, B),
        ...a.fit(87, 283),
      ]);
    },
  },
  {
    id: 'pro-quotation-notice',
    label: 'Quotation inviting notice',
    category: 'Notices & orders',
    audience: ['government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Short enquiry for small purchases with a rate table for the vendor to fill',
    tags: ['quotation', 'rate enquiry', 'purchase', 'vendor', 'dar suchi', 'kotation'],
    build: () =>
      make('a4', 'Quotation notice', [
        ...office('OFFICE OF THE CHILD DEVELOPMENT PROJECT', 'Nandihalli, Karnataka'),
        ...ref('Enquiry No. CDP/Pur/2027/18', 'Date: 2 August 2027', 34),
        tx('NOTICE INVITING QUOTATIONS', 16, 44, 178, 20, { ...B, ...C }),
        tx('Sealed quotations are invited from registered firms for the supply of the items given below. Rates should include packing, delivery at this office and all charges except GST, which should be shown separately.', 16, 57, 178, 11.5, { lineHeight: 1.45 }),
        ...[['Last date', '16 Aug, 3 pm'], ['Opening', '16 Aug, 4 pm'], ['Delivery', 'in 15 days'], ['Rates valid', '60 days']].flatMap(([k, v], i) => [box(16 + i * 44.5, 77, 44.5, 19, 0.6), tx(k, 16 + i * 44.5, 80, 44.5, 10.5, C), tx(v, 16 + i * 44.5, 86.5, 44.5, 13, { ...B, ...C })]),
        ...grid(16, 178, [10, 76, 20, 24, 20, 28], ['', 'Item and specification', 'Qty', 'Rate (₹)', 'GST %', 'Amount (₹)'], [
          ['1', 'Plastic chair for children, ISI quality', '120', '', '', ''],
          ['2', 'Steel plate, 10 inch', '200', '', '', ''],
          ['3', 'Steel tumbler, 200 ml', '200', '', '', ''],
          ['4', 'Floor mat, 6 × 4 feet, washable', '40', '', '', ''],
          ['5', 'Weighing scale for infants, 20 kg', '4', '', '', ''],
          ['6', 'White board with stand, 3 × 2 feet', '8', '', '', ''],
          ['', 'Total', '', '', '', ''],
        ], { size: 11, style: 'solid', align: ['center', 'left', 'center', 'right', 'center', 'right'], minH: 9.4, boldLast: true }).els(102),
        tx('CONDITIONS', 16, 185, 90, 11.5, { ...B, letterSpacing: 0.1 }),
        ...column(16, 178, { size: 11, lh: [1.3, 1.5] })
          .list(['Write “Quotation for anganwadi items, due 16.08.2027” on the sealed envelope.', 'Attach copies of the GST registration and PAN.', 'Payment will be made by bank transfer within 30 days of receiving the goods in good condition.', 'The office may accept or reject any or all quotations without giving a reason.'])
          .fit(192, 222),
        box(16, 228, 104, 54, 0.6, { dash: true }),
        tx('TO BE FILLED BY THE FIRM', 21, 232, 94, 10.5, { ...B, letterSpacing: 0.06 }),
        ...['Firm', 'GSTIN', 'Phone', 'Signature and seal'].flatMap((l, i) => [tx(l, 21, 241 + i * 10, 40, 11), hline(i === 3 ? 58 : 38, 245.4 + i * 10, i === 3 ? 57 : 77, 0.35, { locked: true })]),
        ...signature(130, 262, 64, '(Lalitha Gowda)', 'Project Officer', 11.5),
      ]),
  },
  {
    id: 'pro-jansunwai-notice',
    label: 'Jan Sunwai notice (Hindi)',
    category: 'Notices & orders',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'जनसुनवाई: weekly public hearing notice with days, officers and complaint steps',
    tags: ['जनसुनवाई', 'jansunwai', 'public hearing', 'shikayat', 'samadhan', 'tehsil diwas'],
    build: () =>
      make('a4', 'Jan Sunwai', [
        tx('कार्यालय उपजिलाधिकारी, रामनगरी', 14, 14, 182, 18, { ...B, ...C }),
        tx('जनपद सुन्दरपुर', 14, 24, 182, 13, C),
        art(HORN, 18, 36, 34, undefined, { name: 'Loudspeaker' }),
        tx('जनसुनवाई', 56, 32, 140, 62, { ...B, lineHeight: 1.25 }),
        fill(14, 66, 182, 14),
        tx('आपकी समस्या, हमारी ज़िम्मेदारी', 14, 69, 182, 17, { ...B, ...C, ...W }),
        tx('सभी नागरिकों को सूचित किया जाता है कि निम्न कार्यक्रम के अनुसार जनसुनवाई की जाएगी:', 14, 86, 182, 13, { lineHeight: 1.45 }),
        ...grid(14, 182, [34, 44, 52, 52], ['दिन', 'समय', 'अधिकारी', 'स्थान'], [
          ['सोमवार', 'प्रातः 10 से 12 बजे', 'उपजिलाधिकारी', 'तहसील सभागार'],
          ['बुधवार', 'प्रातः 10 से 12 बजे', 'तहसीलदार', 'तहसील सभागार'],
          ['शुक्रवार', 'दोपहर 2 से 4 बजे', 'नायब तहसीलदार', 'ब्लॉक कार्यालय'],
        ], { size: 13, style: 'solid', align: ['left', 'left', 'left', 'left'], pad: 3 }).els(103),
        ...['प्रार्थना-पत्र दो प्रतियों में लाएँ', 'पहचान-पत्र की छायाप्रति लगाएँ', 'पावती (रसीद) अवश्य लें'].flatMap((l, i) => {
          const x = 14 + i * 62;
          return [rbox(x, 154, 58, 44, 3, 0.8), oval(x + 22, 158, 14, 14, 1), tx(`${i + 1}`, x + 22, 161, 14, 17, { ...B, ...C }), tx(l, x + 4, 176, 50, 13.5, { ...B, ...C, lineHeight: 1.4 })];
        }),
        tx('राजस्व, राशन कार्ड, पेंशन, आवास, बिजली और सड़क से सम्बन्धित शिकायतें सुनी जाएँगी। शिकायत का निस्तारण 15 दिन के भीतर करने का प्रयास किया जाएगा। न्यायालय में विचाराधीन मामले नहीं सुने जाएँगे।', 14, 206, 182, 13, { lineHeight: 1.6 }),
        rbox(14, 237, 92, 34, 3, 1.2),
        tx('सहायता के लिए फ़ोन करें', 14, 242, 92, 12.5, C),
        tx('98765 43210', 14, 251, 92, 26, { ...B, ...C }),
        ...signature(126, 257, 70, 'उपजिलाधिकारी', 'रामनगरी, सुन्दरपुर', 13),
        tx('कोई शुल्क नहीं  ·  किसी बिचौलिये को पैसा न दें', 14, 278, 182, 13, { ...B, ...C }),
      ]),
  },
  {
    id: 'pro-gram-sabha',
    label: 'Gram Sabha notice (Hindi)',
    category: 'Notices & orders',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'ग्राम सभा की सूचना: decorated frame, date, place and agenda in Hindi',
    tags: ['ग्राम सभा', 'gram sabha', 'panchayat', 'sarpanch', 'pradhan', 'baithak'],
    build: () => {
      const a = column(26, 158, { size: 13, lh: [1.45, 1.75] });
      a.list(
        [
          'पिछली बैठक की कार्यवाही पढ़कर सुनाना और पुष्टि करना।',
          'वर्ष 2026-27 के आय-व्यय का विवरण प्रस्तुत करना।',
          'मनरेगा के कार्यों की प्रगति और नये कार्यों का चयन।',
          'पेयजल, नाली और सड़क की मरम्मत पर विचार।',
          'आवास योजना के पात्र परिवारों की सूची का सत्यापन।',
          'अध्यक्ष की अनुमति से अन्य विषय।',
        ],
        { mark: (i) => `${'१२३४५६'[i - 1]}.`, hang: 9 }
      );
      return make('a4', 'Gram Sabha notice', [
        ...decoCorners(210, 297, 9, 28),
        box(12, 12, 186, 273, 0.5),
        tx('ग्राम पंचायत देवगाँव खुर्द', 26, 24, 158, 24, { ...B, ...C }),
        tx('विकास खण्ड रामनगरी, जनपद सुन्दरपुर', 26, 36, 158, 13, C),
        divider(105, 45, 90),
        tx('ग्राम सभा की खुली बैठक', 26, 56, 158, 32, { ...B, ...C }),
        tx('समस्त ग्रामवासियों को सूचित किया जाता है कि ग्राम सभा की बैठक निम्नानुसार होगी। सभी मतदाता अवश्य पधारें।', 26, 75, 158, 13, { ...C, lineHeight: 1.5 }),
        ...[['दिनांक', '2 अक्टूबर 2027', 'शनिवार'], ['समय', 'प्रातः 10 बजे', 'समय पर आएँ'], ['स्थान', 'पंचायत भवन', 'देवगाँव खुर्द']].flatMap(([k, v, s], i) => {
          const x = 24 + i * 55;
          return [box(x, 94, 52, 34, i === 0 ? 1.6 : 0.6), tx(k, x, 97.5, 52, 11.5, C), tx(v, x, 105, 52, 17, { ...B, ...C }), tx(s, x, 117, 52, 12, C)];
        }),
        tx('विचारणीय विषय', 26, 136, 158, 17, { ...B, ...C }),
        hline(76, 146, 58, 0.8),
        ...a.fit(152, 226),
        tx('महिलाओं और वरिष्ठ नागरिकों के बैठने की अलग व्यवस्था रहेगी।', 26, 230, 158, 12.5, { ...C, ...B }),
        ...signature(28, 256, 62, 'ग्राम पंचायत सचिव', undefined, 13),
        ...signature(120, 256, 62, 'ग्राम प्रधान', undefined, 13),
        tx('जारी दिनांक: 17 सितम्बर 2027', 46, 271, 118, 11.5, C),
      ]);
    },
  },
  {
    id: 'pro-lok-adalat',
    label: 'Lok Adalat notice',
    category: 'Notices & orders',
    audience: ['government', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Settlement day notice: which cases can be settled, benefits and how to apply',
    tags: ['lok adalat', 'samjhauta', 'settlement', 'legal aid', 'vidhik seva', 'court'],
    build: () => {
      const types = ['Cheque bounce cases', 'Bank recovery', 'Motor accident claims', 'Family disputes (except divorce)', 'Electricity and water bills', 'Land and other civil cases'];
      return make('a4', 'Lok Adalat notice', [
        vline(16, 14, 60, 2.4),
        tx('DISTRICT LEGAL SERVICES COMMITTEE, MADHAVPURA', 21, 14, 172, 12.5, { ...B, letterSpacing: 0.02 }),
        tx('LOK ADALAT', 21, 21, 172, 62, { ...B, font: SE, lineHeight: 1.1, letterSpacing: 0.02 }),
        tx('Settle your case in one day, by mutual agreement', 21, 48, 172, 16, { font: SE, italic: true }),
        tx('Saturday, 11 September 2027, 10:00 am, District Court Building', 21, 61, 172, 15, B),
        art(scalesArt(), 80, 82, 50, undefined, { name: 'Scales of justice' }),
        tx('CASES THAT CAN BE SETTLED', 16, 140, 178, 12.5, { ...B, ...C, letterSpacing: 0.12 }),
        ...types.flatMap((l, i) => {
          const x = 16 + (i % 2) * 90;
          const y = 149 + Math.floor(i / 2) * 13.5;
          return [rbox(x, y, 88, 11, 5.5, 0.6), tx(l, x, y + 3, 88, 12, { ...C, ...B })];
        }),
        tx('WHY LOK ADALAT', 16, 196, 84, 12.5, { ...B, letterSpacing: 0.1 }),
        ...column(16, 84, { size: 11.5, lh: [1.3, 1.5] }).list(['No court fee; fee already paid is refunded', 'The award is final and has no appeal', 'Nobody wins or loses; relations are saved', 'Both parties speak for themselves'], { mark: () => '•', hang: 5 }).fit(204, 246),
        vline(105, 196, 50, 0.4),
        tx('HOW TO APPLY', 111, 196, 84, 12.5, { ...B, letterSpacing: 0.1 }),
        ...column(111, 83, { size: 11.5, lh: [1.3, 1.5] }).list(['Give a simple application to the court where your case is pending', 'For a dispute not yet in court, apply at our office', 'Last date: 31 August 2027']).fit(204, 246),
        box(16, 253, 178, 29, 1.2),
        tx('Free legal aid and help with the application', 22, 257.5, 110, 12),
        tx('Call 98765 43210', 22, 265, 110, 24, B),
        ...signature(136, 271, 52, 'Secretary', undefined, 11.5),
      ]);
    },
  },
  {
    id: 'pro-encroachment-notice',
    label: 'Encroachment removal notice',
    category: 'Notices & orders',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Municipal notice with measured sketch of the encroachment and days to remove it',
    tags: ['atikraman', 'encroachment', 'nagar nigam', 'municipal', 'notice', 'illegal construction'],
    build: () => {
      const a = column(16, 178, { size: 11.5, lh: [1.3, 1.65] });
      a.p('On inspection of the site on ____ / ____ / 2027 by the staff of this office, it was found that you have occupied public land without permission, as shown in the sketch above. You are hereby called upon to remove it yourself within the time given in this notice.')
        .p('If you have any title paper, permission or stay order of a court, produce it at this office within the same period. You may also ask for a personal hearing.')
        .p('If the encroachment is not removed in time, it shall be removed by this office under section ________ of the ______________________________ Act, and the cost shall be recovered from you.')
        .raw(28, (y) => [
          tx('Served on: ____ / ____ / 2027\nMode: by hand / pasted at site', 16, y + 12, 90, 11.5, { lineHeight: 1.5 }),
          ...signature(130, y + 15, 64, '(Name of officer)', 'Encroachment Officer', 11.5),
        ]);
      return make('a4', 'Encroachment notice', [
        ...office('MUNICIPAL COUNCIL, KAMALPURA', 'Encroachment Removal Cell'),
        ...ref('Notice No. ERC/2027/______', 'Date: ____ / ____ / 2027', 34),
        tx('NOTICE TO REMOVE\nENCROACHMENT', 16, 44, 110, 25, { ...B, lineHeight: 1.08 }),
        fill(138, 44, 56, 30),
        tx('REMOVE WITHIN', 138, 47, 56, 10.5, { ...B, ...C, ...W, letterSpacing: 0.08 }),
        tx('7 DAYS', 138, 53, 56, 32, { ...B, ...C, ...W }),
        tx('of receiving this', 138, 67.5, 56, 10.5, { ...C, ...W }),
        ...grid(16, 178, [44, 134], null, [
          ['Name of occupier', 'Shri / Smt. ________________________________________'],
          ['Place', 'Shop front, near ____________________, Ward No. ______'],
          ['Nature', 'Pucca platform / tin shed / steps / stall / ____________'],
        ], { size: 11.5, boldFirst: true, pad: 2 }).els(79),
        box(16, 111, 178, 56, 0.6),
        tx('SKETCH (not to scale)', 20, 114, 70, 10, { ...B, letterSpacing: 0.06 }),
        box(56, 120, 60, 18, 1.1),
        tx('Shop / house', 56, 127, 60, 11, C),
        ...Array.from({ length: 9 }, (_, i) => hline(61 + i * 5, 143.5, 9, 0.4, { rot: 120 })),
        box(63, 138, 46, 11, 0.8, { dash: true }),
        tx('Encroached part:\n______ ft  ×  ______ ft', 124, 138, 66, 11, { ...B, lineHeight: 1.35 }),
        hline(112, 143, 11, 0.5),
        hline(16, 151, 178, 0.6),
        tx('PUBLIC ROAD', 16, 156.5, 178, 12, { ...C, ...B, letterSpacing: 0.4 }),
        ...a.fit(174, 283),
      ]);
    },
  },
  {
    id: 'pro-appearance-notice',
    label: 'Police notice to appear 35(3)',
    category: 'Notices & orders',
    audience: ['police', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Blank for notice of appearance under section 35(3) BNSS with office copy to sign',
    tags: ['bnss 35', '41a', 'police notice', 'hazir', 'appearance', 'thana'],
    build: () => {
      const a = column(16, 178, { size: 11.5, font: SE, lh: [1.4, 1.85] });
      a.p('To,\n______________________________________ (name of the accused / noticee)\n______________________________________________ (last known address)\n______________________________ (phone number / email, if any)', { lineHeight: 1.75 })
        .p('In pursuance of sub-section (3) of section 35 of the Bharatiya Nagarik Suraksha Sanhita, 2023, I hereby inform you that during the investigation of FIR / Case No. ____________ dated ____ / ____ / 20____ under section(s) ____________________ registered at Police Station ____________________, it is revealed that there are reasonable grounds to question you to ascertain facts and circumstances from you in relation to the said investigation.')
        .p('You are hereby directed to appear before me at the place, date and time given below:')
        .raw(25, (y) => ['POLICE STATION', 'DATE', 'TIME'].flatMap((l, i) => {
          const x = [16, 92, 146][i];
          const w = [72, 50, 48][i];
          return [box(x, y, w, 25, 0.9), tx(l, x + 4, y + 3, w - 8, 10, { ...B, letterSpacing: 0.1 }), tx(['', '____ / ____ / 20____', '______  AM / PM'][i], x + 4, y + 14, w - 6, 11.5, { font: SE })];
        }))
        .raw(34, (y) => [
          oval(22, y + 2, 30, 30, 0.6),
          tx('SEAL', 22, y + 14.5, 30, 10, { ...C, letterSpacing: 0.15 }),
          ...signature(122, y + 15, 72, 'Signature', undefined, 11),
          tx('Name and designation of the\nofficer in charge: ________________', 112, y + 22, 82, 11, { font: SE, lineHeight: 1.5 }),
        ]);
      return make('a4', 'Notice of appearance', [
        box(10, 10, 190, 277, 0.5),
        tx('Serial No. ____________', 16, 16, 80, 11.5, { font: SE }),
        tx('Police Station ______________________', 104, 16, 90, 11.5, { ...R, font: SE }),
        tx('NOTICE FOR APPEARANCE BY THE POLICE', 16, 29, 178, 18, { ...B, ...C, font: SE }),
        tx('[See section 35(3), Bharatiya Nagarik Suraksha Sanhita, 2023]', 16, 38.5, 178, 11.5, { ...C, font: SE }),
        hline(16, 48, 178, 1),
        ...a.fit(54, 246),
        hline(10, 250, 190, 0.5, { dash: true }),
        tx('OFFICE COPY: RECEIPT OF THE NOTICE', 16, 254, 178, 10.5, { ...B, letterSpacing: 0.08 }),
        tx('Received the original on ____ / ____ / 20____ at ______ AM / PM', 16, 263, 178, 11.5, { font: SE }),
        tx('Signature of noticee: __________________     Served by (name, no.): __________________', 16, 274, 178, 11, { font: SE }),
      ]);
    },
  },
  {
    id: 'pro-witness-notice',
    label: 'Notice to witness (S. 179)',
    category: 'Notices & orders',
    audience: ['police', 'advocate'],
    premium: true,
    presetId: 'a5',
    blurb: 'Half-sheet call to a witness under section 179 BNSS, polite and easy to read',
    tags: ['gawah', 'witness', 'bnss 179', '160 crpc', 'statement', 'bayan'],
    build: () => {
      const a = column(13, 122, { size: 11, lh: [1.35, 1.7] });
      a.p('To,\nShri / Smt. ________________________________\nR/o ______________________________________', { lineHeight: 1.65 })
        .p('You appear to know the facts of the case given above. Under section 179 of the Bharatiya Nagarik Suraksha Sanhita, 2023, you are required to attend before me as a WITNESS:')
        .raw(22, (y) => [
          fill(13, y, 122, 22),
          tx('Date  ____ / ____ / 20____        Time  ____________', 18, y + 4.5, 114, 12, { ...B, ...W }),
          tx('Place  ______________________________________', 18, y + 13, 114, 12, { ...B, ...W }),
        ])
        .p('Please bring an identity card and any document connected with the case. You are called as a witness, not as an accused.')
        .p('A male person under 15 or above 60 years, a woman, a person with disability or a person with acute illness need not come to the police station. The officer will meet them at the place where they live.', { size: 10.5 })
        .raw(21, (y) => [tx('Date: ____ / ____ / 20____', 13, y + 12, 55, 10.5), ...signature(77, y + 11, 58, 'Investigating Officer', 'Name, rank and phone', 10.5)]);
      return make('a5', 'Notice to witness', [
        box(7, 7, 134, 196, 0.8),
        tx('POLICE STATION ____________________', 13, 13, 122, 12, B),
        tx('District ____________________   ·   No. __________', 13, 20, 122, 10.5),
        hline(13, 27, 122, 1),
        tx('NOTICE TO WITNESS', 13, 31, 122, 19, { ...B, letterSpacing: 0.03 }),
        tx('FIR / Case no. ____________ dated ____ / ____ / 20____', 13, 41, 122, 11),
        ...a.fit(50, 198),
      ]);
    },
  },
  {
    id: 'pro-tenant-verification',
    label: 'Tenant verification notice',
    category: 'Notices & orders',
    audience: ['police', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Police appeal to landlords: four steps, papers needed and where to submit',
    tags: ['kirayedar satyapan', 'police verification', 'landlord', 'tenant', 'servant'],
    build: () => {
      const steps: [string, string][] = [
        ['Take the form', 'from the police station or the official police website of your State'],
        ['Fill in the details', 'of the tenant, helper or paying guest, with permanent address'],
        ['Attach papers', 'photo, Aadhaar or other ID, and a copy of the rent agreement'],
        ['Submit and keep proof', 'at the beat desk, and keep the stamped receipt with you'],
      ];
      return make('a4', 'Tenant verification', [
        box(9, 9, 192, 279, 1.4),
        art(shieldArt(), 16, 16, 24, undefined, { name: 'Badge' }),
        tx('POLICE STATION RAMNAGARI', 46, 18, 146, 18, B),
        tx('Public notice  ·  12 April 2027', 46, 28, 146, 12),
        hline(16, 46, 178, 0.6),
        tx('Renting out your house?', 16, 52, 120, 26, B),
        tx('Get your tenant\nverified first.', 16, 64, 120, 37, { ...B, lineHeight: 1.08 }),
        art(houseArt(), 142, 50, 50, undefined, { name: 'House' }),
        tx('All house owners, shop owners and hostel managers must give information of their tenants, domestic helpers and paying guests to the police station.', 16, 102, 178, 13, { lineHeight: 1.45 }),
        ...steps.flatMap(([h, b], i) => {
          const y = 122 + i * 25;
          return [oval(16, y, 19, 19, 1.4), tx(`${i + 1}`, 16, y + 4.6, 19, 22, { ...B, ...C }), tx(h, 42, y + 1.5, 150, 17, B), tx(b, 42, y + 9.5, 150, 12.5, { lineHeight: 1.3 }), ...(i < 3 ? [vline(25.5, y + 19, 6, 0.9)] : [])];
        }),
        fill(16, 224, 178, 27),
        tx('Not giving information may lead to legal action under the order in force. Verification is free of cost.', 22, 229, 166, 14, { ...B, ...W, lineHeight: 1.35 }),
        tx('Beat desk: 10 am to 6 pm, all days\nPhone: 98765 43210\nEmergency: 112', 16, 257, 90, 12.5, { lineHeight: 1.5, bold: true }),
        ...signature(128, 272, 66, 'Officer In-charge', 'P.S. Ramnagari', 11.5),
      ]);
    },
  },
  {
    id: 'pro-unclaimed-vehicles',
    label: 'Unclaimed vehicles notice',
    category: 'Notices & orders',
    audience: ['police', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'List of vehicles lying in the yard with chassis numbers and last date to claim',
    tags: ['lawaris vahan', 'unclaimed', 'seized vehicle', 'malkhana', 'scooter', 'bike'],
    build: () =>
      make('a4', 'Unclaimed vehicles', [
        tx('POLICE STATION CANTT, CHANDANPURA', 14, 13, 182, 15, { ...B, ...C }),
        hline(14, 22, 182, 1),
        art(BIKE, 14, 27, 42, undefined, { name: 'Motorcycle' }),
        art(CAR, 152, 28, 44, undefined, { name: 'Car' }),
        tx('UNCLAIMED\nVEHICLES', 58, 27, 94, 27, { ...B, ...C, lineHeight: 1.05 }),
        tx('The vehicles listed below were found abandoned and are kept in the yard of this police station. Owners may claim them with original papers.', 14, 59, 182, 12, { lineHeight: 1.45 }),
        ...grid(14, 182, [9, 37, 33, 41, 62], ['', 'Vehicle', 'Regn. no.', 'Chassis no. (last 6)', 'Found at'], [
          ['1', 'Motorcycle, black', 'HR 00 X 1234', '220417', 'Bus stand, 02.11.2026'],
          ['2', 'Scooter, grey', 'Not readable', '908834', 'Railway Road, 19.11.2026'],
          ['3', 'Motorcycle, red', 'PB 00 K 5678', '113096', 'Civil Hospital, 04.12.2026'],
          ['4', 'Car, white', 'DL 00 Q 0000', '447120', 'Highway km 198, 21.12.2026'],
          ['5', 'E-rickshaw, green', 'No number', '005563', 'Sabzi Mandi, 06.01.2027'],
          ...Array.from({ length: 5 }, (_, i) => [`${i + 6}`, '', '', '', '']),
        ], { size: 11, style: 'solid', align: ['center', 'left', 'left', 'center', 'left'], minH: 10.5 }).els(75),
        rbox(14, 196, 88, 42, 3, 1.4),
        tx('CLAIM ON OR BEFORE', 14, 201, 88, 11, { ...B, ...C, letterSpacing: 0.1 }),
        tx('31 July 2027', 14, 210, 88, 28, { ...B, ...C }),
        tx('10 am to 5 pm, Malkhana desk', 14, 226, 88, 11.5, C),
        tx('BRING THESE', 110, 196, 86, 12, { ...B, letterSpacing: 0.1 }),
        ...['Registration certificate (RC)', 'Insurance paper', 'Photo ID of the owner', 'Court order, if the vehicle is a case property'].flatMap((l, i) => tick(110, 204 + i * 8.6, l, 78, 11)),
        tx('Vehicles not claimed by this date shall be disposed of according to law after obtaining the order of the competent court or authority. No claim shall be entertained after disposal.', 14, 245, 182, 11.5, { lineHeight: 1.45 }),
        tx('Date: 30 June 2027\nPhone: 98765 43210', 14, 268, 80, 11.5, { lineHeight: 1.45 }),
        ...signature(130, 271, 66, 'Station House Officer', 'P.S. Cantt, Chandanpura', 11.5),
      ]),
  },
  {
    id: 'pro-traffic-diversion',
    label: 'Traffic diversion notice',
    category: 'Notices & orders',
    audience: ['police', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Road closure notice with a route map drawn in lines, hours and alternate roads',
    tags: ['yatayat', 'traffic', 'route diversion', 'road closed', 'mela', 'rally', 'map'],
    build: () => {
      const MAP = svg(
        '0 0 356 180',
        `<g fill="none" stroke="#000" stroke-width="2"><path d="M0 76 H110 M150 76 H206 M246 76 H356 M0 104 H110 M150 104 H206 M246 104 H356 M110 0 V76 M150 0 V76 M110 104 V180 M150 104 V180 M206 0 V76 M246 0 V76 M206 104 V180 M246 104 V180 M150 24 H206 M150 48 H206"/></g>` +
          `<g stroke="#000" stroke-width="2.4">${Array.from({ length: 6 }, (_, i) => `<path d="M${156 + i * 9} 103 L${164 + i * 9} 77"/>`).join('')}</g><rect x="146" y="74" width="5" height="32" fill="#000"/><rect x="205" y="74" width="5" height="32" fill="#000"/>` +
          `<path d="M14 90 H122 Q130 90 130 82 V44 Q130 36 138 36 H218 Q226 36 226 44 V82 Q226 90 234 90 H334" fill="none" stroke="#000" stroke-width="4.4" stroke-dasharray="11 6"/><path d="M330 80 L350 90 L330 100Z" fill="#000"/>`
      );
      return make('a4', 'Traffic diversion', [
        tx('TRAFFIC POLICE, RATANPURA', 14, 13, 182, 14, { ...B, letterSpacing: 0.04 }),
        tx('Traffic advisory no. 21 / 2027', 14, 20, 182, 11),
        art(warningArt(), 14, 28, 32, undefined, { name: 'Warning' }),
        tx('ROAD CLOSED', 52, 27, 144, 44, B),
        tx('Use the other route shown below', 52, 46, 144, 17),
        ...grid(14, 182, [1.2, 1, 1], null, [['Mandir Chowk to Clock Tower', 'Sunday, 18 July 2027', '2:00 pm to 10:00 pm']], { size: 13, align: ['center', 'center', 'center'], pad: 2.4, boldFirst: true }).els(62),
        box(14, 82, 182, 98, 1),
        art(MAP, 16, 85, 178, undefined, { name: 'Route map' }),
        tx('Station Road', 18, 139.5, 48, 11, B),
        tx('Hospital Road', 142, 139.5, 50, 11, { ...B, ...R }),
        tx('CLOSED', 93, 139, 26, 10.5, { ...B, ...C }),
        tx('Lake Lane', 90, 92, 30, 9.5, { ...B, ...C }),
        tx('Mandir\nChowk', 48, 158, 21, 10, { ...R, lineHeight: 1.2 }),
        tx('Clock\nTower', 141, 158, 22, 10, { lineHeight: 1.2 }),
        tx('To bus stand', 142, 117, 50, 10, R),
        tx('From railway station', 18, 117, 50, 10),
        tx('• • • •\nTake this\nroute', 92, 154, 26, 10.5, { ...B, ...C, lineHeight: 1.3 }),
        ...column(14, 182, { size: 13, lh: [1.35, 1.6] })
          .list(['City buses will run through Lake Lane. The Clock Tower stop is shifted to Hospital Road.', 'No parking on Station Road from 12 noon. Parked vehicles will be towed.', 'Ambulance, fire service and residents with ID will be allowed.', 'The road will open earlier if the procession passes before time.'])
          .fit(187, 240),
        fill(14, 247, 182, 20),
        tx('Traffic help: 98765 43210', 14, 252, 182, 24, { ...B, ...C, ...W }),
        tx('Issued on 15 July 2027 by the Deputy Superintendent of Police (Traffic). Please co-operate with the staff on duty.', 14, 273, 182, 11.5, { ...C, lineHeight: 1.4 }),
      ]);
    },
  },
  {
    id: 'pro-prohibitory-order',
    label: 'Prohibitory order (S. 163)',
    category: 'Notices & orders',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Order under section 163 BNSS (earlier 144): area, period, what is not allowed',
    tags: ['dhara 144', 'dhara 163', 'nishedhagya', 'magistrate order', 'bnss', 'exam centre'],
    build: () => {
      const a = column(18, 174, { size: 11.5, font: SE, lh: [1.3, 1.65] });
      a.p('WHEREAS the annual examinations are being held at the centres listed in the Schedule, and it appears to me that the gathering of persons and the use of loudspeakers near the centres are likely to cause obstruction, annoyance and a disturbance of public tranquillity;')
        .p('AND WHEREAS immediate prevention is necessary and notice cannot be served individually on all persons concerned;')
        .p('NOW, THEREFORE, I, the Sub-Divisional Magistrate, Nandihalli, in exercise of the powers under section 163 of the Bharatiya Nagarik Suraksha Sanhita, 2023, do hereby order that within 200 metres of every centre listed in the Schedule:')
        .list(['no assembly of five or more persons shall be formed, except students and staff on duty;', 'no loudspeaker, drum or horn shall be used;', 'photocopy, mobile repair and cyber shops shall remain closed during examination hours;', 'no person shall carry a weapon, stick or any explosive.'], { mark: (i) => `(${'abcd'[i - 1]})`, in: 6, hang: 9 })
        .p('This order does not apply to police and public servants on duty, ambulances, or marriage and funeral processions with permission. Disobedience is punishable under section 223 of the Bharatiya Nyaya Sanhita, 2023.')
        .p('Given under my hand and seal on this 24th day of February 2027.')
        .raw(28, (y) => [
          art(stampArt(), 24, y + 1, 26, undefined, { name: 'Seal' }),
          tx('Court seal', 24, y + 12, 26, 10, C),
          ...signature(122, y + 14, 70, '(Vinayak Hegde)', 'Sub-Divisional Magistrate, Nandihalli', 11.5),
        ])
        .p('SCHEDULE:  1. Govt. High School, Station Road   2. St. Mary’s School, Main Road   3. Govt. PU College, Nandihalli', { size: 11 });
      return make('a4', 'Prohibitory order', [
        ...doubleFrame(210, 297, 9, 1.4, 0.4, 1.4),
        tx('COURT OF THE SUB-DIVISIONAL MAGISTRATE, NANDIHALLI', 18, 18, 174, 14, { ...B, ...C, font: SE }),
        tx('Order No. MAG/CR/2027/12', 18, 26, 174, 11.5, { ...C, font: SE }),
        tx('PROHIBITORY ORDER', 18, 35, 174, 26, { ...B, ...C, font: SE, letterSpacing: 0.06 }),
        ...[['IN FORCE FROM', '1 March 2027, 6 am'], ['UP TO', '20 March 2027, 6 pm'], ['AREA', '200 m, 3 centres']].flatMap(([k, v], i) => [box(18 + i * 58, 51, 58, 20, 0.8), tx(k, 18 + i * 58, 54.5, 58, 9.5, { ...C, ...B, letterSpacing: 0.1 }), tx(v, 18 + i * 58, 61, 58, 12.5, { ...B, ...C, font: SE })]),
        ...a.fit(78, 282),
      ]);
    },
  },
  {
    id: 'pro-society-agm',
    label: 'Society AGM notice',
    category: 'Notices & orders',
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Annual general meeting notice with agenda, quorum note and proxy / suggestion slip',
    tags: ['agm', 'society meeting', 'annual general body', 'chs', 'sabha', 'secretary'],
    build: () => {
      const a = column(70, 126, { size: 12, lh: [1.3, 1.65] });
      a.h('AGENDA', { size: 14, letterSpacing: 0.15 })
        .list([
          'To read and confirm the minutes of the last annual general meeting.',
          'To receive the annual report of the Managing Committee.',
          'To adopt the audited accounts for 2026-27.',
          'To appoint the auditor for 2027-28 and fix the fee.',
          'To approve the budget and the monthly maintenance charge.',
          'To consider external painting of both wings.',
          'Any other matter with the permission of the Chair.',
        ])
        .p('If there is no quorum at 10:00 am, the meeting shall be adjourned and held at 10:30 am at the same place as per the bye-laws.', { size: 11.5 })
        .raw(26, (y) => signature(132, y + 14, 64, 'Hon. Secretary', 'For and on behalf of the Committee', 11.5));
      return make('a4', 'Society AGM notice', [
        tx('SAI DARSHAN CO-OPERATIVE HOUSING SOCIETY LTD.', 14, 13, 182, 15, B),
        tx('Plot 22, Sector 9, Vashi, Navi Mumbai  ·  Regn. No. ____________________', 14, 21, 182, 11),
        hline(14, 29, 182, 2),
        tx('NOTICE OF ANNUAL\nGENERAL MEETING', 14, 34, 182, 28, { ...B, lineHeight: 1.06 }),
        tx('All members are requested to attend the Annual General Meeting of the Society.', 14, 58, 182, 12),
        rbox(14, 69, 48, 137, 3, 1.2),
        tx('SUNDAY', 14, 75, 48, 12, { ...B, ...C, letterSpacing: 0.15 }),
        tx('26', 14, 80, 48, 66, { ...B, ...C }),
        tx('September 2027', 14, 109, 48, 13, { ...B, ...C }),
        hline(20, 119, 36, 0.5),
        art(clockArt(10, 0), 26, 125, 24),
        tx('10:00 am', 14, 152, 48, 16, { ...B, ...C }),
        hline(20, 163, 36, 0.5),
        icon('pin', 31, 167, 14, 16),
        tx('Society office hall, ground floor, A Wing', 18, 186, 40, 11, { ...B, ...C, lineHeight: 1.35 }),
        ...a.fit(69, 226),
        ...cut(234),
        tx('SUGGESTION SLIP', 14, 240, 90, 12.5, { ...B, letterSpacing: 0.08 }),
        tx('Return to the office by 18 September 2027', 104, 240.5, 92, 11, R),
        tx('Flat no. __________     Name ____________________________________     Phone ________________', 14, 251, 182, 11),
        tx('I wish to raise this matter in the meeting: ____________________________________________________', 14, 262, 182, 11),
        hline(14, 275, 120, 0.35),
        tx('Signature: ____________________', 138, 271, 58, 11),
        tx('Date of this notice: 4 September 2027', 14, 279, 120, 10),
      ]);
    },
  },
  {
    id: 'pro-water-notice',
    label: 'Water supply shutdown',
    category: 'Notices & orders',
    audience: ['everyday', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Tank cleaning notice with a 24-hour bar that shows when water is off',
    tags: ['pani band', 'water cut', 'tank cleaning', 'society', 'paani', 'jal'],
    build: () =>
      make('a4', 'Water shutdown', [
        box(9, 9, 192, 279, 1.6),
        art(TAP, 20, 20, 52, undefined, { name: 'Tap' }),
        tx('NO WATER', 80, 20, 114, 50, B),
        tx('on Tuesday,\n11 May 2027', 80, 42, 114, 26, { lineHeight: 1.15 }),
        hline(18, 78, 174, 0.8),
        tx('Overhead and underground tanks will be cleaned. Water supply to all flats will be stopped during this time.', 18, 84, 174, 15, { lineHeight: 1.4 }),
        /* day bar */
        tx('WATER THROUGH THE DAY', 18, 105, 174, 11, { ...B, letterSpacing: 0.12 }),
        box(18, 113, 174, 20, 1),
        fill(18 + (174 * 9) / 24, 113, (174 * 7) / 24, 20),
        tx('ON', 18, 118.5, 65, 18, { ...B, ...C }),
        tx('OFF', 83.25, 118.5, 50.75, 18, { ...B, ...C, ...W }),
        tx('ON', 134, 118.5, 58, 18, { ...B, ...C }),
        ...[['12 am', 0], ['6 am', 6], ['9 am', 9], ['4 pm', 16], ['8 pm', 20]].map(([l, h]) => tx(`${l}`, 18 + (174 * Number(h)) / 24 - (h ? 10 : 0), 135.5, 20, 11, { ...(h ? C : {}), bold: h === 9 || h === 16 })),
        vline(18 + (174 * 6) / 24, 133, 2.2, 0.5),
        vline(18 + (174 * 20) / 24, 133, 2.2, 0.5),
        ...[['9:00 am', 'Supply stops'], ['4:00 pm', 'Supply starts again']].flatMap(([v, l], i) => [rbox(18 + i * 89, 148, 85, 27, 3, i ? 1.6 : 0.7), tx(v, 18 + i * 89, 152, 85, 27, { ...B, ...C }), tx(l, 18 + i * 89, 165.5, 85, 12, C)]),
        tx('PLEASE', 18, 184, 100, 12.5, { ...B, letterSpacing: 0.15 }),
        ...['Store enough drinking water the night before', 'Keep all taps closed before you leave home', 'Run the tap for two minutes before using the water again', 'Do not switch on the geyser or washing machine till 5 pm'].flatMap((l, i) => [icon('drop', 19, 192.5 + i * 10.5, 5, 7), tx(l, 30, 193.5 + i * 10.5, 160, 14)]),
        hline(18, 239, 174, 0.8),
        tx('Emergency tanker or help', 18, 244, 100, 12),
        tx('98765 43210', 18, 251, 100, 27, B),
        ...signature(130, 259, 62, 'Secretary', 'Lake View Apartments, Bhopal', 12),
        tx('We regret the inconvenience. Thank you for your co-operation.', 18, 275, 174, 11.5, { ...C, italic: true }),
      ]),
  },
  {
    id: 'pro-lift-notice',
    label: 'Lift under maintenance',
    category: 'Notices & orders',
    audience: ['everyday', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Big do-not-use notice with lift drawing, dates and the lift that still works',
    tags: ['lift band', 'elevator', 'maintenance', 'out of order', 'society'],
    build: () =>
      make('a4', 'Lift notice', [
        ...[0, 1].flatMap((i) => [box(10, i ? 275 : 10, 190, 12, 0.8), ...Array.from({ length: 15 }, (_, k) => fill(14.5 + k * 12.4, (i ? 275 : 10) + 4.4, 12, 3.2, '#000000', { rot: -55 }))]),
        art(LIFT, 20, 34, 72, undefined, { name: 'Lift' }),
        { ...icon('cross', 28, 52, 56, 56), fill: WHITE, stroke: '#000000', strokeW: 1.2 } as El,
        tx('LIFT\nNOT\nWORKING', 102, 34, 96, 52, { ...B, lineHeight: 0.98 }),
        tx('Lift No. 1, B Wing', 102, 92, 92, 20, B),
        tx('Rope and door repair is in progress. Please do not press the button or try to open the doors.', 102, 103, 90, 14, { lineHeight: 1.35 }),
        hline(16, 138, 178, 1.2),
        ...[['FROM', '6 June 2027', '10:00 am'], ['LIKELY UP TO', '9 June 2027', '6:00 pm']].flatMap(([k, v, s], i) => [tx(k, 16 + i * 91, 145, 86, 11, { ...B, letterSpacing: 0.15 }), tx(v, 16 + i * 91, 151, 88, 28, B), tx(s, 16 + i * 91, 164, 86, 15)]),
        vline(102, 144, 27, 0.5),
        hline(16, 177, 178, 1.2),
        rbox(16, 185, 178, 30, 3, 2),
        icon('arrow', 23, 192, 22, 16),
        tx('Please use Lift No. 2', 52, 189.5, 138, 27, B),
        tx('on the other side of the staircase', 52, 202.5, 138, 14),
        tx('Senior citizens and patients who need help may call the security desk. Goods and furniture should not be moved on these days.', 16, 223, 178, 13.5, { lineHeight: 1.45 }),
        tx('Security desk: 98765 43210', 16, 246, 110, 16, B),
        tx('Technician: 98765 43210', 16, 255, 110, 13),
        ...signature(134, 256, 60, 'Estate Manager', undefined, 12),
      ]),
  },
  {
    id: 'pro-maintenance-dues',
    label: 'Maintenance dues notice',
    category: 'Notices & orders',
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Personal demand notice to one flat with month-wise dues, interest and bank details',
    tags: ['society dues', 'maintenance', 'bakaya', 'defaulter', 'arrears', 'flat'],
    build: () => {
      const a = column(16, 178, { size: 11.5, lh: [1.3, 1.65] });
      a.p('Dear Member,\nAs per the books of the Society, the following amount is pending against your flat on 31 October 2027. We request you to clear it at the earliest.')
        .part(
          grid(16, 178, [54, 42, 40, 42], ['Month', 'Maintenance ₹', 'Interest ₹', 'Total ₹'], [
            ['July 2027', '3,200', '144', '3,344'],
            ['August 2027', '3,200', '96', '3,296'],
            ['September 2027', '3,200', '48', '3,248'],
            ['October 2027', '3,200', '–', '3,200'],
            ['Amount due', '12,800', '288', '13,088'],
          ], { size: 12, align: ['left', 'right', 'right', 'right'], boldLast: true, pad: 2.3 })
        )
        .list([
          'Interest is charged as per the bye-laws and the resolution of the general body.',
          'If you have already paid, please show the receipt or UTR number at the office so that the account can be corrected.',
          'If the amount is not paid by the due date, the Committee will be compelled to start recovery proceedings as per the bye-laws and the co-operative societies law of the State.',
        ])
        .raw(40, (y) => [
          rbox(16, y, 106, 40, 3, 0.7),
          tx('PAY BY BANK TRANSFER OR UPI', 21, y + 4, 96, 10.5, { ...B, letterSpacing: 0.05 }),
          tx('A/c name:   Gulmohar Heights CHS\nA/c no.:       ____________________\nIFSC:            ____________________', 21, y + 11.5, 70, 11, { lineHeight: 1.65 }),
          qr('upi://pay?pa=society@bank&pn=Gulmohar%20Heights&cu=INR', 93, y + 10, 26),
          ...signature(132, y + 22, 62, 'Hon. Treasurer', 'Gulmohar Heights CHS', 11.5),
        ]);
      return make('a4', 'Maintenance dues', [
        tx('GULMOHAR HEIGHTS', 16, 13, 120, 20, B),
        tx('Co-operative Housing Society Ltd., Kothrud, Pune', 16, 22.5, 120, 11.5),
        tx('Notice no. 2027 / 17\n2 November 2027', 134, 14, 60, 11, { ...R, lineHeight: 1.5 }),
        hline(16, 31, 178, 1),
        tx('PAYMENT REMINDER', 16, 37, 100, 13, { ...B, letterSpacing: 0.12 }),
        tx('Shri Sanjay Bhosale', 16, 46, 100, 17, B),
        tx('Flat C-503', 16, 54.5, 100, 13),
        rbox(112, 37, 82, 34, 3, 1.8),
        tx('TOTAL DUE', 117, 41, 72, 10.5, { ...B, letterSpacing: 0.12 }),
        tx('₹13,088', 117, 46.5, 72, 34, B),
        tx('Pay by 15 November 2027', 117, 62.5, 72, 11.5),
        hline(16, 78, 178, 0.4),
        ...a.fit(85, 283),
      ]);
    },
  },
  {
    id: 'pro-parking-rules',
    label: 'Society parking rules',
    category: 'Notices & orders',
    audience: ['everyday', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Large P sign, parking rules with car and bike drawings, and a fine chart',
    tags: ['parking', 'gaadi', 'no parking', 'society rules', 'visitor parking', 'fine'],
    build: () =>
      make('a4', 'Parking rules', [
        rbox(14, 14, 52, 52, 7, 3),
        tx('P', 14, 16.5, 52, 120, { ...B, ...C, lineHeight: 1.1 }),
        tx('PARKING\nRULES', 76, 15, 120, 52, { ...B, lineHeight: 1 }),
        tx('Orchid Enclave, in force from 1 February 2027', 76, 56, 120, 13),
        hline(14, 74, 182, 1.4),
        ...[
          ['Park only in your own slot', 'The slot number is painted on the floor and printed on your sticker.'],
          ['Show the sticker', 'Fix it on the left side of the front glass. No sticker, no entry.'],
          ['Visitors', 'Visitor cars may use slots V1 to V8 for up to 4 hours after entry at the gate.'],
          ['Keep these clear', 'Main gate, fire engine path, pump room and ramp, at all times.'],
          ['Drive at 10 km per hour', 'Children play here. Please do not blow the horn inside the gate.'],
          ['Charging and washing', 'Charge electric vehicles only at the marked points. No car wash with a pipe.'],
        ].flatMap(([h, b], i) => {
          const x = 14 + (i % 2) * 94;
          const y = 81 + Math.floor(i / 2) * 37;
          return [tx(`${i + 1}`, x, y, 12, 30, B), tx(h, x + 14, y + 1, 72, 13.5, B), tx(b, x + 14, y + 8.5, 72, 11.5, { lineHeight: 1.38 }), ...(i < 4 ? [hline(x, y + 32, 86, 0.4)] : [])];
        }),
        rbox(14, 192, 182, 52, 3, 0.8),
        art(CAR, 22, 199, 46, undefined, { name: 'Car' }),
        art(BIKE, 24, 224, 26, undefined, { name: 'Motorcycle' }),
        ...grid(78, 112, [66, 46], ['If the rule is broken', 'Charge'], [
          ['First time', 'Written reminder'],
          ['Second time', '₹200'],
          ['Third time onwards', '₹500 and wheel lock'],
        ], { size: 12, style: 'lines', align: ['left', 'right'], pad: 2.3 }).els(200),
        tx('Charges approved in the general body meeting held on 10 January 2027. The Society is not responsible for theft or damage in the parking area.', 14, 250, 182, 11.5, { lineHeight: 1.4 }),
        tx('Security cabin: 98765 43210', 14, 268, 100, 15, B),
        ...signature(132, 273, 64, 'Managing Committee', undefined, 12),
      ]),
  },
  {
    id: 'pro-society-rules',
    label: 'Residents’ dos and don’ts',
    category: 'Notices & orders',
    audience: ['everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six picture rules for a building: garbage, pets, noise, balcony, lights and water',
    tags: ['society niyam', 'rules', 'pets', 'noise', 'garbage', 'dos and donts'],
    build: () => {
      const pics: [() => El[], string, string][] = [
        [() => [art(svg('0 0 80 90', `<path d="M14 24 H66 L60 86 H20Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M8 20 H72 M30 20 V10 H50 V20 M30 36 L32 74 M40 36 V74 M50 36 L48 74" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/>`), 0, 0, 22)], 'Separate your garbage', 'Wet in green, dry in blue. Keep it out by 8 am.'],
        [() => [icon('paw', 0, 1, 23, 22)], 'Pets on a leash', 'Use the service lift and clean up after your pet.'],
        [() => [art(bellArt(), 0, 0, 24)], 'Quiet after 10 pm', 'No loud music, drilling or parties till 7 am.'],
        [() => [icon('flower', 0, 0, 24, 24)], 'Mind the balcony', 'No wet clothes or flower pots on the outer wall.'],
        [() => [icon('bolt', 2, 0, 20, 24)], 'Save electricity', 'Switch off the lobby and terrace lights after use.'],
        [() => [icon('drop', 3, 0, 18, 24)], 'Save water', 'Report a leaking tap or overflowing tank at once.'],
      ];
      return make('a4', 'Residents’ rules', [
        tx('LIVING TOGETHER', 14, 13, 182, 38, { ...B, ...C }),
        tx('Small habits that keep our building a happy place', 14, 30, 182, 15, C),
        ...pics.flatMap(([pic, h, b], i) => {
          const x = 14 + (i % 2) * 93;
          const y = 44 + Math.floor(i / 2) * 63;
          return [
            rbox(x, y, 89, 59, 4, 0.9),
            ...pic().map((e) => ({ ...e, x: e.x + x + 6, y: e.y + y + 6 }) as El),
            tx(h, x + 35, y + 7, 51, 16, { ...B, lineHeight: 1.15 }),
            tx(b, x + 6, y + 37, 78, 13, { lineHeight: 1.4 }),
          ];
        }),
        fill(14, 235, 182, 17),
        tx('If you see a problem, tell the office, not the WhatsApp group.', 14, 240.4, 182, 15, { ...B, ...C, ...W }),
        tx('Office hours: 9 am to 1 pm and 4 pm to 7 pm  ·  98765 43210', 14, 258, 182, 13, C),
        tx('Nilgiri Towers Owners’ Association, Coimbatore', 14, 268, 182, 13, { ...B, ...C }),
        tx('January 2027', 14, 276, 182, 11, C),
      ]);
    },
  },
  {
    id: 'pro-power-cut',
    label: 'Power shutdown notice',
    category: 'Notices & orders',
    audience: ['government', 'everyday', 'shop'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Landscape notice with a lightning bolt, area-wise timings and safety tips',
    tags: ['bijli band', 'power cut', 'light', 'electricity', 'shutdown', 'vidyut'],
    build: () =>
      make('a4-land', 'Power shutdown', [
        box(9, 9, 279, 192, 1.4),
        icon('bolt', 20, 20, 46, 76),
        tx('POWER\nSHUTDOWN', 76, 17, 200, 62, { ...B, lineHeight: 0.98 }),
        tx('Friday, 9 April 2027, for line repair and tree cutting', 76, 66, 200, 19),
        tx('विद्युत आपूर्ति बन्द रहेगी', 76, 79, 200, 22, B),
        hline(18, 102, 261, 1),
        ...grid(18, 158, [88, 70], ['Area', 'No supply'], [
          ['Gandhi Ward, Old Bus Stand, Main Bazaar', '8:00 am to 11:00 am'],
          ['Shastri Colony, Hospital Road', '11:00 am to 2:00 pm'],
          ['Industrial Estate, Phase 1', '8:00 am to 5:00 pm'],
        ], { size: 13.5, style: 'solid', align: ['left', 'left'], pad: 3.5 }).els(109),
        rbox(184, 109, 95, 58, 3, 0.7),
        tx('FOR YOUR SAFETY', 190, 113.5, 84, 12, { ...B, letterSpacing: 0.1 }),
        ...column(190, 84, { size: 12, lh: [1.3, 1.5] }).list(['Treat every line as live. Supply may return early.', 'Switch off motors and machines.', 'Keep clear of the staff at work.'], { mark: () => '•', hang: 5 }).fit(121, 163),
        tx('Help line:  98765 43210', 18, 176, 150, 20, B),
        tx('Supply will be restored as soon as the work is over.', 18, 187, 150, 12),
        ...signature(199, 185, 80, 'Assistant Engineer (Distribution)', 'Electricity Sub-Division, Sundarpur', 12),
      ]),
  },
  {
    id: 'pro-festival-programme',
    label: 'Society festival programme',
    category: 'Notices & orders',
    audience: ['everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Celebration notice with diya border, day-wise programme and contribution note',
    tags: ['diwali', 'ganesh utsav', 'navratri', 'puja', 'society function', 'karyakram'],
    build: () => {
      const scal = svg('0 0 364 20', `${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 26} 0 A13 13 0 0 0 ${26 + i * 26} 0" fill="none" stroke="#000" stroke-width="2.2"/><circle cx="${13 + i * 26}" cy="16.5" r="2.4" fill="#000"/><circle cx="${13 + i * 26}" cy="6" r="2" fill="#000"/>`).join('')}<path d="M0 1 H364" stroke="#000" stroke-width="2"/>`);
      return make('a4', 'Festival programme', [
        art(scal, 14, 10, 182, undefined, { name: 'Toran' }),
        art(DIYA, 20, 30, 34, undefined, { name: 'Diya' }),
        art(DIYA, 156, 30, 34, undefined, { name: 'Diya' }),
        tx('Residents of Kaveri Apartments', 50, 27, 110, 13, { ...C, font: SE }),
        tx('Diwali Milan', 50, 35, 110, 42, { ...B, ...C, font: SE }),
        tx('28 to 31 October 2027', 50, 54, 110, 15, { ...C, font: SE, italic: true }),
        divider(105, 66, 90),
        ...[
          ['THU', '28', 'Rangoli competition', '5 pm, lobby of each wing. Bring your own colours.'],
          ['FRI', '29', 'Lakshmi puja and lamps', '6:30 pm, central garden. Lighting of 501 diyas by children.'],
          ['SAT', '30', 'Food stalls and games', '6 pm onwards, parking area. Stall booking ₹300.'],
          ['SUN', '31', 'Cultural evening and dinner', '7 pm, clubhouse. Songs, dance and prizes, then dinner together.'],
        ].flatMap(([w, d, h, b], i) => {
          const y = 80 + i * 32;
          return [rbox(18, y, 26, 26, 3, 1.2), tx(w, 18, y + 2.4, 26, 10.5, { ...B, ...C, letterSpacing: 0.15 }), tx(d, 18, y + 7, 26, 32, { ...B, ...C, font: SE }), tx(h, 52, y + 2.5, 140, 18, { ...B, font: SE }), tx(b, 52, y + 12.5, 140, 13, { font: SE, lineHeight: 1.35 }), ...(i < 3 ? [hline(52, y + 29, 140, 0.35, { dash: true })] : [])];
        }),
        rbox(18, 211, 84, 38, 3, 0.7),
        tx('Contribution', 24, 215, 72, 13, { ...B, font: SE }),
        tx('₹500 per flat', 24, 222, 72, 19, { ...B, font: SE }),
        tx('Pay at the office by 20 October', 24, 233, 74, 11.5, { font: SE }),
        rbox(108, 211, 84, 38, 3, 0.7),
        tx('Please remember', 114, 215, 74, 13, { ...B, font: SE }),
        tx('Green crackers only, 8 pm to 10 pm, in the open ground. Keep water ready.', 114, 223, 74, 11.5, { font: SE, lineHeight: 1.4 }),
        tx('Names for performances:  Smt. Revathi, B-204, 98765 43210', 18, 256, 174, 12.5, { ...C, font: SE }),
        tx('The Cultural Committee wishes every family a bright and safe Diwali', 18, 265, 174, 12.5, { ...C, font: SE, italic: true }),
        art(scal, 14, 277, 182, undefined, { name: 'Toran', flipY: true }),
      ]);
    },
  },
  {
    id: 'pro-ptm-notice',
    label: 'Parent-teacher meeting',
    category: 'Notices & orders',
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'PTM notice with class-wise time slots and a tear-off reply slip for parents',
    tags: ['ptm', 'parents meeting', 'abhibhavak', 'school notice', 'reply slip'],
    build: () => {
      const talk = svg('0 0 150 100', `<path d="M6 8 H84 V56 H44 L26 74 V56 H6Z" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M96 30 H144 V76 H126 V92 L108 76 H66 V66" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M20 24 H70 M20 38 H56" stroke="#000" stroke-width="4" stroke-linecap="round"/><path d="M106 46 H132 M106 60 H126" stroke="#000" stroke-width="4" stroke-linecap="round"/>`);
      return make('a4', 'Parent-teacher meeting', [
        tx('SARASWATI BAL VIDYA MANDIR', 14, 13, 182, 18, { ...B, ...C }),
        tx('Sundarpur  ·  Circular No. 31 / 2027-28', 14, 22.5, 182, 11.5, C),
        hline(14, 30, 182, 0.6),
        art(talk, 16, 36, 50, undefined, { name: 'Talking' }),
        tx('PARENT-TEACHER\nMEETING', 74, 35, 122, 31, { ...B, lineHeight: 1.05 }),
        tx('Saturday, 14 August 2027', 74, 60, 122, 16, B),
        tx('Dear Parents,\nYou are invited to meet the class teacher and see the answer sheets of the first term test. Your child should come with you in school uniform. Please come in the time given for the class.', 14, 76, 182, 12.5, { lineHeight: 1.5 }),
        ...grid(14, 182, [38, 48, 64, 32], ['Class', 'Time', 'Class teacher', 'Room'], [
          ['Nursery to II', '9:00 – 10:00 am', 'Smt. Archana, Smt. Lubna', '1 to 4'],
          ['III to V', '10:00 – 11:00 am', 'Shri Girish, Smt. Madhu', '5 to 8'],
          ['VI to VIII', '11:00 am – 12 noon', 'Shri Pankaj, Km. Neha', '9 to 12'],
          ['IX and X', '12 noon – 1:00 pm', 'Shri Yogendra', 'Hall'],
        ], { size: 12, style: 'solid', align: ['left', 'left', 'left', 'center'], pad: 2 }).els(107),
        tx('YOU CAN ASK ABOUT', 14, 159, 90, 11.5, { ...B, letterSpacing: 0.08 }),
        ...['Marks and weak subjects', 'Attendance and behaviour', 'Homework and reading', 'Sports and activities'].flatMap((l, i) => tick(14 + (i % 2) * 62, 167 + Math.floor(i / 2) * 9, l, 52, 11.5)),
        ...signature(140, 178, 56, 'Principal', undefined, 12),
        tx('Students will have no regular classes on this day.', 14, 188, 120, 11.5, B),
        ...cut(200),
        tx('REPLY SLIP', 14, 207, 100, 17, { ...B, letterSpacing: 0.06 }),
        tx('Return to the class teacher by 11 August', 104, 209, 92, 11.5, R),
        tx('Student’s name  _____________________________________      Class and section  ______________', 14, 221, 182, 11.5),
        ...['I / We will attend the meeting', 'I cannot come; please give me another date'].flatMap((l, i) => tick(14 + i * 80, 233, l, 90, 12)),
        tx('I would like to talk about:', 14, 246, 90, 11.5),
        hline(62, 250, 134, 0.35),
        hline(14, 260, 182, 0.35),
        tx('Parent’s signature  __________________________          Phone  __________________________', 14, 272, 182, 11.5),
      ]);
    },
  },
  {
    id: 'pro-exam-datesheet',
    label: 'School exam date sheet',
    category: 'Notices & orders',
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Annual exam timetable for three class groups with exam-hall rules',
    tags: ['date sheet', 'time table', 'pariksha', 'exam schedule', 'samay sarini'],
    build: () => {
      const D: [number, number, string, string, string][] = [
        [3, 1, 'English', 'Mathematics', 'Hindi'],
        [3, 3, 'Hindi', 'Science', 'English'],
        [3, 5, 'Mathematics', 'English', 'Science'],
        [3, 8, 'EVS', 'Social Science', 'Mathematics'],
        [3, 12, 'Computer', 'Hindi', 'Social Science'],
        [3, 15, 'Drawing', 'Sanskrit', 'Sanskrit / Urdu'],
        [3, 17, '–', 'Computer', 'Computer'],
      ];
      return make('a4', 'Exam date sheet', [
        fill(14, 14, 182, 38),
        tx('ANNUAL EXAMINATION', 20, 18, 170, 30, { ...B, ...W }),
        tx('DATE SHEET  ·  MARCH 2027', 20, 32, 170, 15, { ...W, letterSpacing: 0.12 }),
        tx('Navjeevan Public School, Kamalpura', 20, 42, 170, 12.5, W),
        ...[['Classes', 'III to X'], ['Time', '9:00 am to 12:00 noon'], ['Reporting', '8:40 am at the main gate']].flatMap(([k, v], i) => [tx(k, 14 + i * 62, 58, 58, 11), tx(v, 14 + i * 62, 64, 60, 13.5, B)]),
        ...grid(14, 182, [32, 32, 38, 40, 40], ['Date', 'Day', 'Classes III–V', 'Classes VI–VIII', 'Classes IX–X'], D.map(([m, d, a, b, c]) => {
          const [wk, rest] = day(2027, m, d).split(', ');
          return [rest.replace(' 2027', ''), wk, a, b, c];
        }), { size: 12.5, align: ['left', 'left', 'center', 'center', 'center'], pad: 3.6 }).els(76),
        tx('RULES FOR STUDENTS', 14, 180, 120, 13, { ...B, letterSpacing: 0.08 }),
        hline(14, 188, 182, 0.8),
        ...column(14, 88, { size: 12, lh: [1.3, 1.55] }).list(['Bring the admit card and school identity card every day.', 'Bring your own pen, pencil, scale and geometry box.', 'Sit only on the seat with your roll number.']).fit(193, 236),
        ...column(108, 88, { size: 12, lh: [1.3, 1.55] }).list(['Mobile phones and smart watches are not allowed.', 'No student may leave in the first hour.', 'Clear all fee dues before 25 February to collect the admit card.'], { from: 4 }).fit(193, 236),
        rbox(14, 242, 112, 20, 3, 1.2),
        tx('Result: Wednesday, 31 March 2027', 20, 245.5, 102, 14, B),
        tx('New session begins on 5 April 2027', 20, 253, 102, 12),
        ...signature(138, 257, 58, 'Controller of Examinations', undefined, 11.5),
        tx('Work hard, sleep well and do your best. All the best from your teachers!', 14, 274, 182, 13, { ...C, italic: true, font: SE }),
      ]);
    },
  },
  {
    id: 'pro-fee-reminder',
    label: 'School fee reminder',
    category: 'Notices & orders',
    audience: ['teacher', 'shop'],
    premium: true,
    presetId: 'a5',
    blurb: 'Polite half-sheet reminder with student details, fee heads and payment choices',
    tags: ['fees', 'fee notice', 'school', 'tuition', 'coaching', 'shulk'],
    build: () =>
      make('a5', 'Fee reminder', [
        rbox(7, 7, 134, 196, 5, 0.8),
        tx('Bright Future Academy', 14, 13, 90, 16, { ...B, font: SE }),
        tx('Madhavpura', 14, 21, 90, 11, { font: SE }),
        tx('Date: 3 December 2027', 84, 15, 50, 10, { ...R, font: SE }),
        hline(14, 28, 120, 0.5),
        tx('A gentle reminder', 14, 33, 120, 27, { ...B, font: SE }),
        tx('Dear Parent, the fee of your child for the third quarter is still due. If you have paid it already, please ignore this note.', 14, 47, 120, 11.5, { font: SE, lineHeight: 1.45 }),
        ...grid(14, 120, [1, 1.25, 0.8], ['Student', 'Class and roll no.', 'Quarter'], [['Aarohi Salvi', 'VII-B, roll no. 12', 'Oct – Dec']], { size: 11, font: SE, style: 'lines', align: ['left', 'left', 'left'], pad: 2 }).els(66),
        ...grid(14, 120, [80, 40], null, [
          ['Tuition fee', '6,600'],
          ['Computer fee', '450'],
          ['Bus fee', '2,400'],
          ['Late fee', '100'],
          ['Total payable', '₹9,550'],
        ], { size: 12, font: SE, align: ['left', 'right'], pad: 1.5, boldLast: true }).els(88),
        rbox(14, 132, 120, 19, 3, 1.5),
        tx('Please pay by Friday, 10 December 2027', 14, 138, 120, 14, { ...B, ...C, font: SE }),
        tx('You may pay', 14, 156, 60, 12, { ...B, font: SE }),
        ...['in cash at the office, 8 am to 1 pm', 'by cheque in the name of the school', 'by UPI or net banking'].flatMap((l, i) => tick(14, 164 + i * 7.6, l, 74, 10.5)),
        ...signature(96, 179, 38, 'Accounts office', undefined, 10.5),
        tx('For any difficulty, please meet the Principal. Phone 98765 43210', 14, 192, 120, 10.5, { ...C, font: SE, italic: true }),
      ]),
  },
  {
    id: 'pro-winter-timings',
    label: 'Change of school timings',
    category: 'Notices & orders',
    audience: ['teacher', 'government', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two big clocks show the new opening and closing time, with winter uniform list',
    tags: ['winter timing', 'sardi', 'samay parivartan', 'school time', 'uniform', 'cold wave'],
    build: () =>
      make('a4', 'Change of timings', [
        tx('GURUKUL MODEL SCHOOL, CHANDANPURA', 14, 13, 182, 15, { ...B, ...C, letterSpacing: 0.02 }),
        hline(14, 22.5, 182, 0.5),
        tx('NEW TIMINGS', 14, 28, 182, 54, { ...B, ...C }),
        tx('from Monday, 15 November 2027, due to cold weather and fog', 14, 51, 182, 15, C),
        ...[[9, 0, 'SCHOOL OPENS', '9:00 am', 'earlier 8:00 am'], [14, 30, 'SCHOOL CLOSES', '2:30 pm', 'earlier 2:00 pm']].flatMap(([h, m, k, v, e], i) => {
          const x = 14 + i * 93;
          return [rbox(x, 66, 89, 108, 4, 1), art(clockArt(Number(h), Number(m)), x + 17, 72, 55, undefined, { name: 'Clock' }), tx(`${k}`, x, 131, 89, 12, { ...B, ...C, letterSpacing: 0.15 }), tx(`${v}`, x, 137.5, 89, 42, { ...B, ...C }), tx(`${e}`, x, 160, 89, 13, C)];
        }),
        ...grid(14, 182, [60, 61, 61], ['', 'Bus reaches stop', 'Assembly / last bell'], [
          ['Morning', '45 minutes later than now', '9:10 am, in classrooms'],
          ['Afternoon', '30 minutes later than now', '2:25 pm'],
        ], { size: 12, style: 'lines', align: ['left', 'left', 'left'], boldFirst: true, pad: 2.2 }).els(181),
        tx('WINTER UNIFORM', 14, 215, 90, 12.5, { ...B, letterSpacing: 0.1 }),
        ...['Navy blue blazer or sweater', 'Full-sleeve white shirt', 'Grey trousers or warm leggings', 'Black shoes and grey socks', 'Plain navy cap and muffler', 'Name label on every garment'].flatMap((l, i) => tick(14 + (i % 2) * 92, 223 + Math.floor(i / 2) * 9, l, 80, 12)),
        hline(14, 254, 182, 0.5),
        tx('Office hours: 9 am to 3 pm. These timings will continue till 31 January 2028.', 14, 260, 112, 12, { lineHeight: 1.45 }),
        ...signature(138, 270, 58, 'Principal', undefined, 12),
      ]),
  },
  {
    id: 'pro-trip-notice',
    label: 'School trip and consent',
    category: 'Notices & orders',
    audience: ['teacher', 'student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Picnic or study tour notice with plan of the day and a parent consent form',
    tags: ['picnic', 'study tour', 'consent form', 'anumati patra', 'educational tour', 'excursion'],
    build: () =>
      make('a4', 'School trip', [
        art(BUS, 14, 14, 62, undefined, { name: 'Bus' }),
        tx('We are going\non a trip!', 84, 13, 112, 36, { ...B, font: 'casual', lineHeight: 1.08 }),
        hline(14, 52, 182, 1.4, { dash: true }),
        tx('Science Centre and Botanical Garden, Nandihalli', 14, 57, 182, 19, B),
        tx('Little Flower Upper Primary School  ·  Classes V, VI and VII', 14, 67, 182, 12.5),
        ...[['DATE', 'Fri, 19 Nov 2027'], ['COST', '₹450 per student'], ['PAY BY', '12 November']].flatMap(([k, v], i) => [rbox(14 + i * 62, 77, 58, 20, 3, 0.9), tx(k, 14 + i * 62, 80, 58, 10, { ...C, ...B, letterSpacing: 0.15 }), tx(v, 14 + i * 62, 86, 58, 14, { ...B, ...C })]),
        tx('PLAN OF THE DAY', 14, 104, 90, 12, { ...B, letterSpacing: 0.08 }),
        vline(40, 113, 60, 0.9),
        ...[['7:30 am', 'Bus leaves from school'], ['9:30 am', 'Science Centre and planetarium show'], ['1:00 pm', 'Lunch in the garden'], ['2:00 pm', 'Nature walk with the teachers'], ['5:30 pm', 'Back at school']].flatMap(([h, l], i) => [tx(h, 14, 113 + i * 12.8, 23, 11.5, { ...B, ...R }), oval(37.8, 113.2 + i * 12.8, 4.4, 4.4, 0.9, WHITE), tx(l, 47, 113 + i * 12.8, 62, 11.5)]),
        tx('CARRY WITH YOU', 118, 104, 78, 12, { ...B, letterSpacing: 0.08 }),
        ...['School ID card', 'Lunch box and water bottle', 'Cap, and raincoat or umbrella', 'Notebook and pen', 'Medicine, if you take any', 'Not more than ₹100'].flatMap((l, i) => tick(118, 113 + i * 10.4, l, 70, 11.5)),
        tx('Six teachers will go with the children. For questions call Smt. Beena: 98765 43210', 14, 181, 182, 12, C),
        ...cut(193),
        tx('CONSENT OF PARENT', 14, 200, 120, 16, B),
        tx('I allow my child ________________________________________  of Class ________  to join the school trip on 19 November 2027. I have read the instructions and explained them to my child.', 14, 211, 182, 12, { lineHeight: 1.7 }),
        tx('Any illness or allergy:  __________________________________________________________', 14, 236, 182, 12),
        tx('Emergency phone 1:  ______________________      Phone 2:  ______________________', 14, 248, 182, 12),
        ...tick(14, 261, '₹450 enclosed', 50, 12),
        ...signature(126, 271, 70, 'Signature of parent', 'Date: ____ / ____ / 2027', 11),
      ]),
  },
  {
    id: 'pro-admission-notice',
    label: 'Admission notice',
    category: 'Notices & orders',
    audience: ['teacher', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Admissions open: important dates line, seats per class and papers needed',
    tags: ['admission open', 'pravesh', 'dakhila', 'school', 'college', 'form'],
    build: () =>
      make('a4', 'Admission notice', [
        ...doubleFrame(210, 297, 8, 2, 0.5, 1.6),
        tx('GOVERNMENT GIRLS’ SECONDARY SCHOOL', 18, 19, 174, 16, { ...B, ...C, font: SE }),
        tx('Sector 21, Ratanpura', 18, 27.5, 174, 12, { ...C, font: SE }),
        tx('ADMISSION\nNOTICE', 18, 37, 174, 50, { ...B, ...C, font: SE, lineHeight: 1.02, letterSpacing: 0.03 }),
        rbox(60, 78, 90, 13, 6.5, 1),
        tx('Session 2027-28', 60, 80.8, 90, 16, { ...B, ...C, font: SE }),
        tx('Applications are invited from girls for admission to Classes VI, IX and XI. Admission is by merit and as per the reservation rules of the State.', 24, 97, 162, 12.5, { ...C, font: SE, lineHeight: 1.45 }),
        hline(40, 127.6, 130, 1),
        ...[['5 April', 'Forms\navailable'], ['24 April', 'Last date\nfor forms'], ['3 May', 'Merit list on\nnotice board'], ['10 May', 'Fee and\nadmission']].flatMap(([d, l], i) => {
          const cx = 40 + i * 43.3;
          return [tx(d, cx - 20, 117, 40, 13, { ...B, ...C, font: SE }), oval(cx - 3, 124.6, 6, 6, 1.1, i === 1 ? '#000000' : WHITE), tx(l, cx - 21, 134, 42, 11.5, { ...C, font: SE, lineHeight: 1.3 })];
        }),
        ...grid(22, 166, [38, 22, 58, 48], ['Class', 'Seats', 'Eligibility', 'Yearly fee'], [
          ['VI', '80', 'Passed Class V', 'No tuition fee'],
          ['IX', '40', 'Passed Class VIII', 'No tuition fee'],
          ['XI Science', '60', '60% in Class X', '₹1,200'],
          ['XI Commerce', '60', '45% in Class X', '₹900'],
        ], { size: 12, font: SE, align: ['left', 'center', 'left', 'left'], pad: 1.9 }).els(152),
        tx('Papers to attach', 22, 202, 90, 14, { ...B, font: SE }),
        ...['Birth certificate', 'Last mark sheet', 'School leaving certificate', 'Aadhaar of the child', 'Caste or income certificate', 'Three photographs'].flatMap((l, i) => [box(22 + (i % 2) * 54, 211.5 + Math.floor(i / 2) * 9, 4.6, 4.6, 0.5), tx(l, 29 + (i % 2) * 54, 211 + Math.floor(i / 2) * 9, 47, 11, { font: SE })]),
        rbox(134, 202, 54, 36, 3, 0.8),
        tx('Form fee\n₹20 only', 134, 206, 54, 15, { ...B, ...C, font: SE, lineHeight: 1.25 }),
        tx('School office, 10 am to 2 pm, except Sunday', 137, 221, 48, 11, { ...C, font: SE, lineHeight: 1.35 }),
        hline(22, 246, 166, 0.5),
        tx('Phone: 98765 43210\nDate: 29 March 2027', 22, 255, 80, 12, { font: SE, lineHeight: 1.5 }),
        ...signature(126, 265, 62, 'Principal', undefined, 12),
      ]),
  },
  {
    id: 'pro-shok-sandesh',
    label: 'Condolence notice (Shok Sandesh)',
    category: 'Notices & orders',
    audience: ['everyday', 'government'],
    premium: true,
    presetId: 'a5',
    blurb: 'शोक संदेश: photo space, lamp, last rites and prayer meeting details in Hindi',
    tags: ['शोक संदेश', 'shok', 'tehravin', 'uthamna', 'condolence', 'shradhanjali', 'death'],
    build: () =>
      make('a5', 'Shok Sandesh', [
        box(7, 7, 134, 196, 2.2),
        box(10, 10, 128, 190, 0.4),
        tx('॥ श्री ॥', 16, 15, 116, 13, C),
        tx('शोक संदेश', 16, 22, 116, 34, { ...B, ...C }),
        divider(74, 40, 60),
        box(51, 49, 46, 54, 0.8),
        art(personArt(), 58, 57, 32, undefined, { name: 'Photo placeholder' }),
        art(DIYA, 20, 76, 24, undefined, { name: 'Diya' }),
        art(DIYA, 104, 76, 24, undefined, { name: 'Diya' }),
        tx('स्व. श्रीमती सावित्री देवी', 16, 107, 116, 21, { ...B, ...C }),
        tx('(12 जून 1948 – 7 मार्च 2027)', 16, 118, 116, 12, C),
        tx('अत्यन्त दुःख के साथ सूचित किया जाता है कि हमारी पूज्य माताजी का स्वर्गवास दिनांक 7 मार्च 2027 को हो गया है। ईश्वर दिवंगत आत्मा को शान्ति प्रदान करे।', 16, 126, 116, 12, { ...C, lineHeight: 1.5 }),
        ...grid(16, 116, [34, 82], null, [
          ['तेरहवीं', 'शुक्रवार, 19 मार्च 2027, दोपहर 1 बजे'],
          ['श्रद्धांजलि सभा', 'उसी दिन, सायं 4 से 5 बजे'],
          ['स्थान', 'निज निवास, 14, विजय नगर, उज्जैन'],
        ], { size: 11.5, boldFirst: true, pad: 1.9, style: 'lines' }).els(149),
        tx('शोकाकुल', 16, 177, 116, 12, { ...B, ...C }),
        tx('राजेन्द्र, महेश (पुत्र)  ·  सुनीता (पुत्री)  ·  समस्त जोशी परिवार', 16, 183, 116, 11.5, C),
        tx('98765 43210', 16, 190.5, 116, 11, C),
      ]),
  },
  {
    id: 'pro-cctv-notice',
    label: 'CCTV in use notice',
    category: 'Notices & orders',
    audience: ['shop', 'government', 'everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Camera drawing with Hindi and English lines, purpose and contact for footage',
    tags: ['cctv', 'camera', 'nigrani', 'surveillance', 'security', 'kaimra'],
    build: () =>
      make('a4-land', 'CCTV notice', [
        rbox(9, 9, 279, 192, 8, 3),
        rbox(14, 14, 269, 182, 5, 0.6),
        art(CCTV, 24, 28, 112, undefined, { name: 'Camera' }),
        tx('CCTV\nIN USE', 148, 24, 130, 82, { ...B, lineHeight: 0.95 }),
        tx('आप कैमरे की निगरानी में हैं', 148, 84, 130, 24, B),
        hline(24, 112, 249, 1.6),
        tx('This area is recorded 24 hours a day for the safety of visitors and staff and to prevent crime.', 24, 119, 249, 20, { lineHeight: 1.35 }),
        ...[['KEPT FOR', '30 days'], ['MANAGED BY', 'Security Office'], ['FOR QUESTIONS', '98765 43210']].flatMap(([k, v], i) => [rbox(24 + i * 84, 145, 81, 28, 3, 0.8), tx(k, 24 + i * 84, 149.5, 81, 11, { ...B, ...C, letterSpacing: 0.15 }), tx(v, 24 + i * 84, 156.5, 81, 22, { ...B, ...C })]),
        tx('Footage is shown only to authorised persons and the police. Rupali Commercial Complex, Siliguri', 24, 181, 249, 12.5, C),
      ]),
  },
  {
    id: 'pro-found-items',
    label: 'Lost and found notice',
    category: 'Notices & orders',
    audience: ['everyday', 'teacher', 'government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Found-items board with numbered boxes to describe things and claim steps',
    tags: ['khoya paya', 'lost found', 'mila hua saman', 'found', 'school', 'mall'],
    build: () =>
      make('a4', 'Lost and found', [
        oval(14, 12, 44, 44, 3),
        hline(50, 56, 22, 5, { rot: 42 }),
        tx('?', 14, 16, 44, 76, { ...B, ...C, lineHeight: 1.15 }),
        tx('IS THIS\nYOURS?', 78, 11, 118, 58, { ...B, lineHeight: 0.98 }),
        tx('Things found in the premises and kept safe with us', 78, 54, 118, 13),
        hline(14, 70, 182, 1),
        ...Array.from({ length: 6 }, (_, i) => {
          const x = 14 + (i % 2) * 93;
          const y = 76 + Math.floor(i / 2) * 43;
          const v = [['Black umbrella', 'Found in the library, 2 July'], ['Steel water bottle', 'Bus no. 4, 5 July'], ['Child’s spectacles', 'Play ground, 6 July'], ['Bunch of 3 keys', 'Near the canteen, 8 July'], ['', ''], ['', '']][i];
          return [
            rbox(x, y, 89, 39, 3, 0.8),
            fill(x + 4, y + 4, 11, 9),
            tx(`${i + 1}`, x + 4, y + 5.6, 11, 14, { ...B, ...C, ...W }),
            ...(v[0] ? [tx(v[0], x + 19, y + 5, 68, 15, B), tx(v[1], x + 19, y + 13, 68, 11.5)] : [hline(x + 19, y + 11, 64, 0.35), hline(x + 19, y + 19, 64, 0.35)]),
            tx('Claimed by: ____________________', x + 4, y + 24, 82, 11),
            tx('Date: __________   Sign: ____________', x + 4, y + 31, 82, 11),
          ];
        }).flat(),
        tx('HOW TO CLAIM', 14, 210, 100, 13, { ...B, letterSpacing: 0.1 }),
        ...[['Come', 'to Room 3, office block, 10 am to 4 pm'], ['Describe', 'the item and say where you lost it'], ['Sign', 'the register with your ID and take it']].flatMap(([h, b], i) => [rbox(14 + i * 62, 219, 58, 31, 3, 0.8), tx(`${i + 1}. ${h}`, 18 + i * 62, 223, 50, 15, B), tx(b, 18 + i * 62, 231.5, 50, 11.5, { lineHeight: 1.35 })]),
        tx('Items not claimed in 30 days will be given to charity.', 14, 257, 182, 14, { ...B, ...C }),
        tx('Found something? Please hand it over at the office. Thank you for your honesty.', 14, 267, 182, 12, C),
        tx('Office: 98765 43210', 14, 275, 182, 12, C),
      ]),
  },
  {
    id: 'pro-fire-notice',
    label: 'Fire evacuation notice',
    category: 'Notices & orders',
    audience: ['government', 'shop', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'In case of fire: what to do, what not to do, exits, assembly point and numbers',
    tags: ['aag', 'fire safety', 'emergency exit', 'evacuation', 'agni suraksha', 'mock drill'],
    build: () => {
      const col = (x: number, head: string, black: boolean, items: string[]): El[] => [
        rbox(x, 64, 89, 102, 3, 1.1),
        ...(black ? [fill(x + 4, 69, 81, 13)] : [box(x + 4, 69, 81, 13, 1.2)]),
        tx(head, x + 4, 71.8, 81, 19, { ...B, ...C, color: black ? WHITE : '#000000', letterSpacing: 0.1 }),
        ...items.flatMap((l, i) => [icon(black ? 'check' : 'cross', x + 6, 89 + i * 14.6, 7, 7), tx(l, x + 18, 88.4 + i * 14.6, 68, 13, { lineHeight: 1.2 })]),
      ];
      return make('a4', 'Fire evacuation', [
        art(FLAME, 16, 12, 34, undefined, { name: 'Fire' }),
        tx('IN CASE\nOF FIRE', 58, 12, 138, 56, { ...B, lineHeight: 0.98 }),
        ...col(14, 'DO', true, ['Shout “Fire” and press the alarm', 'Call 101 or 112 from a safe place', 'Walk to the nearest staircase', 'Stay low if there is smoke', 'Close doors behind you']),
        ...col(107, 'DO NOT', false, ['Use the lift', 'Run, push or go back for bags', 'Pour water on an electrical fire', 'Lock or block the exit doors', 'Return until you are told to']),
        ...grid(14, 182, [56, 126], null, [
          ['Nearest exit', 'Staircase B, at the end of this corridor'],
          ['Fire extinguisher', 'Beside the water cooler and near Room 210'],
          ['Assembly point', 'Parking ground, near the main gate'],
          ['Floor warden', 'Shri Lokesh Rao, Room 204, 98765 43210'],
        ], { size: 13, boldFirst: true, pad: 2.5 }).els(172),
        ...[['101', 'Fire'], ['112', 'Emergency'], ['108', 'Ambulance']].flatMap(([n, l], i) => [rbox(14 + i * 62, 221, 58, 33, 3, 2), tx(n, 14 + i * 62, 223.5, 58, 46, { ...B, ...C }), tx(l, 14 + i * 62, 244.5, 58, 13, C)]),
        tx('Mock drill: first Wednesday of every month at 3 pm. Everybody must take part.', 14, 261, 182, 13, { ...B, ...C }),
        tx('Floor no. ______      Checked by ______________________      Date ____ / ____ / 2027', 14, 273, 182, 12, C),
      ]);
    },
  },
  {
    id: 'pro-office-shifted',
    label: 'Office shifted notice',
    category: 'Notices & orders',
    audience: ['shop', 'government', 'advocate', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'We have moved: old and new address with a simple landmark map to edit',
    tags: ['naya pata', 'new address', 'shifted', 'sthanantarit', 'dukan', 'map'],
    build: () => {
      const MAP = svg(
        '0 0 356 190',
        `<g fill="none" stroke="#000" stroke-width="2"><path d="M0 84 H140 V0 M176 0 V84 H356 M0 120 H140 V190 M176 190 V120 H356"/></g><g stroke="#000" stroke-width="1.8" stroke-dasharray="9 7"><path d="M0 102 H356 M158 0 V190"/></g>` +
          `<rect x="40" y="36" width="66" height="36" fill="none" stroke="#000" stroke-width="2.4"/><rect x="36" y="134" width="74" height="38" fill="none" stroke="#000" stroke-width="2.4"/><rect x="200" y="134" width="60" height="38" fill="none" stroke="#000" stroke-width="2.4"/><rect x="226" y="30" width="104" height="44" fill="#000"/>`
      );
      return make('a4', 'Office shifted', [
        tx('WE HAVE\nMOVED', 14, 11, 120, 66, { ...B, lineHeight: 0.96 }),
        icon('pin', 150, 14, 38, 46),
        tx('हमारा कार्यालय नये पते पर आ गया है', 14, 64, 182, 18, B),
        rbox(14, 78, 78, 48, 3, 0.6, { dash: true }),
        tx('OLD ADDRESS', 20, 83, 66, 10.5, { ...B, letterSpacing: 0.12 }),
        tx('Shop 6, Nehru Market, Station Road, Bilaspur', 20, 91, 66, 13, { lineHeight: 1.4 }),
        tx('Closed from 31 July 2027', 20, 115, 66, 11.5),
        icon('arrow', 95, 95, 15, 12),
        rbox(113, 78, 83, 48, 3, 2.2),
        tx('NEW ADDRESS', 119, 83, 72, 10.5, { ...B, letterSpacing: 0.12 }),
        tx('1st Floor, Usha Plaza, Link Road, Bilaspur – 495001', 119, 90.5, 74, 15, { ...B, lineHeight: 1.3 }),
        tx('Open from 2 August 2027', 119, 115, 72, 11.5, B),
        box(14, 133, 182, 102, 1),
        art(MAP, 16, 136.5, 178, undefined, { name: 'Map' }),
        tx('Link Road', 18, 180.5, 40, 10.5, B),
        tx('Station Road', 105.5, 225.8, 50, 10.5, B),
        tx('Petrol\npump', 36, 156, 33, 10.5, { ...C, lineHeight: 1.25 }),
        tx('State bus\nstand', 34, 206, 37, 10.5, { ...C, lineHeight: 1.25 }),
        tx('Post\noffice', 116, 206, 30, 10.5, { ...C, lineHeight: 1.25 }),
        tx('USHA PLAZA\nWE ARE HERE', 129, 155.5, 52, 11, { ...B, ...C, ...W, lineHeight: 1.4 }),
        tx('Phone and email remain the same', 14, 242, 110, 12),
        tx('98765 43210', 14, 249, 110, 32, B),
        tx('office@example.com', 14, 264, 110, 13),
        qr('https://', 166, 242, 30),
        tx('Scan for\nthe way', 138, 251, 26, 11.5, { ...R, lineHeight: 1.3 }),
        tx('Anand Tax Consultants  ·  Monday to Saturday, 10 am to 7 pm', 14, 277, 182, 12, { ...B }),
      ]);
    },
  },
  {
    id: 'pro-press-release',
    label: 'Press note',
    category: 'Notices & orders',
    audience: ['government', 'police', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Press release with headline, dateline, quote and contact for reporters',
    tags: ['press vigyapti', 'press release', 'media', 'news', 'samachar', 'vigyapti'],
    build: () => {
      const a = column(18, 112, { size: 12, font: SE, lh: [1.35, 1.7] });
      a.p('NANDIHALLI, 5 June: The city corporation today began a drive to plant 12,000 saplings along roads, lakes and school grounds before the end of the monsoon.')
        .p('The drive was opened at Nehru Park, where 300 students planted neem, pongamia and jamun saplings. Every sapling will carry a number, and a citizen volunteer will look after it for two years.')
        .p('Work will be done ward by ward. The corporation has set aside four nurseries from which residents may collect two saplings each, free of cost, on showing an address proof.')
        .p('Last year 7,500 saplings were planted, of which 82 per cent have survived.')
        .p('– END –', { ...B, ...C });
      return make('a4', 'Press note', [
        fill(18, 14, 46, 12),
        tx('PRESS NOTE', 18, 17, 46, 14, { ...B, ...C, ...W, letterSpacing: 0.04 }),
        tx('For immediate release', 70, 17.4, 60, 12.5, B),
        tx('No. 46 / 2027  ·  5 June 2027', 120, 17.4, 72, 12, R),
        tx('Public Relations Office, City Corporation', 18, 31, 174, 12),
        hline(18, 40, 174, 1.6),
        tx('City to plant 12,000 trees\nthis monsoon', 18, 46, 174, 36, { ...B, font: SE, lineHeight: 1.12 }),
        tx('Each sapling to have a number and a citizen guardian for two years', 18, 78, 174, 15, { font: SE, italic: true }),
        hline(18, 89, 174, 0.5),
        ...a.fit(95, 236),
        vline(136, 95, 141, 0.5),
        tx('“', 142, 93, 30, 48, { ...B, font: SE, lineHeight: 1 }),
        tx('A tree that is planted but not watered is only a photograph. This time we will count the trees that live.', 142, 111, 50, 15, { ...B, font: SE, lineHeight: 1.35 }),
        tx('– Smt. Roopa Shenoy, Mayor', 142, 163, 50, 11.5, { font: SE, italic: true, lineHeight: 1.3 }),
        hline(142, 177, 50, 0.5),
        ...[['12,000', 'saplings'], ['60', 'wards'], ['4', 'nurseries']].flatMap(([n, l], i) => [tx(n, 142, 182 + i * 18, 50, 24, { ...B, font: SE }), tx(l, 142, 192 + i * 18, 50, 11.5, { font: SE })]),
        box(18, 243, 174, 38, 0.8),
        tx('FOR REPORTERS', 23, 247, 80, 10.5, { ...B, letterSpacing: 0.1 }),
        tx('Shri Deepak Alva, Public Relations Officer\n98765 43210  ·  press@example.com\nPhotographs are available on request.', 23, 254, 100, 11.5, { font: SE, lineHeight: 1.5 }),
        ...signature(132, 266, 55, 'Public Relations Officer', undefined, 11),
      ]);
    },
  },
  {
    id: 'pro-citizen-charter',
    label: 'Citizen’s charter board',
    category: 'Notices & orders',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Services, fee, time limit and officer for each counter, with where to complain',
    tags: ['nagrik adhikar patra', 'citizen charter', 'services', 'seva', 'time limit', 'tehsil'],
    build: () =>
      make('a4', 'Citizen’s charter', [
        box(8, 8, 194, 281, 0.5),
        fill(8, 8, 194, 34),
        tx('CITIZEN’S CHARTER', 14, 13, 182, 32, { ...B, ...C, ...W }),
        tx('नागरिक अधिकार पत्र', 14, 28, 182, 20, { ...B, ...C, ...W }),
        tx('Tehsil Office, Nandanpura', 14, 47, 182, 16, { ...B, ...C }),
        tx('Our services, their fee and the time in which you will get them', 14, 55.5, 182, 12, C),
        ...grid(14, 182, [12, 62, 30, 36, 42], ['', 'Service', 'Fee', 'Time', 'Counter / officer'], [
          ['1', 'Income certificate\nआय प्रमाण-पत्र', '₹30', '7 days', 'Counter 1'],
          ['2', 'Caste certificate\nजाति प्रमाण-पत्र', '₹30', '15 days', 'Counter 1'],
          ['3', 'Domicile certificate\nस्थायी निवास', '₹30', '15 days', 'Counter 2'],
          ['4', 'Copy of land record\nखतौनी की नकल', '₹15', 'Same day', 'Counter 3'],
          ['5', 'Mutation, if not disputed\nदाखिल-खारिज', 'As per rules', '45 days', 'Naib Tehsildar'],
          ['6', 'Character certificate\nचरित्र प्रमाण-पत्र', 'Nil', '10 days', 'Counter 2'],
          ['7', 'Relief for crop loss\nफसल हानि राहत', 'Nil', '30 days', 'Tehsildar'],
        ], { size: 12, align: ['center', 'left', 'center', 'center', 'left'], pad: 2.5 }).els(66),
        ...[['Office hours', '10 am to 5 pm\nLunch 1:30 to 2 pm'], ['May I help you', 'Smt. Hema Bisht\nReception desk'], ['To complain', 'Tehsildar, Room 1\n98765 43210']].flatMap(([h, b], i) => [rbox(14 + i * 62, 196, 58, 34, 3, 0.9), tx(h, 14 + i * 62, 200, 58, 14, { ...B, ...C }), hline(24 + i * 62, 208.5, 38, 0.5), tx(b, 14 + i * 62, 212, 58, 12, { ...C, lineHeight: 1.45 })]),
        tx('If the work is not done in time, you may appeal to the Sub-Divisional Magistrate. Always take a receipt with your application number.', 14, 237, 182, 13, { ...C, lineHeight: 1.45 }),
        box(14, 255, 182, 14, 1.6),
        tx('Do not pay a bribe. Report it to the vigilance help line: ____________', 14, 259, 182, 13, { ...B, ...C }),
        tx('Fees and time limits are samples; enter those notified by your State.  ·  Updated: 1 January 2027', 14, 275, 182, 10.5, C),
      ]),
  },
  {
    id: 'pro-silence-notice',
    label: 'Court / office room rules',
    category: 'Notices & orders',
    audience: ['government', 'advocate', 'police', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Door notice with three drawings: maintain silence, phones off and wait for your turn',
    tags: ['shant rahe', 'silence', 'mobile off', 'court room', 'library', 'mobile band'],
    build: () => {
      const SHH = svg('0 0 100 110', `<circle cx="46" cy="44" r="38" fill="none" stroke="#000" stroke-width="5"/><circle cx="32" cy="36" r="4.4" fill="#000"/><circle cx="60" cy="36" r="4.4" fill="#000"/><path d="M34 62 H58" stroke="#000" stroke-width="4.4" stroke-linecap="round"/><path d="M42 106 V54 A5 5 0 0 1 52 54 V80 H64 A8 8 0 0 1 72 88 V106Z" fill="#fff" stroke="#000" stroke-width="4.4" stroke-linejoin="round"/>`);
      const rows: [string, number, number, string, string, string][] = [
        [SHH, 24, 32, 'Keep silence', 'कृपया शान्त रहें', 'Proceedings are going on inside.'],
        [PHONE_OFF, 26, 27, 'Switch off your phone', 'मोबाइल बन्द रखें', 'No calls, photos or recording.'],
        [HAND, 26, 29, 'Wait for your turn', 'अपनी बारी की प्रतीक्षा करें', 'Enter only when your name is called.'],
      ];
      return make('a4', 'Room rules', [
        ...decoCorners(210, 297, 8, 20),
        box(11, 11, 188, 275, 1),
        tx('COURT ROOM NO. 5', 20, 21, 170, 36, { ...B, ...C, font: SE }),
        tx('Shri ____________________, Civil Judge', 20, 38, 170, 14, { ...C, font: SE }),
        divider(105, 49, 90),
        ...rows.flatMap(([pic, x, w, h, hi, b], i) => {
          const y = 62 + i * 58;
          return [art(pic, x, y + 4, w), tx(h, 66, y + 3, 126, 29, { ...B, font: SE }), tx(hi, 66, y + 17, 126, 21, B), tx(b, 66, y + 30, 126, 14, { font: SE }), hline(22, y + 50, 166, i === 2 ? 1.2 : 0.4)];
        }),
        ...[['Sitting hours', '10:30 am – 4:30 pm'], ['Lunch', '1:30 pm – 2:00 pm']].flatMap(([k, v], i) => [tx(k, 22 + i * 85, 240, 81, 13, { ...C, font: SE }), tx(v, 22 + i * 85, 246.5, 81, 19, { ...B, ...C, font: SE })]),
        vline(105, 239, 15, 0.5),
        tx('Lawyers and parties should give their item number to the reader before sitting.', 22, 263, 166, 12.5, { ...C, font: SE, italic: true }),
      ]);
    },
  },
];

