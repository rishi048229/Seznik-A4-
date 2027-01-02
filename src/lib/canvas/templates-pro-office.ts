/** Professional templates: Letterheads & office. */
import { decoCornerArt, personArt } from './ornaments';
import { art, BLACK, box, divider, doubleFrame, fill, guilloche, hline, icon, INK2, makePages, rbox, signature, t, table, vline, WHITE, writingLines, type Audience, type CanvasTemplate } from './template-kit';
import { bar, cells, crestArt, cutDown, cutLine, field, grid, lh, mid, rings, strokes, ticks, upright } from './templates-pro-forms';
import type { Align, El, TextEl } from './types';

const def = (id: string, label: string, audience: Audience[], presetId: string, blurb: string, tags: string[], pages: () => El[] | El[][]): CanvasTemplate => ({
  id: `pro-${id}`,
  label,
  category: 'Letterheads & office',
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
type Txt = Partial<TextEl>;

/** Running text with open lines. */
const para = (text: string, x: number, y: number, w: number, size = 11, o: Txt = {}) => t(text, x, y, w, size, { lineHeight: 1.5, ...o });

/* ---------------- art ---------------- */

const stethRing = strokes('60 60', 'M14 6 H9 V22 C9 32 15 37 22 37 C29 37 35 32 35 22 V6 H30 M22 37 V44 C22 52 28 56 35 56 C43 56 48 51 48 43 V34', 2.6, '', '<circle cx="48" cy="28" r="6" fill="#fff" stroke="#000" stroke-width="2.6"/>');
const toothArt = strokes('60 70', 'M30 12 C22 6 8 6 7 22 C6 34 13 38 15 50 C16 58 17 65 21 65 C27 65 25 44 30 44 C35 44 33 65 39 65 C43 65 44 58 45 50 C47 38 54 34 53 22 C52 6 38 6 30 12Z M30 12 C33 14 36 15 39 15 M15 20 C15 16 17 14 20 13', 2.6);
/** Front view of a modern house with dimension lines, for the foot of an architect's page. */
const houseArt2 = strokes(
  '190 66',
  'M4 58 H186 M30 58 V26 H88 V58 M22 26 H88 V20 H22Z M88 58 V14 H140 V58 M82 14 H150 V9 H82Z M36 33 H62 V48 H36Z M49 33 V48 M68 34 H80 V58 M95 21 H133 V35 H95Z M108 21 V35 M121 21 V35 M98 58 V41 H112 V58 M119 41 H133 V50 H119Z M140 58 V34 H168 V58 M140 34 H174 V30 H140Z M147 40 H161 V58 M30 63 H168 M30 61 V65 M88 61 V65 M140 61 V65 M168 61 V65 M178 9 V58 M176 9 H180 M176 58 H180 M12 58 V46 M12 46 C4 46 4 34 12 34 C20 34 20 46 12 46Z',
  0.9
);
const templeArt = strokes(
  '70 80',
  'M8 76 H62 M12 76 V70 H58 V76 M16 70 V46 H54 V70 M12 46 H58 V42 H12Z M20 42 C20 28 27 16 35 8 C43 16 50 28 50 42 M25 33 H45 M28 25 H42 M31 17 H39 M35 8 V1 M35 1 L45 4 L35 7 M30 70 V58 C30 54 32 52 35 51 C38 52 40 54 40 58 V70 M20 50 V70 M24 50 V70 M46 50 V70 M50 50 V70',
  1.7
);
const handsLeafArt = strokes('70 64', 'M35 40 V16 M35 26 C24 26 19 19 20 9 C31 8 36 15 35 26Z M35 32 C46 32 52 25 51 15 C40 14 35 21 35 32Z M6 34 C6 48 16 58 30 58 M64 34 C64 48 54 58 40 58 M6 34 C10 32 13 34 14 38 L18 46 C22 48 27 48 30 50 V58 M64 34 C60 32 57 34 56 38 L52 46 C48 48 43 48 40 50 V58', 2.2);
/** City blocks with a tower crane. */
const skylineArt = strokes(
  '190 46',
  'M0 44 H190 M6 44 V24 H22 V44 M10 29 H13 M15 29 H18 M10 35 H13 M15 35 H18 M26 44 V12 H42 V44 M30 17 H38 M30 22 H38 M30 27 H38 M30 32 H38 M30 37 H38 M46 44 V28 H64 V44 M50 33 H53 M57 33 H60 M50 38 H53 M57 38 H60 M90 44 V6 M95 44 V6 M90 6 H95 M90 40 L95 35 L90 30 L95 25 L90 20 L95 15 L90 10 M76 10 H134 M76 7 H134 M92.5 1 L78 7 M92.5 1 L126 7 M76 7 V15 H82 V7 M122 10 V22 M119 22 H125 V27 H119Z M104 44 V30 H140 V44 M104 37 H140 M113 30 V44 M122 30 V44 M131 30 V44 M104 30 V26 M113 30 V26 M131 30 V26 M140 30 V26 M146 44 V16 H156 L164 22 V44 M150 24 H160 M150 29 H160 M150 34 H160 M150 39 H160 M168 44 V32 H184 V44 M172 36 H175 M178 36 H181',
  0.8
);
const lorryArt = strokes('120 44', 'M4 6 H76 V34 H4Z M80 34 V13 H95 L107 23 V34 M84 17 H94 L101 23 H84Z M76 34 H80 M4 34 V37 H112 V32 M12 14 H68 M12 20 H52', 1.8, '', '<g fill="#fff" stroke="#000" stroke-width="1.8"><circle cx="18" cy="37" r="5.5"/><circle cx="32" cy="37" r="5.5"/><circle cx="66" cy="37" r="5.5"/><circle cx="96" cy="37" r="5.5"/></g>');
const clocheArt = strokes('70 50', 'M6 40 H64 M10 46 H60 M12 40 C12 22 22 13 35 13 C48 13 58 22 58 40 M21 34 C22 26 27 21 33 20', 2.4, '', '<circle cx="35" cy="9" r="3.4" fill="#fff" stroke="#000" stroke-width="2.4"/>');
/** Camera iris. */
const irisArt = strokes('80 80', `M40 3 A37 37 0 1 1 39.9 3Z ${Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3;
  const b = a + 1.95;
  return `M${(40 + 37 * Math.cos(a)).toFixed(1)} ${(40 + 37 * Math.sin(a)).toFixed(1)}L${(40 + 15 * Math.cos(b)).toFixed(1)} ${(40 + 15 * Math.sin(b)).toFixed(1)}`;
}).join('')}`, 2.2);
/** A spray of leaves and round flowers for a corner. */
const sprayArt = (() => {
  let d = 'M2 2 C26 10 52 14 78 12 M2 2 C10 26 14 52 12 78 ';
  for (let i = 1; i < 7; i += 1) {
    const x = i * 11.5;
    const y = 3 + i * 1.9 - i * i * 0.12;
    d += `M${x} ${y} C${x + 2} ${y + 7} ${x + 8} ${y + 9} ${x + 12} ${y + 8} C${x + 11} ${y + 3} ${x + 6} ${y} ${x} ${y}Z `;
    d += `M${y} ${x} C${y + 7} ${x + 2} ${y + 9} ${x + 8} ${y + 8} ${x + 12} C${y + 3} ${x + 11} ${y} ${x + 6} ${y} ${x}Z `;
  }
  const flower = (cx: number, cy: number, r: number) => {
    let p = '';
    for (let k = 0; k < 6; k += 1) {
      const a = (k * Math.PI) / 3;
      p += `<ellipse cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" rx="${(r * 0.72).toFixed(1)}" ry="${(r * 0.5).toFixed(1)}" transform="rotate(${k * 60} ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)})" fill="#fff" stroke="#000" stroke-width="0.8"/>`;
    }
    return `${p}<circle cx="${cx}" cy="${cy}" r="${(r * 0.34).toFixed(1)}"/>`;
  };
  return strokes('92 92', d, 0.8, '', flower(22, 22, 9) + flower(46, 21, 5.5) + flower(21, 46, 5.5));
})();
const villageArt = strokes('90 50', 'M2 46 H88 M8 46 V30 L20 20 L32 30 V46 M5 32 L20 19 L35 32 M17 46 V36 H23 V46 M60 46 V30 M60 30 C48 30 46 20 54 17 C53 7 68 6 68 15 C78 15 76 30 60 30Z M60 38 L66 32 M38 46 V38 H50 V46 M38 38 C38 32 50 32 50 38 M44 34 V28 M72 46 V36 L80 30 L88 36 V46', 1.5);
const blocksArt = strokes('190 30', `M0 28 H190 ${Array.from({ length: 9 }, (_, i) => {
  const x = 4 + i * 21;
  const h = [18, 24, 14, 22, 26, 16, 23, 13, 20][i];
  let d = `M${x} 28 V${28 - h} H${x + 16} V28 `;
  for (let r = 0; r * 5 + 7 < h; r += 1) d += `M${x + 3} ${28 - h + 4 + r * 5} H${x + 6} M${x + 10} ${28 - h + 4 + r * 5} H${x + 13} `;
  return d;
}).join('')}`, 0.9);

/* ---------------- letterheads ---------------- */

const HEADS: CanvasTemplate[] = [
  def('doctor-prescription-pad', 'Doctor prescription pad', ['everyday', 'shop'], 'a4', 'Name and registration number, vitals strip, side notes and a dose table', ['Rx', 'clinic', 'doctor', 'parcha', 'dawai', 'letter pad', 'medicine'], () => [
    t('Dr. Nandini Kulkarni', 10, 10, 120, 25, { bold: true, font: 'serif' }),
    t('MBBS, MD (General Medicine)', 10, 21, 120, 12),
    t('Reg. No. ____________ (State Medical Council)', 10, 27, 120, 10.5),
    art(stethRing, 168, 9, 24, 24, { name: 'Stethoscope' }),
    t('Aarogya Clinic', 118, 10, 46, 13, { bold: true, align: R }),
    t('12, Tilak Road, Sangli\n98765 43210\nMon to Sat, 10–1 and 5–8', 104, 16.5, 60, 10, { align: R, lineHeight: 1.3 }),
    hline(10, 37, 190, 1.4),
    ...field('Name', 10, 42, 96, 11),
    ...field('Age / sex', 110, 42, 44, 11),
    ...field('Date', 158, 42, 42, 11),
    ...cells(10, 52, 190, 11.5, [[['BP', 1], ['Pulse', 0.8], ['SpO2', 0.8], ['Temp.', 0.8], ['Weight', 0.8], ['Sugar', 0.8], ['Allergy', 1.4]]]),
    vline(62, 68, 200, 0.5),
    ...['Complaints', 'Findings', 'Diagnosis', 'Tests to do'].flatMap((h, i) => [t(h, 10, 70 + i * 50, 50, 11.5, { bold: true }), ...(i < 3 ? [hline(10, 118 + i * 50, 46, 0.35, { dash: true })] : [])]),
    t('Rx', 68, 68, 40, 46, { bold: true, font: 'serif', italic: true }),
    ...table(68, 90, [60, 15, 15, 15, 27], 12, 9, { header: ['Medicine (generic name)', 'Morn.', 'Noon', 'Night', 'Days'], headerH: 9, size: 10.5 }),
    t('With food:  Yes  /  No        Finish the full course', 68, 210, 132, 10.5),
    t('Advice', 68, 219, 60, 11.5, { bold: true }),
    ...writingLines(68, 231, 132, 2, 8),
    ...field('Next visit', 68, 247, 60, 11, { bold: true }),
    ...signature(144, 262, 56, 'Dr. Nandini Kulkarni'),
    hline(10, 273, 190, 0.5),
    t('In an emergency go to the nearest hospital or call 108.  Please bring this paper on your next visit.', 10, 276, 190, 10.5, { align: C }),
  ]),

  def('dental-clinic-pad', 'Dental clinic pad', ['everyday', 'shop'], 'a5', 'Half-sheet pad with a 32-tooth chart to circle, treatment lines and next sitting', ['dentist', 'daant', 'tooth', 'clinic', 'prescription', 'letter pad'], () => {
    const tooth = (n: number, x: number, y: number) => [rbox(x, y, 7, 8.4, 2, 0.45), mid(`${n}`, x - 1, y + 4.2, 9, 9, { align: C })];
    const row = (a: number, b: number, y: number) => [...Array.from({ length: 8 }, (_, i) => tooth(a * 10 + 8 - i, 10.5 + i * 7.8, y)).flat(), ...Array.from({ length: 8 }, (_, i) => tooth(b * 10 + 1 + i, 75.1 + i * 7.8, y)).flat()];
    return [
      art(toothArt, 10, 9, 19, 22.2, { name: 'Tooth' }),
      t('Smile Dental Care', 33, 9, 107, 22, { bold: true }),
      t('Dr. Arvind Menon, BDS, MDS   ·   Reg. No. ________', 33, 19.5, 107, 10.5),
      t('MG Road, Thrissur  ·  98765 43210  ·  Sunday closed', 33, 25, 107, 10.5),
      hline(8, 34, 132, 1.2),
      ...field('Patient', 8, 38, 78, 10.5),
      ...field('Age', 89, 38, 20, 10.5),
      ...field('Date', 112, 38, 28, 10.5),
      rbox(8, 48, 132, 32, 3, 0.7),
      ...row(1, 2, 52),
      ...row(4, 3, 66.5),
      vline(74, 50, 28, 0.6),
      hline(10, 63.5, 128, 0.35, { dash: true }),
      t('R', 3.6, 61.4, 4, 9, { align: C }),
      t('L', 140.4, 61.4, 4, 9, { align: C }),
      t('Circle the tooth. F filling, X remove, RC root canal, C cap', 8, 82, 132, 10, { align: C }),
      t('Rx', 8, 88, 30, 28, { bold: true, italic: true, font: 'serif' }),
      ...writingLines(8, 106, 132, 7, 8),
      t('Treatment plan', 8, 160, 60, 11, { bold: true }),
      ...table(8, 167, [86, 23, 23], 7.4, 2, { header: ['Work', 'Sittings', 'Rs'], headerH: 6.6, size: 10 }),
      ...field('Next sitting', 8, 193, 70, 11, { bold: true }),
      ...signature(96, 197, 44, 'Doctor', undefined, 9.5),
    ];
  }),

  def('ca-firm-letterhead', 'CA firm letterhead', ['everyday', 'shop'], 'a4', 'Quiet serif page with fine rules for chartered accountants and tax consultants', ['CA', 'chartered accountant', 'tax', 'auditor', 'GST', 'letter pad', 'firm'], () => [
    t('RAGHAVAN & SETHI', 20, 15, 170, 23, { align: C, font: 'serif', letterSpacing: 0.22, bold: true }),
    hline(85, 27.5, 40, 0.5),
    t('CHARTERED ACCOUNTANTS', 20, 30, 170, 10.5, { align: C, font: 'serif', letterSpacing: 0.3 }),
    t('Firm Registration No. ____________', 20, 36.5, 170, 10, { align: C, font: 'serif', italic: true }),
    t('Our ref.  RS / 2027 / 018', 24, 54, 80, 11, { font: 'serif' }),
    t('19 January 2027', 106, 54, 80, 11, { font: 'serif', align: R }),
    para('The Managing Partner\nMalabar Spice Traders\nJew Town Road, Mattancherry\nKochi 682002', 24, 66, 110, 11.5, { font: 'serif' }),
    t('Statutory audit for the year ending 31 March 2027', 24, 96, 162, 12.5, { font: 'serif', bold: true }),
    para('Dear Sir,\n\nWe thank you for appointing us to audit the books of your firm. We propose to begin the work on 12 April 2027 at your office. It should take about ten working days.\n\nKindly keep ready the ledgers, bank statements, stock list as on 31 March, GST returns and the list of debtors with their addresses. Our assistant, Ms. Fathima Basheer, will visit you a week earlier to go through the list.\n\nPlease write to us if these dates do not suit you.', 24, 107, 162, 11.5, { font: 'serif', lineHeight: 1.6 }),
    para('Yours faithfully,\nfor Raghavan & Sethi', 24, 190, 90, 11.5, { font: 'serif' }),
    t('K. Raghavan\nPartner, Membership No. ________', 24, 224, 100, 11.5, { font: 'serif', lineHeight: 1.4 }),
    hline(24, 266, 162, 0.4),
    t('KOCHI\nMarine Drive 682031', 24, 269, 54, 10, { font: 'serif', lineHeight: 1.35 }),
    t('COIMBATORE\nRace Course Road 641018', 78, 269, 54, 10, { font: 'serif', lineHeight: 1.35, align: C }),
    t('98765 43210\noffice@example.com', 132, 269, 54, 10, { font: 'serif', lineHeight: 1.35, align: R }),
  ]),

  def('architect-letterhead', 'Architect letterhead', ['everyday', 'shop'], 'a4', 'House elevation with dimension lines at the foot and a drawing-style title block', ['architect', 'interior', 'naksha', 'house plan', 'design studio', 'letter pad'], () => [
    box(8, 8, 194, 281, 0.5),
    vline(158, 8, 206, 0.5),
    t('plinth', 15, 12, 130, 42, { bold: true }),
    t('ARCHITECTURE AND INTERIORS', 16, 29, 130, 10.5, { letterSpacing: 0.16 }),
    ...[
      ['ARCHITECT', 'Ar. Ira Deshmukh'],
      ['COA REG. NO.', 'CA / ____ / ____'],
      ['STUDIO', 'Law College Road\nPune 411004'],
      ['PHONE', '98765 43210'],
      ['EMAIL', 'ira@example.com'],
      ['PROJECT', 'House at Mulshi'],
      ['LETTER NO.', 'PL-27-006'],
      ['DATE', '22.01.2027'],
    ].flatMap(([a, b], i) => [t(a, 161, 11 + i * 25.75, 39, 9, { color: INK2, letterSpacing: 0.03 }), t(b, 161, 17 + i * 25.75, 40, 11, { bold: true, lineHeight: 1.25 }), ...(i < 7 ? [hline(158, 33.75 + i * 25.75, 44, 0.35)] : [])]),
    hline(8, 40, 150, 0.5),
    para('Mr. and Mrs. Joseph\nPlot 18, Lakeside Layout, Mulshi', 16, 48, 130, 11.5),
    t('Stage 2 drawings for your approval', 16, 66, 134, 14, { bold: true }),
    para('Dear Mr. and Mrs. Joseph,\n\nThe floor plans and front view for your house are ready and enclosed with this letter. The living room now opens to the east garden, as you asked, and the staircase has moved near the kitchen.\n\nPlease look at three things: the size of the puja room, the parking for two cars, and the height of the compound wall.\n\nAfter your approval we will prepare the drawings for the sanction of the local authority. This will take about three weeks.', 16, 78, 134, 11.5, { lineHeight: 1.6 }),
    t('Ira Deshmukh', 16, 190, 80, 12, { bold: true }),
    t('Principal architect', 16, 196, 80, 10.5),
    hline(8, 214, 194, 0.5),
    art(houseArt2, 12, 220, 186, 64.6, { name: 'House, front view' }),
  ]),

  def('school-letterhead', 'School letterhead', ['teacher'], 'a4', 'Crest in the middle with affiliation, motto ribbon and a light watermark-free page', ['school', 'vidyalaya', 'principal', 'college', 'letter pad', 'circular'], () => [
    art(crestArt, 93, 10, 24, 28.8, { name: 'School crest' }),
    t('Estd. 1984', 14, 15, 70, 10.5),
    t('Affiliation No. ________\nSchool code ________', 14, 21, 70, 10.5, { lineHeight: 1.4 }),
    t('98765 43210\nschool@example.com', 126, 21, 70, 10.5, { align: R, lineHeight: 1.4 }),
    t('www.example.com', 126, 15, 70, 10.5, { align: R }),
    t('Pine Ridge Hill School', 14, 41, 182, 27, { bold: true, align: C, font: 'serif' }),
    t('Mall Road, Kurseong, Darjeeling 734203, West Bengal', 14, 53, 182, 11, { align: C }),
    hline(14, 62, 60, 1.2),
    hline(136, 62, 60, 1.2),
    t('Learn, Serve, Shine', 74, 59.2, 62, 12.5, { italic: true, align: C, font: 'serif' }),
    t('Ref. PRH / 2027 / 041', 20, 72, 80, 11, { bold: true }),
    t('Date: 25 January 2027', 110, 72, 80, 11, { bold: true, align: R }),
    para('To the parents of Class 10', 20, 84, 170, 12),
    t('Subject: Extra classes before the board examination', 20, 94, 170, 12, { bold: true }),
    para('Dear Parents,\n\nExtra classes in Mathematics, Science and English will be held for Class 10 from 1 to 12 February 2027. Classes will run from 2.30 pm to 4.00 pm on all working days. The school bus will leave at 4.15 pm on the usual routes.\n\nStudents should bring a light snack, their practice notebooks and the last two test papers. Attendance is necessary. If your child cannot attend, please send a note to the class teacher.\n\nWe request you to see that your child sleeps well and keeps away from the phone in these weeks. We are sure they will do us proud.', 20, 104, 170, 12, { lineHeight: 1.6 }),
    ...signature(130, 236, 60, 'Sr. Mary D’Souza', 'Principal', 11),
    t('Copy to: class teachers, notice board, transport in charge', 20, 252, 170, 10.5),
    hline(14, 272, 182, 0.5),
    hline(14, 273.8, 182, 1.2),
    t('Nursery to Class 12   ·   Hostel for boys and girls   ·   Science, Commerce, Humanities', 14, 277, 182, 10.5, { align: C }),
  ]),

  def('company-letterhead', 'Company letterhead', ['shop', 'everyday'], 'a4', 'Private limited company page: CIN, registered office, phone and email in a side column', ['pvt ltd', 'company', 'CIN', 'corporate', 'letter pad', 'business', 'LLP'], () => [
    ...[0, 1, 2, 3, 4, 5].map((i) => fill(150 + i * 8.4, 10, 4.2, 22 - i * 3.2)),
    t('NORTHLIGHT', 14, 9, 130, 29, { bold: true, letterSpacing: 0.04 }),
    t('Solar Systems Private Limited', 14, 21.5, 130, 14),
    t('CIN: U________________________', 14, 29, 130, 10.5),
    hline(14, 42, 182, 0.5),
    ...[
      ['Registered office', '204, Crystal Arcade\nC.G. Road\nAhmedabad 380009'],
      ['Phone', '98765 43210'],
      ['Email', 'hello@example.com'],
      ['Website', 'www.example.com'],
      ['GSTIN', '24__________1Z_'],
    ].reduce<{ y: number; els: El[] }>((a, [h, v]) => ({ y: a.y + 12 + lh(10.5, v.split('\n').length, 1.3), els: [...a.els, t(h, 14, a.y, 40, 10, { color: INK2 }), t(v, 14, a.y + 5, 42, 10.5, { bold: true, lineHeight: 1.3 })] }), { y: 50, els: [] }).els,
    t('28 January 2027', 66, 50, 130, 11.5),
    para('The General Manager (Works)\nHotel Sabarmati View\nRiverfront Road, Ahmedabad', 66, 60, 130, 11.5),
    t('Offer for a 50 kW rooftop solar plant', 66, 84, 130, 15, { bold: true }),
    para('Dear Sir,\n\nFollowing our engineer’s visit on 20 January, we are glad to send our offer for your terrace. The plant will make about 200 units on a clear day and should cut your daytime bill by more than half.\n\nWe will take care of the structure, panels, inverter, net-meter papers and five years of cleaning and service. The work needs 18 days from your order and will not disturb your guests.\n\nThe full price, layout drawing and warranty terms are attached. Our offer is open till 28 February 2027.\n\nWe look forward to working with you.', 66, 95, 130, 11.5, { lineHeight: 1.6 }),
    t('Yours sincerely,', 66, 201, 60, 11.5),
    t('Harshad Patel', 66, 226, 100, 13, { bold: true }),
    t('Director', 66, 232.5, 100, 11),
    hline(66, 277, 130, 0.5),
    t('Encl: price sheet, layout, warranty', 66, 280, 90, 10.5),
    ...[0, 1, 2, 3, 4, 5].map((i) => fill(14 + i * 6.4, 262 + i * 3.2, 3.2, 22 - i * 3.2)),
  ]),

  def('trader-letterhead-hindi', 'Hindi trader letter pad', ['shop'], 'a4', 'Hindi shop letter pad with shubh-labh, GSTIN, both mobile numbers and ruled lines', ['hindi', 'dukaan', 'vyapari', 'letter pad', 'kirana', 'shubh labh', 'trader'], () => [
    ...doubleFrame(210, 297, 8, 1.3, 0.4, 1.8),
    ...[false, true].map((f) => art(decoCornerArt(), f ? 176 : 13, 13, 21, 21, { name: 'Corner', flipX: f })),
    t('॥ श्री गणेशाय नमः ॥', 40, 14, 130, 14, { align: C, bold: true }),
    t('शर्मा ट्रेडिंग कंपनी', 30, 22, 150, 36, { align: C, bold: true }),
    t('थोक एवं फुटकर विक्रेता: अनाज, दालें, मसाले, तेल और चीनी', 20, 40, 170, 13.5, { align: C }),
    t('नई मंडी, स्टेशन रोड, मुज़फ्फरनगर 251001', 20, 47.5, 170, 12.5, { align: C }),
    hline(13, 57, 184, 0.9),
    t('शुभ', 18, 59.5, 30, 16, { bold: true }),
    t('लाभ', 162, 59.5, 30, 16, { bold: true, align: R }),
    t('मो. 98765 43210     GSTIN: ________________', 48, 60.5, 114, 12, { align: C }),
    hline(13, 69.5, 184, 0.9),
    ...field('क्रमांक', 18, 74, 60, 13, { labelW: 16 }),
    ...field('दिनांक', 132, 74, 60, 13, { labelW: 16 }),
    ...field('श्रीमान', 18, 85, 174, 13, { labelW: 17 }),
    ...writingLines(18, 102, 174, 17, 9.4),
    t('भवदीय', 132, 259, 60, 13, { align: C }),
    hline(132, 273, 60, 0.4),
    t('वास्ते शर्मा ट्रेडिंग कंपनी', 126, 275.6, 70, 12, { align: C, bold: true }),
    t('माल की जाँच लेते समय कर लें।\nसभी विवाद मुज़फ्फरनगर न्यायालय के अधीन।', 18, 268, 104, 11.5, { lineHeight: 1.45 }),
  ]),

  def('ngo-letterhead', 'NGO and trust letterhead', ['everyday'], 'a4', 'Leaf in two hands, trustees listed down the side, 12A and 80G numbers at the foot', ['trust', 'sanstha', 'charity', 'society', 'donation', '80G', 'letter pad', 'seva'], () => [
    art(handsLeafArt, 12, 11, 36, 33, { name: 'Leaf in hands' }),
    t('Navjeevan Seva Trust', 54, 12, 146, 27, { bold: true, font: 'serif' }),
    t('Health, schooling and clean water for the villages of Dhar', 54, 24.5, 146, 12, { italic: true, font: 'serif' }),
    t('Gandhi Marg, Dhar 454001, Madhya Pradesh   ·   98765 43210', 54, 32, 146, 10.5),
    t('seva@example.com   ·   www.example.com', 54, 37.5, 146, 10.5),
    rbox(12, 50, 42, 222, 5, 0.9),
    t('Trustees', 16, 55, 34, 12, { bold: true }),
    ...[
      ['Dr. Usha Bhargava', 'President'],
      ['Shri Dinesh Solanki', 'Secretary'],
      ['Smt. Rekha Jain', 'Treasurer'],
      ['Shri Abdul Karim', 'Member'],
      ['Smt. Kamla Bai', 'Member'],
      ['Shri Peter Dias', 'Member'],
    ].flatMap(([n, p], i) => [t(n, 16, 64 + i * 15, 36, 10.5, { bold: true }), t(p, 16, 69 + i * 15, 36, 10)]),
    hline(16, 158, 34, 0.5),
    t('Our work', 16, 163, 34, 12, { bold: true }),
    t('3 clinics\n\n11 evening schools\n\n46 handpumps\n\n210 women trained', 16, 171, 36, 10.5, { lineHeight: 1.25 }),
    t('Ref. NST/27/12', 62, 51, 60, 11, { bold: true }),
    t('30 January 2027', 130, 51, 70, 11, { bold: true, align: R }),
    para('The Manager\nMalwa Cement Works, Dhar', 62, 62, 138, 11.5),
    t('Request for support to our eye camp', 62, 78, 138, 13, { bold: true }),
    para('Respected Sir,\n\nOur trust will hold a free eye check-up camp at Nalcha village on Sunday, 28 February 2027. Six doctors have agreed to give their day. We expect about 400 people, most of them above sixty.\n\nLast year’s camp gave glasses to 186 people and led to 41 cataract operations at no cost to them.\n\nWe request you to help us with 200 pairs of glasses, which cost Rs 180 each, or with any part of this. A receipt will be given for every rupee, and we will send you the list of people who were helped.\n\nYou and your family are warmly invited to visit the camp.', 62, 88, 138, 11.5, { lineHeight: 1.58 }),
    t('With thanks,', 62, 212, 60, 11.5),
    ...signature(62, 240, 60, 'Dinesh Solanki', 'Secretary', 11),
    hline(12, 277, 188, 0.5),
    t('Trust Reg. No. ________    12A No. ________    80G No. ________    PAN ________', 12, 280, 188, 10, { align: C }),
  ]),
];

const HEADS_2: CanvasTemplate[] = [
  def('festival-committee-letterhead', 'Festival committee letterhead', ['everyday'], 'a4', 'Utsav mandal page with a temple drawing, office-bearers in a row and a donation appeal', ['mandal', 'utsav', 'ganpati', 'durga puja', 'chanda', 'samiti', 'temple', 'mandir'], () => [
    ...doubleFrame(210, 297, 8, 0.9, 0.35, 1.5),
    art(templeArt, 15, 13, 32, 36.6, { name: 'Temple' }),
    art(templeArt, 163, 13, 32, 36.6, { name: 'Temple' }),
    t('॥ गणपति बाप्पा मोरया ॥', 50, 14, 110, 14, { align: C, bold: true }),
    t('Shivaji Chowk\nUtsav Mandal', 50, 22, 110, 26, { bold: true, align: C, font: 'serif', lineHeight: 1.02 }),
    t('Estd. 1972   ·   Reg. No. ________   ·   Satara', 50, 43.5, 110, 11, { align: C }),
    box(12.5, 54, 185, 19, 0.6),
    ...[
      ['President', 'Vilas Jadhav'],
      ['Vice-president', 'Sangita More'],
      ['Secretary', 'Nikhil Pawar'],
      ['Treasurer', 'Asha Kadam'],
    ].flatMap(([p, n], i) => [t(p, 12.5 + i * 46.25, 57, 46.25, 10, { align: C, color: INK2 }), t(n, 12.5 + i * 46.25, 62.5, 46.25, 12.5, { align: C, bold: true }), ...(i ? [vline(12.5 + i * 46.25, 54, 19, 0.4)] : [])]),
    t('No. 27 / 009', 20, 80, 80, 11.5, { bold: true }),
    t('Date: 2 August 2027', 110, 80, 80, 11.5, { bold: true, align: R }),
    t('An appeal to our well-wishers', 20, 92, 170, 18, { bold: true, align: C, font: 'serif' }),
    para('Namaskar,\n\nThis year our mandal completes 55 years. The festival will be held from 4 to 14 September 2027 at Shivaji Chowk. Along with the daily aarti we are planning a blood donation camp, a drawing competition for children and a cleanliness drive at the ghat.\n\nThe idol will be of natural clay and the decoration of paper and cloth only. Loudspeakers will stop at 10 pm.\n\nWe request you and your family to join us and to help with whatever you can. A receipt is given for every contribution and the full account will be put up on the notice board.', 20, 105, 170, 12, { lineHeight: 1.6 }),
    rbox(20, 192, 170, 40, 4, 0.8),
    t('You can give', 26, 196, 80, 12.5, { bold: true }),
    ...ticks(['Prasad for one day, Rs 5,100', 'Flowers, Rs 1,100', 'Any amount'], 26, 205, 74, 7.8, 11.5, { s: 4.2 }),
    ...field('Name', 106, 204, 78, 11.5),
    ...field('Mobile', 106, 213, 78, 11.5),
    ...field('Amount Rs', 106, 222, 78, 11.5),
    ...signature(24, 262, 56, 'President'),
    ...signature(130, 262, 56, 'Secretary'),
    t('Office: Shivaji Chowk, Satara 415001   ·   98765 43210', 20, 276, 170, 11, { align: C }),
  ]),

  def('builder-contractor-letterhead', 'Builder and contractor letterhead', ['shop', 'everyday'], 'a4', 'Skyline with a tower crane along the foot, bold name and a running-bill letter', ['builder', 'contractor', 'civil', 'construction', 'thekedar', 'engineer', 'letter pad'], () => [
    t('KONDAVEEDU', 12, 9, 120, 46, { bold: true, font: 'condensed' }),
    t('BUILDCON', 12, 25, 120, 46, { bold: true, font: 'condensed' }),
    t('Civil contractors and engineers\nClass A, State PWD   ·   Since 1998\nNH-16, Guntur 522001\n98765 43210   ·   build@example.com', 118, 13, 80, 11, { align: R, lineHeight: 1.45 }),
    hline(12, 46, 186, 2.4),
    t('KB / GNT / 2027 / 033', 12, 53, 90, 11.5, { bold: true }),
    t('5 February 2027', 108, 53, 90, 11.5, { bold: true, align: R }),
    para('The Executive Engineer\nRoads and Buildings Division, Guntur', 12, 64, 150, 11.5),
    t('Second running bill: community hall at Ponnur', 12, 81, 186, 14, { bold: true }),
    para('Sir,\n\nWork on the community hall has reached the roof level. The quantities done up to 31 January 2027 are given below. Kindly have them measured and release the second running bill.', 12, 92, 186, 11.5, { lineHeight: 1.55 }),
    ...grid(12, 124, [12, 84, 24, 30, 36], [['1', 'Brick work in cement mortar 1:6', '148', 'cu m', '10,36,000'], ['2', 'RCC M20 in beams and columns', '62', 'cu m', '5,58,000'], ['3', 'Steel reinforcement, Fe 500', '7.4', 'tonne', '5,40,200'], ['4', 'Shuttering for roof slab', '310', 'sq m', '1,39,500']], { head: ['No.', 'Work done', 'Quantity', 'Unit', 'Amount Rs'], rowH: 9, size: 11, align: [C, LL, R, C, R] }),
    mid('Total   Rs 22,73,700', 108, 176, 88.6, 13.5, { bold: true, align: R }),
    para('The roof slab will be cast on 16 February. We request your engineer to check the steel one day before.', 12, 184, 186, 11.5),
    t('Yours faithfully,', 12, 202, 80, 11.5),
    t('M. Venkata Rao', 12, 223, 90, 12.5, { bold: true }),
    t('Managing partner', 12, 229, 90, 11),
    art(skylineArt, 12, 240, 186, 45, { name: 'Skyline with crane' }),
  ]),

  def('transport-letterhead', 'Transport company letterhead', ['shop'], 'a4', 'Lorry on a road across the top, branch phone numbers and a goods-in-transit letter', ['transport', 'truck', 'lorry', 'logistics', 'goods carrier', 'packers', 'bilty', 'letter pad'], () => [
    t('PANJNAD ROADWAYS', 12, 10, 186, 32, { bold: true, font: 'condensed', letterSpacing: 0.02 }),
    t('Full and part loads to Punjab, Delhi, Gujarat and Mumbai', 12, 23.5, 130, 12.5),
    art(lorryArt, 128, 24, 62, 22.7, { name: 'Lorry' }),
    hline(12, 46.5, 186, 1),
    hline(12, 49.5, 186, 0.9, { dash: true }),
    hline(12, 52.5, 186, 1),
    t('Transport Nagar, Ludhiana 141003', 12, 31, 110, 11.5),
    t('98765 43210   ·   GSTIN ________________', 12, 37, 110, 11.5),
    ...cells(12, 58, 186, 13, [[['Letter no.', 1, 'PNR / 212'], ['Date', 1, '9 February 2027'], ['Lorry no.', 1, 'PB 10 HK 4471'], ['GR / bilty no.', 1, '88206']]], { size: 12 }),
    para('M/s Kohinoor Hosiery Mills\nFocal Point, Ludhiana', 12, 79, 150, 12),
    t('Delay in delivery at Bhiwandi', 12, 97, 186, 15, { bold: true }),
    para('Dear Sir,\n\nYour 64 cartons of knitted goods left Ludhiana on 6 February at 9 pm. The lorry has stopped near Kota because the highway was closed after heavy rain. The road opened this morning and the lorry is moving again.\n\nWe now expect to deliver at your Bhiwandi godown on 11 February before noon. The goods are covered with two tarpaulins and are dry. Our driver, Jaswinder Singh, is on 98765 43210.\n\nWe are sorry for the trouble. No extra charge will be made for the delay.', 12, 109, 186, 12, { lineHeight: 1.6 }),
    t('For Panjnad Roadways', 128, 200, 70, 12, { align: C }),
    ...signature(128, 224, 70, 'Manager, Ludhiana', undefined, 11),
    hline(12, 244, 186, 0.6),
    ...[
      ['Delhi', 'Sanjay Gandhi\nTransport Nagar'],
      ['Ahmedabad', 'Narol Circle'],
      ['Surat', 'Ring Road'],
      ['Bhiwandi', 'Anjur Phata'],
    ].flatMap(([c, a], i) => [t(c, 12 + i * 47, 248, 45, 13, { bold: true }), t(a, 12 + i * 47, 254.5, 45, 10.5, { lineHeight: 1.3 }), t('98765 43210', 12 + i * 47, 265, 45, 11, { bold: true })]),
    t('Goods are carried at owner’s risk unless insured. Count the cartons before you sign the receipt.', 12, 276, 186, 10.5, { align: C }),
  ]),

  def('caterer-letterhead', 'Caterer letterhead and menu quote', ['shop', 'everyday'], 'a4', 'Function details at the top, menu by course and price per plate for a party or wedding', ['caterer', 'halwai', 'catering', 'menu', 'party', 'shaadi', 'plate rate', 'bhoj'], () => [
    art(clocheArt, 90, 9, 30, 21.4, { name: 'Serving dish' }),
    t('Maharaj Rasoi Caterers', 12, 32, 186, 29, { bold: true, align: C, font: 'serif', italic: true }),
    t('Pure vegetarian   ·   50 to 2,000 guests   ·   Vadodara   ·   98765 43210', 12, 45, 186, 11.5, { align: C }),
    divider(105, 51.5, 90),
    ...cells(12, 63, 186, 13, [[['For', 1.3, 'Mehul and Payal Trivedi'], ['Function', 1, 'Engagement dinner'], ['Date', 1, '20 February 2027'], ['Guests', 0.6, '180']]], { size: 11.5 }),
    ...[
      ['Welcome', ['Jaljeera and lemon mint', 'Dry fruit milk, warm', 'Corn chaat in paper cups']],
      ['Starters', ['Paneer tikka', 'Dahi ke kabab', 'Khaman with green chutney']],
      ['Main course', ['Undhiyu', 'Paneer makhani', 'Dal fry, jeera rice', 'Puri, phulka, butter naan']],
      ['Live counter', ['Pav bhaji', 'Dosa, three kinds', 'Chaat counter']],
      ['Sweets', ['Jalebi with rabdi', 'Gulab jamun', 'Basundi']],
      ['With the meal', ['Papad, pickle, salad', 'Chaas and water', 'Paan and mukhwas']],
    ].flatMap(([h, items], i) => {
      const x = 12 + (i % 2) * 95;
      const y = 84 + Math.floor(i / 2) * 39;
      return [t(h as string, x, y, 91, 15, { bold: true, font: 'serif' }), hline(x, y + 7.5, 91, 0.6), t((items as string[]).join('\n'), x + 2, y + 10, 88, 12, { lineHeight: 1.42 })];
    }),
    rbox(12, 203, 186, 24, 4, 1.2),
    t('Price per plate', 20, 207, 60, 12),
    t('Rs 420', 20, 212.5, 60, 28, { bold: true }),
    vline(84, 206, 18, 0.5),
    t('180 plates   Rs 75,600\nGST as per rule, extra\nService boys, 12   included', 92, 207, 100, 12, { lineHeight: 1.45, bold: true }),
    t('• Advance 30% to book the date, 50% one week before, rest after dinner.\n• Tell the final number of guests three days before. We cook 5% extra.\n• Crockery, tables with cover and cleaning of the area are included.', 12, 233, 186, 11.5, { lineHeight: 1.55 }),
    ...signature(12, 275, 60, 'Customer'),
    ...signature(138, 275, 60, 'Maharaj Rasoi Caterers'),
  ]),

  def('studio-letterhead', 'Photo studio letterhead', ['shop', 'everyday'], 'a4', 'Big sideways name and a camera iris: for photographers, designers and creators', ['photography', 'photographer', 'studio', 'designer', 'creative', 'video', 'letter pad'], () => [
    upright('kahani', 28, 92, 168, 104, { font: 'switzer', letterSpacing: -0.03, lineHeight: 1 }),
    upright('photo and film', 54, 142, 70, 15, { bold: false, letterSpacing: 0.08 }),
    art(irisArt, 12, 190, 34, 34, { name: 'Camera iris' }),
    t('Rhea Thomas\n98765 43210\nrhea@example.com\n\nThe Loft, 2nd floor\nPanampilly Nagar\nKochi 682036', 12, 232, 50, 11, { lineHeight: 1.45 }),
    vline(66, 12, 273, 0.5),
    t('12 February 2027', 76, 14, 122, 11.5),
    t('Hello Sana and Imran,', 76, 32, 122, 22, { bold: true }),
    para('Thank you for asking us to photograph your wedding in Kozhikode on 3 and 4 April. We loved your idea of keeping it small, by the beach, with both families cooking together.\n\nHere is what we suggest.', 76, 46, 122, 12, { lineHeight: 1.6 }),
    ...[
      ['Two days', 'Two photographers and one film maker, from getting ready to the last song.'],
      ['400 photos', 'Each one corrected by hand, in a private online album within 30 days.'],
      ['One film', 'Eight minutes, with real voices and sounds. And a one-minute version to share.'],
      ['One book', '60 pages, lay-flat, linen cover. Parents’ copies at half price.'],
    ].flatMap(([a, b], i) => [hline(76, 88 + i * 22, 122, 0.4), t(a, 76, 92 + i * 22, 36, 14, { bold: true }), t(b, 114, 92 + i * 22, 84, 11.5, { lineHeight: 1.45 })]),
    hline(76, 176, 122, 0.4),
    t('Rs 1,45,000', 76, 182, 122, 30, { bold: true }),
    t('Travel and stay for three people are extra. GST extra.', 76, 195, 122, 11.5),
    para('To hold the dates, please pay 25% by 25 February. We take only two weddings a month, so your date will be yours alone.\n\nCall me any evening after six. I would love to hear how the two of you met.', 76, 206, 122, 12, { lineHeight: 1.6 }),
    t('Warmly,', 76, 246, 60, 12),
    hline(76, 268, 60, 0.4),
    t('Rhea', 76, 270, 60, 12, { bold: true }),
  ]),

  def('gram-panchayat-letterhead', 'Gram panchayat letterhead', ['government'], 'a4', 'Hindi page for a village panchayat or ward office, with village drawing and sign blocks', ['gram panchayat', 'sarpanch', 'pradhan', 'village', 'hindi', 'gaon', 'parshad'], () => [
    art(villageArt, 14, 12, 42, 23.3, { name: 'Village' }),
    t('कार्यालय ग्राम पंचायत', 58, 10, 94, 15, { align: C }),
    t('रामपुर खुर्द', 58, 16.5, 94, 34, { align: C, bold: true }),
    t('विकास खंड ____________   जनपद ____________', 50, 32.5, 110, 12, { align: C }),
    art(villageArt, 154, 12, 42, 23.3, { name: 'Village', flipX: true }),
    hline(14, 42, 182, 0.4),
    hline(14, 43.6, 182, 1.4),
    box(14, 48, 88, 20, 0.5),
    box(108, 48, 88, 20, 0.5),
    t('सरपंच / प्रधान', 18, 50, 80, 11.5),
    t('श्रीमती सुमन देवी', 18, 56, 80, 15, { bold: true }),
    t('सचिव', 112, 50, 80, 11.5),
    t('श्री राकेश कुमार', 112, 56, 80, 15, { bold: true }),
    t('पत्रांक: ________ / 2027', 14, 74, 90, 13, { bold: true }),
    t('दिनांक: ____ / ____ / 2027', 106, 74, 90, 13, { bold: true, align: R }),
    t('सेवा में,\n        ________________________________\n        ________________________________', 14, 86, 180, 13, { lineHeight: 1.7 }),
    t('विषय:  गाँव के मुख्य मार्ग पर पाँच स्ट्रीट लाइट लगाने के संबंध में।', 14, 115, 182, 14, { bold: true }),
    t('महोदय,\n\n        निवेदन है कि ग्राम सभा की बैठक दिनांक 26.01.2027 में सर्वसम्मति से यह प्रस्ताव पास हुआ कि प्राथमिक विद्यालय से पंचायत भवन तक के मार्ग पर पाँच स्ट्रीट लाइट लगाई जाएँ। शाम के समय इस मार्ग से विद्यार्थी, महिलाएँ और बुज़ुर्ग आते-जाते हैं।\n\n        अतः आपसे अनुरोध है कि इस कार्य की स्वीकृति देने की कृपा करें। प्रस्ताव की प्रति साथ में संलग्न है।', 14, 127, 182, 14, { lineHeight: 1.75 }),
    t('भवदीय / भवदीया', 130, 212, 60, 13, { align: C }),
    hline(20, 246, 60, 0.4),
    t('सचिव\nग्राम पंचायत (मुहर)', 20, 248, 60, 12, { align: C, lineHeight: 1.5 }),
    hline(130, 246, 60, 0.4),
    t('सरपंच / प्रधान\nग्राम पंचायत (मुहर)', 130, 248, 60, 12, { align: C, lineHeight: 1.5 }),
    hline(14, 272, 182, 0.5),
    t('पंचायत भवन, रामपुर खुर्द     मो. 98765 43210     समय: 10 से 5 बजे', 14, 276, 182, 12, { align: C }),
  ]),

  def('housing-society-letterhead', 'Housing society letterhead', ['everyday'], 'a4', 'Row of buildings over the name, committee wing by wing, and a notice to members', ['RWA', 'society', 'apartment', 'flats', 'committee', 'letter pad', 'association'], () => [
    art(blocksArt, 12, 10, 186, 29.4, { name: 'Row of buildings' }),
    t('Palm Grove Residents’ Association', 12, 43, 186, 25, { bold: true, align: C }),
    t('Sector 21, Kharghar, Navi Mumbai 410210   ·   Reg. No. ________', 12, 54, 186, 11.5, { align: C }),
    fill(12, 62, 186, 8.5),
    mid('office@example.com        98765 43210        Office: 9 am to 1 pm', 14, 66.3, 182, 11, { bold: true, color: WHITE, align: C }),
    t('PGRA / 2027 / 07', 12, 77, 90, 11.5, { bold: true }),
    t('10 February 2027', 108, 77, 90, 11.5, { bold: true, align: R }),
    t('To all members: painting of the buildings', 12, 90, 186, 17, { bold: true }),
    para('Dear members,\n\nThe general body meeting of 31 January approved the painting and waterproofing of all four wings. Work begins on Monday, 22 February and will take about ten weeks. Please see the dates for your wing.', 12, 102, 186, 12, { lineHeight: 1.55 }),
    ...grid(12, 138, [30, 52, 52, 52], [['Wing A', '22 Feb to 10 Mar', 'Ashok Rane, 1201', '98765 43210'], ['Wing B', '11 Mar to 28 Mar', 'Leena Fernandes, 304', '98765 43210'], ['Wing C', '29 Mar to 14 Apr', 'S. Krishnan, 702', '98765 43210'], ['Wing D', '15 Apr to 2 May', 'Harpreet Gill, 105', '98765 43210']], { head: ['Wing', 'Dates', 'Member in charge', 'Mobile'], rowH: 9.5, size: 11.5, bold: [0] }),
    para('• Remove plants, shoe racks and dish cables from the outer walls.\n• Keep windows closed between 9 am and 6 pm while your side is painted.\n• Park in the open ground on the days marked on the notice board.\n• Painters carry a card with a photo. Do not let in anyone without it.', 12, 193, 186, 12, { lineHeight: 1.65 }),
    t('We thank you for your patience. Your home will look new again.', 12, 226, 186, 12),
    ...signature(12, 258, 52, 'Chairperson', undefined, 11),
    ...signature(79, 258, 52, 'Secretary', undefined, 11),
    ...signature(146, 258, 52, 'Treasurer', undefined, 11),
    hline(12, 276, 186, 0.6),
    t('Save water. Keep wet and dry waste apart. Lift helpline is on the board in every lobby.', 12, 279, 186, 10.5, { align: C }),
  ]),

  def('boutique-letterhead', 'Boutique letterhead', ['shop', 'everyday'], 'a4', 'Hand-drawn flowers in two corners for a boutique, florist, parlour or home baker', ['boutique', 'salon', 'beauty parlour', 'florist', 'tailor', 'bakery', 'floral', 'phool'], () => [
    art(sprayArt, 8, 8, 64, 64, { name: 'Flowers' }),
    art(sprayArt, 138, 225, 64, 64, { name: 'Flowers', flipX: true, flipY: true }),
    t('Gulnaar', 70, 16, 128, 50, { font: 'serif', italic: true, align: R }),
    t('BOUTIQUE AND HAND EMBROIDERY', 70, 37, 128, 11, { letterSpacing: 0.14, align: R }),
    t('Hazratganj, Lucknow   ·   98765 43210', 70, 43.5, 128, 11.5, { align: R }),
    t('15 February 2027', 78, 62, 120, 12, { align: R, font: 'serif' }),
    t('Dear Mrs. Kapoor,', 24, 82, 160, 15, { font: 'serif', italic: true }),
    para('Your daughter’s lehenga is ready for the first trial. The chikankari on the border took a little longer than we had planned, but we are very happy with how it has come out.\n\nPlease come on any day from 18 to 21 February, between 11 am and 7 pm. Kindly bring the blouse you would like us to match and the heels she will wear, so that we can fix the length.\n\nThe dupatta will be dyed after the trial. Everything will be packed and ready by 2 March, a full week before the function.', 24, 94, 162, 12.5, { font: 'serif', lineHeight: 1.7 }),
    t('With love,', 24, 186, 80, 12.5, { font: 'serif' }),
    t('Zoya Rizvi', 24, 205, 80, 16, { font: 'serif', italic: true, bold: true }),
    hline(24, 224, 90, 0.4),
    t('Order no. 0318', 24, 228, 90, 11.5, { bold: true }),
    t('Lehenga, blouse, dupatta\nAdvance received\nTo pay on delivery', 24, 235, 60, 11.5, { lineHeight: 1.6 }),
    t('Rs 18,500\nRs 8,000\nRs 10,500', 84, 235, 30, 11.5, { lineHeight: 1.6, align: R }),
    t('Open 11 to 8. Closed on Tuesday.', 24, 272, 108, 11, { italic: true, font: 'serif' }),
  ]),
];

/* ---------------- resumes ---------------- */

const head1 = (s: string, x: number, y: number, w: number) => [t(s, x, y, w, 12, { bold: true, letterSpacing: 0.1 }), hline(x, y + 6.2, w, 0.5)];

const RESUMES: CanvasTemplate[] = [
  def('resume-simple-ats', 'Simple one-column resume', ['student', 'everyday'], 'a4', 'Plain, clean and easy for job portals to read: skills, work, projects, studies', ['CV', 'ATS', 'biodata', 'naukri', 'job', 'software', 'one page'], () => [
    t('Karthik Subramaniam', 16, 13, 178, 27, { bold: true, font: 'serif' }),
    t('Accountant, 4 years of experience   ·   Chennai', 16, 25, 178, 12.5),
    t('98765 43210   ·   karthik@example.com', 16, 31, 178, 11.5),
    ...head1('SUMMARY', 16, 42, 178),
    para('Accountant with four years in a trading company and a CA office. Handles day books, GST returns, TDS and month-end closing for a turnover of Rs 18 crore. Quick with Tally and Excel.', 16, 51, 178, 11.5),
    ...head1('SKILLS', 16, 74, 178),
    para('Tally Prime, Excel (pivot tables, lookups), GST returns, TDS, bank reconciliation, payroll, stock accounts, English and Tamil typing', 16, 83, 178, 11.5),
    ...head1('WORK', 16, 100, 178),
    t('Senior Accounts Assistant, Marina Traders', 16, 109, 130, 12, { bold: true }),
    t('2024 to now', 144, 109, 50, 11.5, { align: R }),
    para('•  Closed the monthly accounts by the 5th, earlier it was the 15th\n•  Filed GST returns for three branches with no late fee in two years\n•  Found old credit notes worth Rs 2.4 lakh and recovered them', 18, 115, 176, 11.5),
    t('Accounts Assistant, R. Natarajan and Co.', 16, 137, 130, 12, { bold: true }),
    t('2022 to 2024', 144, 137, 50, 11.5, { align: R }),
    para('•  Kept books for 14 small shops and two clinics\n•  Prepared papers for 30 income tax returns each season', 18, 143, 176, 11.5),
    ...head1('STUDIES', 16, 161, 178),
    t('B.Com., Presidency Evening College, Chennai', 16, 170, 140, 12, { bold: true }),
    t('2022,  74%', 144, 170, 50, 11.5, { align: R }),
    t('Class 12, Commerce, State Board', 16, 177, 140, 12, { bold: true }),
    t('2019,  88%', 144, 177, 50, 11.5, { align: R }),
    ...head1('CERTIFICATES', 16, 189, 178),
    para('•  Tally Prime with GST, six months, 2022\n•  Advanced Excel, 40 hours, 2023', 18, 198, 176, 11.5),
    ...head1('MORE ABOUT ME', 16, 216, 178),
    para('Languages: Tamil, English, basic Hindi\nInterests: district-level carrom player, volunteer at the local library\nReady to move to: Bengaluru, Coimbatore, Hyderabad\nNotice period: 30 days', 16, 225, 178, 11.5, { lineHeight: 1.6 }),
    t('References will be given when asked.', 16, 262, 178, 11, { italic: true, font: 'serif' }),
  ]),

  def('resume-fresher', 'Fresher resume with photo', ['student'], 'a4', 'For a first job: big headline, photo, marks, projects, training and declaration', ['CV', 'fresher', 'first job', 'campus', 'ITI', 'diploma', 'B.Tech', 'biodata'], () => [
    rbox(10, 10, 190, 50, 6, 1.1),
    rbox(160, 15, 34, 40, 2, 0.6),
    art(personArt(), 168, 23, 18, 22.5, { name: 'Photo' }),
    t('Photo', 160, 48, 34, 10, { align: C }),
    t('Sneha Mahato', 17, 15, 138, 32, { bold: true }),
    t('Diploma in Electrical Engineering, 2027', 17, 29.5, 138, 13),
    t('98765 43210     sneha@example.com\nBistupur, Jamshedpur, Jharkhand', 17, 40, 138, 11.5, { lineHeight: 1.45 }),
    t('I am looking for a first job in electrical maintenance or panel work, where I can use my shop-floor training and keep learning.', 10, 66, 190, 13, { lineHeight: 1.45, italic: true, font: 'serif' }),
    t('Marks', 10, 84, 60, 15, { bold: true }),
    ...grid(10, 92, [72, 62, 28, 28], [['Diploma, Electrical', 'Govt. Polytechnic, Adityapur', '2027', '81%'], ['Class 12, Science', 'Model School, Sakchi', '2024', '76%'], ['Class 10', 'Model School, Sakchi', '2022', '89%']], { head: ['Course', 'School or college', 'Year', 'Marks'], rowH: 8.6, size: 11, align: [LL, LL, C, C], bold: [0] }),
    t('What I can do', 10, 134, 90, 15, { bold: true }),
    ...[
      ['House and panel wiring', 5],
      ['Motor and starter testing', 4],
      ['Reading circuit drawings', 4],
      ['AutoCAD Electrical', 3],
      ['Excel and email', 4],
    ].flatMap(([s, n], i) => [mid(s as string, 10, 146 + i * 8.4, 56, 11.5), ...[0, 1, 2, 3, 4].map((k) => icon('ellipse', 68 + k * 6, 144 + i * 8.4, 4, 4, { fill: k < (n as number) ? BLACK : '', stroke: BLACK, strokeW: 0.5 }))]),
    t('Training', 112, 134, 80, 15, { bold: true }),
    para('Steel plant, Jamshedpur: 6 weeks, June 2026\nHelped the crew check 40 motors and replace two starters. Learned lock-out safety.', 112, 142, 88, 11.5),
    para('Solar installer course: 80 hours, 2025', 112, 172, 88, 11.5),
    hline(10, 190, 190, 0.5),
    t('Projects', 10, 194, 60, 15, { bold: true }),
    para('Water tank controller.  Built a low-cost circuit that starts and stops the pump. Used in our hostel.\nEnergy check of our college.  Measured 60 rooms with three friends. Saved Rs 9,000 a month.', 10, 202, 190, 11.5, { lineHeight: 1.55 }),
    t('Also', 10, 224, 60, 15, { bold: true }),
    para('Captain of the kabaddi team   ·   NCC “B” certificate   ·   Hindi, English, Bengali   ·   Two-wheeler licence', 10, 232, 190, 11.5),
    hline(10, 250, 190, 0.5),
    t('I declare that the details given above are true.', 10, 255, 190, 11),
    t('Place: Jamshedpur\nDate: ____ / ____ / 2027', 10, 266, 80, 11, { lineHeight: 1.5 }),
    ...signature(140, 275, 60, 'Sneha Mahato'),
  ]),

  def('resume-executive', 'Manager resume with timeline', ['everyday'], 'a4', 'Results in big numbers at the top and a career line down the page for senior jobs', ['CV', 'executive', 'manager', 'senior', 'experienced', 'timeline', 'sales'], () => {
    const jobs: [string, string, string, string][] = [
      ['2021 to now', 'Regional Sales Head', 'Suraksha Home Appliances, Jaipur', '•  Leads 42 people in Rajasthan and western UP\n•  Took sales from Rs 31 crore to Rs 74 crore in five years\n•  Opened 118 new dealers, 90% still active'],
      ['2016 to 2021', 'Area Sales Manager', 'Coolbreeze Fans, Ajmer', '•  Best area in the north zone, three years in a row\n•  Cut dealer dues over 90 days from 22% to 6%'],
      ['2012 to 2016', 'Sales Officer', 'Coolbreeze Fans, Kota', '•  Built the Hadoti market from 9 dealers to 47\n•  Trained 12 new officers, five are now managers'],
      ['2009 to 2012', 'Sales Trainee', 'Shakti Pumps and Motors, Kota', '•  Sold to farmers and hardware shops in 60 villages'],
    ];
    return [
      t('Devendra Singh Rathore', 10, 10, 190, 32, { bold: true }),
      t('Sales leader in home appliances, 17 years', 10, 24, 120, 14),
      t('98765 43210   ·   devendra@example.com   ·   Jaipur', 10, 31.5, 190, 11.5),
      ...[
        ['Rs 74 cr', 'yearly sales handled'],
        ['42', 'people in the team'],
        ['118', 'dealers added'],
        ['2.4 x', 'growth in five years'],
      ].flatMap(([n, l], i) => [hline(10 + i * 48.3, 42, 45, 1.6), t(n, 10 + i * 48.3, 45, 45, 24, { bold: true, font: 'condensed' }), t(l, 10 + i * 48.3, 55.5, 45, 11)]),
      vline(51.5, 72, 106, 0.9),
      ...jobs.flatMap(([y, r, c, d], i) => {
        const top = [70, 108, 142, 176][i];
        return [t(y, 10, top + 0.8, 37, 11.5, { bold: true, align: R }), icon('ellipse', 49, top + 0.8, 5, 5, { fill: i ? WHITE : BLACK, stroke: BLACK, strokeW: 0.9 }), t(r, 59, top, 141, 14, { bold: true }), t(c, 59, top + 6.2, 141, 11.5, { italic: true, font: 'serif' }), para(d, 59, top + 12.6, 141, 11.5)];
      }),
      ...head1('STUDIES', 10, 204, 91),
      para('MBA (Marketing), Univ. of Kota, 2009\nB.Sc., Govt. College, Bundi, 2007', 10, 213, 91, 11.5),
      ...head1('STRENGTHS', 109, 204, 91),
      para('Dealer networks, team building, credit control, price planning, launch of new products', 109, 213, 91, 11.5),
      ...head1('AWARDS', 10, 232, 91),
      para('Chairman’s Award, 2024\nBest Zone, 2018, 2019 and 2020', 10, 241, 91, 11.5),
      ...head1('LANGUAGES AND TRAVEL', 109, 232, 91),
      para('Hindi, English, Rajasthani\nTravels 12 days a month. Open to moving.', 109, 241, 91, 11.5),
      hline(10, 262, 190, 0.5),
      t('Notice period 60 days. Two references from past managers on request.', 10, 266, 190, 11.5),
    ];
  }),

  def('resume-teacher', 'Teacher resume', ['teacher', 'student'], 'a4', 'Subjects and classes taught, B.Ed. and TET, results of your students and activities', ['CV', 'teacher', 'shikshak', 'B.Ed', 'TET', 'school job', 'tutor'], () => [
    art(strokes('40 40', 'M4 12 L20 5 L36 12 L20 19Z M10 15 V25 C14 30 26 30 30 25 V15 M36 12 V24', 2), 92, 9, 26, 26, { name: 'Cap' }),
    t('Farzana Begum', 10, 35, 190, 31, { align: C, font: 'serif', bold: true }),
    t('Teacher of Mathematics, Classes 6 to 10', 10, 48.5, 190, 13.5, { align: C }),
    t('98765 43210   ·   farzana@example.com   ·   Aliganj, Bareilly', 10, 55.5, 190, 11.5, { align: C }),
    hline(10, 65, 190, 0.5),
    vline(78, 65, 192, 0.5),
    ...[
      ['I teach', 'Mathematics\nScience (to Class 8)\nReasoning'],
      ['Qualified', 'M.Sc. Mathematics, 2017\nB.Ed., 2019\nState TET, paper 2, 2020'],
      ['Languages', 'Hindi, Urdu, English'],
      ['In the class', 'Smart board\nMaths kits and models\nWorksheets made by me\nRemedial groups'],
      ['Training', 'Foundational numeracy, 5 days, 2024\nChild safety, 2 days, 2025'],
    ].reduce<{ y: number; els: El[] }>((a, [h, v]) => ({ y: a.y + 15 + lh(11.5, v.split('\n').length + (h === 'Training' ? 1 : 0), 1.5), els: [...a.els, t(h, 10, a.y, 64, 14, { bold: true, font: 'serif' }), para(v, 10, a.y + 7, 64, 11.5)] }), { y: 71, els: [] }).els,
    t('Results', 86, 71, 110, 14, { bold: true, font: 'serif' }),
    ...[
      ['100%', 'pass in Class 10\nboard, two years'],
      ['81', 'average marks\nof my class'],
      ['9', 'students at the\nState Olympiad'],
    ].flatMap(([n, l], i) => [t(n, 86 + i * 39, 79, 37, 26, { bold: true }), t(l, 86 + i * 39, 90, 37, 10.5, { lineHeight: 1.3 })]),
    hline(86, 104, 114, 0.5),
    t('Work', 86, 108, 110, 14, { bold: true, font: 'serif' }),
    t('Noor Public School, Bareilly', 86, 117, 114, 12.5, { bold: true }),
    t('Maths teacher, 2021 to now', 86, 123, 114, 11.5),
    para('•  Four sections of Classes 8 to 10, 160 students\n•  Started a Saturday maths club, now 60 members\n•  In charge of the school exam cell since 2023', 86, 129, 114, 11.5),
    t('Little Flower Junior School, Pilibhit', 86, 152, 114, 12.5, { bold: true }),
    t('Assistant teacher, 2019 to 2021', 86, 158, 114, 11.5),
    para('•  Taught maths and science to Classes 5 to 7\n•  Made 90 short video lessons in the lockdown', 86, 164, 114, 11.5),
    hline(86, 181, 114, 0.5),
    t('What I believe', 86, 185, 110, 14, { bold: true, font: 'serif' }),
    t('Every child can do maths if the first step is small enough. I begin with things they can hold, then a picture, and only then the sum on the board.', 86, 194, 114, 12.5, { italic: true, font: 'serif', lineHeight: 1.5 }),
    hline(86, 219, 114, 0.5),
    t('Beyond lessons', 86, 223, 110, 14, { bold: true, font: 'serif' }),
    para('Morning assembly, annual day, kho-kho coach, parent meetings, and the school’s rain-water project', 86, 231, 114, 11.5),
    hline(10, 257, 190, 0.5),
    t('Date: ____ / ____ / 2027', 10, 268, 80, 11.5),
    ...signature(140, 273, 60, 'Farzana Begum'),
  ]),

  def('hindi-job-biodata', 'Hindi job biodata', ['everyday', 'student'], 'a4', 'नौकरी के लिए बायोडाटा: photo, details line by line, marks table and declaration', ['biodata', 'hindi resume', 'naukri', 'bayodata', 'job', 'driver', 'guard', 'helper'], () => {
    const rows = [['नाम', 'राजेश कुमार यादव'], ['पिता का नाम', 'श्री रामलाल यादव'], ['जन्म तिथि', '14 अगस्त 2001'], ['लिंग', 'पुरुष'], ['वैवाहिक स्थिति', 'अविवाहित'], ['भाषा', 'हिंदी, भोजपुरी, सामान्य अंग्रेज़ी'], ['मोबाइल', '98765 43210'], ['पता', 'ग्राम बिशुनपुर, पोस्ट सैदपुर, ज़िला गाज़ीपुर']];
    return [
      ...doubleFrame(210, 297, 9, 0.8, 0.35, 1.5),
      t('बायोडाटा', 20, 16, 170, 34, { bold: true, align: C }),
      divider(105, 33, 76),
      box(154, 44, 36, 44, 0.7),
      t('फोटो', 154, 62, 36, 13, { align: C }),
      ...rows.flatMap(([a, b], i) => [t(a, 20, 45 + i * 9.4, 38, 14), t(':', 58, 45 + i * 9.4, 5, 14), t(b, 64, 45 + i * 9.4, i < 5 ? 88 : 126, 14, { bold: true })]),
      fill(20, 123, 170, 9.5),
      t('शैक्षिक योग्यता', 24, 125.2, 120, 15, { bold: true, color: WHITE }),
      ...grid(20, 132.5, [44, 66, 30, 30], [['हाई स्कूल', 'यू.पी. बोर्ड', '2017', '68%'], ['इंटरमीडिएट', 'यू.पी. बोर्ड', '2019', '61%'], ['आई.टी.आई.', 'इलेक्ट्रीशियन ट्रेड', '2021', '74%']], { head: ['परीक्षा', 'बोर्ड / संस्थान', 'वर्ष', 'अंक'], rowH: 9, headH: 9, size: 13, align: [LL, LL, C, C] }),
      fill(20, 175, 170, 9.5),
      t('कार्य अनुभव', 24, 177.2, 120, 15, { bold: true, color: WHITE }),
      t('•  विद्युत सहायक, ओम इलेक्ट्रिकल्स, वाराणसी: 2 वर्ष\n•  मशीन ऑपरेटर, धागा मिल, सूरत: 1 वर्ष 6 माह', 22, 187, 166, 14, { lineHeight: 1.65 }),
      fill(20, 207, 170, 9.5),
      t('अन्य जानकारी', 24, 209.2, 120, 15, { bold: true, color: WHITE }),
      t('•  दोपहिया और चारपहिया लाइसेंस\n•  कंप्यूटर का सामान्य ज्ञान, वायरिंग और मोटर रिपेयर', 22, 219, 166, 14, { lineHeight: 1.65 }),
      t('मैं घोषणा करता हूँ कि ऊपर दी गई सभी जानकारी सत्य है।', 20, 241, 170, 13.5),
      t('दिनांक: ____ / ____ / 2027\nस्थान: ______________', 20, 259, 80, 13, { lineHeight: 1.6 }),
      hline(136, 268, 54, 0.4),
      t('हस्ताक्षर', 136, 270, 54, 13, { align: C, bold: true }),
    ];
  }),

  def('job-cover-letter', 'Job cover letter', ['everyday', 'student'], 'a4', 'One-page letter to send with your resume, with a side note of what you bring', ['cover letter', 'application letter', 'naukri', 'job', 'aavedan', 'HR'], () => [
    fill(10, 10, 22, 22),
    mid('PN', 10, 21, 22, 26, { bold: true, color: WHITE, align: C, font: 'serif' }),
    t('Pooja Narayanan', 38, 11, 160, 26, { bold: true, font: 'serif' }),
    t('Store manager   ·   98765 43210   ·   pooja@example.com   ·   Mysuru', 38, 24, 160, 11.5),
    hline(10, 40, 190, 0.6),
    t('16 February 2027', 10, 48, 90, 12),
    para('The HR Manager\nChamundi Silk House\nBengaluru 560001', 10, 58, 120, 12),
    t('Application for the post of Showroom Manager', 10, 82, 190, 15, { bold: true }),
    para('Dear Ms. Hegde,\n\nI read your advertisement of 14 February and I would like to apply. For the last six years I have run a two-floor saree shop in Mysuru, with 14 staff and about 150 customers a day.\n\nIn that time our sales grew every year, even when a big mall opened next door. I did it by training the staff to listen first, keeping the fast-moving designs in stock, and calling back every customer whose order was late.\n\nI know silk, I know the wedding season, and I know how to keep a team cheerful at nine in the evening. I would be glad to bring this to your new Jayanagar showroom.\n\nMy resume is attached. May I meet you in the last week of February?', 10, 94, 122, 12, { lineHeight: 1.6 }),
    rbox(142, 96, 58, 124, 5, 1),
    t('What I bring', 148, 102, 48, 14, { bold: true, font: 'serif' }),
    ...[
      ['6 years', 'running a busy saree shop'],
      ['14 staff', 'hired, trained and led'],
      ['Rs 5.2 cr', 'yearly sales'],
      ['4', 'languages: Kannada, Tamil, Hindi, English'],
    ].flatMap(([n, l], i) => [t(n, 148, 114 + i * 26, 48, 20, { bold: true }), t(l, 148, 122.5 + i * 26, 47, 11, { lineHeight: 1.35 })]),
    t('Yours sincerely,', 10, 234, 80, 12),
    t('Pooja Narayanan', 10, 257, 100, 14, { bold: true, font: 'serif' }),
    hline(10, 272, 190, 0.6),
    t('Attached: resume, photo, two letters of reference', 10, 276, 190, 11),
  ]),
];

/* ---------------- planners ---------------- */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const daysIn = (m: number, y = 2027) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
/** Weekday of the 1st, Monday = 0. */
const firstDay = (m: number, y = 2027) => (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;

/** Rings of 31 cells: one ring for each habit. */
function habitRing(rings: number) {
  let d = '';
  const r0 = 42;
  const step = 8.2;
  for (let k = 0; k <= rings; k += 1) {
    const r = r0 + k * step;
    d += `M100 ${100 - r} A${r} ${r} 0 1 1 99.9 ${100 - r}Z `;
  }
  for (let i = 0; i < 31; i += 1) {
    const a = (i / 31) * Math.PI * 2 - Math.PI / 2;
    d += `M${(100 + r0 * Math.cos(a)).toFixed(2)} ${(100 + r0 * Math.sin(a)).toFixed(2)}L${(100 + (r0 + rings * step) * Math.cos(a)).toFixed(2)} ${(100 + (r0 + rings * step) * Math.sin(a)).toFixed(2)}`;
  }
  return strokes('200 200', d, 0.45);
}

const PLANNERS: CanvasTemplate[] = [
  def('year-calendar-2027', 'Calendar 2027, one page', ['everyday', 'teacher', 'shop', 'government'], 'a4', 'All twelve months of 2027 with Sundays marked and room for your own dates', ['calendar', '2027', 'year planner', 'wall calendar', 'panchang', 'chhutti', 'holiday'], () => {
    const els: El[] = [
      t('2027', 10, 6, 120, 84, { bold: true, font: 'condensed', lineHeight: 1 }),
      ...field('My big goal this year', 92, 13, 108, 12, { bold: true }),
      ...field('Birthdays', 92, 23, 108, 12),
      hline(92, 35, 108, 0.35),
    ];
    for (let m = 0; m < 12; m += 1) {
      const x = 10 + (m % 3) * 65;
      const y = 44 + Math.floor(m / 3) * 52;
      const cw = 60 / 7;
      els.push(t(MONTHS[m], x, y, 60, 15, { bold: true }), hline(x, y + 7.3, 60, 0.9));
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => els.push(t(d, x + i * cw, y + 8.6, cw, 10, { align: C, bold: i === 6 })));
      // One text per weekday column keeps the month easy to edit.
      const f = firstDay(m);
      for (let c = 0; c < 7; c += 1) {
        const col: string[] = [];
        for (let w = 0; w < 6; w += 1) {
          const day = w * 7 + c - f + 1;
          col.push(day >= 1 && day <= daysIn(m) ? `${day}` : '');
        }
        if (col.some(Boolean)) els.push(t(col.join('\n'), x + c * cw - 0.5, y + 13.6, cw + 1, 11, { align: C, lineHeight: 1.5, bold: c === 6 }));
      }
    }
    els.push(
      hline(10, 254, 190, 1),
      t('National holidays', 10, 258, 60, 12, { bold: true }),
      t('26 January, Republic Day\n15 August, Independence Day\n2 October, Gandhi Jayanti', 10, 265, 66, 11, { lineHeight: 1.45 }),
      t('Our other holidays', 84, 258, 60, 12, { bold: true }),
      hline(84, 271, 54, 0.35),
      hline(84, 278.5, 54, 0.35),
      hline(146, 271, 54, 0.35),
      hline(146, 278.5, 54, 0.35)
    );
    return els;
  }),

  def('month-planner-big-boxes', 'Month planner, big boxes', ['everyday', 'teacher', 'shop'], 'a4-land', 'March 2027 on a wide page with week numbers and a side strip: change the dates to reuse', ['monthly planner', 'calendar', 'maasik', 'schedule', 'content plan', 'March'], () => {
    const m = 2;
    const x = 20;
    const y = 36;
    const cw = 31;
    const rh = 32;
    const els: El[] = [
      t('March', 10, 7, 120, 50, { bold: true, font: 'serif', italic: true }),
      t('2027', 232, 11, 55, 34, { align: R, font: 'serif' }),
      ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => t(d, x + i * cw, 29.5, cw, 11.5, { align: C, bold: true })),
      ...table(x, y, Array.from({ length: 7 }, () => cw), rh, 5),
    ];
    for (let d = 1; d <= daysIn(m); d += 1) {
      const k = d + firstDay(m) - 1;
      els.push(t(`${d}`, x + (k % 7) * cw + 1.5, y + Math.floor(k / 7) * rh + 1, 14, 17, { bold: true, font: 'serif' }));
    }
    for (let w = 0; w < 5; w += 1) els.push(upright(`Week ${9 + w}`, 14.5, y + w * rh + rh / 2, 30, 10.5, { bold: false }));
    els.push(
      rbox(243, 36, 44, 74, 3, 0.8),
      t('Must do', 247, 39, 36, 13, { bold: true, font: 'serif' }),
      ...ticks(['', '', '', '', '', '', ''], 247, 49, 8, 8.3, 10, { s: 4 }),
      ...Array.from({ length: 7 }, (_, i) => hline(253, 53 + i * 8.3, 30, 0.35)),
      rbox(243, 115, 44, 81, 3, 0.8),
      t('Bills to pay', 247, 118, 36, 13, { bold: true, font: 'serif' }),
      ...ticks(['Electricity', 'Rent', 'Phone, net', 'School fee', 'EMI', ''], 247, 129, 38, 11, 12, { s: 4.6 }),
      hline(254, 188.5, 29, 0.35)
    );
    return els;
  }),

  def('week-planner-columns', 'Week planner', ['everyday', 'student', 'teacher'], 'a4-land', 'Seven days side by side with the day’s three jobs, notes, water and mood', ['weekly planner', 'saptahik', 'schedule', 'to do', 'routine', 'desk planner'], () => {
    const D = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    return [
      t('This week', 10, 8, 90, 34, { bold: true }),
      ...field('From', 108, 14, 50, 12),
      ...field('to', 162, 14, 44, 12),
      ...field('One thing that matters most', 10, 27, 277, 13, { bold: true }),
      ...D.flatMap((d, i) => {
        const w = 37.5;
        const x = 10 + i * (w + 2.42);
        const end = i > 4;
        return [
          rbox(x, 38, w, 126, 3, 0.8),
          ...(end ? [rbox(x + 3, 42, 22, 9, 2, 0.9), mid(d, x + 3, 46.5, 22, 14, { bold: true, align: C })] : [fill(x + 3, 42, 22, 9), mid(d, x + 3, 46.5, 22, 14, { bold: true, align: C, color: WHITE })]),
          hline(x + 27, 51, 7.5, 0.4),
          ...[0, 1, 2].flatMap((k) => [box(x + 3, 56.5 + k * 9, 4.4, 4.4, 0.5), hline(x + 9.4, 61 + k * 9, w - 12.4, 0.35)]),
          hline(x, 84.5, w, 0.35, { dash: true }),
          ...Array.from({ length: 7 }, (_, k) => hline(x + 3, 94 + k * 8, w - 6, 0.35)),
          t('Water', x + 3, 145.5, 20, 9.5),
          ...Array.from({ length: 8 }, (_, k) => icon('ellipse', x + 3 + k * 4, 151, 3.2, 3.2, { fill: '', stroke: BLACK, strokeW: 0.4 })),
          t('Steps ________', x + 3, 157, w - 6, 9.5),
        ];
      }),
      rbox(10, 168, 90, 31, 3, 0.8),
      t('Calls and messages', 14, 171, 80, 12, { bold: true }),
      ...writingLines(14, 183, 82, 2, 8),
      rbox(103.5, 168, 90, 31, 3, 0.8),
      t('Buy', 107.5, 171, 80, 12, { bold: true }),
      ...writingLines(107.5, 183, 82, 2, 8),
      rbox(197, 168, 90, 31, 3, 0.8),
      t('Next week', 201, 171, 80, 12, { bold: true }),
      ...writingLines(201, 183, 82, 2, 8),
    ];
  }),

  def('priority-matrix', 'Priority matrix', ['everyday', 'student', 'government'], 'a4', 'Sort the day’s work into four squares: do now, plan, hand over, drop', ['to do list', 'urgent important', 'matrix', 'time management', 'kaam', 'productivity'], () => {
    const q = [
      ['1', 'Do now', 'Urgent and important'],
      ['2', 'Plan a day', 'Important, not urgent'],
      ['3', 'Give to someone', 'Urgent, not important'],
      ['4', 'Leave it', 'Neither'],
    ];
    return [
      t('What comes first?', 10, 9, 130, 31, { bold: true }),
      ...field('Date', 150, 14, 50, 12),
      t('URGENT', 24, 30, 87, 12, { bold: true, align: C, letterSpacing: 0.2 }),
      t('NOT URGENT', 113, 30, 87, 12, { bold: true, align: C, letterSpacing: 0.2 }),
      upright('IMPORTANT', 15.5, 84, 90, 12, { letterSpacing: 0.2 }),
      upright('NOT IMPORTANT', 15.5, 181, 90, 12, { letterSpacing: 0.2 }),
      ...q.flatMap(([n, h, s], i) => {
        const x = 22 + (i % 2) * 90;
        const y = 37 + Math.floor(i / 2) * 97;
        return [box(x, y, 88, 95, i === 0 ? 1.8 : 0.7), t(n, x + 4, y + 2, 14, 38, { bold: true, font: 'serif' }), t(h, x + 19, y + 4, 66, 17, { bold: true }), t(s, x + 19, y + 11.5, 66, 11), ...Array.from({ length: 8 }, (_, k) => [box(x + 5, y + 22 + k * 8.8, 4, 4, 0.45), hline(x + 11.5, y + 26.2 + k * 8.8, 71, 0.35)]).flat()];
      }),
      ...field('From square 2, I will start today with', 22, 236, 178, 12, { bold: true }),
      ...field('From square 3, I will ask', 22, 246, 110, 12),
      ...field('by', 136, 246, 64, 12),
      t('At the end of the day', 22, 259, 80, 12, { bold: true }),
      ...ticks(['All of square 1 done', 'Half done', 'Moved to tomorrow'], 22, 267.5, 50, 0, 12, { dx: 58, s: 4.4 }),
      t('Most people live in squares 1 and 3. Good days are spent in square 2.', 22, 277, 178, 11.5, { italic: true, font: 'serif' }),
    ];
  }),

  def('habit-ring', 'Habit ring for a month', ['everyday', 'student'], 'a4', 'Six habits round a circle: shade one cell a day and watch the ring fill', ['habit tracker', 'aadat', 'routine', 'exercise', 'yoga', 'goal', 'monthly'], () => {
    const S = 178;
    const cx = 105;
    const cy = 126;
    const k = S / 200;
    return [
      t('My Habit Ring', 10, 9, 190, 32, { bold: true, align: C, font: 'casual' }),
      t('Shade a cell each day you do it', 10, 23, 190, 12.5, { align: C }),
      art(habitRing(6), cx - S / 2, cy - S / 2, S, S, { name: 'Ring', locked: true }),
      ...Array.from({ length: 31 }, (_, i) => {
        const a = ((i + 0.5) / 31) * Math.PI * 2 - Math.PI / 2;
        const r = 97.2 * k;
        return mid(`${i + 1}`, cx + r * Math.cos(a) - 5, cy + r * Math.sin(a), 10, 10, { align: C, bold: true });
      }),
      t('Month', cx - 30, cy - 15, 60, 12, { align: C }),
      hline(cx - 24, cy + 2, 48, 0.5),
      t('2027', cx - 30, cy + 5, 60, 24, { align: C, bold: true, font: 'condensed' }),
      t('Ring 1 is the outer one', 10, 221, 190, 11, { align: C }),
      ...['Walk 30 minutes', 'Read 10 pages', 'Drink 8 glasses of water', 'No phone after 10 pm', 'Save Rs 100', ''].flatMap((h, i) => {
        const x = 10 + (i % 2) * 97;
        const y = 230 + Math.floor(i / 2) * 13;
        return [rbox(x, y, 93, 11, 3, 0.7), icon('ellipse', x + 2, y + 1.7, 7.6, 7.6), mid(`${i + 1}`, x + 2, y + 5.5, 7.6, 11.5, { bold: true, color: WHITE, align: C }), ...(h ? [mid(h, x + 13, y + 5.5, 60, 12)] : []), mid('___ / 31', x + 70, y + 5.5, 21, 11, { align: R })];
      }),
      ...field('My reward when the ring is full', 10, 275, 190, 12, { bold: true }),
    ];
  }),

  def('monthly-budget-sheet', 'Monthly budget sheet', ['everyday', 'shop'], 'a4', 'Family money plan: income, fixed bills, daily spending, savings and what is left', ['budget', 'ghar kharch', 'hisab', 'bachat', 'expense', 'savings', 'family'], () => {
    const list = (title: string, items: string[], x: number, y: number, w: number) => [...bar(title, x, y, w, 8, 12), ...table(x, y + 8, [w - 48, 24, 24], 7.8, items.length + 1, { header: ['', 'Plan Rs', 'Spent Rs'], headerH: 6.5, size: 10 }), ...[...items, 'Total'].map((s, i) => mid(s, x + 2, y + 14.5 + i * 7.8 + 3.9, w - 50, 11, { bold: i === items.length }))];
    return [
      t('Ghar ka Budget', 10, 8, 120, 31, { bold: true }),
      ...field('Month', 140, 14, 60, 13, { bold: true }),
      rbox(10, 27, 190, 24, 4, 1.1),
      t('Money coming in', 15, 30, 60, 12.5, { bold: true }),
      ...field('Salary 1', 15, 40, 41, 11),
      ...field('Salary 2', 60, 40, 41, 11),
      ...field('Other', 105, 40, 36, 11),
      t('TOTAL', 146, 30, 48, 10.5, { bold: true, letterSpacing: 0.12 }),
      box(146, 35.5, 48, 11.5, 1),
      ...list('Fixed every month', ['House rent or EMI', 'School, tuition', 'Electricity', 'Gas', 'Phone, internet', 'Insurance', 'Maid, milk, paper'], 10, 57, 93),
      ...list('Changes every month', ['Vegetables, fruit', 'Kirana', 'Petrol, bus, auto', 'Medicine', 'Clothes', 'Eating out', 'Gifts, functions'], 107, 57, 93),
      ...list('Saving first', ['Recurring deposit', 'SIP, gold', 'Emergency fund'], 10, 141, 93),
      rbox(107, 141, 93, 45.7, 3, 0.8),
      t('Loans and udhaar', 111, 144, 80, 12.5, { bold: true }),
      ...table(111, 152, [43, 21, 21], 7.8, 3, { header: ['To whom', 'Paid', 'Left'], headerH: 6.5, size: 10 }),
      box(10, 193, 190, 30, 1.4),
      ...[
        ['Money in', '–'],
        ['Spent', '–'],
        ['Saved', '='],
        ['Left over', ''],
      ].flatMap(([l, op], i) => [t(l, 16 + i * 46, 196.5, 38, 11.5, { align: C, bold: true }), box(16 + i * 46, 203, 38, 14, i === 3 ? 1.2 : 0.5), mid(op, 54 + i * 46, 210, 8, 18, { bold: true, align: C })]),
      t('Spent without planning. Write it here, it adds up!', 10, 229, 190, 12, { bold: true }),
      ...writingLines(10, 242, 91, 4, 8.5),
      ...writingLines(109, 242, 91, 4, 8.5),
      ...field('Next month we will cut', 10, 275, 190, 12),
    ];
  }),

  def('project-gantt-chart', 'Project time chart', ['government', 'shop', 'student'], 'a4-land', 'Twelve-week bar chart for building work, an event or a college project, with milestones', ['gantt', 'project plan', 'schedule', 'site', 'timeline', 'construction', 'college project'], () => {
    const x = 92;
    const cw = 16.25;
    const jobs: [string, string, number, number][] = [
      ['Plan and approval', 'Ritu', 0, 2],
      ['Mark the site, dig', 'Contractor', 2, 1.5],
      ['Foundation', 'Contractor', 3, 2],
      ['Walls up to lintel', 'Contractor', 5, 2.5],
      ['Roof slab', 'Contractor', 7.5, 1],
      ['Wiring and pipes', 'Salim', 7, 2],
      ['Plaster and floor', 'Contractor', 8.6, 2],
      ['Paint, doors, lights', 'Salim', 10, 1.7],
      ['Checking and handover', 'Ritu', 11.4, 0.6],
    ];
    return [
      t('Two new classrooms', 10, 8, 150, 27, { bold: true }),
      t('Project time chart, 1 March to 23 May 2027', 10, 20, 150, 12.5),
      ...cells(180, 9, 107, 15, [[['Project head', 1.2, 'Ritu Saxena'], ['Budget Rs', 1, '14,80,000'], ['Checked on', 1]]], { size: 12 }),
      ...table(10, 31, [54, 28, ...Array.from({ length: 12 }, () => cw)], 12.6, 10, { header: ['Work', 'Who', ...Array.from({ length: 12 }, (_, i) => `W ${i + 1}`)], headerH: 10, size: 11 }),
      ...jobs.flatMap(([j, w, s, n], i) => {
        const y = 41 + i * 12.6;
        return [mid(j, 12, y + 6.3, 51, 11.5, { bold: true }), mid(w, 65.5, y + 6.3, 26, 11), w !== 'Ritu' ? rbox(x + s * cw + 0.6, y + 3.3, n * cw - 1.2, 6, 1.2, 1.2, { fill: WHITE }) : fill(x + s * cw + 0.6, y + 3.3, n * cw - 1.2, 6)];
      }),
      icon('diamond', x + 5 * cw - 3.5, 157.2, 7, 7),
      icon('diamond', x + 8.5 * cw - 3.5, 157.2, 7, 7),
      icon('diamond', x + 12 * cw - 7.4, 157.2, 7, 7),
      mid('Key dates', 12, 160.7 , 51, 11.5, { bold: true }),
      fill(x + 5 * cw - 42 + 9, 154.9, 28, 11.4, WHITE),
      t('Foundation done', x + 5 * cw - 42, 158.3, 37, 10, { align: R }),
      fill(x + 8.5 * cw - 42 + 19, 154.9, 18, 11.4, WHITE),
      t('Slab cast', x + 8.5 * cw - 42, 158.3, 37, 10, { align: R }),
      fill(x + 12 * cw - 46 + 21, 154.9, 16, 11.4, WHITE),
      t('Opening', x + 12 * cw - 46, 158.3, 37, 10, { align: R }),
      t('Risks to watch', 10, 173, 80, 12, { bold: true }),
      para('•  Cement supply slow in April: order two weeks ahead\n•  Exams from 15 to 27 March: no noisy work before 1 pm', 10, 180, 150, 11),
      fill(180, 175, 12, 5),
      t('School’s work', 195, 174.6, 40, 11),
      rbox(236, 175, 12, 5, 1, 1.1),
      t('Work given out', 251, 174.6, 36, 11),
      icon('diamond', 183, 183.5, 6, 6),
      t('Key date', 195, 184, 40, 11),
      t('Ask: who is waiting for whom?', 180, 192.5, 107, 11, { italic: true, font: 'serif' }),
    ];
  }),
];

/* ---------------- office papers ---------------- */

/** A4 net of an envelope for a sheet folded twice: cut on the full lines, fold on the dashes. */
const envelopeNet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297"><g fill="none" stroke="#000" stroke-width="0.5" stroke-linejoin="round"><path d="M25 62 L36 20 C37 17 39 16 42 16 H168 C171 16 173 17 174 20 L185 62 L200 70 V164 L185 172 L182 276 H28 L25 172 L10 164 V70Z"/><path d="M25 62 H185 M25 172 H185 M25 62 V172 M185 62 V172" stroke-dasharray="3 2"/></g></svg>`;
const fragileArt = strokes('40 60', 'M8 4 H32 C32 20 30 30 20 32 C10 30 8 20 8 4Z M20 32 V52 M10 56 H30 M20 52 L10 56 M20 52 L30 56 M22 4 L18 12 L23 16 L19 22', 2.6);
const upArt = strokes('40 60', 'M12 46 V14 M5 22 L12 12 L19 22 M28 46 V14 M21 22 L28 12 L35 22 M4 54 H36', 3);
const dryArt = strokes('50 60', 'M4 30 C6 14 16 8 25 8 C34 8 44 14 46 30 C42 26 36 26 32 30 C28 26 22 26 18 30 C14 26 8 26 4 30Z M25 30 V50 C25 56 16 56 16 50 M25 8 V4', 2.8);

const PAPERS: CanvasTemplate[] = [
  def('minutes-action-list', 'Minutes with action list', ['government', 'everyday', 'teacher'], 'a4', 'Short minutes: who came, what was decided, and who will do what by which date', ['minutes', 'meeting', 'MOM', 'baithak', 'karyavrutt', 'committee', 'action points'], () => [
    fill(10, 10, 190, 20),
    mid('Minutes of the meeting', 16, 20, 130, 23, { bold: true, color: WHITE }),
    mid('No. 4 / 2027', 146, 20, 48, 13, { bold: true, color: WHITE, align: R }),
    ...cells(10, 30, 190, 13, [[['Of', 2, 'Library committee'], ['On', 1.4, '18 February 2027'], ['From – to', 1.2, '3.00 to 4.10 pm'], ['At', 1.2, 'Room 6']]]),
    t('Present', 10, 48, 40, 12, { bold: true }),
    t('Dr. Sujata Ghosh (chair), R. Mondal, Priya Dutta, Imtiaz Ali, K. Hembram', 48, 48, 152, 11.5),
    t('Could not come', 10, 55, 40, 12, { bold: true }),
    t('S. Lahiri (informed)', 48, 55, 152, 11.5),
    hline(10, 63, 190, 0.5),
    ...[
      ['Last meeting', 'Minutes of 20 January were read and accepted. The new fans have been fitted.'],
      ['Reading hours', 'Students asked for longer hours before the examination. From 1 March the reading room will stay open till 8 pm.'],
      ['New books', 'Rs 60,000 is left in this year’s budget. Each department will give a list of ten titles. Duplicates will be avoided.'],
      ['Lost books', '23 books are missing. Names of members with dues above Rs 200 will be put up after one reminder by phone.'],
    ].flatMap(([h, b], i) => [t(`${i + 1}`, 10, 66.5 + i * 22, 12, 24, { bold: true, font: 'serif' }), t(h, 24, 67.5 + i * 22, 44, 12.5, { bold: true }), para(b, 70, 67 + i * 22, 130, 11.5), hline(24, 87 + i * 22, 176, 0.35)]),
    t('Who will do what', 10, 159, 100, 15, { bold: true }),
    ...grid(10, 167, [12, 89, 44, 28, 17], [['1', 'Notice for new hours, guard’s duty', 'R. Mondal', '26 Feb', ''], ['2', 'Collect book lists from departments', 'Priya Dutta', '5 Mar', ''], ['3', 'Three quotations from book sellers', 'Imtiaz Ali', '12 Mar', ''], ['4', 'Call members who have dues', 'K. Hembram', '12 Mar', '']], { head: ['No.', 'Work', 'By whom', 'By when', 'Done'], rowH: 9.5, size: 11.5, blank: 2, align: [C, LL, LL, C, C] }),
    t('Next meeting: 18 March 2027, 3 pm, same place', 10, 240, 190, 12.5, { bold: true }),
    ...signature(10, 268, 64, 'R. Mondal', 'Recorded by', 11),
    ...signature(136, 268, 64, 'Dr. Sujata Ghosh', 'Chairperson', 11),
  ]),

  def('office-memo', 'Office memo', ['shop', 'government', 'everyday'], 'a5', 'Half-sheet memo with To, From, Subject and a box for the reply', ['memo', 'internal', 'note', 'inter office', 'staff', 'message'], () => [
    t('memo', 8, 3, 90, 58, { bold: true, letterSpacing: -0.03, lineHeight: 1 }),
    t('Lakshya Foods\nHead office, Raipur', 90, 11, 50, 11, { align: R, lineHeight: 1.4 }),
    hline(8, 28, 132, 2),
    ...[
      ['To', 'All shift supervisors'],
      ['From', 'Anjali Verma, HR'],
      ['Date', '22 February 2027'],
      ['About', 'New punching machine at Gate 2'],
    ].flatMap(([a, b], i) => [t(a, 8, 32 + i * 8, 20, 11.5), t(b, 28, 32 + i * 8, 112, 11.5, { bold: true }), hline(8, 38.5 + i * 8, 132, 0.35)]),
    para('From Monday, 1 March, attendance at Gate 2 will be taken by the new face machine. The old register will be kept for one more week.\n\nPlease do these three things:\n1.  Send your team for face entry on 25 or 26 February.\n2.  Tell them to remove caps and masks at the machine.\n3.  Give me the names of those who are on leave.\n\nIf the machine does not work, sign the register and call 98765 43210.', 8, 71, 132, 12, { lineHeight: 1.5 }),
    t('Anjali', 8, 146, 60, 13, { bold: true }),
    rbox(8, 158, 132, 42, 4, 0.8, { dash: true }),
    t('Reply', 13, 161.5, 40, 12, { bold: true }),
    ...writingLines(13, 175, 122, 2, 8),
    ...field('Name', 13, 189, 60, 11),
    ...field('Date', 78, 189, 57, 11),
  ]),

  def('service-quotation', 'Service quotation', ['shop', 'everyday'], 'a4', 'Clean price offer with GST, validity, payment stages and a yes-please signature box', ['quotation', 'estimate', 'rate', 'offer', 'bhav', 'AC', 'interior', 'service'], () => [
    t('Quotation', 10, 7, 120, 44, { bold: true, font: 'serif' }),
    t('Number\nDate\nOpen till', 136, 12, 24, 11.5, { lineHeight: 1.5 }),
    t('CS / 27 / 064\n24 Feb 2027\n10 Mar 2027', 160, 12, 40, 11.5, { lineHeight: 1.5, bold: true, align: R }),
    hline(10, 34, 190, 0.5),
    t('From', 10, 38, 40, 10.5, { color: INK2 }),
    t('Coolwave AC Services', 10, 43, 92, 14, { bold: true }),
    t('Tripolia Bazaar, Patna 800007\n98765 43210   ·   GSTIN ____________', 10, 50, 92, 11.5, { lineHeight: 1.4 }),
    t('For', 110, 38, 40, 10.5, { color: INK2 }),
    t('Dr. Ahuja’s Nursing Home', 110, 43, 90, 14, { bold: true }),
    t('Kankarbagh, Patna 800020\nThrough: Mr. Sinha, manager', 110, 50, 90, 11.5, { lineHeight: 1.4 }),
    ...grid(10, 67, [12, 92, 18, 32, 36], [['1', 'Split AC 1.5 ton, 5 star, with fitting', '4', '41,500', '1,66,000'], ['2', 'Copper pipe, extra length (metres)', '26', '850', '22,100'], ['3', 'Stabiliser, 4 kVA', '4', '2,400', '9,600'], ['4', 'Wiring and 20 A point', '4', '1,100', '4,400'], ['5', 'Wall stand, outdoor unit', '4', '900', '3,600']], { head: ['No.', 'What you get', 'Qty', 'Rate Rs', 'Amount Rs'], rowH: 10, headH: 9.5, size: 12, align: [C, LL, C, R, R] }),
    t('Total\nGST 18%', 110, 131, 50, 12, { lineHeight: 1.65 }),
    t('2,05,700\n37,026', 160, 131, 38.6, 12, { lineHeight: 1.65, align: R }),
    box(106, 147, 94, 14, 1.3),
    mid('To pay', 110, 154, 30, 14, { bold: true }),
    mid('Rs 2,42,726', 140, 154, 57, 20, { bold: true, align: R }),
    t('Rupees two lakh forty-two thousand\nseven hundred and twenty-six only', 10, 149, 92, 11, { italic: true, font: 'serif', lineHeight: 1.45 }),
    t('How you pay', 10, 172, 60, 13, { bold: true }),
    ...['30%', '60%', '10%'].flatMap((p, i) => [rbox(10 + i * 64.5, 180, 61, 20, 3, 0.8), mid(p, 13 + i * 64.5, 190, 22, 21, { bold: true, font: 'condensed' }), mid(['with the order', 'when the ACs\nreach you', 'after seven days\nof good working'][i], 35 + i * 64.5, 190, 35, 11)]),
    t('Good to know', 10, 208, 60, 13, { bold: true }),
    para('•  Work takes two days. We cover the beds and clean up after.\n•  One year warranty on parts, five years on the compressor, by the maker.\n•  First two services are free. After that Rs 650 each.\n•  Breaking and repair of wall tiles is not included.', 10, 215, 190, 11.5),
    rbox(10, 246, 110, 38, 4, 1, { dash: true }),
    t('Yes, please go ahead', 16, 250, 90, 14, { bold: true }),
    ...field('Name', 16, 261, 98, 11.5),
    ...field('Sign and date', 16, 272, 98, 11.5),
    ...signature(136, 272, 64, 'For Coolwave AC Services', undefined, 11),
  ]),

  def('business-proposal', 'Business proposal, 3 pages', ['shop', 'student', 'everyday'], 'a4', 'Bold cover, plan with steps, and a price page with three packs to choose from', ['proposal', 'project', 'pitch', 'business plan', 'client', 'offer', 'startup'], () => {
    const rays = strokes('190 120', Array.from({ length: 23 }, (_, i) => {
      const a = (Math.PI * (i + 1)) / 24;
      return `M${(95 - 30 * Math.cos(a)).toFixed(1)} ${(118 - 30 * Math.sin(a)).toFixed(1)}L${(95 - (i % 2 ? 78 : 92) * Math.cos(a)).toFixed(1)} ${(118 - (i % 2 ? 78 : 92) * Math.sin(a)).toFixed(1)}`;
    }).join('') + 'M71 118 A24 24 0 0 1 119 118 M0 118 H190', 1.6);
    const foot = (n: number) => [hline(14, 282, 182, 0.4), t('Morning Kitchen: school tiffin plan', 14, 284, 120, 10), t(`${n}`, 176, 284, 20, 10, { align: R, bold: true })];
    return [
      [
        box(10, 10, 190, 277, 1.4),
        t('PROPOSAL', 20, 20, 100, 13, { bold: true, letterSpacing: 0.35 }),
        t('March 2027', 120, 20, 70, 13, { align: R }),
        art(rays, 10, 62, 190, 120, { name: 'Rising sun' }),
        t('A hot tiffin for\nevery child', 20, 192, 170, 46, { bold: true, font: 'serif', lineHeight: 1.02 }),
        t('A plan for 600 fresh school lunches a day', 20, 231, 170, 16),
        hline(20, 250, 170, 0.5),
        t('For\nSunrise Public School, Bhopal', 20, 255, 84, 12, { lineHeight: 1.45 }),
        t('By\nMorning Kitchen, 98765 43210', 106, 255, 84, 12, { lineHeight: 1.45, align: R }),
      ],
      [
        t('The plan', 14, 12, 120, 34, { bold: true, font: 'serif' }),
        para('Today one child in three brings chips or biscuits for lunch. Parents leave early and have no time to cook. We can change that in five weeks, at a price every family can pay.', 14, 30, 182, 13),
        ...[
          ['Ask', 'Week 1', 'We send a one-page form to parents. They choose the days and tell us about allergies.'],
          ['Cook', 'Weeks 2 and 3', 'We set up the kitchen behind your canteen and train eight mothers from the area.'],
          ['Taste', 'Week 4', 'Classes 1 to 5 eat free for three days. Children vote for the menu with stars.'],
          ['Start', 'Week 5', '600 tiffins leave the kitchen at 11.15 and reach the classrooms by 11.40.'],
          ['Check', 'Every month', 'A parent committee visits without telling us and writes in the log book.'],
        ].flatMap(([h, w, b], i) => {
          const y = 58 + i * 31;
          return [icon('ellipse', 14, y, 18, 18, { fill: '', stroke: BLACK, strokeW: 1.2 }), mid(`${i + 1}`, 14, y + 9, 18, 21, { bold: true, align: C, font: 'serif' }), ...(i < 4 ? [vline(23, y + 19, 11, 0.9)] : []), t(h, 40, y, 40, 19, { bold: true }), t(w, 40, y + 9, 40, 11.5), t(b, 84, y + 1, 112, 12.5, { lineHeight: 1.45 })];
        }),
        rbox(14, 216, 182, 56, 5, 1),
        t('A week’s menu', 21, 221, 100, 16, { bold: true, font: 'serif' }),
        t('Monday\nTuesday\nWednesday\nThursday\nFriday', 21, 231, 34, 12.5, { lineHeight: 1.6, bold: true }),
        t('Vegetable pulao, curd\nRoti, aloo matar, salad\nIdli, sambar\nRajma rice, lemon\nPaneer roll, banana', 58, 231, 120, 12.5, { lineHeight: 1.6 }),
        ...foot(2),
      ],
      [
        t('The price', 14, 12, 120, 34, { bold: true, font: 'serif' }),
        t('Choose one pack. Each child can have a different one.', 14, 30, 182, 13),
        ...[
          ['Three days', 'Rs 690', ['Mon, Wed, Fri', 'One main dish', 'Steel box']],
          ['Five days', 'Rs 1,050', ['Monday to Friday', 'Main dish and fruit', 'Steel box', 'Free on sports day']],
          ['Five days plus', 'Rs 1,390', ['Monday to Friday', 'Main dish and fruit', 'Milk or buttermilk', 'Evening snack']],
        ].flatMap(([h, p, l], i) => {
          const x = 14 + i * 62.5;
          const mainOne = i === 1;
          return [rbox(x, mainOne ? 42 : 48, 57, mainOne ? 92 : 80, 4, mainOne ? 1.8 : 0.7), ...(mainOne ? [fill(x + 8, 38.5, 41, 8), mid('MOST CHOSEN', x + 8, 42.5, 41, 11, { bold: true, color: WHITE, align: C })] : []), t(h as string, x + 2, 54, 53, 15, { bold: true, align: C }), t(p as string, x + 2, 63, 53, 27, { bold: true, align: C, font: 'condensed' }), t('a month for one child', x + 2, 75, 53, 11, { align: C }), hline(x + 8, 83, 41, 0.4), t((l as string[]).join('\n'), x + 2, 87, 53, 12, { align: C, lineHeight: 1.7 })];
        }),
        t('What we need from the school', 14, 144, 182, 16, { bold: true, font: 'serif' }),
        ...ticks(['The old store room behind the canteen, with a water and electric point', 'Ten minutes at the March parents’ meeting to explain the plan', 'One teacher as our contact'], 14, 154, 182, 8.5, 12.5, { s: 4.4 }),
        t('What we promise', 14, 184, 182, 16, { bold: true, font: 'serif' }),
        para('Food cooked the same morning. No colour, no reused oil. A food safety licence and a medical check for every cook. Money back for any day the tiffin does not reach.', 14, 192, 182, 12.5),
        t('Shall we begin?', 14, 216, 182, 24, { bold: true, font: 'serif' }),
        para('We would like to start with the forms on 15 March, so that tiffins begin with the new session on 5 April 2027.', 14, 227, 182, 12.5),
        ...signature(14, 264, 70, 'For Sunrise Public School', undefined, 11),
        ...signature(126, 264, 70, 'For Morning Kitchen', undefined, 11),
        ...foot(3),
      ],
    ];
  }),

  def('annual-report-cover', 'Report cover', ['government', 'teacher', 'student', 'everyday'], 'a4', 'Large overlapping rings and a strong title block for a yearly or project report', ['cover page', 'report', 'annual report', 'vaarshik', 'front page', 'project file'], () => [
    art(strokes('190 150', Array.from({ length: 7 }, (_, i) => `M${62 + 50} 72 m-${50 - i * 7} 0 a${50 - i * 7} ${50 - i * 7} 0 1 0 ${100 - i * 14} 0 a${50 - i * 7} ${50 - i * 7} 0 1 0 -${100 - i * 14} 0`).join(' ') + Array.from({ length: 7 }, (_, i) => `M72 90 m-${50 - i * 7} 0 a${50 - i * 7} ${50 - i * 7} 0 1 0 ${100 - i * 14} 0 a${50 - i * 7} ${50 - i * 7} 0 1 0 -${100 - i * 14} 0`).join(' '), 1), 24, 36, 180, 142, { name: 'Rings' }),
    t('Zilla Mahila Vikas Sangh\nAlmora', 12, 12, 120, 14, { bold: true, lineHeight: 1.3 }),
    t('2026–27', 130, 12, 68, 14, { align: R, bold: true }),
    hline(12, 29, 186, 1.6),
    t('Annual\nReport', 12, 182, 186, 80, { bold: true, lineHeight: 0.92 }),
    t('Work, accounts and plans of 84 self-help groups', 12, 241, 140, 17, { lineHeight: 1.3 }),
    hline(12, 260, 186, 0.5),
    t('Prepared by\nGeeta Bisht, Secretary', 12, 264, 62, 11.5, { lineHeight: 1.45 }),
    t('Passed in the meeting of\n15 April 2027', 74, 264, 62, 11.5, { lineHeight: 1.45 }),
    t('Copy no.\n____________', 136, 264, 62, 11.5, { lineHeight: 1.45, align: R }),
  ]),

  def('timed-meeting-agenda', 'Timed meeting agenda', ['government', 'shop', 'teacher'], 'a4', 'Agenda with minutes for each point on a time line, speaker, and space for notes', ['agenda', 'meeting', 'baithak', 'karyasuchi', 'schedule', 'board meeting'], () => {
    const pts: [string, string, string, string][] = [
      ['10:00', 'Welcome and last month’s actions', 'Chair', '5 min'],
      ['10:05', 'Sales of February, branch by branch', 'Neeraj', '15 min'],
      ['10:20', 'Late deliveries: three reasons, three fixes', 'Shabnam', '20 min'],
      ['10:40', 'Summer stock: how much to buy', 'Joseph', '20 min'],
      ['11:00', 'New shop at Civil Lines: yes or no', 'All', '25 min'],
      ['11:25', 'Who does what by when', 'Chair', '5 min'],
    ];
    return [
      t('Agenda', 10, 7, 100, 46, { bold: true }),
      t('90\nminutes', 166, 9, 34, 21, { bold: true, align: C, lineHeight: 0.95 }),
      rbox(166, 7, 34, 20, 3, 1.2),
      t('Monthly review, 3 March 2027', 10, 27, 150, 14),
      ...cells(10, 37, 190, 13, [[['Place', 1.2, 'Meeting room, 2nd floor'], ['Called by', 1, 'Mrs. Alka Tandon'], ['Notes by', 1, 'Deepak'], ['Time keeper', 0.9, 'Joseph']]], { size: 11.5 }),
      t('We want to leave the room with', 10, 56, 90, 12.5, { bold: true }),
      t('a decision on the new shop and a buying list for summer.', 76, 56, 124, 12.5),
      vline(36, 70, 161, 1),
      ...pts.flatMap(([tm, h, w, m], i) => {
        const y = 69 + i * 27.5;
        return [t(tm, 10, y, 22, 14, { bold: true, align: R }), icon('ellipse', 33.5, y + 0.7, 5, 5, { fill: WHITE, stroke: BLACK, strokeW: 1 }), t(h, 44, y, 120, 14, { bold: true }), t(`${w}   ·   ${m}`, 152, y + 0.6, 48, 11.5, { align: R }), t('Notes', 44, y + 8, 20, 10), hline(56, y + 12.5, 144, 0.35), hline(44, y + 20, 156, 0.35)];
      }),
      rbox(10, 238, 92, 44, 4, 0.9),
      t('Please bring', 15, 242, 80, 13, { bold: true }),
      ...ticks(['Your branch sheet', 'List of old stock', 'One idea to save money'], 15, 251, 80, 8.5, 12, { s: 4.2 }),
      rbox(108, 238, 92, 44, 4, 0.9),
      t('Keep for later', 113, 242, 80, 13, { bold: true }),
      ...writingLines(113, 256, 82, 3, 8),
    ];
  }),

  def('opening-closing-checklist', 'Shop opening and closing list', ['shop'], 'a4', 'Two laminate-style lists for the wall: morning and night, with a week of initials', ['checklist', 'dukaan', 'store', 'restaurant', 'staff', 'opening', 'closing', 'daily'], () => {
    const D = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const sun = strokes('40 40', 'M20 11 A9 9 0 1 1 19.9 11Z M20 2 V6 M20 34 V38 M2 20 H6 M34 20 H38 M7 7 L10 10 M30 30 L33 33 M7 33 L10 30 M30 10 L33 7', 2.6);
    const moon = strokes('40 40', 'M26 5 A16 16 0 1 0 35 27 A13 13 0 0 1 26 5Z', 2.6);
    const part = (y: number, title: string, icn: string, when: string, items: string[]) => [
      rbox(10, y, 190, 131, 6, 1.3),
      art(icn, 15, y + 4, 15, 15, { name: title }),
      t(title, 34, y + 4, 90, 26, { bold: true }),
      t(when, 124, y + 8, 70, 13, { align: R }),
      ...D.map((d, i) => t(d, 121 + i * 11, y + 19.5, 10, 11, { bold: true, align: C })),
      ...items.flatMap((it, k) => [mid(it, 16, y + 30.5 + k * 11.1, 102, 13), ...D.map((_, i) => box(122 + i * 11, y + 26.4 + k * 11.1, 8, 8, 0.5)), ...(k < items.length - 1 ? [hline(16, y + 36 + k * 11.1, 104, 0.35, { dash: true })] : [])]),
    ];
    return [
      ...part(10, 'Opening', sun, 'Done by 9:45 am', ['Shutter up, alarm off', 'Lights, fans, music on', 'Floor swept and mopped', 'Counter and glass wiped', 'Change counted: Rs 2,000', 'Card and UPI machine tested', 'Empty shelves filled', 'Uniform, name badge, smile', 'Board turned to OPEN']),
      ...part(147, 'Closing', moon, 'Start at 9:00 pm', ['Last customer served', 'Cash counted, sheet signed', 'Money in the safe', 'Returns put back on shelves', 'Dustbins emptied', 'AC, lights, plugs off', 'Fridge closed, temperature seen', 'Back door and windows locked', 'Alarm on, shutter down']),
    ];
  }),

  def('box-file-spines', 'Box file spines (5 strips)', ['government', 'advocate', 'shop', 'teacher'], 'a4-land', 'Five tall strips to cut and paste on file backs, each in a different style', ['file label', 'spine', 'folder', 'record', 'lever arch', 'almirah', 'daftar'], () => {
    const w = 55;
    const x0 = 11;
    const cx = (i: number) => x0 + i * w + w / 2;
    return [
      ...Array.from({ length: 6 }, (_, i) => vline(x0 + i * w, 5, 200, 0.35, { dash: true })),
      hline(x0, 8, 275, 0.35, { dash: true }),
      hline(x0, 202, 275, 0.35, { dash: true }),
      // 1: black top
      fill(x0 + 5, 13, 45, 34),
      t('27', x0 + 5, 14, 45, 68, { bold: true, color: WHITE, align: C, font: 'condensed' }),
      upright('ACCOUNTS', cx(0), 112, 112, 52, { lineHeight: 1 }),
      hline(x0 + 5, 176, 45, 1),
      t('Vouchers\nApril to March', x0 + 5, 180, 45, 13, { align: C, lineHeight: 1.35 }),
      // 2: double frame, serif
      box(x0 + w + 5, 13, 45, 184, 1.2),
      box(x0 + w + 7.2, 15.2, 40.6, 179.6, 0.4),
      t('File no.\n12 / B', x0 + w + 8, 20, 39, 15, { align: C, font: 'serif', bold: true, lineHeight: 1.3 }),
      divider(cx(1), 38, 34),
      upright('Service Books', cx(1), 110, 125, 42, { font: 'serif', lineHeight: 1 }),
      t('A to K', x0 + w + 8, 180, 39, 17, { align: C, font: 'serif', italic: true }),
      // 3: ring and number
      icon('ellipse', x0 + 2 * w + 7.5, 14, 40, 40, { fill: '', stroke: BLACK, strokeW: 2.4 }),
      mid('3', x0 + 2 * w + 7.5, 34, 40, 68, { bold: true, align: C }),
      upright('Purchase', cx(2), 116, 112, 50, { lineHeight: 1 }),
      ...['Year', 'From', 'To'].flatMap((f, i) => field(f, x0 + 2 * w + 6, 174 + i * 8, 43, 12)),
      // 4: stripes
      ...Array.from({ length: 6 }, (_, i) => fill(x0 + 3 * w + 5, 13 + i * 5, 45, 2.6)),
      upright('STAFF AND\nSALARY', cx(3), 110, 124, 34, { font: 'condensed', lineHeight: 1.1 }),
      t('2027–28', x0 + 3 * w + 5, 182, 45, 24, { bold: true, align: C, font: 'condensed' }),
      // 5: blank to fill
      rbox(x0 + 4 * w + 5, 13, 45, 184, 7, 1.4),
      icon('ellipse', x0 + 4 * w + 21, 18, 13, 13, { fill: '', stroke: BLACK, strokeW: 0.9 }),
      upright('Write the name here', cx(4), 105, 130, 30, { lineHeight: 1, bold: false }),
      hline(x0 + 4 * w + 10, 180, 35, 0.4),
      t('Almirah, shelf', x0 + 4 * w + 6, 182, 43, 11, { align: C }),
    ];
  }),

  def('fold-your-own-envelope', 'Fold-your-own envelope', ['everyday', 'shop'], 'a4', 'Cut, fold and paste to make an envelope that holds an A4 sheet folded twice', ['envelope', 'lifafa', 'letter cover', 'post', 'DIY', 'shagun'], () => [
    art(envelopeNet, 0, 0, 210, 297, { name: 'Envelope outline', locked: true }),
    t('Name of sender\n14, Park Lane, Shillong 793001\n98765 43210', 32, 68, 80, 11, { lineHeight: 1.4 }),
    box(156, 68, 22, 27, 0.5),
    t('STAMP', 156, 79, 22, 10.5, { align: C }),
    t('To', 76, 104, 20, 13, { bold: true }),
    t('Smt. Wansuk Lyngdoh\nHouse 7, Police Bazar Road\nTura, Meghalaya', 84, 110, 94, 15, { lineHeight: 1.55, bold: true }),
    t('PIN', 84, 153, 14, 12, { bold: true }),
    ...Array.from({ length: 6 }, (_, i) => box(96 + i * 9, 151, 7.6, 9.5, 0.6)),
    upright('Paste', 17.5, 117, 60, 11, { bold: false }),
    upright('Paste', 192.5, 117, 60, 11, { bold: false }),
    t('If not delivered, please return to the sender', 45, 216, 120, 12, { rot: 180, align: C }),
    art(strokes('80 20', 'M2 10 C12 0 20 0 28 10 C32 15 38 15 40 10 C42 15 48 15 52 10 C60 0 68 0 78 10 M28 10 C24 16 16 18 12 12 M52 10 C56 16 64 18 68 12', 1.3), 75, 32, 60, 15, { name: 'Flourish', rot: 180 }),
    t('Cut on the full line.  Fold on the dashes.  Paste the two side flaps, then bring the bottom part up.', 12, 281, 186, 10.5, { align: C }),
  ]),

  def('parcel-address-sheet', 'Parcel address sheet', ['shop', 'everyday'], 'a4', 'Two big To and From sheets to paste on cartons, with fragile, this-side-up and keep-dry signs', ['courier', 'parcel', 'address', 'post', 'speed post', 'shipping', 'carton', 'fragile'], () => {
    const one = (y: number) => [
      box(10, y + 9, 190, 130, 1.6),
      fill(10, y + 9, 24, 76),
      upright('TO', 22, y + 47, 70, 48, { color: WHITE }),
      t('Ramesh Babu Hardware Stores\nShop 21, Main Bazaar\nNear Old Bus Stand\nAnantapur, Andhra Pradesh', 40, y + 13, 156, 20, { bold: true, lineHeight: 1.32 }),
      t('PIN', 40, y + 55.5, 20, 17, { bold: true }),
      ...[...'515001'].flatMap((c, i) => [box(56 + i * 13, y + 52.5, 11.4, 14, 0.9), mid(c, 56 + i * 13, y + 59.5, 11.4, 25, { bold: true, align: C })]),
      t('Mobile  98765 43210', 40, y + 72.5, 120, 19, { bold: true }),
      hline(10, y + 85, 190, 1.2),
      t('FROM', 15, y + 89, 40, 12, { bold: true, letterSpacing: 0.12 }),
      t('Kaveri Tools, 8 Bull Temple Road\nBengaluru 560019\n98765 43210', 15, y + 96, 88, 13, { lineHeight: 1.45 }),
      t('Box ____ of ____      Weight ______ kg', 15, y + 127, 92, 12, { bold: true }),
      vline(108, y + 85, 54, 1.2),
      art(fragileArt, 114, y + 92, 22, 33, { name: 'Fragile' }),
      art(upArt, 143, y + 92, 22, 33, { name: 'This side up' }),
      art(dryArt, 170, y + 92, 27.5, 33, { name: 'Keep dry' }),
      t('Fragile', 110, y + 128, 30, 12, { bold: true, align: C }),
      t('This side up', 139, y + 128, 30, 12, { bold: true, align: C }),
      t('Keep dry', 169, y + 128, 30, 12, { bold: true, align: C }),
    ];
    return [...one(0), ...cutLine(148.5), ...one(149)];
  }),

  def('desk-name-tent', 'Desk name tent', ['government', 'teacher', 'shop', 'everyday'], 'a4-land', 'Fold once and it stands on the table: name and post readable from both sides', ['name plate', 'desk', 'table name', 'officer', 'seminar', 'speaker', 'naam patti'], () => {
    const face = (y: number, rot: number) => {
      const at = (dy: number, h: number) => (rot ? y + 92 - dy - h : y + dy);
      const tx = (s: string, dy: number, size: number, o: Txt = {}) => {
        const h = lh(size, 1);
        return t(s, 22, at(dy, h), 253, size, { align: C, rot, h, ...o });
      };
      return [
        box(10, y + 4, 277, 84, 1.8),
        box(13, y + 7, 271, 78, 0.5),
        tx('Anuradha Chatterjee', 22, 62, { bold: true, font: 'serif' }),
        hline(98, at(54, 0), 101, 0.9),
        tx('ASSISTANT ENGINEER', 60, 21, { letterSpacing: 0.16 }),
      ];
    };
    return [...face(6, 180), hline(0, 102, 297, 0.35, { dash: true }), ...face(106, 0), t('Fold on the dashed line. Put a strip of card inside to make it stand firm.', 10, 199, 277, 10, { align: C })];
  }),

  def('travel-bill-claim', 'Travel plan and bill', ['government', 'shop', 'teacher'], 'a4', 'Tour programme, day by day expenses with totals, and bills attached for the claim', ['TA DA', 'tour', 'travel claim', 'yatra bhatta', 'expense', 'reimbursement', 'conveyance'], () => [
    t('Travel bill', 10, 7, 110, 36, { bold: true }),
    t('Fill one form for each tour. Pin the bills behind it.', 10, 23.5, 120, 11.5),
    ...cells(132, 10, 68, 10.5, [[['Claim no.', 1, 'TB / 019']], [['Month', 1, 'February 2027']]]),
    ...cells(10, 36, 190, 12.5, [[['Name', 1.4, 'Lalit Mohan Joshi'], ['Post', 1.2, 'Field officer'], ['Employee code', 1, 'FO-112']], [['Purpose of tour', 2.6, 'Training of farmers at three centres'], ['Approved by', 1, 'Mrs. N. Rawat']]], { size: 11.5 }),
    t('Journey', 10, 66, 60, 14, { bold: true }),
    ...grid(10, 74, [22, 42, 42, 22, 34, 28], [['08 Feb', 'Dehradun, 6 am', 'Pauri, 11 am', '154', 'Bus', '310'], ['09 Feb', 'Pauri, 9 am', 'Srinagar, 10 am', '30', 'Shared taxi', '120'], ['10 Feb', 'Srinagar, 2 pm', 'Dehradun, 7 pm', '150', 'Bus', '290']], { head: ['Date', 'From, time', 'To, time', 'Km', 'By', 'Fare Rs'], rowH: 8.8, size: 11, blank: 3, align: [C, LL, LL, C, LL, R] }),
    t('Other expenses', 10, 143, 80, 14, { bold: true }),
    ...grid(10, 151, [22, 28, 28, 34, 46, 32], [['08 Feb', '900', '350', '60', 'Chart paper, 140', '1,450'], ['09 Feb', '850', '350', '80', '', '1,280'], ['10 Feb', '', '200', '50', '', '250']], { head: ['Date', 'Stay', 'Food', 'Local travel', 'Other (say what)', 'Total Rs'], rowH: 8.8, size: 11, blank: 2, align: [C, R, R, R, LL, R], bold: [5] }),
    ...ticks(['Tickets, 3', 'Hotel bills, 2', 'Other bills, 1'], 10, 210, 36, 8.2, 12, { s: 4.4, on: [0, 1, 2] }),
    box(92, 207, 108, 32, 1.3),
    t('Fares\nOther expenses\nLess advance taken', 97, 209.5, 60, 12, { lineHeight: 1.35 }),
    t('720\n2,980\n– 2,000', 157, 209.5, 38, 12, { lineHeight: 1.35, align: R }),
    hline(97, 227.5, 98, 0.5),
    t('To be paid to me   Rs', 97, 230, 60, 13.5, { bold: true }),
    t('1,700', 157, 229, 38, 17, { bold: true, align: R }),
    t('These expenses were made for office work and have not been claimed before.', 10, 246, 190, 11.5),
    ...signature(10, 272, 56, 'Employee', undefined, 11),
    ...signature(77, 272, 56, 'Checked by accounts', undefined, 11),
    ...signature(144, 272, 56, 'Sanctioned by', undefined, 11),
  ]),

  def('phone-message-slips', 'Phone message slips', ['shop', 'government', 'everyday'], 'a4', 'Six slips to cut for the reception: who called, for whom, and what to do', ['message', 'reception', 'phone', 'call', 'while you were out', 'sandesh', 'slip'], () => {
    const ph = strokes('40 40', 'M9 4 L16 3 L20 13 L15 17 C18 23 22 27 27 29 L31 24 L37 29 V34 C36 37 33 38 30 37 C16 34 6 22 4 10 C4 7 6 5 9 4Z M25 4 C31 5 35 9 36 15 M25 10 C28 11 29 12 30 15', 2.4);
    const one = (x: number, y: number) => [
      art(ph, x + 9, y + 7, 12, 12, { name: 'Phone' }),
      t('Someone called!', x + 24, y + 8, 72, 18, { bold: true, font: 'casual' }),
      ...field('For', x + 9, y + 22, 50, 11.5, { bold: true }),
      ...field('Date, time', x + 62, y + 22, 34, 11),
      ...field('From', x + 9, y + 31, 87, 11.5),
      ...field('Number', x + 9, y + 40, 87, 11.5),
      ...ticks(['Call back', 'Will call again'], x + 9, y + 51, 40, 7, 11.5, { s: 4.2 }),
      ...ticks(['Urgent', 'Wants to meet'], x + 55, y + 51, 42, 7, 11.5, { s: 4.2 }),
      ...writingLines(x + 9, y + 72, 87, 2, 8),
      ...field('Taken by', x + 9, y + 84, 87, 11),
    ];
    return [0, 1, 2].flatMap((r) => [...one(0, r * 99), ...one(105, r * 99)]).concat(cutLine(99), cutLine(198), cutDown(105));
  }),

  def('from-the-desk-notepad', 'From-the-desk notepad', ['everyday', 'government', 'teacher'], 'a5', 'Personal note sheet with a big initial, dotted lines and a small to-do corner', ['notepad', 'note', 'desk', 'principal', 'officer', 'memo pad', 'initial'], () => [
    t('V', 8, 6, 44, 108, { bold: true, font: 'serif', lineHeight: 1 }),
    t('From the desk of', 52, 14, 88, 12.5, { italic: true, font: 'serif' }),
    t('Vidya Ranganathan', 52, 20, 88, 21, { bold: true, font: 'serif' }),
    t('Head Mistress, Lotus Girls’ School, Madurai', 52, 30, 88, 10.5),
    hline(52, 37.5, 88, 0.9),
    t('Date', 102, 41, 12, 11),
    hline(113, 45.6, 27, 0.35),
    ...Array.from({ length: 11 }, (_, i) => hline(8, 60 + i * 9, 132, 0.4, { dash: true })),
    rbox(8, 160, 84, 42, 4, 0.9),
    t('To do today', 13, 163.5, 60, 12.5, { bold: true, font: 'serif' }),
    ...[0, 1, 2].flatMap((i) => [box(13, 173.5 + i * 8.6, 4.4, 4.4, 0.5), hline(20, 178 + i * 8.6, 67, 0.35)]),
    t('98765 43210\nvidya@example.com', 96, 186, 44, 10.5, { align: R, lineHeight: 1.45 }),
  ]),

  def('work-handover-note', 'Work handover note', ['government', 'shop', 'teacher'], 'a4', 'For leave or transfer: what is pending, where things are kept, passwords given, keys', ['handover', 'charge', 'transfer', 'leave', 'karyabhar', 'relieving', 'pending work'], () => [
    guilloche(210, 297, 9, 5),
    t('Handing over charge', 24, 23, 162, 29, { bold: true, align: C, font: 'serif' }),
    t('of the post of Section Officer, Records, from 5 March 2027, forenoon', 24, 36, 162, 12.5, { align: C }),
    box(24, 46, 76, 24, 0.8),
    t('Given by', 28, 48.5, 60, 10.5),
    t('Prakash Oraon', 28, 54, 70, 15, { bold: true }),
    t('Going to: Accounts section', 28, 61.5, 70, 11),
    art(strokes('30 20', 'M2 10 H26 M18 3 L26 10 L18 17', 3), 102, 53, 7.6, 5, { name: 'Arrow' }),
    box(111, 46, 76, 24, 0.8),
    t('Taken by', 115, 48.5, 60, 10.5),
    t('Mary Kispotta', 115, 54, 70, 15, { bold: true }),
    t('Coming from: Dispatch', 115, 61.5, 70, 11),
    t('Work that is pending', 24, 76, 120, 13.5, { bold: true }),
    ...grid(24, 84, [12, 75, 40, 36], [['1', 'Reply to audit note 14', 'File 212 / A', '12 March'], ['2', 'Binding of 2024 registers', 'With binder', '20 March'], ['3', 'Scanning of old maps', '310 of 900 done', 'June']], { head: ['No.', 'Work', 'Where it stands', 'Due'], rowH: 9, size: 11.5, blank: 3, align: [C, LL, LL, C] }),
    t('Things handed over', 24, 153, 120, 13.5, { bold: true }),
    ...ticks(['Almirah keys, 3', 'Cash box, Rs 1,200', 'Stamps and seals, 2'], 24, 162, 60, 8.6, 12, { s: 4.4 }),
    ...ticks(['Computer, printer', 'File index, 84 files', 'Stock register checked'], 78, 162, 60, 8.6, 12, { s: 4.4 }),
    ...ticks(['Email access', 'Dead stock list', 'Library books'], 138, 162, 50, 8.6, 12, { s: 4.4 }),
    t('People to know', 24, 193, 120, 13.5, { bold: true }),
    ...field('Binder', 24, 202, 78, 11.5),
    ...field('Computer help', 108, 202, 78, 11.5),
    ...field('Scanning agency', 24, 211, 78, 11.5),
    ...field('Record room', 108, 211, 78, 11.5),
    t('I have given the charge as above.', 24, 228, 78, 11.5),
    t('I have checked and taken the charge.', 108, 228, 78, 11.5),
    ...signature(24, 250, 66, 'Prakash Oraon', undefined, 11),
    ...signature(120, 250, 66, 'Mary Kispotta', undefined, 11),
    t('Seen: Head of office ______________________      Date ____ / ____ / 2027', 24, 267, 162, 11.5, { align: C }),
  ]),
];

export const PRO_OFFICE: CanvasTemplate[] = [...HEADS, ...HEADS_2, ...RESUMES, ...PLANNERS, ...PAPERS];
