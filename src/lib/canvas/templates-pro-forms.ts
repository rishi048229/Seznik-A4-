/** Professional templates: Forms & registers. */
import { personArt, scissorsArt, shieldArt } from './ornaments';
import { art, BLACK, box, divider, doubleFrame, field as kitField, fill, hline, icon, INK2, makePages, ornateFrame, rbox, signature, t, table, vline, WHITE, writingLines, type Audience, type CanvasTemplate } from './template-kit';
import type { Align, El, FontKey, TextEl } from './types';

/* ---------------- helpers (also used by templates-pro-office.ts) ---------------- */

type Txt = Partial<TextEl>;

/** Line art: black strokes on a transparent ground, in a `vb` box. `solid` is filled black. */
export function strokes(vb: string, d: string, sw = 2, solid = '', extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb}"><path d="${d}" fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>${solid ? `<path d="${solid}" fill="#000"/>` : ''}${extra}</svg>`;
}

/** "Label: ____" with the blank starting just after the words (the kit guesses by letter count). */
export function field(label: string, x: number, y: number, w: number, size = 11, o: { bold?: boolean; labelW?: number } = {}): El[] {
  const em = [...label].reduce((a, c) => a + (/[iljtfrI.,:’'()/ ]/.test(c) ? 0.31 : /[mwMW]/.test(c) ? 0.86 : /[A-Z]/.test(c) ? 0.67 : 0.56), 0);
  return kitField(label, x, y, w, size, { ...o, labelW: o.labelW ?? em * size * 0.3528 * (o.bold ? 1.06 : 1) + 2 });
}

/** Height of `lines` lines of text, mm. */
export const lh = (size: number, lines = 1, k = 1.15) => size * 0.3528 * k * lines;

/** Text whose middle is at cy. */
export function mid(text: string, x: number, cy: number, w: number, size: number, o: Txt = {}): TextEl {
  return t(text, x, cy - lh(size, text.split('\n').length, o.lineHeight ?? 1.15) / 2, w, size, o);
}

/** White words on a solid black bar. */
export function bar(text: string, x: number, y: number, w: number, h: number, size: number, o: Txt = {}): El[] {
  return [fill(x, y, w, h), mid(text, x + 2, y + h / 2, w - 4, size, { bold: true, color: WHITE, ...o })];
}

/** Words turned to read upwards, centred on (cx, cy), `len` long. */
export function upright(text: string, cx: number, cy: number, len: number, size: number, o: Txt = {}): TextEl {
  const h = lh(size, text.split('\n').length, o.lineHeight ?? 1.15);
  return t(text, cx - len / 2, cy - h / 2, len, size, { rot: -90, align: 'center', bold: true, h, ...o });
}

export type GridOpts = { head?: string[]; headH?: number; rowH?: number; size?: number; headSize?: number; solid?: boolean; align?: Align[]; bold?: number[]; font?: FontKey; blank?: number; sw?: number };

/** A table with words in it; `blank` adds empty rows after them. */
export function grid(x: number, y: number, cols: number[], rows: string[][], o: GridOpts = {}): El[] {
  const rowH = o.rowH ?? 8;
  const size = o.size ?? 10;
  const headH = o.head ? (o.headH ?? rowH + 1) : 0;
  const out = table(x, y, cols, rowH, rows.length + (o.blank ?? 0), { header: o.head, headerH: headH, size: o.headSize ?? size, solid: o.solid, sw: o.sw });
  rows.forEach((row, r) => {
    let cx = x;
    row.forEach((cell, c) => {
      if (cell) out.push(mid(cell, cx + 1.4, y + headH + r * rowH + rowH / 2, cols[c] - 2.8, size, { align: o.align?.[c] ?? 'left', bold: o.bold?.includes(c), font: o.font ?? 'switzer' }));
      cx += cols[c];
    });
  });
  return out;
}

const TICK = strokes('10 10', 'M1.6 5.4 L4 8 L8.6 1.8', 1.5);

/** Tick boxes one under another (`gap` apart) or, with `dx`, side by side. `on` = ticked ones. */
export function ticks(items: string[], x: number, y: number, w: number, gap: number, size = 10, o: { dx?: number; on?: number[]; s?: number; bold?: boolean } = {}): El[] {
  const s = o.s ?? 3.6;
  return items.flatMap((item, i) => {
    const bx = x + (o.dx ? i * o.dx : 0);
    const by = y + (o.dx ? 0 : i * gap);
    const els: El[] = [box(bx, by, s, s, 0.4)];
    if (item) els.push(mid(item, bx + s + 1.8, by + s / 2, w - s - 1.8, size, { bold: o.bold }));
    if (o.on?.includes(i)) els.push(art(TICK, bx + 0.3, by - 0.7, s + 0.6, s + 0.6, { name: 'Tick' }));
    return els;
  });
}

/** A row of boxes for one letter each, with `text` already in them if given. */
export function letters(x: number, y: number, n: number, s = 6, h = 7, text = '', size = 11): El[] {
  const out: El[] = [box(x, y, n * s, h, 0.45, { locked: true })];
  for (let i = 1; i < n; i += 1) out.push(vline(x + i * s, y, h, 0.35, { locked: true }));
  [...text].forEach((c, i) => c !== ' ' && out.push(mid(c, x + i * s, y + h / 2, s, size, { align: 'center', bold: true })));
  return out;
}

/** A form of joined cells: each is [label, share of the row, value]. Labels sit small in the corner. */
export function cells(x: number, y: number, w: number, rowH: number, rows: [string, number, string?][][], o: { size?: number; label?: number; sw?: number } = {}): El[] {
  const out: El[] = [box(x, y, w, rowH * rows.length, 0.7, { locked: true })];
  rows.forEach((row, r) => {
    const ry = y + r * rowH;
    if (r) out.push(hline(x, ry, w, o.sw ?? 0.35, { locked: true }));
    const sum = row.reduce((a, c) => a + c[1], 0);
    let cx = x;
    row.forEach(([label, share, value], c) => {
      const cw = (share / sum) * w;
      if (c) out.push(vline(cx, ry, rowH, o.sw ?? 0.35, { locked: true }));
      out.push(t(label, cx + 1.5, ry + 1, cw - 2, o.label ?? 9, { color: INK2 }));
      if (value) out.push(t(value, cx + 1.5, ry + rowH - lh(o.size ?? 11) - 0.9, cw - 2, o.size ?? 11, { bold: true }));
      cx += cw;
    });
  });
  return out;
}

/** A dashed cut line with scissors on it. */
export function cutLine(y: number, W = 210): El[] {
  return [hline(0, y, W, 0.35, { dash: true }), fill(11, y - 2.6, 9, 5.2, WHITE), art(scissorsArt(), 12, y - 2.1, 7, 4.2, { name: 'Scissors' })];
}
export function cutDown(x: number, H = 297): El[] {
  return [vline(x, 0, H, 0.35, { dash: true })];
}

/** Numbers 1…n in rings (ratings). */
export function rings(x: number, y: number, n: number, d: number, step: number, size = 9.5, labels?: string[]): El[] {
  return Array.from({ length: n }, (_, i) => [
    icon('ellipse', x + i * step, y, d, d, { fill: '', stroke: BLACK, strokeW: 0.4 }),
    mid(labels?.[i] ?? `${i + 1}`, x + i * step - 1, y + d / 2, d + 2, size, { align: 'center' }),
  ]).flat();
}

export const dots = (n: number) => '_'.repeat(n);

/* ---------------- art ---------------- */

const truckArt = strokes('100 60', 'M4 10 H60 V46 H4Z M60 20 H78 L94 33 V46 H60 M66 25 H76 L84 33 H66Z M2 46 H98', 2.6, '', '<circle cx="22" cy="48" r="8" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="78" cy="48" r="8" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="22" cy="48" r="2.4"/><circle cx="78" cy="48" r="2.4"/>');
const boxArt = strokes('60 60', 'M6 18 L30 6 L54 18 V44 L30 56 L6 44Z M6 18 L30 30 L54 18 M30 30 V56 M18 12 L42 24 V34', 2.6);
const wheelArt = strokes('60 60', 'M30 4 A26 26 0 1 1 29.9 4Z M30 11 A19 19 0 1 1 29.9 11Z M30 22 A8 8 0 1 1 29.9 22Z M22 30 H11 M38 30 H49 M30 38 V49', 2.4);
const doorArt = strokes('60 60', 'M12 54 V6 H42 V20 M42 40 V54 H6 M26 30 H56 M48 22 L56 30 L48 38', 3);

/** An empty radar chart with n spokes and 5 rings. */
function radarArt(n: number) {
  const pt = (r: number, i: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
  };
  const ring = (r: number) => `M${Array.from({ length: n }, (_, i) => pt(r, i)).join('L')}Z`;
  const spokes = Array.from({ length: n }, (_, i) => `M50 50L${pt(46, i)}`).join('');
  return strokes('100 100', [9.2, 18.4, 27.6, 36.8].map(ring).join('') + spokes, 0.55, '', `<path d="${ring(46)}" fill="none" stroke="#000" stroke-width="1.1"/>`);
}

/** An invented school crest: shield, open book, lamp flame. */
export const crestArt = strokes(
  '80 96',
  'M6 8 H74 V48 C74 70 58 82 40 92 C22 82 6 70 6 48Z M11 13 H69 V48 C69 66 55 77 40 86 C25 77 11 66 11 48Z M40 48 C34 43 26 42 19 44 V62 C26 60 34 61 40 66 C46 61 54 60 61 62 V44 C54 42 46 43 40 48Z M40 48 V66',
  2,
  'M40 18 C46 25 47 31 40 38 C33 31 34 25 40 18Z'
);

/* ---------------- definitions ---------------- */

const def = (id: string, label: string, audience: Audience[], presetId: string, blurb: string, tags: string[], pages: () => El[] | El[][]): CanvasTemplate => ({
  id: `pro-${id}`,
  label,
  category: 'Forms & registers',
  audience,
  premium: true,
  presetId,
  blurb,
  tags,
  build: () => {
    const p = pages();
    return makePages(presetId, label, Array.isArray(p[0]) ? (p as El[][]) : [p as El[]]);
  },
});

const C: Align = 'center';
const R: Align = 'right';
const LL: Align = 'left';

const BATCH_1: CanvasTemplate[] = [
  def('material-gate-pass', 'Material gate pass', ['government', 'shop', 'everyday'], 'a4', 'Returnable or non-returnable, with an office copy and a gate copy on one sheet', ['gate pass', 'RGP', 'NRGP', 'store', 'factory', 'samaan', 'outward'], () => {
    const copy = (y: number, name: string) => [
      art(boxArt, 12, y + 1, 15, 15, { name: 'Box' }),
      t('Sahyadri Engineering Works', 31, y, 110, 17, { bold: true }),
      t('Plot 42, MIDC Bhosari, Pune 411026  ·  98765 43210', 31, y + 8, 115, 10, { color: INK2 }),
      ...bar(name, 156, y, 42, 7, 9.5, { align: C, letterSpacing: 0.1 }),
      t('No.  0147', 156, y + 9, 42, 13, { bold: true, align: C }),
      hline(12, y + 19, 186, 1),
      t('MATERIAL GATE PASS', 12, y + 22, 90, 15, { bold: true, letterSpacing: 0.06 }),
      ...ticks(['Returnable', 'Non-returnable'], 112, y + 24, 44, 0, 10.5, { dx: 42, on: [0], bold: true }),
      ...cells(12, y + 32, 186, 11.5, [
        [['Date and time out', 3, '14.01.2027, 11:20 am'], ['Sent to', 5, 'Kiran Motor Rewinding, Chakan'], ['Vehicle no.', 3, 'MH 14 AB 2047']],
      ]),
      ...grid(12, y + 47, [11, 79, 18, 18, 30, 30], [['1', '3-phase motor, 5 HP (for rewinding)', '2', 'Nos', 'Rs 18,400', '28.01.2027'], ['2', 'Coupling with key', '2', 'Nos', 'Rs 1,250', '28.01.2027']], { head: ['No.', 'Material', 'Qty', 'Unit', 'Value', 'Return by'], rowH: 8, size: 10, blank: 3, align: [C, LL, C, C, R, C] }),
      ...field('Reason for sending out', 12, y + 99, 186, 10),
      ...['Store keeper', 'Head of dept.', 'Security (out)', 'Received by'].flatMap((s, i) => signature(12 + i * 48, y + 122, 42, s, undefined, 10)),
    ];
    return [...copy(10, 'OFFICE COPY'), ...cutLine(148.5), ...copy(158.5, 'GATE COPY')];
  }),

  def('staff-out-pass', 'Staff out pass (4 slips)', ['government', 'shop', 'teacher'], 'a4', 'Four short-leave slips on a sheet to cut: reason, time out and back, approval', ['gate pass', 'short leave', 'out pass', 'chhutti', 'employee'], () => {
    const slip = (x: number, y: number, n: number) => [
      fill(x + 8, y + 8, 13, 130),
      upright('STAFF OUT PASS', x + 14.5, y + 73, 126, 21, { color: WHITE, letterSpacing: 0.12 }),
      box(x + 8, y + 8, 89, 130, 0.8),
      art(doorArt, x + 82, y + 11, 12, 12, { name: 'Way out' }),
      t(`No. ${n}`, x + 25, y + 13, 50, 14, { bold: true }),
      ...field('Date', x + 25, y + 26, 68, 10.5),
      ...field('Name', x + 25, y + 36, 68, 10.5),
      ...field('Dept.', x + 25, y + 46, 68, 10.5),
      t('Going out for', x + 25, y + 56, 60, 10.5, { bold: true }),
      ...ticks(['Office work', 'Personal work', 'Medical', 'Lunch / other'], x + 25, y + 62.5, 50, 6.2, 10.5),
      ...grid(x + 25, y + 89, [34, 34], [['', '']], { head: ['Time out', 'Time back'], rowH: 11, headH: 6.5, size: 10 }),
      ...signature(x + 25, y + 124, 31, 'Employee', undefined, 9.5),
      ...signature(x + 62, y + 124, 31, 'Officer', undefined, 9.5),
    ];
    return [...slip(0, 0, 201), ...slip(105, 0, 202), ...slip(0, 148.5, 203), ...slip(105, 148.5, 204), ...cutLine(148.5), ...cutDown(105)];
  }),

  def('vehicle-log-book', 'Vehicle log book', ['government', 'police', 'everyday'], 'a4-land', 'Trip by trip: odometer, kilometres, fuel, officer’s sign and the month’s average', ['gaadi', 'log book', 'driver', 'car diary', 'fuel', 'km', 'trip'], () => [
    art(wheelArt, 10, 9, 20, 20, { name: 'Steering wheel' }),
    t('VEHICLE LOG BOOK', 35, 8, 120, 24, { bold: true, letterSpacing: 0.04 }),
    t('One line for each trip. Officer signs at the end of the duty.', 35, 19, 130, 10.5, { color: INK2 }),
    ...cells(166, 9, 121, 10.5, [[['Vehicle no.', 5, 'UP 32 GT 1184'], ['Month', 4, 'January 2027']], [['Driver', 5, 'Ramesh Yadav'], ['Fuel', 4, 'Diesel']]], { size: 10.5 }),
    ...grid(
      10,
      36,
      [20, 62, 48, 18, 18, 23, 23, 17, 18, 30],
      [
        ['02.01', 'Office to Collectorate and back', 'Meeting, Smt. R. Saxena', '09:40', '13:15', '48,210', '48,236', '26', '', ''],
        ['04.01', 'Office – Malihabad – Kakori', 'Site inspection', '08:30', '17:45', '48,236', '48,331', '95', '20 L', ''],
        ['05.01', 'Office to Charbagh station', 'Pick up visiting team', '06:15', '07:50', '48,331', '48,353', '22', '', ''],
      ],
      { head: ['Date', 'From – to', 'Purpose / officer', 'Time out', 'Time in', 'Meter\nstart', 'Meter\nend', 'Km', 'Fuel', 'Signature'], headH: 12, rowH: 8.6, size: 9.5, blank: 11, solid: true, align: [C, LL, LL, C, C, R, R, C, C, LL] }
    ),
    ...cells(10, 175, 277, 14, [[['Total km this month', 1], ['Fuel filled (litres)', 1], ['Average km per litre', 1], ['Next service due at (km)', 1, '50,000'], ['Insurance / PUC valid till', 1, '18.09.2027']]]),
    t('Checked by: ______________________', 10, 194, 130, 10.5),
    t('Officer in charge: ______________________', 157, 194, 130, 10.5, { align: R }),
  ]),

  def('job-application-form', 'Job application form', ['shop', 'everyday', 'government'], 'a4', 'Walk-in form with photo box, education and work tables, for shops, schools and offices', ['naukri', 'form', 'vacancy', 'bharti', 'biodata', 'employment', 'HR'], () => {
    const rail = (label: string, y: number, h: number) => [fill(10, y, 9, h), upright(label, 14.5, y + h / 2, h, 11, { color: WHITE, letterSpacing: 0.1 }), box(10, y, 190, h, 0.6)];
    return [
      t('Job Application', 10, 10, 140, 34, { bold: true }),
      t('Please fill in capital letters with a blue or black pen.', 10, 25, 140, 10.5, { color: INK2 }),
      ...field('Post applied for', 10, 33, 138, 11, { bold: true }),
      ...field('Salary expected  Rs', 10, 42, 70, 11),
      ...field('Can join from', 84, 42, 64, 11),
      rbox(163, 10, 37, 42, 2, 0.5, { dash: true }),
      art(personArt(), 173, 17, 17, 21, { name: 'Photo' }),
      t('Paste photo here', 163, 42, 37, 9.5, { align: C }),
      ...rail('ABOUT YOU', 57, 52),
      ...field('Full name', 23, 61, 173, 11),
      ...field('Father’s / husband’s name', 23, 70, 173, 11),
      ...field('Date of birth', 23, 79, 80, 11),
      ...field('Mobile', 107, 79, 89, 11),
      ...field('Address', 23, 88, 173, 11),
      t('Languages:', 23, 99, 30, 11),
      ...ticks(['Hindi', 'English', 'Regional'], 48, 99.5, 30, 0, 11, { dx: 32 }),
      ...rail('STUDIES', 113, 46),
      ...table(23, 116, [52, 66, 25, 27], 8, 4, { header: ['Exam / course', 'School, board or college', 'Year', 'Marks %'], headerH: 8, size: 10 }),
      ...rail('WORK', 163, 46),
      ...table(23, 166, [58, 46, 40, 26], 8, 4, { header: ['Company or shop', 'Work done', 'From – to', 'Salary'], headerH: 8, size: 10 }),
      ...rail('MORE', 213, 39),
      t('Can you:', 23, 217, 24, 11, { bold: true }),
      ...ticks(['Use a computer', 'Ride a two-wheeler', 'Work in shifts'], 44, 217.5, 50, 0, 10.5, { dx: 50 }),
      t('Someone who knows you well (not a relative):', 23, 227, 120, 11, { bold: true }),
      ...field('Name', 23, 235, 84, 11),
      ...field('Mobile', 111, 235, 85, 11),
      ...field('How did you hear of this job?', 23, 243.5, 173, 11),
      t('All the details above are true. I understand that wrong information can end my employment.', 10, 257, 190, 10.5),
      t('Date: ____ / ____ / 2027', 10, 273, 70, 11),
      ...signature(140, 277, 60, 'Applicant’s signature'),
    ];
  }),

  def('employee-joining-form', 'Employee joining form', ['shop', 'government', 'everyday'], 'a4', 'One letter per box: personal, bank, PF and nominee details, with a papers checklist', ['HR', 'joining', 'new staff', 'bank details', 'UAN', 'ESI', 'karmchari'], () => {
    const head = (n: string, label: string, y: number) => [icon('ellipse', 10, y, 7, 7), mid(n, 10, y + 3.5, 7, 11, { bold: true, color: WHITE, align: C }), mid(label, 20, y + 3.5, 120, 12.5, { bold: true }), hline(10, y + 9, 190, 0.5)];
    const row = (label: string, y: number, n: number, x = 10, lw = 38, s = 6) => [mid(label, x, y + 3.5, lw, 10.5), ...letters(x + lw, y, n, s)];
    return [
      rbox(10, 10, 190, 24, 4, 1.2),
      t('EMPLOYEE JOINING FORM', 16, 14, 130, 20, { bold: true }),
      t('To be filled on the first day and kept in the personal file', 16, 24, 130, 10.5, { color: INK2 }),
      t('Employee code', 150, 14, 46, 9.5, { align: C }),
      ...letters(152, 20, 7, 6, 8),
      ...head('1', 'About you', 39),
      ...row('Full name', 51, 25),
      ...row('Date of birth', 61, 8),
      ...row('Mobile', 61, 10, 113, 26),
      ...row('Joining date', 71, 8),
      ...row('Blood group', 71, 3, 113, 26),
      ...row('PAN', 81, 10),
      t('Married:', 113, 82.4, 22, 10.5),
      ...ticks(['Yes', 'No'], 139, 83, 20, 0, 10.5, { dx: 22 }),
      ...field('Present address', 10, 92, 190, 10.5, { labelW: 38 }),
      ...field('Permanent address', 10, 101, 190, 10.5, { labelW: 38 }),
      ...head('2', 'Bank account for salary', 110),
      ...row('Account number', 122, 18),
      ...row('IFSC', 132, 11),
      ...field('Bank and branch', 10, 143, 190, 10.5, { labelW: 38 }),
      ...head('3', 'PF, ESI and nominee', 152),
      ...row('UAN (if any)', 164, 12),
      ...row('ESI number', 174, 10),
      ...field('Nominee’s name', 10, 185, 116, 10.5, { labelW: 38 }),
      ...field('Relation', 130, 185, 70, 10.5),
      ...head('4', 'In an emergency call', 194),
      ...field('Name', 10, 206, 90, 10.5),
      ...row('Mobile', 205, 10, 106, 20),
      ...head('5', 'Papers received (copies)', 216),
      ...ticks(['2 photographs', 'PAN card', 'Address proof'], 12, 229, 56, 7, 10.5),
      ...ticks(['Education certificates', 'Last employer’s relieving letter', 'Last salary slip'], 72, 229, 66, 7, 10.5),
      ...ticks(['Cancelled cheque', 'Medical fitness', 'Signed offer letter'], 146, 229, 54, 7, 10.5),
      hline(10, 252, 190, 0.5),
      ...signature(10, 276, 52, 'Employee'),
      ...signature(79, 276, 52, 'Checked by HR'),
      ...signature(148, 276, 52, 'Head of department'),
    ];
  }),

  def('yearly-leave-card', 'Yearly leave card', ['government', 'teacher', 'shop'], 'a4-land', 'One employee, the whole of 2027 on one page: mark each day and keep the balance', ['leave record', 'CL', 'EL', 'chhutti', 'attendance', 'leave card'], () => {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const len = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const d = 6.6;
    const x0 = 24;
    const y0 = 38;
    const rh = 9.2;
    const els: El[] = [
      t('2027', 10, 7, 60, 44, { bold: true, font: 'condensed' }),
      t('LEAVE CARD', 52, 9, 80, 20, { bold: true, letterSpacing: 0.08 }),
      t('Write the code in the box for the day', 52, 18.5, 90, 10.5, { color: INK2 }),
      ...field('Name', 140, 9, 84, 11),
      ...field('Code', 229, 9, 58, 11),
      ...field('Post', 140, 19, 84, 11),
      ...field('Section', 229, 19, 58, 11),
      ...table(10, y0 - 8, [14, ...Array.from({ length: 31 }, () => d), 14, 14, 14, 16.4], rh, 12, { header: ['', ...Array.from({ length: 31 }, (_, i) => `${i + 1}`), 'CL', 'EL', 'SL', 'Total'], headerH: 8, size: 9, sw: 0.3 }),
    ];
    M.forEach((m, r) => {
      els.push(mid(m, 10, y0 + r * rh + rh / 2, 14, 11, { bold: true, align: C }));
      for (let k = len[r]; k < 31; k += 1) els.push(art(strokes('10 10', 'M0 10 L10 0 M0 5 L5 0 M5 10 L10 5', 0.7), x0 + k * d + 0.3, y0 + r * rh + 0.3, d - 0.6, rh - 0.6, { name: 'No such day' }));
      for (let k = 0; k < len[r]; k += 1) if (new Date(Date.UTC(2027, r, k + 1)).getUTCDay() === 0) els.push(mid('S', x0 + k * d, y0 + r * rh + rh / 2, d, 9, { align: C, color: '#666666' }));
    });
    els.push(
      ...grid(10, 155, [40, 24, 24, 24, 24], [['Brought from 2026', '', '', '', ''], ['Given for 2027', '12', '30', '10', ''], ['Used in the year', '', '', '', ''], ['Balance', '', '', '', '']], { head: ['Leave account', 'CL', 'EL', 'SL', 'Other'], rowH: 7.2, size: 10, align: [LL, C, C, C, C], bold: [0] }),
      box(154, 155, 133, 37, 0.7),
      t('Codes', 158, 158, 40, 11.5, { bold: true }),
      t('CL  Casual leave\nEL  Earned leave\nSL  Sick leave', 158, 165, 60, 10.5, { lineHeight: 1.6 }),
      t('H  Holiday          S  Sunday\nHD  Half day\nLWP  Leave without pay', 216, 165, 68, 10.5, { lineHeight: 1.6 }),
      ...ticks(['Checked and closed on ____ / ____ / 2027'], 158, 185.5, 110, 0, 10.5)
    );
    return els;
  }),

  def('salary-sheet', 'Monthly salary sheet', ['shop', 'teacher', 'government'], 'a4-land', 'Earnings, deductions and net pay for every worker, with totals and sign column', ['salary register', 'wages', 'vetan', 'tankhwa', 'payroll', 'PF', 'ESI', 'advance'], () => {
    const cols = [9, 42, 23, 14, 25, 21, 21, 25, 19, 19, 20, 25, 18];
    const x = 8;
    const rows = [
      ['1', 'Anil Kumar Sharma', 'Supervisor', '26', '18,000', '7,200', '1,500', '26,700', '2,160', '0', '2,000', '22,540', ''],
      ['2', 'Sunita Devi', 'Operator', '25', '12,500', '3,000', '800', '16,300', '1,500', '123', '0', '14,677', ''],
      ['3', 'Mohd. Irfan', 'Electrician', '26', '14,000', '3,500', '0', '17,500', '1,680', '132', '1,000', '14,688', ''],
      ['4', 'Lakshmi Pillai', 'Packer', '24', '11,000', '2,400', '600', '14,000', '1,320', '105', '0', '12,575', ''],
    ];
    const xs = cols.reduce<number[]>((a, c) => [...a, a[a.length - 1] + c], [x]);
    return [
      t('SALARY SHEET', 8, 9, 110, 26, { bold: true }),
      t('Deccan Paper Products, Nashik', 8, 21, 120, 12, { color: INK2 }),
      rbox(186, 9, 103, 17, 3, 0.8),
      t('For the month of', 191, 11.5, 50, 9.5),
      t('January 2027', 191, 16, 60, 15, { bold: true }),
      t('Working days', 250, 11.5, 36, 9.5),
      t('26', 250, 16, 36, 15, { bold: true }),
      ...bar('EARNINGS (Rs)', xs[4], 32, xs[8] - xs[4], 7, 10, { align: C, letterSpacing: 0.15 }),
      ...bar('DEDUCTIONS (Rs)', xs[8] + 0.6, 32, xs[11] - xs[8] - 0.6, 7, 10, { align: C, letterSpacing: 0.1 }),
      ...grid(x, 39, cols, rows, { head: ['No.', 'Name', 'Work', 'Days', 'Basic', 'HRA and\nallowance', 'Overtime', 'Gross', 'PF', 'ESI', 'Advance', 'Net pay', 'Sign'], headH: 12, rowH: 9.4, size: 9.5, blank: 9, align: [C, LL, LL, C, R, R, R, R, R, R, R, R], bold: [11] }),
      ...box2(x, 173.2, 281, 11),
      mid('TOTAL', x + 11, 178.7, 60, 12, { bold: true }),
      ...[4, 5, 6, 7, 8, 9, 10, 11].map((c) => mid(['55,500', '16,100', '2,900', '74,500', '6,660', '360', '3,000', '64,480'][c - 4], xs[c] + 1, 178.7, cols[c] - 2.4, 9.5, { bold: true, align: R })),
      t('Paid by:   cash  /  cheque  /  bank transfer      Date: ____ / ____ / 2027', 8, 190, 170, 10.5),
      ...signature(185, 197, 46, 'Prepared by', undefined, 9.5),
      ...signature(242, 197, 46, 'Proprietor', undefined, 9.5),
    ];
  }),

  def('weekly-time-sheet', 'Weekly time sheet', ['everyday', 'shop', 'government'], 'a4', 'Shade the hours you worked each day and write the job: for site staff and freelancers', ['timesheet', 'hours', 'overtime', 'work hours', 'hajri', 'site work'], () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const els: El[] = [
      t('Weekly\nTime Sheet', 10, 8, 110, 32, { bold: true, lineHeight: 0.98 }),
      ...field('Name', 112, 10, 88, 11),
      ...field('Employee code', 112, 19, 88, 11),
      ...field('Week starting', 112, 28, 88, 11),
      hline(10, 38, 190, 1.6),
    ];
    days.forEach((d, i) => {
      const y = 42 + i * 28.6;
      els.push(t(d, 10, y + 0.5, 36, 15, { bold: true }), t('____ / ____', 10, y + 8.5, 34, 10.5), t('Hours', 10, y + 16.5, 14, 10), box(23, y + 14.6, 17, 8.4, 0.5));
      for (let h = 0; h < 14; h += 1) els.push(t(`${((7 + h) % 12) + 1}`, 46 + h * 11, y, 11, 9, { align: LL, color: INK2 }));
      els.push(box(46, y + 4.4, 154, 7, 0.6, { locked: true }));
      for (let h = 1; h < 14; h += 1) els.push(vline(46 + h * 11, y + 4.4, 7, 0.35, { locked: true }));
      els.push(...field('Job', 46, y + 15, 154, 10), hline(46, y + 24.4, 154, 0.3), hline(10, y + 27, 190, 0.3, { dash: true }));
    });
    els.push(
      ...cells(10, 243, 190, 14, [[['Normal hours', 1], ['Overtime hours', 1], ['Travel hours', 1], ['Total for the week', 1.2]]]),
      ...signature(10, 276, 60, 'Employee'),
      ...signature(140, 276, 60, 'Supervisor')
    );
    return els;
  }),

  def('staff-appraisal-form', 'Staff appraisal form', ['government', 'teacher', 'shop'], 'a4', 'Ten points to rate from 1 to 5, a total out of 50, goals and both signatures', ['appraisal', 'performance', 'review', 'increment', 'HR', 'rating'], () => {
    const pts: [string, string][] = [
      ['Quality of work', 'Careful, complete, few mistakes'],
      ['Speed and output', 'Finishes the day’s work on time'],
      ['Knowledge of the job', 'Knows the process and the rules'],
      ['Punctuality', 'On time, regular, informs in advance'],
      ['Teamwork', 'Helps others, shares information'],
      ['Dealing with customers', 'Polite, patient, clear'],
      ['Taking responsibility', 'Owns the result, does not need reminders'],
      ['Learning new things', 'Picks up new work and tools'],
      ['Honesty and discipline', 'Follows rules, looks after property'],
      ['Cost and care', 'Avoids waste, keeps the place tidy'],
    ];
    return [
      fill(10, 10, 3, 24),
      t('Staff Appraisal', 18, 9, 120, 28, { bold: true, font: 'serif' }),
      t('Review for the year April 2026 to March 2027', 18, 23, 120, 11.5, { color: INK2 }),
      box(155, 10, 45, 24, 0.9),
      t('TOTAL', 155, 12, 45, 10, { align: C, letterSpacing: 0.2 }),
      t('/ 50', 176, 21, 22, 18, { bold: true }),
      ...cells(10, 39, 190, 12, [[['Employee', 4], ['Post', 3], ['Department', 3]], [['Joined on', 3], ['Reviewed by', 4], ['Date of review', 3]]]),
      t('Rate each point', 10, 68, 80, 13, { bold: true }),
      t('1 = poor     3 = good     5 = excellent', 110, 68.8, 90, 10, { align: R }),
      hline(10, 75, 190, 1),
      ...pts.flatMap(([a, b], i) => {
        const y = 77 + i * 12;
        return [t(a, 10, y + 0.4, 110, 12, { bold: true }), t(b, 10, y + 5.8, 110, 10, { color: INK2 }), ...rings(139, y + 1.6, 5, 7.6, 13, 10.5), hline(10, y + 11.6, 190, 0.25)];
      }),
      ...[
        ['What went well', 10],
        ['What to do better', 107],
      ].flatMap(([h, x]) => [rbox(x as number, 201, 93, 38, 2.5, 0.6), t(h as string, (x as number) + 4, 204, 80, 11.5, { bold: true }), ...writingLines((x as number) + 4, 217, 85, 3, 8)]),
      t('Goals for next year', 10, 243, 60, 11.5, { bold: true }),
      ...writingLines(10, 255, 190, 2, 7.5),
      ...signature(10, 278, 58, 'Employee'),
      ...signature(76, 278, 58, 'Reviewed by'),
      ...signature(142, 278, 58, 'Approved by'),
    ];
  }),

  def('exit-no-dues-form', 'Exit no-dues form', ['government', 'teacher', 'shop'], 'a4', 'Clearance from stores, IT, accounts, library and more before the final settlement', ['clearance', 'no dues', 'relieving', 'resignation', 'full and final', 'bakaya'], () => {
    const d: [string, string[]][] = [
      ['Own department', ['Work handed over', 'Files returned']],
      ['Stores', ['Tools and uniform', 'Stationery']],
      ['Computer section', ['Laptop and charger', 'Email closed']],
      ['Accounts', ['Advance cleared', 'Travel bills settled']],
      ['Library', ['Books returned', 'No fine due']],
      ['Administration', ['ID card, keys', 'Mobile SIM']],
      ['Canteen and hostel', ['Bill paid', 'Room vacated']],
      ['Human resources', ['Leave account closed', 'Exit talk done']],
    ];
    return [
      ...doubleFrame(210, 297, 8, 0.9, 0.35, 1.6),
      t('NO-DUES CERTIFICATE', 16, 16, 178, 25, { bold: true, align: C, letterSpacing: 0.04 }),
      t('on leaving service', 16, 27, 178, 13, { align: C, italic: true, font: 'serif' }),
      ...cells(16, 36, 178, 12, [[['Name', 5], ['Employee code', 3]], [['Post and department', 5], ['Last working day', 3]]]),
      ...d.flatMap(([name, items], i) => {
        const x = 16 + (i % 2) * 91;
        const y = 67 + Math.floor(i / 2) * 38;
        return [box(x, y, 87, 34, 0.6), fill(x, y, 11, 9), mid(`${i + 1}`, x, y + 4.5, 11, 13, { bold: true, color: WHITE, align: C }), mid(name, x + 14, y + 4.5, 70, 12.5, { bold: true }), hline(x, y + 9, 87, 0.5), ...ticks(items, x + 4, y + 12, 52, 6.2, 10), hline(x + 46, y + 28, 37, 0.35), t('Sign and date', x + 46, y + 28.8, 37, 9, { align: C }), t('Dues Rs ______', x + 4, y + 27.5, 40, 10)];
      }),
      box(16, 221, 178, 33, 0.6),
      t('For accounts only', 21, 224, 80, 12, { bold: true }),
      ...field('Salary and leave payable  Rs', 21, 232, 80, 10.5),
      ...field('Recovery  Rs', 108, 232, 81, 10.5),
      ...field('Net amount  Rs', 21, 242, 80, 10.5),
      ...field('Paid on', 108, 242, 81, 10.5),
      ...signature(20, 276, 54, 'Employee'),
      ...signature(136, 276, 54, 'Head of office'),
    ];
  }),

  def('interview-score-sheet', 'Interview score sheet', ['government', 'teacher', 'shop'], 'a4', 'Draw the candidate’s strengths on a web chart, note the answers and tick the decision', ['interview', 'panel', 'selection', 'candidate', 'marks', 'HR', 'sakshatkar'], () => {
    const names: [string, number, number, Align][] = [
      ['Job knowledge', 126, 52, C],
      ['Experience', 169, 72, LL],
      ['Communication', 169, 100, LL],
      ['Attitude', 126, 122.5, C],
      ['Problem solving', 77, 100, R],
      ['Team fit', 77, 72, R],
    ];
    const q = ['Tell us about your last work and why you left it.', 'A difficult customer or colleague: what did you do?', 'A question from the job itself:', 'Salary expected and when can you join?'];
    return [
      ...bar('INTERVIEW SCORE SHEET', 10, 10, 190, 16, 22, { align: C, letterSpacing: 0.08 }),
      t('CANDIDATE', 10, 34, 50, 10, { bold: true, letterSpacing: 0.15 }),
      ...field('Name', 10, 42, 62, 11),
      ...field('Post', 10, 52, 62, 11),
      ...field('Age', 10, 62, 28, 11),
      ...field('Mobile', 40, 62, 32, 11),
      ...field('Studies', 10, 72, 62, 11),
      ...field('Experience', 10, 82, 62, 11),
      ...field('Date', 10, 92, 62, 11),
      t('Outer line = 5\nCentre = 0', 10, 106, 50, 10.5, { lineHeight: 1.4, color: INK2 }),
      art(radarArt(6), 108, 54, 66, 66, { name: 'Web chart' }),
      t('Mark each point from 0 to 5 and join them', 78, 34, 126, 11, { align: C, bold: true }),
      ...names.map(([n, x, y, a]) => t(n, a === C ? x - 15 : a === R ? x + 2 : x + 3, a === C ? (y < 60 ? 48 : 121) : y, a === C ? 60 : 31, 10, { align: a, bold: true })),
      hline(10, 130, 190, 1),
      ...q.flatMap((x, i) => [mid(`${i + 1}`, 10, 138 + i * 25, 8, 20, { bold: true, font: 'serif' }), t(x, 20, 135.5 + i * 25, 180, 11.5, { bold: true }), hline(20, 149 + i * 25, 180, 0.3), hline(20, 156.5 + i * 25, 180, 0.3)]),
      t('Decision of the panel', 10, 236, 100, 13, { bold: true }),
      ...['SELECT', 'SECOND ROUND', 'WAITING LIST', 'NOT NOW'].flatMap((s, i) => [rbox(10 + i * 48.3, 244, 45, 13, 3, 0.9), box(14 + i * 48.3, 248.3, 4.4, 4.4, 0.5), mid(s, 20 + i * 48.3, 250.5, 35, 9.5, { bold: true })]),
      ...signature(10, 277, 56, 'Panel member 1'),
      ...signature(77, 277, 56, 'Panel member 2'),
      ...signature(144, 277, 56, 'Chairperson'),
    ];
  }),

  def('school-admission-form', 'School admission form', ['teacher'], 'a4', 'Crest, three photo boxes, parent details and a tear-off receipt for the parent', ['admission', 'pravesh', 'dakhila', 'school', 'student', 'nursery', 'registration'], () => [
    art(crestArt, 12, 9, 25, 30, { name: 'School crest' }),
    t('Green Valley Public School', 42, 9, 158, 24, { bold: true, font: 'serif' }),
    t('Station Road, Hazaribagh, Jharkhand 825301  ·  98765 43210', 42, 20, 158, 10.5),
    ...bar('ADMISSION FORM   2027–28', 42, 27, 98, 10, 14, { letterSpacing: 0.03 }),
    mid('Form no.', 146, 32, 20, 10.5),
    ...letters(166, 28, 5, 6.8, 8),
    ...['Student', 'Mother', 'Father'].flatMap((p, i) => [box(118 + i * 28, 43, 26, 32, 0.45, { dash: true }), mid(`${p}’s\nphoto`, 118 + i * 28, 59, 26, 10, { align: C })]),
    ...field('Admission to class', 12, 46, 100, 11.5, { bold: true }),
    t('Stream', 12, 57, 20, 11),
    ...ticks(['English', 'Hindi'], 32, 57.6, 30, 0, 11, { dx: 30 }),
    t('Transport', 12, 67, 24, 11),
    ...ticks(['Bus', 'Own'], 32, 67.6, 30, 0, 11, { dx: 30 }),
    ...cells(12, 80, 186, 12.4, [
      [['Full name of the student (as in the birth certificate)', 1]],
      [['Date of birth', 3], ['Age on 1 April 2027', 3], ['Boy / girl', 2], ['Blood group', 2]],
      [['Nationality', 3], ['Mother tongue', 3], ['Religion', 2], ['Category', 2]],
      [['Last school and class', 6], ['Transfer certificate no.', 4]],
      [['Mother’s name', 6], ['Work', 4]],
      [['Father’s name', 6], ['Work', 4]],
      [['Mother’s mobile', 3], ['Father’s mobile', 3], ['Email', 4]],
      [['Home address with PIN code', 1]],
    ]),
    t('Papers attached', 12, 183, 50, 11.5, { bold: true }),
    ...ticks(['Birth certificate', 'Transfer certificate', 'Last report card', 'Address proof'], 12, 190.5, 44, 0, 10, { dx: 47.5 }),
    t('We have read the school rules and the details given here are correct.', 12, 199, 186, 10.5),
    ...signature(12, 219, 52, 'Mother'),
    ...signature(79, 219, 52, 'Father'),
    ...signature(146, 219, 52, 'Principal'),
    ...cutLine(231),
    t('RECEIPT FOR THE PARENT', 12, 238, 100, 13, { bold: true }),
    t('Green Valley Public School', 110, 238.5, 88, 11.5, { align: R, font: 'serif', bold: true }),
    ...field('Form received for', 12, 248, 118, 11),
    ...field('Class', 134, 248, 64, 11),
    ...field('Come for interaction on', 12, 258, 118, 11),
    ...field('at', 134, 258, 64, 11),
    ...field('Registration fee  Rs', 12, 268, 80, 11),
    ...field('Date', 96, 268, 34, 11),
    ...signature(146, 280, 52, 'Office seal and sign', undefined, 9.5),
  ]),
];

function box2(x: number, y: number, w: number, h: number): El[] {
  return [box(x, y, w, h, 1)];
}

/* ---------------- school, clinic, society ---------------- */

const bodyArt = strokes(
  '60 142',
  'M26 20 V26 C18 27 13 30 12 37 L7 66 L4 80 C3 85 8 87 10 82 L17 58 L19 46 V72 L17 102 L18 131 C14 135 16 138 25 137 L27 106 L30 82 L33 106 L35 137 C44 138 46 135 42 131 L43 102 L41 72 V46 L43 58 L50 82 C52 87 57 85 56 80 L53 66 L48 37 C47 30 42 27 34 26 V20',
  1.3,
  '',
  '<ellipse cx="30" cy="12" rx="8" ry="9.5" fill="#fff" stroke="#000" stroke-width="1.3"/>'
);
const stethArt = strokes('60 60', 'M14 6 H9 V22 C9 32 15 37 22 37 C29 37 35 32 35 22 V6 H30 M22 37 V44 C22 52 28 56 35 56 C43 56 48 51 48 43 V34', 3, '', '<circle cx="48" cy="28" r="6" fill="#fff" stroke="#000" stroke-width="3"/>');
const flatsArt = strokes('70 60', 'M4 56 H66 M10 56 V16 H32 V56 M32 56 V6 H60 V56 M15 23 H20 M23 23 H28 M15 31 H20 M23 31 H28 M15 39 H20 M23 39 H28 M38 14 H44 M49 14 H55 M38 23 H44 M49 23 H55 M38 32 H44 M49 32 H55 M43 56 V43 H50 V56 M18 56 V47 H24 V56', 2.4);
const heartArt = strokes('60 54', 'M30 50 C8 34 3 24 5 15 C8 4 23 2 30 14 C37 2 52 4 55 15 C57 24 52 34 30 50Z M5 27 H18 L23 18 L30 36 L35 27 H55', 2.8);
const busStopArt = strokes('60 60', 'M8 10 H52 V46 H8Z M8 30 H52 M30 10 V30 M14 46 V52 M46 46 V52', 3, '', '<circle cx="17" cy="38" r="3"/><circle cx="43" cy="38" r="3"/>');

/** A smiling, plain or sad face; mood 1, 0 or -1. */
export function faceArt(mood: number) {
  const y = 40 - mood * 4;
  return strokes('60 60', `M30 4 A26 26 0 1 1 29.9 4Z M18 ${y} Q30 ${y + mood * 13} 42 ${y}`, 2.8, '', '<circle cx="21" cy="24" r="3"/><circle cx="39" cy="24" r="3"/>');
}

/** Graph paper, w × h mm: thin lines every dx/dy, a thicker one every `major`. */
export function graphArt(w: number, h: number, nx: number, ny: number, majorX = 5, majorY = 5) {
  let thin = '';
  let thick = '';
  for (let i = 1; i < nx; i += 1) {
    const d = `M${((i * w) / nx).toFixed(2)} 0V${h}`;
    if (i % majorX) thin += d;
    else thick += d;
  }
  for (let i = 1; i < ny; i += 1) {
    const d = `M0 ${((i * h) / ny).toFixed(2)}H${w}`;
    if (i % majorY) thin += d;
    else thick += d;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${thin}" fill="none" stroke="#000" stroke-width="0.35" stroke-dasharray="0.5 0.9"/><path d="${thick || 'M0 0'}" fill="none" stroke="#000" stroke-width="0.4"/><rect x="0.3" y="0.3" width="${w - 0.6}" height="${h - 0.6}" fill="none" stroke="#000" stroke-width="0.6"/></svg>`;
}

const BATCH_2: CanvasTemplate[] = [
  def('student-early-leave-pass', 'Student early-leave pass', ['teacher'], 'a4', 'Three passes with counterfoils: who picks up the child, the reason and the class teacher’s sign', ['half day', 'gate pass', 'pick up', 'school', 'chhutti', 'parent'], () => {
    const one = (y: number, n: string) => [
      // Counterfoil
      t('SCHOOL COPY', 10, y + 9, 46, 11, { bold: true, letterSpacing: 0.08 }),
      t(`No. ${n}`, 10, y + 15, 46, 15, { bold: true }),
      ...field('Date', 10, y + 27, 46, 10.5),
      ...field('Student', 10, y + 37, 46, 10.5),
      ...field('Class', 10, y + 47, 46, 10.5),
      ...field('Time', 10, y + 57, 46, 10.5),
      ...field('Taken by', 10, y + 67, 46, 10.5),
      ...signature(10, y + 86, 46, 'Parent', undefined, 9.5),
      vline(62, y + 4, 91, 0.35, { dash: true }),
      // Pass
      rbox(68, y + 6, 134, 87, 4, 1),
      art(busStopArt, 73, y + 10, 14, 14, { name: 'Bus' }),
      t('EARLY-LEAVE PASS', 91, y + 10, 76, 17, { bold: true }),
      t('Saraswati Vidya Niketan, Ujjain', 91, y + 18, 76, 10.5, { color: INK2 }),
      t(`No. ${n}`, 168, y + 11, 29, 13, { bold: true, align: R }),
      hline(68, y + 27, 134, 0.6),
      t('Please allow', 73, y + 31, 25, 11),
      hline(97, y + 35.6, 100, 0.35),
      ...field('of class', 73, y + 40, 46, 11),
      ...field('to leave at', 122, y + 40, 75, 11),
      t('because of', 73, y + 50, 30, 11),
      ...ticks(['Illness', 'Family work', 'Other'], 98, y + 50.5, 30, 0, 11, { dx: 33 }),
      t('Child is going with (name and relation)', 73, y + 59, 90, 11),
      hline(73, y + 71, 124, 0.35),
      ...signature(73, y + 85, 37, 'Class teacher', undefined, 9.5),
      ...signature(116.5, y + 85, 37, 'Principal', undefined, 9.5),
      ...signature(160, y + 85, 37, 'Gate, time out', undefined, 9.5),
    ];
    return [...one(0, '061'), ...cutLine(99), ...one(99, '062'), ...cutLine(198), ...one(198, '063')];
  }),

  def('parent-teacher-meeting-record', 'Parent–teacher meeting sheet', ['teacher'], 'a4', 'One page per child: subject faces, strengths, what to work on and what each side will do', ['PTM', 'parents meeting', 'school', 'report', 'abhibhavak', 'feedback'], () => {
    const subj = ['English', 'Hindi', 'Maths', 'Science', 'Social studies', 'Behaviour'];
    return [
      t('Parent–Teacher Meeting', 10, 10, 190, 29, { bold: true, align: C, font: 'serif' }),
      divider(105, 23.5, 80),
      ...field('Child', 10, 34, 90, 11.5),
      ...field('Class', 104, 34, 42, 11.5),
      ...field('Date', 150, 34, 50, 11.5),
      t('How is it going?', 10, 47, 80, 14, { bold: true }),
      t('Circle one face', 100, 48, 100, 10.5, { align: R, color: INK2 }),
      ...subj.flatMap((s, i) => {
        const x = 10 + (i % 2) * 97;
        const y = 56 + Math.floor(i / 2) * 18;
        return [rbox(x, y, 93, 15, 3, 0.6), mid(s, x + 4, y + 7.5, 46, 12.5, { bold: true }), ...[1, 0, -1].map((m, k) => art(faceArt(m), x + 51 + k * 13.5, y + 2.3, 10.4, 10.4, { name: 'Face' }))];
      }),
      ...[
        ['Doing well in', 10, 114],
        ['Needs practice in', 107, 114],
      ].flatMap(([h, x, y]) => [fill(x as number, y as number, 93, 9), mid(h as string, (x as number) + 4, (y as number) + 4.5, 85, 12, { bold: true, color: WHITE }), box(x as number, y as number, 93, 46, 0.7), ...writingLines((x as number) + 4, (y as number) + 19, 85, 4, 7.5)]),
      ...cells(10, 166, 190, 13, [[['Attendance till today', 1], ['Homework on time', 1], ['Height', 0.7], ['Weight', 0.7], ['Library books read', 1]]]),
      t('What we will do before the next meeting', 10, 185, 190, 14, { bold: true }),
      ...table(10, 193, [30, 105, 55], 13, 3, { header: ['Who', 'Will do what', 'By when'], headerH: 8, size: 10.5 }),
      ...['Teacher', 'Parents', 'Child'].map((w, i) => mid(w, 13, 207.5 + i * 13, 26, 11.5, { bold: true })),
      ...field('Parents’ question or suggestion', 10, 246, 190, 11),
      hline(10, 259, 190, 0.35),
      ...signature(10, 278, 56, 'Class teacher'),
      ...signature(144, 278, 56, 'Parent'),
      t('Next meeting: ____ / ____', 72, 274, 66, 11, { align: C, bold: true }),
    ];
  }),

  def('library-member-card', 'Library member card', ['teacher', 'student', 'everyday'], 'a5', 'Borrower’s card with due-date columns and the library rules, half a sheet', ['library', 'pustakalaya', 'book issue', 'due date', 'reading room'], () => [
    rbox(8, 20, 132, 182, 4, 1),
    fill(8, 8, 58, 14),
    mid('LIBRARY CARD', 10, 15, 54, 15, { bold: true, color: WHITE, align: C, letterSpacing: 0.06 }),
    mid('Member no. ____________', 72, 14.5, 68, 11, { align: R, bold: true }),
    t('Town Reading Room', 14, 26, 120, 20, { bold: true, font: 'serif' }),
    t('Gandhi Chowk, Wardha  ·  Open 9 am to 8 pm, closed on Monday', 14, 35.5, 122, 9.5, { color: INK2 }),
    ...field('Name', 14, 44, 78, 10.5),
    ...field('Mobile', 95, 44, 39, 10.5),
    ...field('Valid up to', 14, 52, 78, 10.5),
    ...field('Deposit Rs', 95, 52, 39, 10.5),
    ...grid(14, 62, [25, 47, 24, 24], [['G-1142', 'Godan', '18.01.27', ''], ['S-0387', 'A Brief Look at Stars', '25.01.27', '']], { head: ['Book no.', 'Title', 'Return by', 'Returned'], rowH: 8.2, size: 9.5, blank: 10, solid: true, align: [C, LL, C, C] }),
    t('Keep a book for 14 days. Late fee Rs 1 a day.\nA lost book is replaced by the member. Please do not fold the pages.', 14, 173, 120, 9.5, { lineHeight: 1.45 }),
    ...signature(94, 193, 40, 'Librarian', undefined, 9),
  ]),

  def('fee-register', 'Student fee register', ['teacher', 'shop'], 'a4-land', 'Twelve months for each student from April to March: tick, date or receipt number', ['fees', 'tuition', 'coaching', 'shulk', 'school', 'pending fee', 'hostel'], () => {
    const M = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const names = [['1', 'Aarav Gupta', '1,200'], ['2', 'Diya Nair', '1,200'], ['3', 'Farhan Qureshi', '1,200'], ['4', 'Kavya Reddy', '900'], ['5', 'Manpreet Kaur', '1,200']];
    const cols = [10, 52, 20, ...M.map(() => 14), 27];
    const els: El[] = [
      t('Fee Register', 10, 8, 100, 30, { bold: true, font: 'serif' }),
      t('Session 2027–28', 10, 21.5, 80, 12),
      ...cells(120, 9, 167, 15, [[['Class / batch', 1, 'Class 9, evening'], ['Teacher', 1, 'Mrs. S. Banerjee'], ['Fee due by', 0.8, '10th'], ['Late fee', 0.8, 'Rs 50']]], { size: 11.5 }),
      ...grid(10, 30, cols, names, { head: ['No.', 'Student', 'Fee Rs', ...M, 'Balance Rs'], rowH: 9, headH: 9, size: 10, blank: 11, align: [C, LL, R] }),
    ];
    [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0], [0, 1, 2]].forEach((m, r) => m.forEach((k) => els.push(art(TICK, 92 + k * 14 + 4.2, 39 + r * 9 + 1.9, 5.4, 5.4, { name: 'Paid' }))));
    els.push(
      box(10, 183, 277, 10, 0.7),
      mid('Received this month  Rs', 13, 188, 60, 10.5, { bold: true }),
      ...Array.from({ length: 13 }, (_, i) => vline(92 + i * 14, 183, 10, 0.35)),
      t('Tick = paid.   Write the receipt number below the tick if you give receipts.   A = advance,   H = half fee,   F = free.', 10, 196, 277, 10.5)
    );
    return els;
  }),

  def('patient-registration-form', 'Patient registration form', ['everyday', 'government'], 'a4', 'New-patient sheet with a body outline to mark the pain, illness history and medicines', ['clinic', 'doctor', 'hospital', 'OPD', 'mareez', 'physiotherapy', 'case paper'], () => [
    art(heartArt, 10, 9, 19, 17, { name: 'Heart' }),
    t('New Patient Form', 34, 8, 110, 27, { bold: true }),
    t('Arogya Family Clinic, Kothrud, Pune', 34, 20, 110, 11.5, { color: INK2 }),
    ...cells(150, 9, 50, 9.5, [[['Patient no.', 1]], [['Date', 1]]]),
    ...field('Name', 10, 33, 120, 11),
    ...field('Age', 134, 33, 24, 11),
    t('M / F / O', 162, 33, 38, 11, { align: R }),
    ...field('Mobile', 10, 42, 70, 11),
    ...field('Blood group', 84, 42, 46, 11),
    ...field('Weight', 134, 42, 30, 11),
    ...field('BP', 168, 42, 32, 11),
    ...field('Address', 10, 51, 190, 11),
    ...field('Person to call in an emergency', 10, 60, 190, 11),
    rbox(10, 71, 84, 124, 4, 0.9),
    t('Where does it hurt?', 10, 74, 84, 13, { bold: true, align: C }),
    t('Shade or circle the place', 10, 80.5, 84, 10, { align: C, color: INK2 }),
    art(bodyArt, 13, 90, 38, 90, { name: 'Body, front' }),
    art(bodyArt, 53, 90, 38, 90, { name: 'Body, back' }),
    t('FRONT', 13, 182, 38, 10, { align: C, bold: true }),
    t('BACK', 53, 182, 38, 10, { align: C, bold: true }),
    t('Pain now:  0  1  2  3  4  5  6  7  8  9  10', 10, 188.3, 84, 10, { align: C }),
    t('Have you ever had', 101, 73, 99, 13, { bold: true }),
    hline(101, 80, 99, 0.8),
    ...ticks(['Diabetes (sugar)', 'High blood pressure', 'Heart trouble', 'Asthma', 'Thyroid', 'TB'], 101, 84, 50, 7.6, 10.5),
    ...ticks(['Kidney trouble', 'Jaundice', 'Fits', 'Stomach ulcer', 'Surgery before', 'Allergy to medicine'], 153, 84, 48, 7.6, 10.5),
    ...field('Allergic to', 101, 131, 99, 10.5),
    t('Medicines you take now', 101, 143, 99, 13, { bold: true }),
    ...table(101, 151, [58, 41], 8.2, 4, { header: ['Medicine', 'How many a day'], headerH: 8, size: 10 }),
    t('You:', 10, 201, 14, 11, { bold: true }),
    ...ticks(['Smoke', 'Chew tobacco', 'Drink alcohol', 'Are pregnant'], 24, 201.6, 40, 0, 10.5, { dx: 45 }),
    t('Main problem and since when', 10, 212, 120, 12, { bold: true }),
    ...writingLines(10, 225, 190, 3, 8),
    t('I have told the doctor everything I know about my health. I agree to be examined.', 10, 248, 190, 11),
    ...signature(10, 276, 64, 'Patient or guardian'),
    ...signature(136, 276, 64, 'Doctor'),
  ]),

  def('clinic-appointment-sheet', 'Clinic appointment sheet', ['everyday', 'shop'], 'a4', 'Morning and evening slots every ten minutes, one page for a day', ['appointment', 'doctor', 'clinic', 'salon', 'OPD list', 'token', 'booking'], () => {
    const half = (title: string, x: number, h0: number) => {
      const els: El[] = [...bar(title, x, 38, 93, 9, 12.5, { align: C, letterSpacing: 0.1 }), box(x, 47, 93, 216, 0.7)];
      for (let h = 0; h < 4; h += 1) {
        const y = 47 + h * 54;
        if (h) els.push(hline(x, y, 93, 0.9));
        els.push(t(`${h0 + h}`, x + 1, y + 2, 15, 27, { bold: true, align: C, font: 'condensed' }));
        for (let k = 0; k < 6; k += 1) {
          els.push(mid(`:${k}0`, x + 17, y + k * 9 + 4.5, 9, 10.5, { align: C, color: INK2 }), box(x + 86, y + k * 9 + 2.6, 3.8, 3.8, 0.4));
          if (k) els.push(hline(x + 17, y + k * 9, 76, 0.35));
        }
      }
      els.push(vline(x + 17, 47, 216, 0.35), vline(x + 27, 47, 216, 0.35), vline(x + 83, 47, 216, 0.35));
      return els;
    };
    return [
      art(stethArt, 10, 9, 20, 20, { name: 'Stethoscope' }),
      t('Appointments', 35, 8, 100, 31, { bold: true }),
      t('Dr. Meera Joshi, Skin and hair clinic', 35, 22, 100, 11.5, { color: INK2 }),
      ...field('Day', 142, 12, 58, 12),
      ...field('Date', 142, 23, 58, 12),
      ...half('MORNING', 10, 9),
      ...half('EVENING', 107, 5),
      t('Write name and mobile. Tick the box when the patient has come.', 10, 267, 190, 10.5),
      ...field('Total seen', 10, 277, 56, 11),
      ...field('New', 72, 277, 38, 11),
      ...field('Follow-up', 116, 277, 38, 11),
      ...field('Missed', 160, 277, 40, 11),
    ];
  }),

  def('bp-sugar-chart', 'BP and sugar chart', ['everyday'], 'a4', 'A month of blood pressure on a graph, with sugar readings below to show the doctor', ['blood pressure', 'sugar', 'diabetes', 'health record', 'rakt chaap', 'madhumeh', 'home'], () => {
    const gx = 24;
    const gw = 176;
    const els: El[] = [
      art(heartArt, 10, 9, 22, 20, { name: 'Heart' }),
      t('My BP and Sugar Chart', 37, 8, 163, 27, { bold: true }),
      ...field('Name', 37, 21.5, 92, 11.5),
      ...field('Month', 133, 21.5, 67, 11.5),
      t('BLOOD PRESSURE', 10, 36, 80, 12, { bold: true, letterSpacing: 0.06 }),
      t('Dot for the upper number, cross for the lower one. Join them.', 76, 36.4, 124, 10, { align: R, color: INK2 }),
      art(graphArt(gw, 112, 31, 14, 5, 2), gx, 44, gw, 112, { name: 'Graph', locked: true }),
      upright('mm Hg', 12, 100, 40, 10),
    ];
    for (let v = 0; v <= 7; v += 1) els.push(mid(`${200 - v * 20}`, 14, 44 + v * 16 + (v === 0 ? 1.6 : v === 7 ? -1.6 : 0), 9, 9.5, { align: R }));
    for (let d = 1; d <= 31; d += 1) els.push(mid(`${d}`, gx + ((d - 1) * gw) / 31 - 1, 159, gw / 31 + 2, 9, { align: C, bold: d % 5 === 0 }));
    els.push(
      t('SUGAR (mg/dL)', 10, 167, 60, 12, { bold: true, letterSpacing: 0.06 }),
      ...[0, 1].flatMap((h) => {
        const y = 175 + h * 34;
        return [
          ...table(10, y, [26, ...Array.from({ length: 16 }, () => 164 / 16)], 8, 3, { header: ['Day', ...Array.from({ length: 16 }, (_, i) => (h * 16 + i < 31 ? `${h * 16 + i + 1}` : ''))], headerH: 7, size: 9.5 }),
          ...['Fasting', 'After food', 'Weight'].map((l, r) => mid(l, 12, y + 7 + r * 8 + 4, 24, 10, { bold: true })),
        ];
      }),
      rbox(10, 245, 190, 25, 3, 0.7),
      t('Tell the doctor if', 15, 248, 50, 11.5, { bold: true }),
      t('the reading is much higher or lower than usual for two days, or you feel giddy, have chest pain, or your sight is blurred.', 15, 254, 180, 11, { lineHeight: 1.35 }),
      ...field('Doctor', 10, 276, 90, 11),
      ...field('Next visit', 106, 276, 94, 11)
    );
    return els;
  }),

  def('vaccination-card', 'Child vaccination card', ['everyday', 'government'], 'a4', 'A record of every vaccine, filled in by the doctor or health centre', ['tika', 'tikakaran', 'immunisation', 'baby', 'vaccine', 'mamta card', 'child'], () => {
    // Blank on purpose: the health centre writes what is due and when.
    const rows = ['', '', '', '', '', '', '', '', ''];
    const els: El[] = [
      rbox(10, 10, 190, 42, 6, 1.2),
      art(faceArt(1), 16, 15, 20, 20, { name: 'Smiling baby' }),
      t('Vaccination Card', 42, 14, 150, 28, { bold: true, font: 'casual' }),
      ...field('Baby’s name', 42, 29, 90, 11.5),
      ...field('Born on', 136, 29, 58, 11.5),
      ...field('Mother', 16, 41, 84, 11.5),
      ...field('Mobile', 104, 41, 90, 11.5),
      t('Age', 30, 57, 40, 10.5, { bold: true }),
      t('Vaccines', 70, 57, 60, 10.5, { bold: true }),
      t('Due on', 142, 57, 28, 10.5, { bold: true }),
      t('Given on', 172, 57, 28, 10.5, { bold: true }),
      vline(18, 69, 172, 1),
    ];
    rows.forEach((_, i) => {
      const y = 63 + i * 21.4;
      const h = 18.4;
      els.push(
        icon('ellipse', 13, y + h / 2 - 5, 10, 10, { fill: WHITE, stroke: BLACK, strokeW: 1 }),
        mid(`${i + 1}`, 13, y + h / 2, 10, 12, { align: C, bold: true }),
        rbox(28, y, 172, h, 3, 0.6),
        vline(68, y, h, 0.4),
        vline(140, y, h, 0.4),
        vline(170, y, h, 0.4)
      );
    });
    els.push(t('Ask your doctor or health centre which vaccines are due and when. Bring this card to every visit.', 10, 259, 190, 10, { lineHeight: 1.35 }), ...field('Health centre', 10, 275, 104, 11), ...field('ASHA / ANM mobile', 118, 275, 82, 11));
    return els;
  }),

  def('tenant-details-form', 'Tenant details form', ['everyday', 'police'], 'a4', 'Tenant, family, work and home-town details the owner keeps and can give to the local thana', ['kirayedar', 'rent', 'verification', 'landlord', 'makan malik', 'PG', 'police'], () => [
    ...ornateFrame(210, 297, 8, 18),
    t('TENANT DETAILS', 32, 17, 146, 25, { bold: true, align: C, font: 'serif', letterSpacing: 0.08 }),
    t('किरायेदार की जानकारी', 32, 28, 146, 14, { align: C }),
    hline(75, 37, 60, 0.8),
    box(157, 42, 35, 42, 0.5, { dash: true }),
    t('Tenant’s\nphoto', 157, 58, 35, 10.5, { align: C }),
    t('1.  The house', 18, 42, 100, 12.5, { bold: true }),
    ...field('Owner’s name', 18, 50, 133, 11),
    ...field('Address of rented house', 18, 59, 133, 11),
    hline(18, 72.5, 133, 0.35),
    ...field('Rent Rs', 18, 77, 60, 11),
    ...field('From date', 82, 77, 69, 11),
    t('2.  The tenant', 18, 90, 100, 12.5, { bold: true }),
    ...field('Full name', 18, 98, 110, 11),
    ...field('Age', 132, 98, 60, 11),
    ...field('Father’s / husband’s name', 18, 107, 174, 11),
    ...field('Mobile', 18, 116, 82, 11),
    ...field('ID shown (name of card)', 104, 116, 88, 11),
    ...field('Permanent address', 18, 125, 174, 11),
    ...field('Police station there', 18, 134, 82, 11),
    ...field('District and state', 104, 134, 88, 11),
    ...field('Works at (name, address, phone)', 18, 143, 174, 11),
    t('3.  People living in the house', 18, 156, 120, 12.5, { bold: true }),
    ...table(18, 164, [10, 62, 16, 36, 50], 8, 5, { header: ['No.', 'Name', 'Age', 'Relation', 'Work / school'], headerH: 8, size: 10.5, numbered: true }),
    t('4.  Two people who know the tenant', 18, 217, 120, 12.5, { bold: true }),
    ...[0, 1].flatMap((i) => [...field('Name', 18, 225 + i * 9, 92, 11), ...field('Mobile', 114, 225 + i * 9, 78, 11)]),
    t('These details are true. Copies of ID and rent agreement are attached.', 18, 246, 174, 10.5),
    ...signature(30, 271, 54, 'Tenant'),
    ...signature(126, 271, 54, 'Owner'),
  ]),

  def('society-flat-record', 'Society flat record', ['everyday'], 'a4', 'One flat on one page: owner, family, vehicles, pets, helpers and emergency contacts', ['RWA', 'housing society', 'member', 'flat owner', 'apartment', 'colony'], () => [
    fill(10, 9, 190, 24),
    mid('FLAT RECORD', 15, 17, 110, 27, { bold: true, color: WHITE, letterSpacing: 0.04 }),
    mid('Shanti Kunj Co-operative Housing Society, Thane', 15, 27, 130, 11, { color: WHITE }),
    fill(153, 9, 47, 41, WHITE),
    box(154, 9, 46, 41, 1.2),
    t('WING – FLAT', 154, 12, 46, 10, { align: C, letterSpacing: 0.1 }),
    hline(162, 43, 30, 0.6),
    art(flatsArt, 12, 36, 18, 15.5, { name: 'Flats' }),
    ...ticks(['Owner stays', 'Given on rent', 'Locked'], 35, 41, 36, 0, 11, { dx: 38, bold: true }),
    ...cells(10, 55, 190, 13, [[['Owner’s name', 6], ['Mobile', 4]], [['Second owner', 6], ['Mobile', 4]], [['Email for notices', 6], ['Share certificate no.', 4]]]),
    t('Family members', 10, 100, 80, 13, { bold: true }),
    ...table(10, 108, [70, 20, 45, 55], 8.4, 5, { header: ['Name', 'Age', 'Relation', 'Mobile'], headerH: 8, size: 10.5, solid: true }),
    t('Vehicles', 10, 164, 80, 13, { bold: true }),
    ...table(10, 172, [26, 48, 20], 8.4, 4, { header: ['Type', 'Number', 'Slot'], headerH: 8, size: 10.5, solid: true }),
    t('House help and drivers', 106, 164, 94, 13, { bold: true }),
    ...table(106, 172, [44, 50], 8.4, 4, { header: ['Name and work', 'Mobile'], headerH: 8, size: 10.5, solid: true }),
    ...cells(10, 220, 190, 13, [[['Pets (kind, vaccinated till)', 1], ['Parking sticker no.', 0.7], ['Key left with', 1]], [['In an emergency call (not living here)', 1.2], ['Relation', 0.5], ['Mobile', 1]]]),
    ...signature(10, 272, 60, 'Flat owner'),
    ...signature(140, 272, 60, 'Secretary'),
    t('Please tell the office when any detail changes.', 10, 283, 190, 10, { align: C }),
  ]),

  def('society-maintenance-register', 'Maintenance collection sheet', ['everyday', 'shop'], 'a4', 'Month’s collection wing by wing: flat, amount, paid by, date, and who is still pending', ['society', 'RWA', 'maintenance', 'chanda', 'collection', 'apartment', 'bakaya'], () => {
    const wing = (w: string, x: number) => {
      const rows = Array.from({ length: 20 }, (_, i) => [`${w}-${Math.floor(i / 4) + 1}0${(i % 4) + 1}`, i < 3 ? '2,500' : '', i < 3 ? ['UPI', 'Cash', 'Cheque'][i] : '', i < 3 ? `0${i + 3}.01` : '']);
      return [rbox(x, 46, 16, 16, 3, 1.4), mid(w, x, 54, 16, 28, { bold: true, align: C }), t(`Wing ${w}`, x + 20, 47, 60, 16, { bold: true }), t('20 flats, 5 floors', x + 20, 54.5, 60, 10.5, { color: INK2 }), ...grid(x, 65, [20, 25, 24, 23], rows, { head: ['Flat', 'Amount Rs', 'Paid by', 'Date'], rowH: 8.5, headH: 8.5, size: 10.5, bold: [0], align: [C, R, C, C] })];
    };
    return [
      t('Maintenance\nCollection', 10, 9, 110, 30, { bold: true, font: 'serif', lineHeight: 1.02 }),
      ...cells(112, 10, 88, 13, [[['Month', 1, 'January 2027'], ['Per flat', 1, 'Rs 2,500']], [['Last date', 1, '10.01.2027'], ['Late fee', 1, 'Rs 100']]], { size: 12 }),
      hline(10, 41, 190, 1.2),
      ...wing('A', 10),
      ...wing('B', 108),
      ...cells(10, 250, 190, 14, [[['Collected (cash)', 1], ['Collected (UPI, cheque)', 1.2], ['Pending flats', 0.8], ['Total received Rs', 1]]]),
      ...signature(10, 278, 56, 'Treasurer'),
      ...signature(144, 278, 56, 'Chairperson'),
    ];
  }),

  def('complaint-request-slip', 'Complaint and repair slip', ['everyday', 'government', 'shop'], 'a5', 'For a society, hostel or office: tick the problem, track who fixed it and when', ['complaint', 'shikayat', 'repair', 'plumber', 'electrician', 'hostel', 'maintenance'], () => [
    fill(8, 8, 132, 20),
    mid('COMPLAINT SLIP', 13, 18, 80, 21, { bold: true, color: WHITE }),
    fill(104, 11, 33, 14, WHITE),
    mid('No.', 106, 18, 12, 11),
    ...field('Name', 8, 34, 80, 11),
    ...field('Date', 92, 34, 48, 11),
    ...field('Flat / room', 8, 43, 80, 11),
    ...field('Mobile', 92, 43, 48, 11),
    t('What is the problem?', 8, 55, 90, 13, { bold: true }),
    ...ticks(['Water / tap', 'Drain', 'Electric'], 10, 64, 42, 8.4, 11, { s: 4.4 }),
    ...ticks(['Lift', 'Door / lock', 'Cleaning'], 54, 64, 42, 8.4, 11, { s: 4.4 }),
    ...ticks(['Security', 'Parking', 'Other'], 98, 64, 42, 8.4, 11, { s: 4.4 }),
    ...writingLines(8, 99, 132, 3, 8.5),
    t('Best time to come:', 8, 122, 44, 11),
    ...ticks(['Morning', 'Afternoon', 'Evening'], 48, 122.6, 30, 0, 11, { dx: 32 }),
    box(8, 132, 132, 50, 0.8),
    fill(8, 132, 46, 8),
    mid('OFFICE USE', 10, 136, 42, 11, { bold: true, color: WHITE }),
    ...field('Given to', 12, 145, 70, 11),
    ...field('on', 86, 145, 50, 11),
    ...field('Material used', 12, 155, 70, 11),
    ...field('Cost Rs', 86, 155, 50, 11),
    ...field('Work finished on', 12, 165, 70, 11),
    ...field('at', 86, 165, 50, 11),
    ...ticks(['Solved', 'Needs another visit'], 12, 174.5, 60, 0, 11, { dx: 44, bold: true }),
    ...signature(8, 195, 52, 'Resident'),
    ...signature(88, 195, 52, 'Office'),
  ]),
];

/* ---------------- police, shop, stock, inspection ---------------- */

/** A small car seen from the side, top, front and back, with room to mark damage. */
const carArt = strokes(
  '190 112',
  // left side
  'M6 40 V30 C7 26 11 25 20 24 L32 12 C35 9 38 8 42 8 H62 C66 8 69 9 72 12 L82 23 C89 24 92 27 92 32 V40 H84 M68 40 H30 M14 40 H6 M35 23 L43 13 H53 V23Z M57 13 H63 C66 13 67 14 69 16 L75 23 H57Z M55 23 V40 M44 28 H48 M62 28 H66 ' +
    // right side
    'M184 40 V30 C183 26 179 25 170 24 L158 12 C155 9 152 8 148 8 H128 C124 8 121 9 118 12 L108 23 C101 24 98 27 98 32 V40 H106 M122 40 H160 M176 40 H184 M155 23 L147 13 H137 V23Z M133 13 H127 C124 13 123 14 121 16 L115 23 H133Z M135 23 V40 M146 28 H142 M128 28 H124 ' +
    // top
    'M14 62 H62 C72 62 76 66 76 82 C76 98 72 102 62 102 H14 C8 102 6 96 6 82 C6 68 8 62 14 62Z M52 66 C58 70 58 94 52 98 L43 94 V70Z M22 68 C18 74 18 90 22 96 L28 93 V71Z M28 71 H43 M28 93 H43 ' +
    // front and back
    'M88 76 L93 63 H121 L126 76 V98 H88Z M94 75 L97 66 H117 L120 75Z M96 90 H118 M92 98 V104 H98 V98 M116 98 V104 H122 V98 M91 80 H99 V86 H91Z M115 80 H123 V86 H115Z ' +
    'M144 76 L149 63 H177 L182 76 V98 H144Z M150 75 L153 66 H173 L176 75Z M154 84 H172 V91 H154Z M148 98 V104 H154 V98 M172 98 V104 H178 V98 M146 80 H151 V88 H146Z M175 80 H180 V88 H175Z',
  0.9,
  '',
  '<g fill="#fff" stroke="#000" stroke-width="0.9"><circle cx="22" cy="40" r="7.5"/><circle cx="76" cy="40" r="7.5"/><circle cx="114" cy="40" r="7.5"/><circle cx="168" cy="40" r="7.5"/><circle cx="22" cy="40" r="3.5"/><circle cx="76" cy="40" r="3.5"/><circle cx="114" cy="40" r="3.5"/><circle cx="168" cy="40" r="3.5"/></g>'
);
const phonesArt = strokes('96 92', 'M8 3 H38 C41 3 43 5 43 8 V84 C43 87 41 89 38 89 H8 C5 89 3 87 3 84 V8 C3 5 5 3 8 3Z M7 9 H39 V83 H7Z M19 6 H27 M58 3 H88 C91 3 93 5 93 8 V84 C93 87 91 89 88 89 H58 C55 89 53 87 53 84 V8 C53 5 55 3 58 3Z M58 8 H72 V28 H58Z', 1.1, '', '<g fill="none" stroke="#000" stroke-width="1.1"><circle cx="65" cy="13.5" r="3.4"/><circle cx="65" cy="22.5" r="3.4"/></g><circle cx="76" cy="12" r="1.5"/>');
const extinguisherArt = strokes(
  '70 130',
  'M22 44 C22 34 28 30 35 30 C42 30 48 34 48 44 V120 C48 124 46 126 42 126 H28 C24 126 22 124 22 120Z M22 56 H48 M22 92 H48 M31 30 V20 H39 V30 M26 20 H44 M39 14 L58 6 M39 20 L58 16 M31 24 C14 24 10 34 10 48 V84 M6 84 H14 L16 98 H4Z M22 116 H48',
  2,
  '',
  '<circle cx="31" cy="15" r="6" fill="#fff" stroke="#000" stroke-width="2"/><path d="M31 15 L34 12" stroke="#000" stroke-width="1.6"/>'
);
const coinArt = strokes('60 60', 'M30 5 A25 25 0 1 1 29.9 5Z M20 18 H40 M20 26 H40 M21 18 H27 C38 18 38 34 27 34 H21 L36 48', 3.2);
const leafBowlArt = strokes('60 60', 'M6 28 H54 C54 42 46 52 30 52 C14 52 6 42 6 28Z M20 20 C17 16 23 13 20 8 M30 20 C27 16 33 13 30 8 M40 20 C37 16 43 13 40 8', 3);
const dropArt = strokes('60 60', 'M30 5 C42 20 49 29 49 38 A19 18 0 0 1 11 38 C11 29 18 20 30 5Z M20 38 C20 44 24 48 29 49', 3);

const BATCH_3: CanvasTemplate[] = [
  def('beat-patrol-sheet', 'Beat patrol sheet', ['police', 'government'], 'a4', 'Night round of eight check points drawn as a route, with time in each of four rounds', ['police', 'gasht', 'night duty', 'thana', 'security guard', 'chowkidar', 'beat'], () => {
    const pts = ['Main gate', 'Bus stand', 'Bank and ATM', 'Jewellers’ lane', 'Girls’ school', 'Temple road', 'Railway crossing', 'Petrol pump'];
    const els: El[] = [
      art(shieldArt(), 10, 8, 22, 24, { name: 'Shield' }),
      t('BEAT PATROL SHEET', 37, 8, 163, 26, { bold: true, font: 'condensed', letterSpacing: 0.04 }),
      t('Police Station ____________________    Beat no. ________', 37, 20, 163, 11),
      t('Night of ____ / ____ / 2027,  10 pm to 5 am', 37, 26.5, 163, 11),
      ...cells(10, 36, 190, 12, [[['Officer on beat', 4], ['Belt no.', 2], ['With', 4], ['Vehicle', 2.4]]]),
      t('Check point', 30, 54, 70, 11, { bold: true }),
      ...['Round 1', 'Round 2', 'Round 3', 'Round 4'].map((r, i) => t(r, 104 + i * 24, 54, 24, 11, { bold: true, align: C })),
      vline(19, 64, 152, 2.2),
    ];
    pts.forEach((p, i) => {
      const y = 60 + i * 21;
      els.push(
        icon('ellipse', 12, y + 2, 14, 14),
        mid(`${i + 1}`, 12, y + 9, 14, 17, { bold: true, color: WHITE, align: C }),
        mid(p, 30, y + 6, 72, 13, { bold: true }),
        ...field('Seen', 30, y + 11, 70, 10),
        ...[0, 1, 2, 3].map((k) => box(105 + k * 24, y + 2, 22, 14, 0.6)),
        ...(i < 7 ? [hline(30, y + 19.6, 170, 0.35, { dash: true })] : [])
      );
    });
    els.push(
      t('Anything unusual: people stopped, vehicles, open shutters, street lights off', 10, 231, 190, 11, { bold: true }),
      ...writingLines(10, 244, 190, 3, 8),
      ...signature(10, 276, 58, 'Officer on beat'),
      ...signature(142, 276, 58, 'Officer in charge'),
      t('Emergency 112', 74, 272, 62, 15, { bold: true, align: C })
    );
    return els;
  }),

  def('vehicle-checking-sheet', 'Vehicle checking sheet', ['police', 'government'], 'a4-land', 'Check-post record: number, driver and ticks for licence, RC, insurance, PUC, helmet and belt', ['naka', 'naakabandi', 'traffic', 'challan', 'police', 'check post', 'toll'], () => {
    const chk = ['DL', 'RC', 'Insur-\nance', 'PUC', 'Helmet\nor belt'];
    const cols = [10, 20, 40, 26, 54, ...chk.map(() => 15), 52];
    const els: El[] = [
      fill(10, 9, 277, 19),
      mid('VEHICLE CHECKING', 16, 18.5, 120, 27, { bold: true, color: WHITE, font: 'condensed', letterSpacing: 0.05 }),
      ...[0, 1, 2, 3, 4, 5].map((i) => art('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 19"><path d="M0 19 H5 L12 0 H7Z" fill="#fff"/></svg>', 220 + i * 10, 9, 12, 19, { name: 'Stripe' })),
      ...field('Check post', 10, 33, 84, 11),
      ...field('Date', 98, 33, 44, 11),
      ...field('From', 146, 33, 30, 11),
      ...field('To', 180, 33, 28, 11),
      ...field('Officer in charge', 212, 33, 75, 11),
      ...table(10, 43, cols, 9.3, 14, { header: ['No.', 'Time', 'Vehicle number', 'Type', 'Driver’s name and mobile', ...chk, 'Action taken'], headerH: 12, size: 10, numbered: true }),
    ];
    for (let r = 0; r < 14; r += 1) for (let k = 0; k < 5; k += 1) els.push(box(160 + k * 15 + 5.4, 55 + r * 9.3 + 2.5, 4.2, 4.2, 0.4));
    els.push(t('Tick = shown and valid.   Cross = not shown.   Blank = does not apply.', 10, 189, 150, 10), ...field('Total checked', 166, 188, 54, 10.5), ...field('Action on', 226, 188, 61, 10.5));
    return els;
  }),

  def('case-property-register', 'Case property register', ['police', 'government'], 'a4-land', 'Malkhana entries: what was seized, where it is kept, movement to lab or court, disposal', ['malkhana', 'seized', 'muddamal', 'evidence', 'police', 'FIR', 'jabti'], () => [
    ...doubleFrame(297, 210, 8, 1.1, 0.35, 1.5),
    t('CASE PROPERTY REGISTER', 15, 12.6, 180, 22, { bold: true, font: 'serif', letterSpacing: 0.04 }),
    t('मालखाना रजिस्टर', 15, 23, 100, 13),
    t('Police Station ____________________', 190, 15, 92, 11, { align: R }),
    t('Year 2027        Page no. ______', 190, 23, 92, 11, { align: R }),
    ...grid(15, 32, [15, 30, 62, 42, 20, 36, 32, 30], [['1', '', '', '', '', '', '', '']], {
      head: ['Serial\nno.', 'FIR no., date\nand section', 'Article, with marks, number\nand weight', 'Seized from\nand by whom', 'Shelf /\nbox no.', 'Sent to lab or court\n(date, receipt)', 'Returned or given\nback (order, date)', 'Sign of officer\nin charge'],
      headH: 15,
      rowH: 26.5,
      size: 10,
      headSize: 9.5,
      blank: 4,
      align: [C],
    }),
    t('Seal and label every packet. Write the entry on the day of seizure. Enter each movement with its receipt.', 15, 185.5, 200, 10),
    t('Checked on ____ / ____   by ________________________', 15, 192.5, 150, 10.5),
  ]),

  def('daily-cash-closing', 'Daily cash closing sheet', ['shop', 'everyday'], 'a4', 'Count the notes and coins, add UPI and card, take away expenses and match the cash', ['galla', 'cash book', 'hisab', 'dukaan', 'rokad', 'note count', 'UPI', 'counter'], () => {
    const notes = ['500', '200', '100', '50', '20', '10'];
    const coins = ['20', '10', '5', '2', '1'];
    const noteRow = (v: string, y: number, isCoin = false) => [
      isCoin ? icon('ellipse', 17, y + 0.9, 9, 9, { fill: '', stroke: BLACK, strokeW: 0.7 }) : rbox(12, y + 1, 19, 8.6, 1.2, 0.7),
      mid(v, 12, y + 5.3, isCoin ? 19 : 19, isCoin ? 11 : 13, { bold: true, align: C }),
      mid('x', 32, y + 5.3, 7, 12, { align: C }),
      box(40, y + 0.6, 22, 9.4, 0.5),
      mid('=', 62.5, y + 5.3, 7, 12, { align: C }),
      box(70, y + 0.6, 32, 9.4, 0.5),
    ];
    return [
      art(coinArt, 10, 9, 20, 20, { name: 'Rupee coin' }),
      t('Daily Cash Closing', 35, 8, 165, 29, { bold: true }),
      ...field('Shop', 35, 22, 86, 11.5),
      ...field('Date', 125, 22, 38, 11.5),
      ...field('Day', 167, 22, 33, 11.5),
      rbox(10, 36, 95, 156, 3, 0.9),
      t('1.  Count the cash', 14, 39.5, 88, 14, { bold: true }),
      t('Note', 12, 47.5, 19, 10, { align: C }),
      t('How many', 40, 47.5, 22, 10, { align: C }),
      t('Rs', 70, 47.5, 32, 10, { align: C }),
      ...notes.flatMap((n, i) => noteRow(n, 52 + i * 11)),
      t('Coin', 12, 119, 19, 10, { align: C }),
      ...coins.flatMap((n, i) => noteRow(n, 123 + i * 11, true)),
      mid('CASH IN HAND', 14, 185, 54, 13, { bold: true }),
      box(70, 179.5, 32, 10.4, 1.1),
      rbox(111, 36, 89, 74, 3, 0.9),
      t('2.  Sale of the day', 115, 39.5, 80, 14, { bold: true }),
      ...['Cash sale', 'UPI sale', 'Card sale', 'Sale on credit (udhaar)'].flatMap((s, i) => [mid(s, 115, 55.5 + i * 11, 48, 11), box(166, 51 + i * 11, 30, 9, 0.5)]),
      mid('TOTAL SALE', 115, 103, 48, 13, { bold: true }),
      box(166, 97.6, 30, 10, 1.1),
      rbox(111, 115, 89, 77, 3, 0.9),
      t('3.  Money paid out', 115, 118.5, 80, 14, { bold: true }),
      ...table(115, 127, [52, 29], 8.6, 6, { header: ['For what', 'Rs'], headerH: 7.4, size: 10 }),
      box(10, 198, 190, 53, 1.3),
      t('4.  Does it match?', 15, 201.5, 80, 14, { bold: true }),
      ...[
        ['Cash at opening', '+'],
        ['Cash sale', '–'],
        ['Money paid out', '='],
        ['Cash there should be', ''],
      ].flatMap(([l, op], i) => [box(15 + i * 46, 211, 38, 13, i === 3 ? 1.1 : 0.5), t(l, 13 + i * 46, 225, 42, 10, { align: C }), mid(op, 53 + i * 46, 217.5, 8, 17, { bold: true, align: C })]),
      ...field('Cash in hand is', 15, 236, 66, 11.5, { bold: true }),
      ...ticks(['Same'], 88, 236.6, 20, 0, 11),
      ...ticks(['Extra Rs _______'], 110, 236.6, 44, 0, 11),
      ...ticks(['Short Rs _______'], 153, 236.6, 44, 0, 11),
      ...signature(10, 276, 58, 'Counted by'),
      ...signature(142, 276, 58, 'Owner'),
    ];
  }),

  def('stock-bin-card', 'Stock bin card', ['shop', 'government'], 'a5', 'One card for one item on the shelf: in, out, balance and the level to order again', ['godown', 'bin card', 'inventory', 'stock', 'maal', 'store', 'warehouse'], () => [
    rbox(8, 8, 132, 194, 5, 1.2),
    icon('ellipse', 69, 12, 10, 10, { fill: '', stroke: BLACK, strokeW: 0.9 }),
    t('BIN CARD', 14, 14, 52, 20, { bold: true }),
    t('Hang here', 82, 14.5, 50, 10, { align: R, color: INK2 }),
    hline(8, 27, 132, 0.8),
    t('Item', 14, 30, 30, 10),
    t('LED bulb 9 W, B22', 14, 34, 120, 20, { bold: true }),
    ...cells(14, 45, 120, 13, [[['Code', 1, 'EL-0209'], ['Rack', 0.8, 'C-4'], ['Unit', 0.7, 'Nos'], ['Supplier', 1.5, 'Om Electricals']]]),
    fill(14, 62, 120, 14),
    mid('Order again when only', 18, 69, 52, 12, { color: WHITE, bold: true }),
    mid('40', 70, 69, 20, 26, { color: WHITE, bold: true, align: C }),
    mid('are left. Order 200.', 92, 69, 42, 12, { color: WHITE, bold: true }),
    ...grid(14, 81, [22, 40, 18, 18, 22], [['Jan 04', 'Opening stock', '', '', '120'], ['Jan 06', 'Bill 2218', '', '36', '84'], ['Jan 09', 'Bill 2240', '', '50', '34'], ['Jan 11', 'Received, PO 071', '200', '', '234']], { head: ['Date', 'Details', 'In', 'Out', 'Balance'], rowH: 8.3, size: 10.5, blank: 9, bold: [4], align: [LL, LL, C, C, C] }),
  ]),

  def('purchase-indent-form', 'Purchase request form', ['government', 'shop', 'teacher'], 'a4', 'Indent with three price quotes side by side and the approval path drawn as steps', ['indent', 'requisition', 'kharid', 'store', 'quotation', 'approval', 'purchase'], () => {
    const steps = ['Asked by', 'Store: not\nin stock', 'Head of\nsection', 'Accounts:\nmoney there', 'Approved'];
    return [
      t('Purchase\nRequest', 10, 9, 90, 34, { bold: true, lineHeight: 0.98 }),
      ...cells(110, 10, 90, 12.5, [[['Request no.', 1, 'PR / 027'], ['Date', 1, '08.01.2027']], [['Section', 1, 'Chemistry lab'], ['Needed by', 1, '22.01.2027']]]),
      hline(10, 40, 190, 1.6),
      t('What is needed', 10, 45, 80, 13, { bold: true }),
      ...grid(10, 53, [11, 86, 18, 20, 55], [['1', 'Burette, 50 ml, glass stopcock', '12', 'Nos', 'Broken in last session'], ['2', 'Filter paper, 12.5 cm', '10', 'Packs', 'For class 12 practicals'], ['3', 'Spirit lamp with cap', '8', 'Nos', 'New batch']], { head: ['No.', 'Item with size and make', 'Qty', 'Unit', 'Why'], rowH: 9, size: 10.5, blank: 5, align: [C, LL, C, C, LL] }),
      t('Three prices', 10, 138, 80, 13, { bold: true }),
      ...[0, 1, 2].flatMap((i) => [rbox(10 + i * 64.5, 149, 61, 45, 3, 0.7), fill(10 + i * 64.5 + 4, 145.6, 9, 7), mid(`${i + 1}`, 10 + i * 64.5 + 4, 149.1, 9, 12, { bold: true, color: WHITE, align: C }), ...field('Shop', 14 + i * 64.5, 157, 53, 10.5), ...field('Price Rs', 14 + i * 64.5, 166, 53, 10.5), ...field('GST Rs', 14 + i * 64.5, 175, 53, 10.5), ...field('Delivery', 14 + i * 64.5, 184, 53, 10.5)]),
      ...field('We suggest shop no.', 10, 200, 60, 11.5, { bold: true }),
      ...field('because', 76, 200, 124, 11.5),
      t('Path of approval', 10, 215, 80, 13, { bold: true }),
      ...steps.flatMap((s, i) => {
        const x = 10 + i * 38.6;
        return [icon('ellipse', x + 12, 224, 12, 12, { fill: i === 4 ? BLACK : WHITE, stroke: BLACK, strokeW: 0.9 }), mid(`${i + 1}`, x + 12, 230, 12, 14, { bold: true, align: C, color: i === 4 ? WHITE : BLACK }), ...(i < 4 ? [hline(x + 25, 230, 22, 0.7), icon('triangle', x + 46, 228.3, 3.4, 3.4, { rot: 90 })] : []), mid(s, x - 1, 242.5, 38, 10.5, { bold: true, align: C }), hline(x + 2, 262, 32, 0.4), t('Sign, date', x + 2, 263, 32, 9, { align: C })];
      }),
      ...field('Order no. and date', 10, 276, 110, 11),
      ...field('Amount Rs', 126, 276, 74, 11),
    ];
  }),

  def('mobile-repair-job-card', 'Mobile repair job card', ['shop'], 'a4', 'Phone drawing to mark scratches, fault ticks, estimate and a claim slip for the customer', ['repairing', 'mobile', 'laptop', 'service', 'job sheet', 'repair slip', 'dukaan'], () => [
    art(phonesArt, 12, 46, 62, 59.4, { name: 'Phone, front and back' }),
    t('Galaxy Mobile Care', 10, 9, 120, 25, { bold: true }),
    t('Shop 4, Nehru Market, Jabalpur  ·  98765 43210', 10, 20, 120, 11, { color: INK2 }),
    box(146, 9, 54, 20, 1.2),
    t('JOB CARD NO.', 146, 11.5, 54, 9.5, { align: C, letterSpacing: 0.12 }),
    mid('0562', 146, 22, 54, 23, { bold: true, align: C }),
    hline(10, 34, 190, 1.2),
    t('Mark cracks and scratches', 10, 38, 66, 10.5, { bold: true, align: C }),
    ...field('Customer', 84, 40, 116, 11),
    ...field('Mobile', 84, 49, 56, 11),
    ...field('Date in', 144, 49, 56, 11),
    ...field('Make and model', 84, 58, 116, 11),
    ...field('IMEI / serial no.', 84, 67, 116, 11),
    t('Left with us:', 84, 78, 30, 11, { bold: true }),
    ...ticks(['Charger', 'SIM', 'Memory card'], 112, 78.5, 30, 0, 11, { dx: 28 }),
    ...ticks(['Cover', 'Battery', 'Box'], 112, 86, 30, 0, 11, { dx: 28 }),
    t('Screen lock:', 84, 95.5, 30, 11, { bold: true }),
    ...ticks(['Removed', 'Customer will unlock'], 112, 96, 46, 0, 11, { dx: 28 }),
    t('Fault', 10, 110, 60, 13, { bold: true }),
    ...ticks(['Broken screen', 'Touch not working', 'Not charging'], 10, 119, 44, 7.4, 11),
    ...ticks(['Battery weak', 'No sound / mic', 'Camera'], 60, 119, 44, 7.4, 11),
    ...ticks(['Fell in water', 'Does not start', 'No network'], 108, 119, 44, 7.4, 11),
    ...ticks(['Hangs / software', 'Button', 'Other'], 156, 119, 44, 7.4, 11),
    ...writingLines(10, 147, 190, 2, 8),
    ...table(10, 161, [112, 39, 39], 8.4, 3, { header: ['Work and parts', 'Estimate Rs', 'Final Rs'], headerH: 8, size: 10.5 }),
    ...field('Advance Rs', 10, 198, 56, 11),
    ...field('Ready on', 72, 198, 60, 11),
    ...field('Technician', 138, 198, 62, 11),
    t('Please keep a copy of your photos and contacts. We are not responsible for lost data.', 10, 208, 190, 10.5),
    ...cutLine(219),
    fill(10, 226, 14, 58),
    upright('CLAIM SLIP', 17, 255, 56, 19, { color: WHITE, letterSpacing: 0.08 }),
    box(10, 226, 190, 58, 0.9),
    t('Galaxy Mobile Care', 29, 230, 100, 16, { bold: true }),
    t('No. 0562', 150, 230, 46, 16, { bold: true, align: R }),
    ...field('Name', 29, 240, 90, 11),
    ...field('Mobile', 123, 240, 73, 11),
    ...field('Phone model', 29, 249, 90, 11),
    ...field('Ready on', 123, 249, 73, 11),
    ...field('Estimate Rs', 29, 258, 50, 11),
    ...field('Advance Rs', 83, 258, 50, 11),
    ...field('Sign', 137, 258, 59, 11),
    t('Bring this slip to collect. Please collect within 30 days.\nRepair warranty: 30 days on the part changed, not on water or breakage.', 29, 269, 168, 10.5, { lineHeight: 1.4 }),
  ]),

  def('car-inspection-sheet', 'Car inspection sheet', ['shop', 'everyday', 'government'], 'a4', 'Car drawn from five sides to mark dents, with fuel meter and a 24-point check', ['gaadi', 'garage', 'service', 'taxi', 'rental', 'car checking', 'workshop', 'dent'], () => {
    const groups: [string, string[]][] = [
      ['Outside', ['Headlights', 'Indicators', 'Brake lights', 'Glass', 'Wipers', 'Mirrors']],
      ['Tyres', ['Front left', 'Front right', 'Rear left', 'Rear right', 'Spare', 'Jack, tools']],
      ['Engine bay', ['Engine oil', 'Coolant', 'Brake oil', 'Battery', 'Belts', 'Leaks']],
      ['Inside', ['AC', 'Horn', 'Seat belts', 'Music system', 'Handbrake', 'Papers']],
    ];
    return [
      t('CAR INSPECTION', 10, 9, 130, 30, { bold: true, font: 'condensed', letterSpacing: 0.02 }),
      t('Shree Ganesh Motors, Hubballi  ·  98765 43210', 10, 22, 130, 11, { color: INK2 }),
      ...ticks(['Coming in', 'Going out'], 146, 11, 50, 7.4, 12, { s: 4.6, bold: true }),
      ...cells(10, 31, 190, 12, [[['Number', 3], ['Make and model', 4], ['Km', 2], ['Date and time', 3]], [['Owner', 5], ['Mobile', 3], ['Key handed to', 4]]]),
      rbox(10, 60, 190, 102, 4, 0.8),
      art(carArt, 22, 63, 166, 97.9, { name: 'Car from five sides' }),
      t('D = dent    S = scratch    C = crack    R = rust', 10, 165, 110, 10.5, { bold: true }),
      t('Fuel', 126, 165, 12, 10.5, { bold: true }),
      ...Array.from({ length: 8 }, (_, i) => box(140 + i * 6.4, 164.6, 6.4, 5.4, 0.45)),
      t('E', 135, 165, 5, 10, { bold: true, align: C }),
      t('F', 192, 165, 5, 10, { bold: true, align: C }),
      ...groups.flatMap(([g, items], i) => {
        const x = 10 + i * 48.3;
        return [...bar(g, x, 176, 45, 8, 11.5), box(x, 184, 45, 48, 0.6), t('OK', x + 30, 185, 7, 9, { align: C, bold: true }), t('Bad', x + 36.5, 185, 8, 9, { align: C, bold: true }), ...items.flatMap((it, k) => [mid(it, x + 2, 192.5 + k * 6.9, 30, 10.5), box(x + 31.6, 190.6 + k * 6.9, 3.8, 3.8, 0.4), box(x + 38.6, 190.6 + k * 6.9, 3.8, 3.8, 0.4)])];
      }),
      t('Things left in the car and other remarks', 10, 237, 190, 11.5, { bold: true }),
      ...writingLines(10, 250, 190, 2, 8),
      ...signature(10, 276, 58, 'Customer'),
      ...signature(142, 276, 58, 'Inspected by'),
    ];
  }),

  def('machine-maintenance-chart', 'Machine maintenance chart', ['shop', 'government'], 'a4-land', 'Yearly wall chart for a generator, AC or machine: jobs by month, last service and next due', ['AMC', 'generator', 'DG set', 'servicing', 'factory', 'AC', 'preventive', 'machine'], () => {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const jobs: [string, number][] = [['Check oil level', 1], ['Clean air filter', 1], ['Tighten bolts and belts', 1], ['Check battery water', 1], ['Grease the bearings', 3], ['Check earthing', 3], ['Change engine oil', 6], ['Change fuel filter', 6], ['Full service by company', 12]];
    const els: El[] = [
      fill(10, 9, 66, 30),
      mid('MACHINE\nMAINTENANCE', 13, 24, 62, 21, { bold: true, color: WHITE, lineHeight: 1.05 }),
      ...cells(80, 9, 207, 15, [[['Machine', 1.4, '15 kVA diesel generator'], ['Machine no.', 1, 'DG-02'], ['Place', 1, 'Back yard shed'], ['Year', 0.5, '2027']], [['Service engineer', 1.4, 'R. Subramanian'], ['Mobile', 1, '98765 43210'], ['AMC valid till', 1, '31.10.2027'], ['Hours', 0.5]]], { size: 12 }),
      ...table(10, 45, [67, 24, ...M.map(() => 15.5)], 12, 9, { header: ['Job', 'How often', ...M], headerH: 10, size: 11 }),
    ];
    jobs.forEach(([j, every], r) => {
      const y = 55 + r * 12;
      els.push(mid(j, 13, y + 6, 62, 11.5, { bold: true }), mid(every === 1 ? 'Monthly' : every === 12 ? 'Yearly' : `${every} months`, 77, y + 6, 24, 10.5, { align: C }));
      M.forEach((_, m) => {
        const x = 101 + m * 15.5;
        if ((m + 1) % every === 0) els.push(icon('ellipse', x + 4.2, y + 2.4, 7.2, 7.2, { fill: '', stroke: BLACK, strokeW: 0.5 }));
        else els.push(art(strokes('10 10', 'M0 5 H10', 1.4), x + 6, y + 4.2, 3.6, 3.6, { name: 'Not due' }));
      });
    });
    els.push(t('Done: put a tick in the ring and your initials below it.', 10, 168, 150, 10.5), t('Breakdowns this year', 10, 176, 80, 12, { bold: true }), ...writingLines(10, 189, 190, 2, 8), rbox(208, 168, 79, 30, 3, 1), t('NEXT SERVICE DUE', 208, 171, 79, 10.5, { align: C, letterSpacing: 0.1 }), t('15 July 2027', 208, 179, 79, 22, { align: C, bold: true }));
    return els;
  }),

  def('fire-extinguisher-check', 'Fire extinguisher check', ['government', 'shop', 'teacher'], 'a4', 'Labelled drawing of what to look at, and a year’s monthly check with refill dates', ['fire safety', 'aag', 'extinguisher', 'safety audit', 'factory', 'school', 'inspection'], () => {
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const label = (n: number, text: string, y: number) => [icon('ellipse', 104, y, 8, 8), mid(`${n}`, 104, y + 4, 8, 11.5, { bold: true, color: WHITE, align: C }), mid(text, 116, y + 4, 84, 11.5)];
    return [
      t('FIRE EXTINGUISHER\nMONTHLY CHECK', 10, 9, 190, 27, { bold: true, font: 'condensed', lineHeight: 1.05 }),
      hline(10, 33, 190, 2),
      art(extinguisherArt, 38, 39, 41, 76, { name: 'Fire extinguisher' }),
      ...label(1, 'Pin and seal are in place', 41),
      ...label(2, 'Needle is in the green part', 52),
      ...label(3, 'Hose and horn: no crack, no blockage', 63),
      ...label(4, 'Body: no rust, dent or leak', 74),
      ...label(5, 'Label can be read', 85),
      ...label(6, 'Nothing is kept in front of it', 96),
      hline(65, 45, 38, 0.4),
      hline(57, 56, 46, 0.4, { dash: true }),
      hline(46, 67, 57, 0.4, { dash: true }),
      hline(67, 78, 36, 0.4),
      hline(67, 89, 36, 0.4),
      ...cells(10, 119, 190, 12, [[['Extinguisher no.', 2, 'FE-07'], ['Type and size', 3, 'ABC powder, 6 kg'], ['Place', 3, 'First floor, near stairs']], [['Filled on', 2, '12.08.2026'], ['Refill before', 3, '11.08.2027'], ['Service agency, mobile', 3, '98765 43210']]]),
      ...table(10, 148, [34, 19, 19, 19, 19, 19, 19, 42], 9, 12, { header: ['Month', '1', '2', '3', '4', '5', '6', 'Checked by, date'], headerH: 8.5, size: 11 }),
      ...M.map((m, i) => mid(m, 13, 156.5 + i * 9 + 4.5, 30, 11, { bold: true })),
      t('To use:  Pull the pin.  Aim at the bottom of the fire.  Squeeze.  Sweep from side to side.', 10, 269, 190, 11, { bold: true, align: C }),
      t('In a fire, leave first and call 101 or 112.', 10, 276, 190, 11, { align: C }),
    ];
  }),

  def('kitchen-hygiene-log', 'Kitchen hygiene log', ['shop'], 'a4-land', 'Week’s fridge temperatures and cleaning jobs for a restaurant, mess or sweet shop', ['restaurant', 'FSSAI', 'hotel', 'rasoi', 'mess', 'safai', 'temperature', 'food safety'], () => {
    const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const jobs = ['Floor, drain and dustbins washed', 'Counters and chopping boards cleaned', 'Hands washed, caps and aprons worn', 'Raw and cooked food kept apart', 'Food covered, dates written', 'Old stock used first or thrown', 'No insects or rats seen', 'Exhaust and gas stove cleaned'];
    const els: El[] = [
      rbox(10, 9, 277, 25, 4, 1),
      art(leafBowlArt, 15, 12, 19, 19, { name: 'Bowl' }),
      t('Kitchen Hygiene Log', 39, 11.5, 120, 25, { bold: true }),
      t('Annapurna Bhojanalay, Indore', 39, 23.5, 120, 11.5, { color: INK2 }),
      ...field('Week from', 180, 14, 50, 11),
      ...field('to', 234, 14, 48, 11),
      ...field('Food licence no.', 180, 24, 102, 11),
      ...table(10, 40, [85, ...D.flatMap(() => [13.7, 13.7])], 9.2, 3, { header: ['Temperature (°C)', ...D.flatMap((d) => [`${d}\nAM`, '\nPM'])], headerH: 10, size: 10 }),
      ...['Fridge (keep below 5)', 'Freezer (keep below –18)', 'Hot food (keep above 60)'].map((x, i) => mid(x, 13, 50 + i * 9.2 + 4.6, 80, 11, { bold: true })),
      ...table(10, 80, [85, ...D.map(() => 27.4)], 10, 8, { header: ['Done today?  Tick or cross', ...D], headerH: 8.5, size: 11, solid: true }),
      ...jobs.map((x, i) => mid(x, 13, 88.5 + i * 10 + 5, 80, 11)),
      mid('Checked by (sign)', 13, 173, 80, 11.5, { bold: true }),
      box(10, 168.5, 276.8, 9, 0.7),
      ...D.map((_, i) => vline(95 + i * 27.4, 168.5, 9, 0.35)),
      t('What was wrong and what we did', 10, 181, 100, 11, { bold: true }),
      hline(78, 185.5, 209, 0.35),
      hline(10, 194, 277, 0.35),
    ];
    for (let r = 0; r < 8; r += 1) for (let d = 0; d < 7; d += 1) els.push(box(95 + d * 27.4 + 11.4, 88.5 + r * 10 + 2.7, 4.6, 4.6, 0.4));
    return els;
  }),

  def('washroom-cleaning-chart', 'Washroom cleaning chart', ['government', 'shop', 'teacher'], 'a4', 'Bold door chart: who cleaned at each hour, six jobs to tick, and a number to complain', ['toilet', 'safai', 'shauchalay', 'swachh', 'cleaning', 'housekeeping', 'mall', 'hospital'], () => {
    const hrs = ['8 am', '9 am', '10 am', '11 am', '12 noon', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm', '6 pm', '7 pm', '8 pm'];
    const cols = [30, 20, 20, 20, 20, 20, 20, 40];
    const els: El[] = [
      art(dropArt, 10, 9, 30, 30, { name: 'Water drop' }),
      t('This washroom is\ncleaned every hour', 44, 9, 156, 32, { bold: true, lineHeight: 1.02 }),
      t('यह शौचालय हर घंटे साफ किया जाता है', 44, 35, 156, 14),
      ...field('Washroom', 10, 47, 92, 12),
      ...field('Date', 108, 47, 92, 12),
      ...grid(10, 59, cols, hrs.map((h) => [h]), { head: ['Time', 'Floor', 'Seat', 'Basin', 'Soap', 'Tissue', 'Bin', 'Cleaned by'], rowH: 12.6, headH: 10, size: 12, headSize: 11, solid: true, bold: [0] }),
    ];
    hrs.forEach((_, r) => [0, 1, 2, 3, 4, 5].forEach((c) => els.push(box(40 + c * 20 + 7.3, 69 + r * 12.6 + 3.6, 5.4, 5.4, 0.5))));
    els.push(
      rbox(10, 240, 190, 37, 5, 1.6),
      t('Not clean? Tell us.', 17, 245, 110, 22, { bold: true }),
      t('Call or WhatsApp the supervisor:', 17, 256, 110, 12),
      t('98765 43210', 17, 262, 110, 23, { bold: true }),
      ...field('Supervisor', 128, 248, 66, 11),
      ...signature(128, 268, 66, 'Checked, evening')
    );
    return els;
  }),
];

/* ---------------- events, guests, home ---------------- */

const diyaArt = strokes('60 50', 'M4 26 C12 30 48 30 56 26 C54 40 44 46 30 46 C16 46 6 40 4 26Z M14 35 C24 39 36 39 46 35', 2.2, 'M30 3 C36 11 37 18 30 24 C23 18 24 11 30 3Z');
/** A row of little mango leaves and beads (toran). */
function toranArt(n: number) {
  let leaves = '';
  let beads = '';
  for (let i = 0; i < n; i += 1) {
    const x = i * 10 + 5;
    leaves += `M${x} 2 C${x + 4.4} 7 ${x + 3.4} 13 ${x} 17 C${x - 3.4} 13 ${x - 4.4} 7 ${x} 2Z M${x} 5 V13 `;
    beads += `<circle cx="${i * 10}" cy="4" r="1.3"/>`;
  }
  return strokes(`${n * 10} 18`, `M0 1.5 H${n * 10} ${leaves}`, 0.8, '', `${beads}<circle cx="${n * 10}" cy="4" r="1.3"/>`);
}
const starArt = strokes('60 58', 'M30 4 L37.6 21.5 L56.6 23.2 L42.3 35.8 L46.6 54.4 L30 44.6 L13.4 54.4 L17.7 35.8 L3.4 23.2 L22.4 21.5Z', 2.6);
const compassArt = strokes('60 60', 'M30 12 A20 20 0 1 1 29.9 12Z', 2, 'M30 16 L36 32 L30 28 L24 32Z');
const milkArt = strokes('50 60', 'M17 4 H33 V12 L40 22 V52 C40 55 38 57 35 57 H15 C12 57 10 55 10 52 V22 L17 12Z M17 12 H33 M10 30 C18 25 30 36 40 29', 2.8);
const keyArt = strokes('70 34', 'M17 4 A13 13 0 1 1 16.9 4Z M30 17 H66 V27 M55 17 V25 M17 13 A4 4 0 1 1 16.9 13Z', 3);

const BATCH_4: CanvasTemplate[] = [
  def('shagun-register', 'Shagun and gift register', ['everyday'], 'a4', 'Wedding or function list of guests, shagun amount and gifts, under a leaf toran', ['shagun', 'vyavahar', 'shaadi', 'wedding', 'gift list', 'nyota', 'griha pravesh'], () => [
    ...doubleFrame(210, 297, 8, 1.1, 0.35, 1.6),
    art(toranArt(18), 12, 12, 186, 18.6, { name: 'Toran' }),
    t('॥ शुभ विवाह ॥', 20, 33, 170, 15, { align: C }),
    t('Shagun Register', 20, 41, 170, 34, { bold: true, align: C, font: 'serif' }),
    t('Ananya and Rohan   ·   21 February 2027   ·   Jaipur', 20, 56, 170, 12.5, { align: C, font: 'serif', italic: true }),
    ...grid(16, 67, [12, 62, 40, 28, 36], [['1', 'Shri Mahendra Bhandari', 'Ajmer', '2,100', ''], ['2', 'Smt. Pushpa Mathur', 'Jaipur', '1,100', 'Silver bowl'], ['3', 'Verma family', 'Kota', '5,100', ''], ['4', 'Office friends', 'Jaipur', '', 'Dinner set']], { head: ['No.', 'Name', 'From', 'Shagun Rs', 'Gift'], rowH: 9.3, headH: 9.5, size: 11, blank: 14, align: [C, LL, LL, R, LL] }),
    art(diyaArt, 16, 249, 22, 18.3, { name: 'Diya' }),
    art(diyaArt, 172, 249, 22, 18.3, { name: 'Diya' }),
    ...field('Total of this page  Rs', 46, 251, 118, 12, { bold: true }),
    ...field('Brought from last page  Rs', 46, 261, 118, 12),
    ...field('Written by', 16, 276, 84, 11),
    ...field('Page no.', 140, 276, 54, 11),
  ]),

  def('event-registration-form', 'Event registration form', ['everyday', 'teacher', 'student'], 'a4', 'Two forms on a sheet for a race, competition, camp or workshop, each with a number slip', ['registration', 'competition', 'marathon', 'camp', 'workshop', 'pratiyogita', 'entry form'], () => {
    const one = (y: number, n: string) => [
      box(10, y + 10, 190, 128, 1.1),
      fill(10, y + 10, 46, 36),
      t('14', 10, y + 11, 46, 50, { bold: true, color: WHITE, align: C, font: 'condensed' }),
      t('MARCH 2027', 10, y + 33.5, 46, 12, { bold: true, color: WHITE, align: C, letterSpacing: 0.06 }),
      t('City Fun Run', 61, y + 13, 136, 30, { bold: true }),
      t('Sunday, 6 am, Race Course Ground, Coimbatore', 61, y + 27, 136, 11.5),
      t('Entry Rs 100. Last date 7 March. Help: 98765 43210', 61, y + 33.5, 136, 11.5),
      hline(10, y + 46, 190, 1.1),
      ...field('Name', 15, y + 51, 122, 11),
      ...field('Age', 141, y + 51, 54, 11),
      ...field('Mobile', 15, y + 60, 82, 11),
      ...field('School / company', 101, y + 60, 94, 11),
      t('Run', 15, y + 71, 16, 11, { bold: true }),
      ...ticks(['3 km', '5 km', '10 km', 'Kids 1 km'], 38, y + 71.5, 36, 0, 11, { dx: 38 }),
      t('T-shirt', 15, y + 79, 20, 11, { bold: true }),
      ...ticks(['S', 'M', 'L', 'XL', 'XXL'], 38, y + 79.5, 24, 0, 11, { dx: 30.4 }),
      ...field('In an emergency call', 15, y + 87, 180, 11),
      t('I am fit to take part and I will follow the rules. I take part at my own risk.', 15, y + 96, 120, 10.5, { lineHeight: 1.35 }),
      ...signature(141, y + 104, 54, 'Sign (parent if under 18)', undefined, 9),
      hline(10, y + 113, 190, 0.5, { dash: true }),
      mid(`No. ${n}`, 15, y + 125.5, 48, 24, { bold: true, font: 'condensed' }),
      ...field('Name', 66, y + 117, 80, 11),
      ...field('Run', 150, y + 117, 45, 11),
      ...field('Paid Rs', 66, y + 127, 38, 11),
      ...field('Received by', 108, y + 127, 87, 11),
    ];
    return [...one(-1, '118'), ...cutLine(148.5), ...one(147.5, '119')];
  }),

  def('customer-feedback-form', 'Customer feedback form', ['shop', 'everyday', 'government'], 'a5', 'Stars and faces to circle for a restaurant, clinic, salon, hotel or office counter', ['feedback', 'rating', 'review', 'sujhav', 'restaurant', 'suggestion', 'stars'], () => {
    const pts = ['Staff', 'Service speed', 'Cleanliness', 'Quality', 'Value for money'];
    return [
      rbox(8, 8, 132, 194, 7, 1.2),
      t('How did we do?', 14, 14, 120, 30, { bold: true, align: C }),
      t('One minute of yours helps us get better', 14, 27.5, 120, 11.5, { align: C, color: INK2 }),
      ...[1, 0, -1].flatMap((m, i) => [art(faceArt(m), 26 + i * 36, 36, 24, 24, { name: 'Face' }), t(['Happy', 'Okay', 'Not happy'][i], 22 + i * 36, 61.5, 32, 11, { bold: true, align: C })]),
      hline(14, 70, 120, 0.5, { dash: true }),
      ...pts.flatMap((p, i) => [mid(p, 15, 80 + i * 11.5, 46, 12.5, { bold: true }), ...[0, 1, 2, 3, 4].map((k) => art(starArt, 66 + k * 13.6, 75.3 + i * 11.5, 9.6, 9.3, { name: 'Star' }))]),
      hline(14, 134, 120, 0.5, { dash: true }),
      t('What did you like? What should we change?', 15, 137.5, 118, 11.5, { bold: true }),
      ...writingLines(15, 151, 118, 3, 8),
      t('Will you come again?', 15, 173, 48, 11.5, { bold: true }),
      ...ticks(['Yes', 'Maybe', 'No'], 66, 173.6, 20, 0, 11.5, { dx: 23, s: 4.2 }),
      ...field('Name', 15, 181.5, 56, 11),
      ...field('Mobile', 75, 181.5, 58, 11),
      t('Date ____ / ____        Table / bill no. ________', 15, 191, 118, 10.5),
    ];
  }),

  def('accident-report-form', 'Accident report form', ['government', 'shop', 'teacher', 'police'], 'a4', 'Workplace, school or road accident: squared paper for a sketch, injury, witnesses, next steps', ['incident', 'durghatna', 'safety', 'injury', 'factory', 'near miss', 'insurance'], () => [
    fill(10, 9, 4, 27),
    t('Accident Report', 19, 8, 130, 30, { bold: true }),
    t('Fill within 24 hours. Write what happened, not who is to blame.', 19, 22, 130, 10.5, { color: INK2 }),
    t('In danger of life call 112 or 108 first', 19, 29, 130, 12, { bold: true }),
    ...ticks(['Injury', 'Damage only', 'Near miss'], 156, 11, 44, 8, 12, { s: 4.6, bold: true }),
    ...cells(10, 41, 190, 12.5, [[['Date', 2], ['Time', 1.6], ['Exact place', 4.4], ['Reported by', 3]], [['Injured person', 4], ['Age', 1], ['Work or class', 3], ['Mobile', 3]]]),
    t('What happened', 10, 70, 80, 12.5, { bold: true }),
    ...writingLines(10, 84, 190, 4, 8),
    t('Draw the place', 10, 114, 60, 12.5, { bold: true }),
    art(graphArt(112, 76, 28, 19, 50, 50), 10, 122, 112, 76, { name: 'Squared paper', locked: true }),
    fill(106, 123, 15, 17.5, WHITE),
    box(106, 123, 15, 17.5, 0.4),
    art(compassArt, 107.5, 127, 12, 12, { name: 'Compass' }),
    t('N', 107.5, 124, 12, 10, { bold: true, align: C }),
    t('Injured part', 129, 114, 70, 12.5, { bold: true }),
    art(bodyArt, 128, 122, 31, 73.4, { name: 'Body' }),
    ...ticks(['Cut', 'Burn', 'Fracture', 'Sprain', 'Electric shock', 'Eye', 'Poisoning', 'Other'], 164, 124, 36, 9, 10.5),
    t('Help given', 10, 203, 30, 11.5, { bold: true }),
    ...ticks(['First aid', 'Clinic', 'Hospital', 'None needed'], 38, 203.6, 36, 0, 11, { dx: 36 }),
    ...table(10, 212, [66, 40, 84], 8.4, 2, { header: ['Witness', 'Mobile', 'What they saw'], headerH: 7.6, size: 10.5 }),
    t('So that it does not happen again', 10, 241, 100, 12.5, { bold: true }),
    ...writingLines(10, 254, 190, 2, 8),
    ...signature(10, 279, 54, 'Reported by', undefined, 9.5),
    ...signature(78, 279, 54, 'Supervisor', undefined, 9.5),
    ...signature(146, 279, 54, 'Safety officer', undefined, 9.5),
  ]),

  def('hotel-guest-card', 'Hotel guest card', ['shop'], 'a5', 'Check-in card for a hotel, lodge, homestay or dharamshala with ID, dates and payment', ['hotel', 'lodge', 'check in', 'guest register', 'homestay', 'dharamshala', 'room'], () => [
    ...doubleFrame(148, 210, 7, 0.9, 0.35, 1.3),
    art(keyArt, 13, 14, 25, 12.1, { name: 'Key' }),
    t('Hotel Lake Palazzo', 42, 12, 94, 20, { bold: true, font: 'serif' }),
    t('Lake Road, Udaipur  ·  98765 43210', 42, 21, 94, 10.5, { color: INK2 }),
    ...bar('GUEST REGISTRATION', 13, 31, 122, 9, 13, { align: C, letterSpacing: 0.12 }),
    ...cells(13, 44, 122, 12, [[['Room no.', 1], ['Card no.', 1], ['Adults', 0.7], ['Children', 0.7]], [['Arrival: date, time', 1], ['Leaving: date, time', 1]]]),
    ...field('Guest’s name', 13, 73, 122, 11),
    ...field('Mobile', 13, 82, 60, 11),
    ...field('Nationality', 77, 82, 58, 11),
    ...field('Home address', 13, 91, 122, 11),
    hline(13, 104, 122, 0.35),
    ...field('Coming from', 13, 108, 60, 11),
    ...field('Going to', 77, 108, 58, 11),
    ...field('Vehicle no.', 13, 117, 60, 11),
    ...field('Visit for', 77, 117, 58, 11),
    t('ID shown', 13, 128, 30, 11, { bold: true }),
    ...ticks(['Aadhaar', 'Voter card', 'Licence', 'Passport'], 13, 135, 30, 0, 10, { dx: 31 }),
    ...cells(13, 143, 122, 11.5, [[['Rent per night Rs', 1], ['Nights', 0.6], ['Advance Rs', 1], ['Paid by', 0.9]]]),
    t('Check-out is at 11 am. Keep valuables in the locker. Foreign guests: passport and visa copy, and Form C by the hotel.', 13, 158.5, 122, 10, { lineHeight: 1.35 }),
    ...signature(13, 189, 50, 'Guest'),
    ...signature(85, 189, 50, 'Reception'),
  ]),

  def('milk-maid-calendar', 'Milk and maid calendar', ['everyday'], 'a4-land', 'Home hisab for the month: litres of milk, maid, paper and water, day by day with the bill', ['doodh', 'hisab', 'bai', 'kaam wali', 'newspaper', 'household', 'ghar', 'mahina'], () => {
    const rows = ['Milk, morning (L)', 'Milk, evening (L)', 'Maid came', 'Cook came', 'Newspaper', 'Water can', 'Car cleaning'];
    const d = 7;
    const els: El[] = [
      art(milkArt, 11, 8, 20, 24, { name: 'Milk bottle' }),
      t('Ghar ka Hisab', 37, 8, 130, 30, { bold: true, font: 'casual' }),
      t('Milk, maid and more, every day of the month', 37, 23, 130, 12, { color: INK2 }),
      ...field('Month', 190, 12, 97, 14, { bold: true }),
      t('Tick = came,   0 = did not come,   H = half day', 190, 23.5, 97, 10.5, { align: R }),
      ...table(10, 36, [43, ...Array.from({ length: 31 }, () => d), 17], 11.4, 7, { header: ['', ...Array.from({ length: 31 }, (_, i) => `${i + 1}`), 'Total'], headerH: 9, size: 10 }),
      ...rows.map((x, i) => mid(x, 12, 45 + i * 11.4 + 5.7, 41, 11, { bold: true })),
      t('Bill at the end of the month', 10, 131, 120, 14, { bold: true }),
      ...table(10, 139.5, [50, 30, 30, 34, 36], 8.6, 5, { header: ['For', 'Total', 'Rate Rs', 'Amount Rs', 'Paid on'], headerH: 8, size: 10.5 }),
      ...['Milk', 'Maid', 'Cook', 'Newspaper', 'Water and other'].map((x, i) => mid(x, 12.5, 147.5 + i * 8.6 + 4.3, 46, 11, { bold: true })),
      rbox(197, 131, 90, 59.5, 5, 1),
      t('To remember', 203, 135, 80, 13, { bold: true }),
      ...field('Gas cylinder booked', 203, 145, 78, 11),
      ...field('Advance given Rs', 203, 155, 78, 11),
      ...field('Leave told for', 203, 165, 78, 11),
      ...field('Milkman mobile', 203, 175, 78, 11),
    ];
    return els;
  }),
];

export const PRO_FORMS: CanvasTemplate[] = [...BATCH_1, ...BATCH_2, ...BATCH_3, ...BATCH_4];
