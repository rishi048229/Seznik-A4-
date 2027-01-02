/**
 * Professional templates: Study. Planners, trackers, reference charts and classroom paperwork for
 * school, college and competitive-exam students and their teachers. Drawings are computed as SVG
 * in page millimetres so every rule keeps its real thickness in print.
 */
import {
  art,
  BLACK,
  box,
  field,
  fill,
  GREY,
  hline,
  icon,
  INK2,
  make,
  makePages,
  rbox,
  signature,
  t,
  table,
  vline,
  WHITE,
  writingLines,
  type CanvasTemplate,
} from './template-kit';
import { glyphs, pic } from './templates-pro-kids';
import { cells } from './templates-extra';
import type { El, TextEl } from './types';

type TO = Partial<TextEl>;
const r2 = (n: number) => Math.round(n * 100) / 100;
const B: TO = { bold: true };
const C: TO = { align: 'center' };
const BC: TO = { bold: true, align: 'center' };

/** Text centred on the height `cy` (explicit line breaks only). */
function tc(text: string, x: number, cy: number, w: number, size: number, o: TO = {}): TextEl {
  const h = text.split('\n').length * size * 0.3528 * (o.lineHeight ?? 1.15);
  return t(text, x, cy - h / 2, w, size, { ...o, h });
}

/** An SVG drawn in millimetres, placed at (x, y). */
function mm(x: number, y: number, w: number, h: number, body: string, name = 'Drawing', locked = true) {
  return art(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}">${body}</svg>`, x, y, w, h, { name, locked });
}
const g = (body: string, sw = 0.4, more = '') => `<g fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${more}>${body}</g>`;
const P = (d: string, more = '') => `<path d="${d}" ${more}/>`;

/** Slanting lines filling a box: a printable "grey". */
function hatch(x: number, y: number, w: number, h: number, gap = 2.4, sw = 0.35) {
  let d = '';
  for (let k = gap; k < w + h; k += gap) {
    const x0 = Math.min(k, w);
    const y0 = k - x0;
    const y1 = Math.min(k, h);
    const x1 = k - y1;
    d += `M${r2(x0)} ${r2(y0)}L${r2(x1)} ${r2(y1)}`;
  }
  return mm(x, y, w, h, g(P(d), sw), 'Hatching');
}

/** A small heading with a heavy rule running on to the right. */
function head(text: string, x: number, y: number, w: number, size = 11): El[] {
  const tw = text.length * size * 0.3528 * 0.72 + 3;
  return [t(text, x, y, Math.min(w, tw + 6), size, { ...B, letterSpacing: 0.08 }), ...(w - tw > 6 ? [hline(x + tw, y + size * 0.21, w - tw, 0.8)] : [])];
}
const tick = (x: number, y: number, s = 4.4, done = false): El[] => [box(x, y, s, s, 0.45), ...(done ? [icon('check', x + 0.5, y + 0.5, s - 1, s - 1)] : [])];

export const PRO_STUDY: CanvasTemplate[] = [
  {
    id: 'pro-week-study-planner',
    label: 'Hour-by-hour week planner',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Seven days from 5 am to 10 pm with school, coaching and self-study blocks, goals and a week score',
    tags: ['weekly planner', 'time table', 'study schedule', 'jee', 'neet', 'padhai ka time table', 'coaching'],
    build: () => {
      const days = ['MON 4', 'TUE 5', 'WED 6', 'THU 7', 'FRI 8', 'SAT 9', 'SUN 10'];
      const x0 = 24;
      const cw = 29;
      const y0 = 38;
      const rh = 9.1;
      const first = 5;
      const hours = 17;
      const els: El[] = [
        t('THIS WEEK', 10, 8, 90, 27, { ...B, letterSpacing: 0.02 }),
        t('4 – 10 January 2027', 96, 9.5, 70, 12, B),
        t('Kavya Nair  ·  Class XII  ·  NEET 2027', 96, 15.5, 90, 10.5, { color: INK2 }),
        hline(10, 24, 277, 1.4),
      ];
      days.forEach((d, i) => els.push(tc(d, x0 + i * cw, 31.5, cw, 11.5, BC)));
      let d = '';
      for (let h = 0; h <= hours; h += 1) d += `M0 ${r2(h * rh)}H${7 * cw}`;
      let v = '';
      for (let c = 0; c <= 7; c += 1) v += `M${c * cw} 0V${r2(hours * rh)}`;
      els.push(mm(x0, y0, 7 * cw, hours * rh, g(P(d), 0.35, 'stroke-dasharray="0.4 1.6"') + g(P(v), 0.5), 'Week grid'), hline(x0, y0, 7 * cw, 0.9), hline(x0, y0 + hours * rh, 7 * cw, 0.9));
      for (let h = 0; h < hours; h += 1) {
        const hr = first + h;
        els.push(t(`${hr > 12 ? hr - 12 : hr} ${hr < 12 ? 'am' : 'pm'}`, 9, y0 + h * rh - 1.9, 13, 9, { align: 'right' }));
      }
      // day index, start hour, length, label, kind
      const blocks: [number, number, number, string, 0 | 1 | 2][] = [];
      for (let k = 0; k < 6; k += 1) blocks.push([k, 5, 2, ['Biology\nNCERT lines', 'Physics\nnumericals', 'Organic\nreactions', 'Biology\ndiagrams', 'Physics\nnumericals', 'Inorganic\nrevision'][k], 0]);
      for (let k = 0; k < 5; k += 1) blocks.push([k, 8, 6, 'SCHOOL', 1]);
      blocks.push([5, 8, 4, 'SCHOOL', 1], [5, 14, 3, 'Weekly test\nat coaching', 2]);
      for (const k of [0, 2, 4]) blocks.push([k, 16, 3, 'Coaching\nclass', 2]);
      for (const k of [1, 3]) blocks.push([k, 16, 2, ['', 'Botany\nMCQs (60)', '', 'Zoology\nMCQs (60)'][k], 0]);
      for (let k = 0; k < 5; k += 1) blocks.push([k, 20, 2, ['Homework,\nrevise notes', 'Chemistry\nproblems', 'Homework,\nrevise notes', 'Chemistry\nproblems', 'Error book\n+ formulas'][k], 0]);
      blocks.push([6, 7, 3, 'FULL MOCK\n200 minutes', 2], [6, 11, 2, 'Check paper,\nlist mistakes', 0], [6, 16, 2, 'Weak topic\nof the week', 0], [6, 19, 1, 'Plan next week', 0], [5, 19, 2, 'Family time', 0]);
      for (const [day, start, len, label, kind] of blocks) {
        const bx = x0 + day * cw + 1.2;
        const by = y0 + (start - first) * rh + 0.9;
        const bh = len * rh - 1.8;
        const bw = cw - 2.4;
        els.push(rbox(bx, by, bw, bh, 1.8, kind === 2 ? 1.1 : 0.5, { fill: WHITE }));
        if (kind === 1) els.push(hatch(bx + 1.2, by + 1.2, bw - 2.4, bh - 2.4, 3), fill(bx + 2, by + bh / 2 - 3.6, bw - 4, 7.2, WHITE));
        els.push(tc(label, bx + 0.6, by + bh / 2, bw - 1.2, 9.5, { align: 'center', bold: kind > 0, lineHeight: 1.1 }));
      }
      const px = 235;
      const pw = 52;
      els.push(...head('GOALS', px, 29, pw));
      ['Human Physiology done', 'Ray Optics: 80 sums', '3 mock sections', 'Walk 30 min a day', '7 hours of sleep'].forEach((s, i) => els.push(...tick(px, 37 + i * 8, 4.4, i === 0), t(s, px + 6.5, 37 + i * 8, pw - 6.5, 10)));
      els.push(...head('HOURS', px, 82, pw));
      const sub: [string, number][] = [['Biology', 9], ['Physics', 8], ['Chemistry', 7], ['Tests', 5]];
      sub.forEach(([s, n], i) => {
        els.push(t(s, px, 90 + i * 10.5, 30, 10, B), t(`${n} h`, px + 32, 90 + i * 10.5, 20, 10, { align: 'right' }));
        for (let k = 0; k < 10; k += 1) els.push(box(px + k * 5.2, 94.8 + i * 10.5, 4.6, 3, 0.35, k < n ? { fill: BLACK } : {}));
      });
      els.push(...head('DOUBTS TO ASK', px, 136, pw), ...writingLines(px, 149, pw, 3, 8.5, 0.35), rbox(px, 173, pw, 20, 3, 0.9), t('My score for this week', px, 175, pw, 9.5, C), tc('____ / 10', px, 186, pw, 17, BC));
      els.push(t('Thick box: class or test     Hatched: school     Thin box: self-study', x0, 195, 203, 9.5, { color: INK2 }));
      return make('a4-land', 'Week study planner', els);
    },
  },
  {
    id: 'pro-daily-study-sheet',
    label: 'Daily study sheet',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a5',
    blurb: 'One A5 page a day: three big tasks, focus-session tomatoes, hour log, water and a night review',
    tags: ['daily planner', 'to do', 'pomodoro', 'din ka plan', 'focus', 'study log'],
    build: () => {
      const els: El[] = [
        rbox(8, 8, 30, 30, 4, 1.1),
        t('MON', 8, 10, 30, 11, { ...BC, letterSpacing: 0.15 }),
        tc('11', 8, 24, 30, 42, BC),
        t('JAN 2027', 8, 32, 30, 9, C),
        t('Today I will finish', 43, 8.5, 97, 17, B),
        t('37 days left for the board exam', 43, 17, 97, 10, { color: INK2 }),
      ];
      ['Electrostatics: 25 numericals', 'Write 2 English letters', 'Revise Maths chapter 7 formulas'].forEach((s, i) => {
        const y = 24 + i * 7.6;
        els.push(...tick(43, y, 5, i === 0), t(s, 51, y + 0.2, 89, 11, B));
      });
      els.push(hline(8, 48.5, 132, 1));
      els.push(t('HOUR LOG', 8, 52, 60, 10.5, { ...B, letterSpacing: 0.1 }));
      const rows: [string, string][] = [['5 – 7 am', 'Physics numericals'], ['7 – 8 am', 'Get ready, breakfast'], ['8 am – 2 pm', 'School'], ['3 – 4 pm', 'Lunch and rest'], ['4 – 6 pm', 'Maths exercise 7.2'], ['6 – 7 pm', 'Cricket'], ['7 – 9 pm', 'English + Chemistry'], ['9 – 10 pm', 'Revise the day']];
      rows.forEach(([a, b], i) => {
        const y = 58.5 + i * 9.4;
        els.push(hline(8, y + 8.4, 80, 0.35), t(a, 8, y + 2, 26, 9.5, B), t(b, 34, y + 2, 54, 10));
      });
      els.push(t('FOCUS SESSIONS', 95, 52, 45, 10.5, { ...B }), t('25 min work, 5 min break', 95, 57.5, 45, 9, { color: INK2 }));
      for (let i = 0; i < 12; i += 1) {
        const x = 95 + (i % 4) * 11.4;
        const y = 63 + Math.floor(i / 4) * 12;
        els.push(pic('tomato', x, y, 10, 0.5), ...(i < 5 ? [icon('check', x + 3, y + 3.6, 4.2, 4.2)] : []));
      }
      els.push(t('WATER', 95, 103, 45, 10.5, B));
      for (let i = 0; i < 8; i += 1) els.push(icon('drop', 95 + i * 5.6, 109, 4.6, 6.4, { fill: i < 4 ? BLACK : '', stroke: BLACK, strokeW: 0.4 }));
      els.push(t('MOBILE TIME', 95, 120, 45, 10.5, B), t('Limit 45 min', 95, 126, 24, 9.5), t('Used ______', 118, 126, 22, 9.5));
      els.push(rbox(8, 139, 132, 30, 3, 0.9), t('NIGHT REVIEW', 12, 141.5, 60, 10.5, { ...B, letterSpacing: 0.1 }), t('What went well?', 12, 149, 30, 10), hline(42, 153, 94, 0.35), t('What will I fix tomorrow?', 12, 158.5, 46, 10), hline(58, 162.5, 78, 0.35));
      els.push(t('HOURS STUDIED', 8, 175, 50, 10.5, B));
      for (let i = 0; i < 12; i += 1) els.push(box(8 + i * 11, 182, 11, 9, 0.45, i < 6 ? { fill: BLACK } : {}), tc(`${i + 1}`, 8 + i * 11, 186.6, 11, 10, { ...BC, color: i < 6 ? WHITE : BLACK }));
      els.push(t('“Small steps, every single day.”', 8, 195, 132, 11, { align: 'center', italic: true, font: 'serif' }));
      return make('a5', 'Daily study sheet', els);
    },
  },
  {
    id: 'pro-academic-year-calendar',
    label: 'Academic year calendar 2027–28',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'April 2027 to March 2028 on one sheet with terms, exams and national holidays',
    tags: ['school calendar', 'year planner', 'session 2027-28', 'holiday list', 'chhutti', 'annual planner'],
    build: () => {
      const names = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
      const notes = ['5 Session begins · 14 Ambedkar Jayanti', '17 – 31 Summer break', '1 – 27 Summer break · 28 Reopens', '19 – 24 Periodic test 1', '15 Independence Day', '5 Teachers’ Day · 20 Half-yearly exams', '2 Gandhi Jayanti · 9 Dussehra · 29 Diwali', '14 Children’s Day · 22 Annual sports', '25 Christmas · 27 Winter break', '10 Reopens · 26 Republic Day', '1 – 5 Pre-board · 28 Science Day', '6 – 20 Annual exams · 31 Results'];
      const els: El[] = [
        t('2027–28', 10, 7, 80, 32, { ...B, letterSpacing: -0.01 }),
        t('ACADEMIC YEAR CALENDAR', 82, 9, 110, 13, { ...B, letterSpacing: 0.1 }),
        t('Shanti Niketan Public School, Nashik', 82, 15.6, 110, 10.5, { color: INK2 }),
        t('TERM 1   5 April – 30 September\nTERM 2   1 October – 31 March', 200, 9, 87, 10.5, { align: 'right', lineHeight: 1.35, bold: true }),
        hline(10, 22.5, 277, 1.3),
      ];
      names.forEach((name, i) => {
        const year = i < 9 ? 2027 : 2028;
        const m = (i + 3) % 12;
        const firstDay = (new Date(year, m, 1).getDay() + 6) % 7;
        const count = new Date(year, m + 1, 0).getDate();
        const x = 10 + (i % 4) * 70;
        const y = 26 + Math.floor(i / 4) * 58.5;
        const lines = ['Mo Tu We Th Fr Sa Su'];
        let line = '   '.repeat(firstDay);
        for (let k = 1; k <= count; k += 1) {
          line += `${k < 10 ? ' ' : ''}${k}`;
          if ((firstDay + k) % 7 === 0) {
            lines.push(line);
            line = '';
          } else line += ' ';
        }
        if (line.trim()) lines.push(line.trimEnd());
        els.push(
          rbox(x, y, 67, 55, 2.5, 0.5),
          t(name, x + 3.5, y + 1.8, 40, 13, B),
          t(`${year}`, x + 44, y + 2.7, 19.5, 9.5, { align: 'right', color: INK2 }),
          hline(x, y + 9, 67, 0.5),
          t(lines.join('\n'), x + 4, y + 10.2, 62, 12.5, { font: 'mono', lineHeight: 1.08 }),
          hline(x + 3.5, y + 44, 60, 0.35),
          t(notes[i], x + 3, y + 46.5, 62, 10, { bold: true, font: 'condensed' })
        );
      });
      els.push(t('Festival dates follow the official holiday list; please confirm them with the school circular.', 10, 202, 277, 9, { color: INK2, align: 'center' }));
      return make('a4-land', 'Academic year 2027-28', els);
    },
  },
  {
    id: 'pro-mock-test-tracker',
    label: 'Mock test score tracker',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Log of 12 mock tests by subject with accuracy, and a graph to plot the total score',
    tags: ['mock test', 'score graph', 'jee main', 'test series', 'marks tracker', 'rank', 'analysis'],
    build: () => {
      const cols = [12, 26, 20, 20, 20, 22, 20, 46];
      const data = [['10.01.27', '42', '38', '51', '61%'], ['17.01.27', '48', '45', '49', '64%'], ['24.01.27', '51', '52', '58', '69%'], ['31.01.27', '47', '60', '62', '71%'], ['07.02.27', '58', '61', '66', '74%']];
      const why = ['Silly sign errors in Maths', 'Ran out of time in Physics', 'Guessed 6, lost 5 marks', 'Thermodynamics is weak', 'Good pace. Keep this order'];
      const totals = data.map((d) => +d[1] + +d[2] + +d[3]);
      const els: El[] = [
        t('MOCK TEST TRACKER', 12, 11, 130, 24, B),
        t('Arjun Deshmukh  ·  JEE (Main) style tests  ·  Maximum marks 300', 12, 21.5, 130, 10.5, { color: INK2 }),
        rbox(148, 10, 50, 18, 3, 1.1),
        t('MY TARGET', 148, 11.5, 50, 9, { ...BC, letterSpacing: 0.15 }),
        tc('210 +', 148, 21.5, 50, 22, BC),
        ...table(12, 34, cols, 9.2, 12, { header: ['No.', 'Date', 'Physics\n/100', 'Chem.\n/100', 'Maths\n/100', 'TOTAL\n/300', 'Accuracy', 'What I learnt'], headerH: 11.5, size: 9.5, numbered: true }),
        ...cells(12, 34, 11.5, cols, 9.2, data.map((d) => ['', d[0], d[1], d[2], d[3], '', d[4]]), 10.5, { color: BLACK, align: 'center' }),
        ...why.map((s, i) => tc(s, 154, 34 + 11.5 + 9.2 * (i + 0.5), 43, 10.5, { font: 'condensed' })),
      ];
      totals.forEach((n, i) => els.push(tc(`${n}`, 110, 34 + 11.5 + 9.2 * (i + 0.5), 22, 12, BC)));
      const gx = 26;
      const gy = 173;
      const gw = 168;
      const gh = 84;
      let grid = '';
      for (let k = 0; k <= 6; k += 1) grid += `M0 ${(k * gh) / 6}H${gw}`;
      let vert = '';
      for (let k = 1; k <= 12; k += 1) vert += `M${(k - 0.5) * 14} 0V${gh}`;
      const pts = totals.map((n, i) => [(i + 0.5) * 14, gh - (n / 300) * gh]);
      const line = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${r2(a)} ${r2(b)}`).join('');
      const ty = gh - 0.7 * gh;
      els.push(
        t('SCORE GRAPH', 12, 162, 80, 12, { ...B, letterSpacing: 0.08 }),
        t('Mark a dot for each total and join the dots.', 90, 162.5, 108, 10, { align: 'right', color: INK2 }),
        mm(gx, gy, gw, gh, g(P(grid), 0.35) + g(P(vert), 0.35, 'stroke-dasharray="0.5 2"') + g(P(`M0 ${ty}H${gw}`), 0.9, 'stroke-dasharray="4 2"') + g(P(line), 1) + `<g fill="#000">${pts.map(([a, b]) => `<circle cx="${r2(a)}" cy="${r2(b)}" r="1.7"/>`).join('')}</g>`, 'Score graph', false),
        vline(gx, gy, gh, 0.9),
        hline(gx, gy + gh, gw, 0.9)
      );
      for (let k = 0; k <= 6; k += 1) els.push(tc(`${300 - k * 50}`, 12, gy + (k * gh) / 6, 12, 9.5, { align: 'right' }));
      for (let k = 1; k <= 12; k += 1) els.push(t(`${k}`, gx + (k - 1) * 14, gy + gh + 1.5, 14, 9.5, C));
      els.push(fill(gx + 134, gy + ty - 6.3, 33, 5.4, WHITE), t('Target 210', gx + 134, gy + ty - 6, 32, 10, { ...B, align: 'right' }));
      els.push(t('Test number', gx, gy + gh + 6.5, gw, 9.5, C), t('Accuracy = correct answers ÷ attempted questions × 100.   Re-solve every wrong question within 24 hours.', 12, 276, 186, 9.5, { align: 'center', color: INK2 }), hline(12, 274, 186, 0.5));
      return make('a4', 'Mock test tracker', els);
    },
  },
  {
    id: 'pro-mistake-notebook',
    label: 'Mistake notebook page',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Four cards to record a wrong question, why it went wrong and the right method',
    tags: ['error log', 'error book', 'galti copy', 'wrong questions', 'jee', 'neet', 'ssc'],
    build: () => {
      const els: El[] = [t('My Mistake Notebook', 12, 9, 120, 23, { ...B, font: 'serif' }), ...field('Subject', 136, 10, 62, 10.5), ...field('Page no.', 136, 18, 62, 10.5), hline(12, 26, 186, 1)];
      const data: [string, string, string, string, number][] = [
        ['Maths · Quadratics', 'If one root of x² – 6x + k = 0 is 2, find k.', 'Put x = –2 in place of 2 and got k = –16.', 'Put x = 2:  4 – 12 + k = 0,  so k = 8.\nCheck: sum of roots 2 + 4 = 6.', 1],
        ['Physics · Motion', 'A car starts from rest and reaches 72 km/h in 10 s. Find the distance covered.', 'Used 72 directly, without changing km/h to m/s.', '72 km/h = 20 m/s.  a = 20 ÷ 10 = 2 m/s².\ns = ½ × 2 × 10² = 100 m.', 0],
        ['Reasoning · Ratio', 'A : B = 2 : 3 and B : C = 4 : 5. Find A : B : C.', 'Wrote 2 : 3 : 5 without making B equal.', 'Make B equal (12):  A : B = 8 : 12 and\nB : C = 12 : 15.  Answer 8 : 12 : 15.', 2],
      ];
      for (let i = 0; i < 4; i += 1) {
        const y = 31 + i * 63.5;
        const d = data[i];
        els.push(rbox(12, y, 186, 59.5, 3, 0.9), vline(105, y + 10, 36.5, 0.4), hline(12, y + 10, 186, 0.5), hline(12, y + 46.5, 186, 0.5));
        els.push(tc(`${i + 1}`, 14, y + 5.2, 8, 14, BC), tc(d?.[0] ?? 'Topic', 24, y + 5.2, 70, 11, B), tc(d ? 'Source:  Mock test 3      Date:  18.01.27' : 'Source: ______________    Date: __________', 106, y + 5.2, 88, 9.5, { align: 'right' }));
        els.push(t('QUESTION', 16, y + 12, 50, 9, { ...B, letterSpacing: 0.1 }), t('RIGHT METHOD', 109, y + 12, 60, 9, { ...B, letterSpacing: 0.1 }), t('WHERE I WENT WRONG', 16, y + 30, 70, 9, { ...B, letterSpacing: 0.1 }));
        if (d) els.push(t(d[1], 16, y + 16.3, 86, 11.5, { lineHeight: 1.2 }), t(d[2], 16, y + 34.3, 86, 11.5, { lineHeight: 1.2 }), t(d[3], 109, y + 17, 86, 11.5, { lineHeight: 1.45 }));
        else els.push(...writingLines(16, y + 22.5, 85, 1, 7, 0.35), ...writingLines(16, y + 28, 85, 1, 7, 0.35), ...writingLines(16, y + 42, 85, 1, 7, 0.35), ...writingLines(109, y + 23, 85, 4, 7, 0.35));
        ['Careless', 'Concept', 'Formula', 'No time'].forEach((s, k) => els.push(...tick(16 + k * 25, y + 50.7, 4.2, !!d && (d[4] === 2 ? k === 1 : d[4] === 1 ? k === 0 : k === 2)), t(s, 21.5 + k * 25, y + 50.5, 19, 9.5)));
        els.push(t('Solved again on', 118, y + 50.5, 28, 9.5), ...[0, 1, 2].flatMap((k) => [rbox(147 + k * 16, y + 49, 14.5, 7.5, 1.5, 0.45)]), ...(d ? [tc('25/1', 147, y + 52.8, 14.5, 9.5, C)] : []));
      }
      els.push(t('Read this page again the night before every test.', 12, 285, 186, 10, { align: 'center', italic: true, font: 'serif' }));
      return make('a4', 'Mistake notebook', els);
    },
  },
  {
    id: 'pro-mains-answer-sheet',
    label: 'Mains answer writing sheet',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-page descriptive answer sheet with margins, a word guide and an evaluator’s strip',
    tags: ['upsc mains', 'answer writing', 'uttar pustika', 'state psc', 'gs paper', 'essay sheet'],
    build: () => {
      const page = (second: boolean): El[] => {
        const top = second ? 20 : 62;
        const rows = second ? 24 : 21;
        const gap = second ? 9.25 : 10;
        const els: El[] = [
          vline(26, 12, 273, 0.6),
          vline(184, 12, 273, 0.6),
          t('Do not write in this margin', -7, 145, 50, 9, { rot: -90, align: 'center', color: INK2 }),
          t('Do not write in this margin', 167, second ? 252 : 259, 50, 9, { rot: 90, align: 'center', color: INK2 }),
          hline(10, 12, 190, 0.9),
          hline(10, 285, 190, 0.9),
        ];
        for (let i = 0; i < rows; i += 1) {
          const y = top + i * gap + gap;
          els.push(hline(29, y, 152, 0.35));
        }
        const half = second ? 11 : 9;
        els.push(tc(second ? '200' : '50', 186, top + 5 * gap, 12, 9.5, C), tc(second ? '250' : '100', 186, top + half * gap + gap, 12, 9.5, C), tc(second ? 'words' : '150', 186, top + (second ? 11 : 15) * gap + gap * 1.7, 12, 9.5, C));
        if (!second)
          els.push(
            t('ANSWER WRITING PRACTICE', 29, 15, 92, 12.5, { ...B, letterSpacing: 0.04 }),
            t('GS Paper II  ·  Date 12.01.2027', 118, 15.5, 63, 10, { align: 'right' }),
            box(29, 23, 152, 32, 0.8),
            vline(44, 23, 32, 0.5),
            vline(160, 23, 32, 0.5),
            t('Q.', 29, 25, 15, 10, C),
            tc('3', 29, 40, 15, 24, BC),
            t('“Local self-government is the school of democracy.” Discuss the achievements of Panchayati Raj Institutions and the reasons why many still depend on State funds.', 47, 25.5, 111, 13, { lineHeight: 1.25, font: 'serif' }),
            t('Marks', 160, 25, 21, 10, C),
            tc('15', 160, 37, 21, 22, BC),
            t('250 words', 160, 46.5, 21, 10, C),
            t('Start: 6:10 am', 29, 56.5, 50, 9.5),
            t('Finish by: 6:21 am', 131, 56.5, 50, 9.5, { align: 'right' })
          );
        else {
          els.push(t('Q. 3 (continued)', 29, 14, 60, 10, B), t('Page 2', 131, 14, 50, 10, { align: 'right' }));
          const y = 255;
          const w = 152 / 5;
          els.push(box(29, y, 152, 26, 0.9), hline(29, y + 8, 152, 0.45));
          ['Introduction', 'Content', 'Examples', 'Conclusion', 'TOTAL'].forEach((s, i) => els.push(tc(s, 29 + i * w, y + 4.2, w, 9.5, BC), tc(['/2', '/7', '/3', '/3', '/15'][i], 29 + i * w, y + 17, w - 3, 13, { align: 'right', bold: i === 4 }), ...(i ? [vline(29 + i * w, y, 26, 0.45)] : [])));
          els.push(t('FOR THE EVALUATOR', 29, y - 5.2, 80, 9.5, { ...B, letterSpacing: 0.1 }));
        }
        return els;
      };
      const second = page(true).filter((el) => !(el.type === 'shape' && el.kind === 'line' && el.w === 152 && el.y > 246 && el.y < 254.5));
      return makePages('a4', 'Mains answer sheet', [page(false), second]);
    },
  },
  {
    id: 'pro-omr-sheet-100',
    label: 'OMR answer sheet, 100 questions',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Practice OMR with 100 questions, roll number bubbles, set code and signatures',
    tags: ['omr', 'bubble sheet', 'mcq', 'answer sheet', 'prelims', 'ssc', 'railway', 'goley'],
    build: () => {
      const bubble = (cx: number, cy: number, ch: string, r = 2.15) => `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r}"/>${glyphs(ch, cx, cy, r * 1.15)}`;
      const els: El[] = [
        t('OMR ANSWER SHEET', 12, 10, 120, 21, B),
        t('Gurukul Test Series, Patna  ·  Practice use only', 12, 19, 120, 10.5, { color: INK2 }),
        ...field('Candidate', 12, 28, 112, 11, { bold: true }),
        ...field('Exam', 12, 37, 66, 11, { bold: true }),
        ...field('Date', 82, 37, 42, 11, { bold: true }),
        ...field('Centre', 12, 46, 112, 11, { bold: true }),
        rbox(12, 54, 112, 26, 2, 0.5),
        t('HOW TO MARK', 15, 55.5, 50, 9.5, B),
        t('Use a blue or black ball pen. Fill the circle fully.\nMark one circle only. Do not tick or cross.', 15, 60.5, 106, 10, { lineHeight: 1.2 }),
        mm(15, 71, 60, 7, g(`<circle cx="4" cy="3.5" r="2.4" fill="#000"/><circle cx="30" cy="3.5" r="2.4"/><circle cx="38" cy="3.5" r="2.4"/><circle cx="46" cy="3.5" r="2.4"/>` + P('M28.6 3.6 L29.7 4.8 L31.6 2.2 M36.6 2.1 L39.4 4.9 M39.4 2.1 L36.6 4.9'), 0.45) + `<circle cx="46" cy="3.5" r="1" fill="#000"/>`),
        t('Right', 23.5, 72.4, 15, 9.5, B),
        t('Wrong', 65, 72.4, 20, 9.5, B),
        box(128, 10, 52, 70, 0.7),
        t('ROLL NUMBER', 128, 11, 52, 9.5, BC),
        box(183, 10, 15, 32, 0.7),
        t('SET', 183, 11, 15, 9.5, BC),
        box(183, 45, 15, 35, 0.7),
        t('Marks', 183, 46.5, 15, 9.5, BC),
        hline(185, 72, 11, 0.45),
      ];
      let b = '';
      for (let c = 0; c < 6; c += 1) {
        b += `<rect x="${3 + c * 7.8}" y="6.5" width="7" height="6.6"/>`;
        for (let d = 0; d < 10; d += 1) b += bubble(6.5 + c * 7.8, 17 + d * 5.5, `${d}`);
      }
      els.push(mm(128, 10, 52, 70, g(b, 0.4), 'Roll bubbles'));
      els.push(mm(183, 10, 15, 32, g(['A', 'B', 'C', 'D'].map((s, i) => bubble(7.5, 10 + i * 5.7, s)).join(''), 0.4), 'Set bubbles'));
      const top = 86;
      const rh = 6.9;
      for (let c = 0; c < 4; c += 1) {
        const x = 12 + c * 47;
        let bb = '';
        let sep = '';
        for (let q = 0; q < 25; q += 1) {
          ['A', 'B', 'C', 'D'].forEach((s, k) => {
            bb += bubble(16 + k * 7.6, rh * (q + 0.5), s, 2.3);
          });
          if (q % 5 === 0 && q) sep += `M0 ${r2(rh * q)}H45`;
        }
        els.push(box(x, top, 45, rh * 25, 0.7), mm(x, top, 45, rh * 25, g(bb, 0.4) + g(P(sep), 0.5), 'Answer bubbles'));
        for (let k = 0; k < 5; k += 1) els.push(t([1, 2, 3, 4, 5].map((n) => `${c * 25 + k * 5 + n}`).join('\n'), x + 1, top + k * 5 * rh + 0.1, 10.5, 11, { ...B, align: 'right', lineHeight: rh / (11 * 0.3528), h: 5 * rh - 1.4 }));
      }
      els.push(...signature(12, 275, 70, 'Candidate’s signature', undefined, 10), ...signature(128, 275, 70, 'Invigilator’s signature', undefined, 10));
      for (const [x, y] of [[12, 81.6], [195, 81.6], [12, 260], [195, 260]]) els.push(fill(x, y, 3, 3));
      return make('a4', 'OMR sheet 100', els);
    },
  },
  {
    id: 'pro-maths-formula-sheet',
    label: 'Maths formula sheet',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Algebra, mensuration, trigonometry, coordinate geometry and statistics on one revision page',
    tags: ['formula chart', 'ganit sutra', 'class 10 maths', 'revision', 'trigonometry table', 'ssc maths'],
    build: () => {
      const els: El[] = [fill(0, 0, 210, 20), t('MATHS FORMULA SHEET', 12, 5.2, 130, 20, { ...B, color: WHITE }), t('Classes 9 and 10', 140, 7.4, 58, 12, { align: 'right', color: WHITE, bold: true })];
      const block = (title: string, x: number, y: number, w: number, h: number, text: string, size = 11, tw = w - 8) => els.push(rbox(x, y, w, h, 2.5, 0.6), fill(x + 4, y - 2.8, title.length * 2.05 + 5, 5.6, WHITE), t(title, x + 6, y - 2.5, w - 10, 11.5, B), t(text, x + 5, y + 5, tw, size, { lineHeight: 1.45 }));
      block('Algebra', 12, 28, 91, 66, '(a + b)² = a² + 2ab + b²\n(a – b)² = a² – 2ab + b²\na² – b² = (a + b)(a – b)\n(a + b)³ = a³ + b³ + 3ab(a + b)\na³ + b³ = (a + b)(a² – ab + b²)\na³ – b³ = (a – b)(a² + ab + b²)\n(a + b + c)² = a² + b² + c²\n                       + 2(ab + bc + ca)', 12.5);
      block('Quadratic and AP', 107, 28, 91, 66, 'ax² + bx + c = 0,   D = b² – 4ac\n\n\n\nSum of roots = –b/a\nProduct of roots = c/a\nAP:  nth term = a + (n – 1)d\nSum = n/2 [2a + (n – 1)d]', 11.5);
      els.push(t('x  =', 113, 45, 12, 13, B), t('–b ± √(b² – 4ac)', 124, 41.6, 46, 13, { ...BC }), hline(124, 48.2, 46, 0.5), t('2a', 124, 48.6, 46, 13, BC));
      block('Trigonometry', 12, 101, 186, 64, '', 11);
      const cols = [18, 15, 15, 15, 15, 15];
      els.push(...table(17, 107, cols, 7.6, 6, { header: ['Angle', '0°', '30°', '45°', '60°', '90°'], headerH: 7.6, size: 10.5 }), ...cells(17, 107, 7.6, cols, 7.6, [['sin', '0', '1/2', '1/√2', '√3/2', '1'], ['cos', '1', '√3/2', '1/√2', '1/2', '0'], ['tan', '0', '1/√3', '1', '√3', 'n.d.'], ['cot', 'n.d.', '√3', '1', '1/√3', '0'], ['sec', '1', '2/√3', '√2', '2', 'n.d.'], ['cosec', 'n.d.', '2', '√2', '2/√3', '1']], 11, { color: BLACK, align: 'center' }));
      els.push(
        mm(122, 106, 30, 27, g(P('M3 22 H26 V3 Z') + P('M22.5 22 V18.5 H26'), 0.6)),
        t('A', 119, 126, 6, 10, B), t('C', 149, 127, 6, 10, B), t('B', 149, 106, 6, 10, B),
        t('sin A = BC/AB\ncos A = AC/AB\ntan A = BC/AC', 158, 107.5, 38, 11, { lineHeight: 1.45 }),
        t('sin² A + cos² A = 1\n1 + tan² A = sec² A\n1 + cot² A = cosec² A', 122, 136, 50, 11.5, { lineHeight: 1.45, bold: true }),
        t('sin (90° – A)\n= cos A', 169, 136, 27, 10.5, { lineHeight: 1.4 })
      );
      block('Areas and volumes', 12, 172, 110, 72, '', 11);
      const mcols = [25, 38, 37];
      els.push(...table(17, 178, mcols, 7.6, 7, { header: ['Solid', 'Surface area', 'Volume'], headerH: 7.6, size: 10.5 }), ...cells(17, 178, 7.6, mcols, 7.6, [['Cuboid', '2(lb + bh + hl)', 'l × b × h'], ['Cube', '6a²', 'a³'], ['Cylinder', '2πr(r + h)', 'πr²h'], ['Cone', 'πr(l + r)', '⅓ πr²h'], ['Sphere', '4πr²', '4/3 πr³'], ['Hemisphere', '3πr²', '2/3 πr³'], ['Circle', 'Area πr²', 'Perimeter 2πr']], 11, { color: BLACK, align: 'center' }));
      block('Coordinate geometry', 126, 172, 72, 72, '', 10.5);
      els.push(t('Distance between two points', 131, 177, 62, 10.5), t('Section formula (m : n)', 131, 190, 62, 10.5), t('Mid-point', 131, 208.5, 62, 10.5));
      els.push(t('√[(x₂ – x₁)² + (y₂ – y₁)²]', 131, 182, 65, 12, B), t('x = (mx₂ + nx₁) / (m + n)\ny = (my₂ + ny₁) / (m + n)', 131, 195, 65, 12, { ...B, lineHeight: 1.3 }), t('( (x₁ + x₂)/2 , (y₁ + y₂)/2 )', 131, 213.5, 65, 12, B), hline(130, 221, 64, 0.4), t('Heron’s formula,  s = (a + b + c)/2', 131, 224, 66, 10.5), t('Area = √[s(s–a)(s–b)(s–c)]', 131, 230.5, 65, 12, B));
      block('Statistics and probability', 12, 251, 186, 34, 'Mean = Σfx / Σf\nMedian = l + [(n/2 – cf) / f] × h\nMode = l + [(f₁ – f₀) / (2f₁ – f₀ – f₂)] × h', 11.5, 100);
      els.push(vline(118, 255, 26, 0.4), t('3 Median = Mode + 2 Mean\nP(E) = favourable / total outcomes\nP(E) + P(not E) = 1', 122, 256, 74, 11.5, { lineHeight: 1.45 }));
      return make('a4', 'Maths formula sheet', els);
    },
  },
  {
    id: 'pro-periodic-table',
    label: 'Periodic table of elements',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'All 118 elements with atomic number, symbol and mass; metals, metalloids and non-metals marked',
    tags: ['periodic table', 'chemistry chart', 'aavart sarni', 'elements', 'atomic mass', 'class 11'],
    build: () => {
      const raw = 'H 1.008,He 4.003,Li 6.94,Be 9.012,B 10.81,C 12.01,N 14.01,O 16.00,F 19.00,Ne 20.18,Na 22.99,Mg 24.31,Al 26.98,Si 28.09,P 30.97,S 32.06,Cl 35.45,Ar 39.95,K 39.10,Ca 40.08,Sc 44.96,Ti 47.87,V 50.94,Cr 52.00,Mn 54.94,Fe 55.85,Co 58.93,Ni 58.69,Cu 63.55,Zn 65.38,Ga 69.72,Ge 72.63,As 74.92,Se 78.97,Br 79.90,Kr 83.80,Rb 85.47,Sr 87.62,Y 88.91,Zr 91.22,Nb 92.91,Mo 95.95,Tc (98),Ru 101.1,Rh 102.9,Pd 106.4,Ag 107.9,Cd 112.4,In 114.8,Sn 118.7,Sb 121.8,Te 127.6,I 126.9,Xe 131.3,Cs 132.9,Ba 137.3,La 138.9,Ce 140.1,Pr 140.9,Nd 144.2,Pm (145),Sm 150.4,Eu 152.0,Gd 157.3,Tb 158.9,Dy 162.5,Ho 164.9,Er 167.3,Tm 168.9,Yb 173.0,Lu 175.0,Hf 178.5,Ta 180.9,W 183.8,Re 186.2,Os 190.2,Ir 192.2,Pt 195.1,Au 197.0,Hg 200.6,Tl 204.4,Pb 207.2,Bi 209.0,Po (209),At (210),Rn (222),Fr (223),Ra (226),Ac (227),Th 232.0,Pa 231.0,U 238.0,Np (237),Pu (244),Am (243),Cm (247),Bk (247),Cf (251),Es (252),Fm (257),Md (258),No (259),Lr (262),Rf (267),Db (268),Sg (269),Bh (270),Hs (269),Mt (278),Ds (281),Rg (282),Cn (285),Nh (286),Fl (289),Mc (290),Lv (293),Ts (294),Og (294)'.split(',');
      const metalloid = new Set(['B', 'Si', 'Ge', 'As', 'Sb', 'Te']);
      const non = new Set(['H', 'He', 'C', 'N', 'O', 'F', 'Ne', 'P', 'S', 'Cl', 'Ar', 'Se', 'Br', 'Kr', 'I', 'Xe', 'At', 'Rn', 'Ts', 'Og']);
      const cw = 15.2;
      const ch = 16.4;
      const x0 = 15;
      const y0 = 27;
      const els: El[] = [];
      let thin = '';
      let thick = '';
      let dots = '';
      raw.forEach((s, i) => {
        const [sym, mass] = s.split(' ');
        const z = i + 1;
        let c: number;
        let r: number;
        if (z >= 57 && z <= 71) [c, r] = [z - 57 + 3, 7.55];
        else if (z >= 89 && z <= 103) [c, r] = [z - 89 + 3, 8.55];
        else {
          const starts = [1, 3, 11, 19, 37, 55, 87];
          r = starts.filter((a) => a <= z).length - 1;
          const k = z - starts[r];
          if (r === 0) c = k ? 17 : 0;
          else if (r < 3) c = k < 2 ? k : k + 10;
          else if (r < 5) c = k;
          else c = k < 2 ? k : k - 14;
        }
        const x = x0 + c * cw;
        const y = y0 + r * ch;
        const rect = `<rect x="${r2(x + 0.35)}" y="${r2(y + 0.35)}" width="${cw - 0.7}" height="${ch - 0.7}"/>`;
        if (non.has(sym)) thick += rect;
        else {
          thin += rect;
          if (metalloid.has(sym)) dots += `<path d="M${r2(x + cw - 0.35)} ${r2(y + 0.35)}h-4.6l4.6 4.6z"/>`;
        }
        els.push(t(`${z}`, x + 1, y + 1, 9, 9, { h: 3.6 }), tc(sym, x, y + ch / 2 + 0.1, cw, 15.5, BC), t(mass, x, y + ch - 4.6, cw, 9, { align: 'center', h: 3.6, font: 'condensed' }));
      });
      els.unshift(mm(0, 0, 297, 210, g(thin, 0.4) + g(thick, 1.05) + `<g fill="#000">${dots}</g>`, 'Element boxes'));
      for (let c = 1; c <= 18; c += 1) els.push(t(`${c}`, x0 + (c - 1) * cw, y0 - 4.4 + (c === 1 || c === 18 ? 0 : c === 2 || c >= 13 ? ch : ch * 3), cw, 9.5, BC));
      for (let p = 1; p <= 7; p += 1) els.push(tc(`${p}`, 9, y0 + (p - 0.5) * ch, 5, 9.5, BC));
      els.push(
        t('PERIODIC TABLE', 50, 7.5, 200, 24, BC),
        t('OF THE ELEMENTS', 50, 17, 200, 11, { ...BC, letterSpacing: 0.3 }),
        tc('57–71', x0 + 2 * cw, y0 + 5.5 * ch, cw, 10, BC),
        tc('89–103', x0 + 2 * cw, y0 + 6.5 * ch, cw, 10, BC),
        t('Lanthanoids', 15, y0 + 8.05 * ch - 2, 42, 10.5, { ...B, align: 'right' }),
        t('Actinoids', 15, y0 + 9.05 * ch - 2, 42, 10.5, { ...B, align: 'right' })
      );
      const kx = x0 + 2.4 * cw;
      els.push(box(kx, 30, 23, 25, 0.5), t('26', kx + 1.5, 31, 12, 11), tc('Fe', kx, 43, 23, 25, BC), t('55.85', kx, 49.5, 23, 10, C), t('Atomic number', kx + 26, 31, 36, 9.5), t('Symbol', kx + 26, 41, 36, 9.5), t('Atomic mass', kx + 26, 50, 36, 9.5), hline(kx + 9, 33, 16, 0.35), hline(kx + 18.5, 43, 6.5, 0.35), hline(kx + 17, 51.8, 8, 0.35));
      els.push(box(125, 31, 7, 5.5, 0.4), t('Metal', 134, 31.5, 30, 9.5), box(125, 40, 7, 5.5, 0.4), mm(125, 40, 7, 5.5, '<path d="M7 0h-4l4 4z" fill="#000"/>'), t('Metalloid', 134, 40.5, 30, 9.5), box(125.3, 49.3, 6.4, 5, 1.05), t('Non-metal', 134, 49.5, 30, 9.5));
      els.push(t('Mass in brackets: the longest-lived isotope.', 15, 190, 273.6, 9, { align: 'right', color: INK2, h: 4 }));
      return make('a4-land', 'Periodic table', els);
    },
  },
  {
    id: 'pro-physics-constants-chart',
    label: 'Units and constants chart',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'SI base and derived units, prefixes, physical constants and quick conversions for the study table',
    tags: ['si units', 'physics constants', 'matrak', 'prefixes', 'conversion table', 'class 11 physics'],
    build: () => {
      const els: El[] = [
        t('Units & Constants', 12, 9, 130, 29, { ...B, font: 'serif' }),
        t('The one-page physics companion', 12, 22, 120, 11.5, { italic: true, font: 'serif' }),
        mm(160, 8, 38, 22, g('<circle cx="19" cy="11" r="2.4" fill="#000"/><ellipse cx="19" cy="11" rx="17" ry="5"/><ellipse cx="19" cy="11" rx="17" ry="5" transform="rotate(35 19 11)"/><ellipse cx="19" cy="11" rx="17" ry="5" transform="rotate(-35 19 11)"/>', 0.6)),
        hline(12, 31, 186, 1.2),
        hline(12, 32.6, 186, 0.4),
      ];
      const tab = (title: string, x: number, y: number, cols: number[], rh: number, header: string[], rows: string[][], size = 10.5) => {
        els.push(t(title, x, y, 90, 12, B), ...table(x, y + 6.5, cols, rh, rows.length, { header, headerH: rh, size: 10 }), ...cells(x, y + 6.5, rh, cols, rh, rows, size, { color: BLACK, align: 'center' }));
      };
      tab('Seven base units', 12, 37, [43, 29, 18], 7.4, ['Quantity', 'Unit', 'Symbol'], [['Length', 'metre', 'm'], ['Mass', 'kilogram', 'kg'], ['Time', 'second', 's'], ['Electric current', 'ampere', 'A'], ['Temperature', 'kelvin', 'K'], ['Amount of substance', 'mole', 'mol'], ['Luminous intensity', 'candela', 'cd']]);
      tab('Derived units', 108, 37, [34, 22, 34], 7.4, ['Quantity', 'Unit', 'In base units'], [['Force', 'newton', 'kg m s⁻²'], ['Pressure', 'pascal', 'kg m⁻¹ s⁻²'], ['Energy, work', 'joule', 'kg m² s⁻²'], ['Power', 'watt', 'kg m² s⁻³'], ['Charge', 'coulomb', 'A s'], ['Potential', 'volt', 'kg m² s⁻³ A⁻¹'], ['Resistance', 'ohm', 'kg m² s⁻³ A⁻²']]);
      tab('Physical constants', 12, 109, [72, 34, 80], 8.1, ['Constant', 'Symbol', 'Value'], [['Speed of light in vacuum', 'c', '3.00 × 10⁸ m s⁻¹'], ['Gravitational constant', 'G', '6.67 × 10⁻¹¹ N m² kg⁻²'], ['Acceleration due to gravity', 'g', '9.8 m s⁻²'], ['Planck constant', 'h', '6.63 × 10⁻³⁴ J s'], ['Charge of an electron', 'e', '1.60 × 10⁻¹⁹ C'], ['Mass of an electron', 'mₑ', '9.11 × 10⁻³¹ kg'], ['Mass of a proton', 'mₚ', '1.67 × 10⁻²⁷ kg'], ['Avogadro constant', 'Nᴀ', '6.02 × 10²³ mol⁻¹'], ['Boltzmann constant', 'k', '1.38 × 10⁻²³ J K⁻¹'], ['Gas constant', 'R', '8.31 J mol⁻¹ K⁻¹']], 11);
      tab('Prefixes', 12, 212, [28, 18, 34], 6.9, ['Name', 'Symbol', 'Power of ten'], [['giga', 'G', '10⁹'], ['mega', 'M', '10⁶'], ['kilo', 'k', '10³'], ['milli', 'm', '10⁻³'], ['micro', 'µ', '10⁻⁶'], ['nano', 'n', '10⁻⁹'], ['pico', 'p', '10⁻¹²']]);
      tab('Quick conversions', 100, 212, [46, 52], 6.9, ['This', 'equals'], [['1 km/h', '5/18 m/s'], ['1 atm', '1.013 × 10⁵ Pa'], ['1 eV', '1.60 × 10⁻¹⁹ J'], ['1 cal', '4.186 J'], ['1 litre', '10⁻³ m³'], ['0 °C', '273.15 K'], ['1 horsepower', '746 W']]);
      els.push(t('Values rounded for school use. Follow the values printed in your question paper.', 12, 280, 186, 9.5, { align: 'center', color: INK2 }));
      return make('a4', 'Units and constants', els);
    },
  },
  {
    id: 'pro-fold-flashcards',
    label: 'Fold-over flash cards',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Five cards a page: cut, fold on the dotted line and the answer lands on the back',
    tags: ['flashcards', 'revision cards', 'question answer cards', 'gk cards', 'yaad karna'],
    build: () => {
      const q: [string, string, string, string][] = [
        ['BIOLOGY', 'Which cell organelle is called the powerhouse of the cell?', 'Mitochondria', 'It makes ATP by aerobic respiration.'],
        ['POLITY', 'How many Fundamental Rights does the Constitution of India guarantee today?', 'Six', 'Right to property was removed by the 44th Amendment, 1978.'],
        ['CHEMISTRY', 'What is the pH of pure water at 25 °C?', '7 (neutral)', 'Below 7 is acidic, above 7 is basic.'],
        ['GEOGRAPHY', 'Which is the longest river of peninsular India?', 'Godavari', 'About 1,465 km, from Trimbak to the Bay of Bengal.'],
        ['', '', '', ''],
      ];
      const els: El[] = [];
      const h = 55.4;
      q.forEach(([s, a, b, c], i) => {
        const y = 8 + i * h;
        els.push(rbox(8, y + 1, 194, h - 2, 4, 0.5, { dash: true }), rbox(11.5, y + 4.5, 90, h - 9, 2.5, 1.1), rbox(108.5, y + 4.5, 90, h - 9, 2.5, 0.5), vline(105, y + 3, h - 6, 0.5, { dash: true }));
        els.push(t(s || 'SUBJECT', 15, y + 7, 60, 9.5, { ...B, letterSpacing: 0.15 }), t(`${i + 1}`, 84, y + 6.5, 14, 11, { ...B, align: 'right' }), t('ANSWER', 112, y + 7, 60, 9.5, { ...B, letterSpacing: 0.15 }));
        for (let k = 0; k < 3; k += 1) els.push(icon('ellipse', 180 + k * 5.5, y + 7, 3.8, 3.8, { fill: '', stroke: BLACK, strokeW: 0.4 }));
        if (a) els.push(t(a, 15, y + 17, 83, 16, { ...BC, lineHeight: 1.2 }), t(b, 112, y + 17, 83, 24, { ...BC, font: 'serif' }), t(c, 115, y + 32, 77, 12, { align: 'center', lineHeight: 1.2 }));
        else els.push(...writingLines(18, y + 24, 77, 3, 8.5, 0.35), ...writingLines(115, y + 24, 77, 3, 8.5, 0.35));
      });
      els.push(t('Cut on the outer dashes. Fold on the middle dashes. Tick a circle each time you get it right.', 8, 286.5, 194, 9.5, { align: 'center', h: 4 }));
      return make('a4', 'Fold-over flash cards', els);
    },
  },
  {
    id: 'pro-habit-wheel',
    label: 'Monthly habit wheel',
    category: 'Study',
    audience: ['student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'A round 31-day tracker for six study habits: shade one segment a day and watch the ring fill',
    tags: ['habit tracker', 'circular tracker', 'aadat', 'monthly tracker', 'discipline', 'routine'],
    build: () => {
      const cx = 105;
      const cy = 128;
      const r0 = 40;
      const rw = 7.6;
      const rings = 6;
      const gapA = 44; // degrees left open for the names
      const a0 = (-90 + 0) * (Math.PI / 180);
      const span = (360 - gapA) * (Math.PI / 180);
      const at = (r: number, a: number) => `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`;
      let arcs = '';
      let spokes = '';
      let shade = '';
      for (let k = 0; k <= rings; k += 1) {
        const r = r0 + k * rw;
        arcs += `M${at(r, a0)}A${r} ${r} 0 1 1 ${at(r, a0 + span)}`;
      }
      for (let d = 0; d <= 31; d += 1) spokes += `M${at(r0, a0 + (span * d) / 31)}L${at(r0 + rings * rw, a0 + (span * d) / 31)}`;
      const done = [[1, 1, 1, 0, 1, 1, 1], [1, 0, 1, 1, 1, 1, 0], [1, 1, 1, 1, 0, 1, 1], [0, 1, 1, 0, 1, 0, 1], [1, 1, 0, 1, 1, 1, 1], [1, 0, 0, 1, 0, 1, 1]];
      done.forEach((row, k) =>
        row.forEach((v, d) => {
          if (!v) return;
          const ro = r0 + (rings - k) * rw - 0.9;
          const ri = ro - rw + 1.8;
          const s = a0 + (span * (d + 0.08)) / 31;
          const e = a0 + (span * (d + 0.92)) / 31;
          shade += `M${at(ri, s)}L${at(ro, s)}A${ro} ${ro} 0 0 1 ${at(ro, e)}L${at(ri, e)}A${ri} ${ri} 0 0 0 ${at(ri, s)}Z`;
        })
      );
      const els: El[] = [
        t('HABIT WHEEL', 12, 10, 186, 30, { ...BC, letterSpacing: 0.06 }),
        t('January 2027   ·   Rohan Iyer', 12, 23.5, 186, 12, C),
        mm(0, 0, 210, 297, g(P(arcs), 0.5) + g(P(spokes), 0.4) + `<path d="${shade}" fill="#000"/>`, 'Habit wheel'),
      ];
      for (let d = 1; d <= 31; d += 1) {
        const a = a0 + (span * (d - 0.5)) / 31;
        const r = r0 + rings * rw + 4.6;
        els.push(tc(`${d}`, cx + r * Math.cos(a) - 5, cy + r * Math.sin(a), 10, 10, BC));
      }
      const habits = ['Wake up at 5:30', 'Revise yesterday', 'Solve 30 MCQs', 'Read newspaper', 'Exercise 20 min', 'Phone off by 10'];
      habits.forEach((s, k) => els.push(tc(`${s}`, 64, cy - (r0 + (rings - k - 0.5) * rw), 39.5, 10, { align: 'right', bold: true })));
      els.push(tc('SHADE ONE\nSEGMENT\nFOR EACH DAY', 70, cy, 70, 16, { ...BC, lineHeight: 1.3 }));
      els.push(...head('HOW DID I DO?', 12, 224, 186, 12));
      habits.forEach((s, k) => {
        const x = 12 + (k % 2) * 96;
        const y = 234 + Math.floor(k / 2) * 11;
        els.push(t(s, x, y, 42, 11), hline(x + 42, y + 4.6, 18, 0.45), t('/ 31 days', x + 61, y, 26, 11));
      });
      els.push(rbox(12, 268, 186, 17, 3, 0.9), tc('My reward for 25 days or more:', 17, 276.5, 66, 11.5, B), hline(84, 279, 108, 0.45));
      return make('a4', 'Habit wheel', els);
    },
  },
  {
    id: 'pro-spaced-revision-tracker',
    label: 'Spaced revision tracker',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Revise each topic after 1, 3, 7, 15, 30 and 60 days: write the dates once and tick them off',
    tags: ['revision tracker', 'spaced repetition', '1-3-7 method', 'punaravritti', 'memory', 'ssc', 'upsc'],
    build: () => {
      const cols = [12, 66, 24, 24, 24, 24, 24, 24, 24, 31];
      const names = ['Fundamental Rights (Art. 12–35)', 'Monsoon and climate of India', 'Revolt of 1857', 'Percentage and profit–loss', 'Human digestive system', 'Inflation and RBI tools', 'Directive Principles', ''];
      const start = ['2 Jan', '3 Jan', '5 Jan', '6 Jan', '8 Jan', '9 Jan', '11 Jan'];
      const days = [2, 3, 5, 6, 8, 9, 11];
      const date = (d: number) => {
        const x = new Date(2027, 0, d);
        return `${x.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr'][x.getMonth()]}`;
      };
      const steps = [1, 3, 7, 15, 30, 60];
      const top = 60;
      const hh = 15;
      const rh = 13.4;
      const els: El[] = [t('Revise before you forget', 10, 8, 130, 27, { ...B, font: 'serif' }), t('Spaced revision tracker  ·  Nandini Rao  ·  General Studies', 10, 21, 130, 11.5)];
      // the forgetting curve
      const gx = 156;
      const gw = 131;
      const gh = 34;
      let d = 'M0 2';
      const xs = [0, 10, 26, 46, 70, 97, 131];
      for (let i = 0; i < 6; i += 1) {
        const drop = 24 - i * 3.6;
        d += `${i ? `M${xs[i]} 2` : ''}C${r2(xs[i] + (xs[i + 1] - xs[i]) * 0.25)} ${r2(2 + drop * 0.75)} ${r2(xs[i] + (xs[i + 1] - xs[i]) * 0.6)} ${r2(2 + drop)} ${xs[i + 1]} ${r2(2 + drop)}`;
      }
      const ups = xs.slice(1, 6).map((x, i) => `M${x} ${r2(2 + 24 - i * 3.6)}V2`).join('');
      els.push(mm(gx, 10, gw, gh, g(P(d), 0.9) + g(P(ups), 0.5, 'stroke-dasharray="0.6 1.6"') + g(P(`M0 0V${gh - 2}H${gw}`), 0.6), 'Memory curve'));
      ['1st', '2nd', '3rd', '4th', '5th'].forEach((s, i) => els.push(t(s, gx + xs[i + 1] - 7, 43.5, 14, 9.5, BC)));
      els.push(t('How much you remember', gx + 85, 31, 46, 9.5, { align: 'right', italic: true }), t('Each quick revision lifts your memory back to the top, and it fades more slowly.', 10, 31, 132, 12.5, { lineHeight: 1.25 }), t('Revise for only 5–10 minutes each time.', 10, 45, 132, 11, B));
      els.push(...table(10, top, cols, rh, 9, { header: ['No.', 'Topic', 'Learnt on', '+ 1 day', '+ 3 days', '+ 7 days', '+ 15 days', '+ 30 days', '+ 60 days', 'Sure? (1–5)'], headerH: hh, size: 11.5, solid: true, numbered: true }));
      for (let r = 0; r < 9; r += 1) {
        const y = top + hh + r * rh;
        if (names[r]) els.push(tc(names[r], 24, y + rh / 2, 62, 11, B), tc(start[r], 88, y + rh / 2, 24, 11.5, C));
        steps.forEach((s, k) => {
          const x = 112 + k * 24;
          const due = names[r] ? days[r] + s : 99;
          els.push(...tick(x + 2.5, y + rh / 2 - 2.4, 4.8, due <= 12));
          if (names[r]) els.push(tc(date(due), x + 8, y + rh / 2, 15.5, 11, C));
        });
        for (let k = 0; k < 5; k += 1) els.push(icon('ellipse', 258.5 + k * 5.5, y + rh / 2 - 2.1, 4.2, 4.2, { fill: '', stroke: BLACK, strokeW: 0.4 }));
      }
      return make('a4-land', 'Spaced revision tracker', els);
    },
  },
  {
    id: 'pro-100-hour-challenge',
    label: '100-hour study challenge',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'A honeycomb of 100 hours: colour one cell for each hour of real study and win small rewards',
    tags: ['100 hours', 'study challenge', 'motivation', 'honeycomb tracker', 'padhai challenge', 'focus'],
    build: () => {
      const els: El[] = [
        t('100', 12, 6, 90, 74, { ...B, letterSpacing: -0.03 }),
        pic('rocket', 166, 8, 30, 0.8),
        t('HOURS OF\nREAL STUDY', 62, 12, 100, 27, { ...B, lineHeight: 1.05 }),
        t('Colour one cell for every full hour. Phone away, timer on.', 12, 37, 186, 12.5),
        ...field('Subject', 12, 46, 86, 11.5, { bold: true }),
        ...field('Started on', 102, 46, 44, 11.5, { bold: true }),
        ...field('Finish by', 150, 46, 48, 11.5, { bold: true }),
      ];
      const R = 10;
      const w = Math.sqrt(3) * R;
      const x0 = 105 - (w * 10.5) / 2 + w / 2;
      const y0 = 69.5;
      let hex = '';
      let bold = '';
      const gifts: Record<number, string> = { 25: 'icecream', 50: 'ball', 75: 'cake', 100: 'gift' };
      let n = 0;
      const pics: El[] = [];
      const nums: El[] = [];
      for (let r = 0; r < 10; r += 1) {
        for (let c = 0; c < 10; c += 1) {
          n += 1;
          const cc = r % 2 ? 9 - c : c;
          const cx = x0 + cc * w + (r % 2 ? w / 2 : 0);
          const cy = y0 + r * R * 1.5;
          const pts = [0, 1, 2, 3, 4, 5].map((k) => {
            const a = (Math.PI / 180) * (60 * k - 90);
            return `${r2(cx + (R - 0.55) * Math.cos(a))} ${r2(cy + (R - 0.55) * Math.sin(a))}`;
          });
          const path = `M${pts.join('L')}Z`;
          if (gifts[n]) {
            bold += path;
            pics.push(pic(gifts[n], cx - 5, cy - 6.3, 10, 0.5), tc(`${n}`, cx - 7, cy + 5.6, 14, 9.5, BC));
          } else {
            hex += path;
            nums.push(tc(`${n}`, cx - 7, cy, 14, 12, BC));
          }
        }
      }
      els.push(mm(0, 0, 210, 297, g(P(hex), 0.5) + g(P(bold), 1.3), 'Honeycomb'), ...nums, ...pics);
      els.push(...head('MY REWARDS', 12, 222, 186, 12));
      [['icecream', '25 hours', 'Ice cream with friends'], ['ball', '50 hours', 'One full evening of cricket'], ['cake', '75 hours', 'Favourite sweet from the shop'], ['gift', '100 hours', 'A new book or a movie']].forEach(([p, a, b], i) => {
        const x = 12 + (i % 2) * 95;
        const y = 231 + Math.floor(i / 2) * 23;
        els.push(rbox(x, y, 91, 19.5, 3, 0.6), pic(p, x + 3, y + 2.5, 14.5, 0.6), t(a, x + 21, y + 3, 66, 13, B), t(b, x + 21, y + 10, 68, 11));
      });
      els.push(t('Start:  Hour 1 is the top left cell. Follow the numbers, row by row, like a snake.', 12, 280, 186, 10.5, C));
      return make('a4', '100-hour study challenge', els);
    },
  },
  {
    id: 'pro-lesson-plan-5e',
    label: 'Lesson plan (5E method)',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'One-period lesson plan with outcomes, materials, Engage to Evaluate steps and minutes',
    tags: ['lesson plan', 'path yojana', 'teacher diary', 'b.ed', 'learning outcomes', '5e', 'cbse'],
    build: () => {
      const els: El[] = [
        t('LESSON PLAN', 12, 10, 90, 24, B),
        t('Nutrition in Plants', 12, 21, 110, 15, { font: 'serif', italic: true }),
        box(126, 10, 72, 21, 0.7),
        vline(162, 10, 21, 0.4),
        hline(126, 20.5, 72, 0.4),
        t('Class & section', 128, 11, 32, 9), t('VII – B', 128, 14.6, 32, 12, B),
        t('Subject', 164, 11, 32, 9), t('Science', 164, 14.6, 32, 12, B),
        t('Date & period', 128, 21.5, 32, 9), t('14 July, 3rd', 128, 25.1, 33, 12, B),
        t('Time', 164, 21.5, 32, 9), t('40 minutes', 164, 25.1, 32, 12, B),
      ];
      els.push(rbox(12, 36, 112, 42, 3, 0.7), t('BY THE END, STUDENTS WILL', 16, 38.5, 100, 10.5, B), t('•  explain why leaves are called food factories\n•  name the four things needed for photosynthesis\n•  test a leaf for starch and record the result', 16, 45, 105, 11.5, { lineHeight: 1.28 }));
      els.push(rbox(128, 36, 70, 42, 3, 0.7), t('MATERIALS', 132, 38.5, 60, 10.5, B), t('Potted plant, iodine solution, spirit, beakers, water bath, dropper, leaf chart, notebook', 132, 45, 63, 11.5, { lineHeight: 1.28 }));
      const steps: [string, string, string, string][] = [
        ['ENGAGE', '5', 'Show two plants: one kept in the dark for two days, one in sunlight. Ask, “Which one ate better food?”', 'Guess and give reasons in pairs'],
        ['EXPLORE', '12', 'Demonstrate the iodine test on a leaf. Heat the spirit in a water bath, away from the flame.', 'Observe, draw and note each colour change'],
        ['EXPLAIN', '10', 'Link the blue-black colour to starch. Write the word equation of photosynthesis on the board.', 'Say the equation in their own words'],
        ['ELABORATE', '8', 'Ask: do red or purple leaves also make food? Discuss algae and cactus stems.', 'Think, pair, share with one example'],
        ['EVALUATE', '5', 'Exit question: “Cover half a leaf with black paper. What will iodine show?”', 'Write one-line answers on slips'],
      ];
      const y0 = 84;
      const rh = 26.5;
      els.push(fill(12, y0, 186, 8.5), tc('STEP', 12, y0 + 4.3, 38, 10.5, { ...BC, color: WHITE }), tc('WHAT THE TEACHER DOES', 54, y0 + 4.3, 80, 10.5, { ...B, color: WHITE }), tc('WHAT STUDENTS DO', 142, y0 + 4.3, 54, 10.5, { ...B, color: WHITE }));
      steps.forEach(([a, m, x, s], i) => {
        const y = y0 + 8.5 + i * rh;
        els.push(hline(12, y + rh, 186, 0.45), vline(50, y, rh, 0.4), vline(138, y, rh, 0.4), ...(i ? [] : [box(12, y0, 186, 8.5 + rh * 5, 0.7)]));
        els.push(t(a, 12, y + 4, 38, 13, BC), rbox(20, y + 12.5, 22, 8.5, 4.2, 0.6), tc(`${m} min`, 20, y + 16.8, 22, 11, C));
        els.push(tc(x, 54, y + rh / 2, 81, 11.5, { lineHeight: 1.25, h: 4 * 11.5 * 0.3528 * 1.25, y: y + 3.2 }), t(s, 142, y + 3.2, 53, 11.5, { lineHeight: 1.25 }));
      });
      const y1 = 230;
      els.push(rbox(12, y1, 91, 36, 3, 0.7), t('HOMEWORK', 16, y1 + 2.5, 60, 10.5, B), t('Draw a leaf and label where air, water and sunlight enter.', 16, y1 + 9, 84, 11.5, { lineHeight: 1.28 }), t('FOR SLOW AND FAST LEARNERS', 16, y1 + 21, 84, 10.5, B), t('Word bank  /  design your own fair test', 16, y1 + 27.5, 84, 11.5));
      els.push(rbox(107, y1, 91, 36, 3, 0.7), t('MY REFLECTION AFTER CLASS', 111, y1 + 2.5, 84, 10.5, B), ...writingLines(111, y1 + 15, 83, 3, 8, 0.35));
      els.push(...signature(12, 281, 60, 'Teacher'), ...signature(138, 281, 60, 'Head of school'));
      return make('a4', 'Lesson plan 5E', els);
    },
  },
  {
    id: 'pro-term-report-card',
    label: 'School report card with graph',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-term marks, grades, attendance, co-scholastic areas and a bar graph of each subject',
    tags: ['report card', 'progress report', 'marksheet', 'result', 'pragati patra', 'ankpatra', 'school'],
    build: () => {
      const subj = ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies', 'Computer'];
      const a = [78, 84, 91, 82, 75, 94];
      const b = [83, 86, 95, 88, 80, 96];
      const avg = subj.map((_, i) => (a[i] + b[i]) / 2);
      const grade = (n: number) => (n > 90 ? 'A1' : n > 80 ? 'A2' : n > 70 ? 'B1' : 'B2');
      const els: El[] = [
        box(8, 8, 194, 281, 1.1),
        pic('book', 14, 12, 23, 0.7),
        t('Saraswati Vidya Mandir High School', 40, 13, 158, 20, { ...B, font: 'serif' }),
        t('Civil Lines, Jabalpur, Madhya Pradesh  ·  Session 2026–27', 40, 23, 158, 11.5),
        t('ANNUAL REPORT CARD', 40, 30, 158, 12, { ...B, letterSpacing: 0.2 }),
        hline(8, 39, 194, 1),
      ];
      [['Name', 'Meera Chouhan'], ['Class', 'VI – A'], ['Roll no.', '17'], ['Mother', 'Smt. Anita Chouhan'], ['Father', 'Shri Vivek Chouhan'], ['Born', '09.08.2015']].forEach(([k, v], i) => {
        const x = [14, 92, 150][i % 3];
        const y = 43 + Math.floor(i / 3) * 9;
        els.push(t(k, x, y + 0.5, 20, 10, { color: INK2 }), t(v, x + 16, y, i % 3 === 0 ? 60 : 42, 11.5, B));
      });
      const cols = [50, 27, 27, 27, 22];
      els.push(...table(14, 63, cols, 9, 7, { header: ['Subject', 'Term 1\n(100)', 'Term 2\n(100)', 'Average\n(100)', 'Grade'], headerH: 12, size: 10.5 }));
      els.push(...cells(14, 63, 12, cols, 9, subj.map((_, i) => ['', `${a[i]}`, `${b[i]}`, `${avg[i]}`, grade(avg[i])]), 12, { color: BLACK, align: 'center' }));
      subj.forEach((s, i) => els.push(tc(s, 17, 75 + 9 * (i + 0.5), 46, 11.5, B)));
      const sum = (x: number[]) => x.reduce((p, q) => p + q, 0);
      const pc = r2((sum(avg) / 600) * 100).toFixed(1);
      els.push(tc('TOTAL (600)', 17, 133.5, 46, 11.5, B), tc(`${sum(a)}`, 64, 133.5, 27, 12.5, BC), tc(`${sum(b)}`, 91, 133.5, 27, 12.5, BC), tc(`${sum(avg)}`, 118, 133.5, 27, 12.5, BC), tc('A2', 145, 133.5, 22, 12.5, BC));
      els.push(rbox(172, 63, 24, 36, 3, 1.1), t('PERCENT', 172, 65.5, 24, 9.5, BC), tc(pc, 172, 82, 24, 21, BC), t('Grade A2', 172, 91, 24, 10, C), rbox(172, 102, 24, 36, 3, 0.6), t('ATTENDED', 172, 104.5, 24, 9.5, BC), tc('203', 172, 119, 24, 21, BC), t('of 216 days', 172, 129, 24, 10, C));
      // graph
      const gx = 26;
      const gy = 152;
      const gh = 46;
      let bars = '';
      let hat = '';
      subj.forEach((_, i) => {
        const x = 7 + i * 15.2;
        const ha = (a[i] / 100) * gh;
        const hb = (b[i] / 100) * gh;
        bars += `<rect x="${x}" y="${r2(gh - ha)}" width="5" height="${r2(ha)}"/>`;
        hat += `<rect x="${x + 5.6}" y="${r2(gh - hb)}" width="5" height="${r2(hb)}" fill="#000"/>`;
      });
      els.push(t('Marks graph', 14, 142.5, 60, 12, B), t('White: Term 1    Black: Term 2', 60, 143, 58, 10, { align: 'right' }), mm(gx, gy, 94, gh, g(P(`M0 0H94M0 ${gh / 4}H94M0 ${gh / 2}H94M0 ${(gh * 3) / 4}H94`), 0.35, 'stroke-dasharray="0.5 2"') + `<g fill="#fff" stroke="#000" stroke-width="0.5">${bars}</g>${hat}` + g(P(`M0 0V${gh}H94`), 0.7), 'Marks graph'));
      [100, 75, 50, 25, 0].forEach((n, i) => els.push(tc(`${n}`, 13, gy + (gh * i) / 4, 11, 9.5, { align: 'right' })));
      ['Eng', 'Hin', 'Math', 'Sci', 'SSt', 'Comp'].forEach((s, i) => els.push(t(s, gx + 4.5 + i * 15.2, gy + gh + 1.5, 16, 10, C)));
      const co: [string, string][] = [['Discipline', 'A'], ['Art and craft', 'A'], ['Sports and yoga', 'B'], ['Music', 'A'], ['Neatness', 'A'], ['Team work', 'B']];
      els.push(t('Other areas (A – B – C)', 126, 142.5, 70, 12, B), ...table(126, 150, [50, 20], 8.5, 6), ...co.flatMap(([s, v], i) => [tc(s, 129, 154.3 + i * 8.5, 46, 11), tc(v, 176, 154.3 + i * 8.5, 20, 12, BC)]));
      els.push(rbox(14, 209, 182, 29, 3, 0.7), t('Class teacher’s remarks', 18, 211.5, 80, 10.5, B), t('Meera is curious and reads well beyond her lessons. Her Maths is excellent. She should speak up more in class and practise map work in Social Studies.', 18, 218, 174, 12, { font: 'serif', lineHeight: 1.3, italic: true }));
      els.push(t('Result:', 14, 244, 20, 12), t('Passed and promoted to Class VII', 31, 244, 90, 12.5, B), t('New session begins 5 April 2027', 120, 244, 76, 11, { align: 'right' }));
      els.push(...signature(14, 268, 50, 'Class teacher'), ...signature(80, 268, 50, 'Principal'), ...signature(146, 268, 50, 'Parent'), t('Grades:  A1 91–100   A2 81–90   B1 71–80   B2 61–70   C1 51–60   C2 41–50   D 33–40', 14, 280.5, 182, 9.5, C));
      return make('a4', 'Report card', els);
    },
  },
  {
    id: 'pro-student-growth-card',
    label: '360° student growth card',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Holistic progress page: a wheel of six areas with views from self, friend, family and teacher',
    tags: ['holistic progress card', 'hpc', '360 degree', 'nep 2020', 'self assessment', 'samagra pragati'],
    build: () => {
      const areas = ['Language', 'Number\nsense', 'Curiosity', 'Creativity', 'Health\nand play', 'Kindness'];
      const level = [3, 2, 4, 3, 4, 3];
      const cx = 105;
      const cy = 107;
      const R = 44;
      const at = (r: number, a: number) => `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`;
      let rings = '';
      let spokes = '';
      let wedge = '';
      for (let k = 1; k <= 4; k += 1) rings += `<circle cx="${cx}" cy="${cy}" r="${k * 11}"/>`;
      areas.forEach((_, i) => {
        const s = ((i * 60 - 120) * Math.PI) / 180;
        const e = s + Math.PI / 3;
        spokes += `M${cx} ${cy}L${at(R, s)}`;
        const r = level[i] * 11;
        for (let k = 1; k < 9; k += 1) {
          const a = s + ((e - s) * k) / 9;
          wedge += `M${at(7, a)}L${at(r, a)}`;
        }
        wedge += `M${at(r, s)}A${r} ${r} 0 0 1 ${at(r, e)}`;
      });
      const els: El[] = [
        t('My Growth Card', 12, 9, 120, 27, { ...B, font: 'casual' }),
        t('Term 2  ·  January to March 2027', 12, 23, 120, 12),
        ...field('Name', 128, 11, 70, 11.5, { bold: true }),
        ...field('Class', 128, 21, 34, 11.5, { bold: true }),
        ...field('Age', 166, 21, 32, 11.5, { bold: true }),
        hline(12, 32, 186, 0.9),
        t('Shade each slice from the centre:  1 beginning   2 growing   3 able   4 shining', 12, 36, 186, 11.5, C),
        mm(0, 0, 210, 297, g(P(wedge), 0.55) + g(rings, 0.5) + g(P(spokes), 0.8) + g(`<circle cx="${cx}" cy="${cy}" r="${R}"/>`, 1.1), 'Growth wheel'),
      ];
      areas.forEach((s, i) => {
        const a = ((i * 60 - 90) * Math.PI) / 180;
        const r = R + (i % 3 === 0 ? 7 : 19);
        els.push(tc(s, cx + r * Math.cos(a) - 18, cy + r * Math.sin(a), 36, 14, { ...BC, font: 'casual' }));
      });
      const cards: [string, string, string, string][] = [
        ['smile', 'ME', 'I am proud of…', 'my model of the solar system'],
        ['hands', 'MY FRIEND', 'My friend helps me when…', 'I am stuck in sums. She never laughs at me.'],
        ['house', 'MY FAMILY', 'At home we have noticed…', 'he reads to his little sister every night'],
        ['apple', 'MY TEACHER', 'Next step for the child…', 'practise tables up to 12 and share ideas in assembly'],
      ];
      cards.forEach(([p, who, lead, text], i) => {
        const x = 12 + (i % 2) * 95;
        const y = 166 + Math.floor(i / 2) * 48;
        els.push(rbox(x, y, 91, 44, 4, 0.8));
        els.push(p === 'smile' ? pic('sun', x + 4, y + 4, 17, 0.6) : p === 'hands' ? pic('butterfly', x + 4, y + 4, 17, 0.6) : pic(p, x + 4, y + 4, 17, 0.6));
        els.push(t(who, x + 25, y + 4, 62, 13, { ...B, font: 'casual' }), t(lead, x + 25, y + 11.5, 64, 11.5), t(text, x + 5, y + 23, 82, 12.5, { italic: true, font: 'serif', lineHeight: 1.45 }), hline(x + 5, y + 29, 81, 0.35), hline(x + 5, y + 35.5, 81, 0.35));
      });
      els.push(t('Our goal for next term', 12, 264, 56, 12.5, { ...B, font: 'casual' }), hline(70, 269, 128, 0.45), ...signature(12, 282, 48, 'Student', undefined, 9.5), ...signature(81, 282, 48, 'Parent', undefined, 9.5), ...signature(150, 282, 48, 'Teacher', undefined, 9.5));
      return make('a4', 'Student growth card', els);
    },
  },
  {
    id: 'pro-unit-test-paper',
    label: 'Question paper, 30 marks',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two-page Class X Maths unit test in Sections A to D with marks in the margin',
    tags: ['question paper', 'prashn patra', 'unit test', 'exam paper', 'class 10 maths', 'board pattern'],
    build: () => {
      const q = (n: string, text: string, y: number, marks: string, h = 0): El[] => [t(n, 14, y, 9, 12, B), t(text, 24, y, 158, 12, { lineHeight: 1.32, ...(h ? { h } : {}) }), t(marks, 184, y, 12, 12, { ...B, align: 'right' })];
      const sec = (s: string, sub: string, y: number): El[] => [hline(14, y + 3, 52, 0.5), t(`SECTION ${s}`, 68, y, 74, 13, { ...BC, letterSpacing: 0.12 }), hline(144, y + 3, 52, 0.5), t(sub, 14, y + 7, 182, 10.5, { align: 'center', italic: true })];
      const opt = (y: number, o: string[]) => o.map((s, i) => t(`(${'abcd'[i]})  ${s}`, 24 + i * 40, y, 39, 12));
      const p1: El[] = [
        t('SUNRISE PUBLIC SCHOOL, BHOPAL', 14, 11, 182, 18, { ...BC, font: 'serif' }),
        t('UNIT TEST – I  (2027–28)', 14, 21, 182, 13, BC),
        t('MATHEMATICS  ·  CLASS X', 14, 28, 182, 13, BC),
        hline(14, 36, 182, 1),
        t('Time: 1 hour', 14, 38, 60, 12, B),
        t('Maximum marks: 30', 136, 38, 60, 12, { ...B, align: 'right' }),
        hline(14, 45, 182, 0.5),
        t('General instructions', 14, 48, 60, 11, B),
        t('1.  All questions are compulsory.  The paper has 13 questions in four sections.\n2.  Section A has 1-mark, B 2-mark, C 3-mark and D 5-mark questions.\n3.  Draw neat figures where needed.  Calculators are not allowed.', 14, 53.5, 182, 11, { lineHeight: 1.3 }),
        ...sec('A', 'Choose the correct option.  (5 × 1 = 5 marks)', 73),
        ...q('1.', 'The HCF of 96 and 404 is', 87, '1'), ...opt(93.5, ['2', '4', '8', '12']),
        ...q('2.', 'The zeroes of x² – 5x + 6 are', 102, '1'), ...opt(108.5, ['1, 6', '–2, –3', '2, 3', '5, 6']),
        ...q('3.', 'The pair of equations x + 2y = 5 and 3x + 6y = 15 has', 117, '1'), ...opt(123.5, ['no solution', 'one solution', 'two solutions', 'infinitely many']),
        ...q('4.', 'The LCM of 12 and another number is 36 and their HCF is 6. The other number is', 132, '1'), ...opt(138.5, ['12', '18', '24', '30']),
        ...q('5.', 'The sum of the zeroes of 2x² – 8x + 3 is', 147, '1'), ...opt(153.5, ['4', '–4', '3/2', '8']),
        ...sec('B', 'Answer in brief.  (3 × 2 = 6 marks)', 164),
        ...q('6.', 'Find the LCM and HCF of 26 and 91, and check that LCM × HCF = product of the two numbers.', 178, '2'),
        ...q('7.', 'Find a quadratic polynomial whose zeroes have sum –3 and product 2.', 193, '2'),
        ...q('8.', 'Solve:  x + y = 14  and  x – y = 4.', 203, '2'),
        ...sec('C', 'Show your working.  (3 × 3 = 9 marks)', 215),
        ...q('9.', 'Prove that √5 is irrational.', 229, '3'),
        ...q('10.', 'Find the zeroes of 6x² – 7x – 3 and verify the relationship between the zeroes and the coefficients.', 239, '3'),
        ...q('11.', 'The cost of 4 pens and 3 notebooks is ₹170. The cost of 2 pens and 5 notebooks is ₹190. Find the cost of one pen and one notebook.', 254, '3'),
        t('P.T.O.', 14, 281, 182, 11, { ...B, align: 'right' }),
      ];
      const grid = Array.from({ length: 13 }, (_, i) => `M${i * 10} 0V120M0 ${i * 10}H120`).join('');
      const p2: El[] = [
        t('Class X  ·  Mathematics  ·  Unit Test I', 14, 11, 120, 10.5), t('Page 2 of 2', 136, 11, 60, 10.5, { align: 'right' }), hline(14, 17, 182, 0.5),
        ...sec('D', 'Long answers.  (2 × 5 = 10 marks)', 23),
        ...q('12.', 'Draw the graphs of  2x + y = 6  and  x – y = 0  on the grid below. Shade the triangle formed by these lines and the x-axis, and find its area.', 38, '5'),
        mm(45, 58, 120, 120, g(P(grid), 0.35) + g(P('M50 0V120M0 70H120'), 1) , 'Graph grid'),
        t('y', 97, 58, 6, 12, { ...B, italic: true }), t('x', 159, 129, 6, 12, { ...B, italic: true }),
        ...[-4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((n) => t(`${n}`, 45 + 50 + n * 10 - 9.5, 128.6, 9, 9.5, { align: 'right' })),
        ...[-4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((n) => t(`${n}`, 84.8, 58 + 70 - n * 10 + 0.5, 9, 9.5, { align: 'right' })),
        ...q('13.', 'A boat goes 24 km upstream and 28 km downstream in 6 hours. It goes 30 km upstream and 21 km downstream in 6½ hours. Find the speed of the boat in still water and the speed of the stream.', 186, '5'),
        t('END OF PAPER', 14, 208, 182, 11.5, { ...BC, letterSpacing: 0.15 }),
        hline(14, 216, 182, 0.5, { dash: true }),
        t('FOR THE TEACHER: ANSWER KEY (cut before printing copies)', 14, 220, 182, 10.5, B),
      ];
      const c1 = [20, 20, 20, 20, 20, 82];
      p2.push(...table(14, 227, c1, 9, 1, { header: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'], headerH: 8, size: 10.5 }), ...cells(14, 227, 8, c1, 9, [['(b)', '(c)', '(d)', '(b)', '(a)']], 11, { color: BLACK, align: 'center' }), tc('HCF 13, LCM 182;  13 × 182 = 2366 = 26 × 91', 115, 239.5, 80, 10.5, C));
      const c2 = [40, 30, 40, 72];
      p2.push(...table(14, 249, c2, 9, 1, { header: ['Q7', 'Q8', 'Q10', 'Q11'], headerH: 8, size: 10.5 }), ...cells(14, 249, 8, c2, 9, [['x² + 3x + 2', 'x = 9, y = 5', '3/2 and –1/3', 'Pen ₹20, notebook ₹30']], 11, { color: BLACK, align: 'center' }));
      p2.push(t('Q12:  Lines meet at (2, 2); corners (0, 0), (3, 0), (2, 2); area 3 square units.     Q13:  Boat 10 km/h, stream 4 km/h.', 14, 271, 182, 10.5, { lineHeight: 1.3 }));
      return makePages('a4', 'Unit test paper', [p1, p2]);
    },
  },
  {
    id: 'pro-class-result-register',
    label: 'Class result sheet',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Marks of a whole class in six subjects with totals, percentage, rank and class average',
    tags: ['result sheet', 'marks register', 'tabulation', 'parinam', 'rank list', 'green sheet', 'class average'],
    build: () => {
      const names = ['Aditi Kulkarni', 'Aman Verma', 'Bhavya Jain', 'Chetan Patil', 'Deepika Rawat', 'Farhan Ali', 'Gauri Joshi', 'Harsh Thakur', 'Ishita Bose', 'Karan Mehta', 'Lavanya Pillai', 'Mohit Yadav', 'Neha Saxena', 'Rahul Meena', 'Sana Shaikh'];
      const marks = names.map((_, i) => [0, 1, 2, 3, 4, 5].map((k) => 51 + ((i * 19 + k * 31 + i * k * 5 + (i ^ (k + 3)) * 3) % 46)));
      const totals = marks.map((r) => r.reduce((a, b) => a + b, 0));
      const rank = totals.map((v) => 1 + totals.filter((w) => w > v).length);
      const cols = [13, 55, 23, 23, 23, 23, 23, 23, 23, 24, 24];
      const rh = 8;
      const top = 42;
      const hh = 13;
      const els: El[] = [
        t('CLASS RESULT SHEET', 10, 9, 140, 22, B),
        t('Annual Examination 2026–27  ·  Class VIII – B', 10, 19.5, 140, 12),
        t('Govt-aided Nehru Memorial School, Indore', 150, 11, 137, 12, { ...B, align: 'right' }),
        t('Class teacher: Smt. Rekha Solanki', 150, 18, 137, 11.5, { align: 'right' }),
        t('Maximum 100 in each subject. Pass mark 33. Rank 1 to 3 in a circle.', 10, 32, 277, 10.5),
        hline(10, 28, 277, 1),
        ...table(10, top, cols, rh, 16, { header: ['Roll', 'Name of student', 'English', 'Hindi', 'Maths', 'Science', 'Social', 'Sanskrit', 'Total\n(600)', 'Per cent', 'Rank'], headerH: hh, size: 11 }),
        ...cells(10, top, hh, cols, rh, marks.map((m, i) => [`${i + 1}`, '', ...m.map(String), `${totals[i]}`, (totals[i] / 6).toFixed(1), `${rank[i]}`]), 11.5, { color: BLACK, align: 'center' }),
      ];
      names.forEach((n, i) => {
        els.push(tc(n, 26, top + hh + rh * (i + 0.5), 50, 11.5, B));
        if (rank[i] <= 3) els.push(icon('ellipse', 271.5, top + hh + rh * (i + 0.5) - 3.3, 7, 6.6, { fill: '', stroke: BLACK, strokeW: 0.6 }));
      });
      const ay = top + hh + rh * 15.5;
      els.push(tc('Class average', 26, ay, 50, 11.5, B));
      for (let k = 0; k < 6; k += 1) els.push(tc((marks.reduce((a, m) => a + m[k], 0) / 15).toFixed(1), 78 + k * 23, ay, 23, 11.5, BC));
      const mean = totals.reduce((a, b) => a + b, 0) / 15;
      els.push(tc(mean.toFixed(1), 216, ay, 23, 11.5, BC), tc((mean / 6).toFixed(1), 239, ay, 24, 11.5, BC), hline(10, top + hh + rh * 15, 277, 0.9));
      els.push(...signature(10, 197, 60, 'Class teacher'), ...signature(118.5, 197, 60, 'Checked by'), ...signature(227, 197, 60, 'Principal'));
      return make('a4-land', 'Class result sheet', els);
    },
  },
  {
    id: 'pro-assessment-rubric',
    label: 'Project marking rubric',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Five criteria by four levels with clear descriptions, circles for marks and a total of 20',
    tags: ['rubric', 'project marks', 'assessment', 'mulyankan', 'b.ed', 'internal marks', 'presentation'],
    build: () => {
      const crit = ['Content', 'Research', 'Creativity', 'Speaking', 'Teamwork'];
      const sub = ['Facts and ideas', 'Sources used', 'Model or chart', 'Clear and confident', 'Shared work'];
      const txt = [
        ['All facts are correct and explained in own words', 'Most facts are correct and clearly explained', 'Some facts are missing or copied', 'Very little correct information'],
        ['Three or more sources, listed neatly', 'Two sources, listed', 'One source only', 'No source given'],
        ['Original idea, neat and useful model', 'Neat model with a fresh touch', 'Simple model, needs finishing', 'Unfinished model'],
        ['Speaks without reading, answers all questions', 'Speaks well with short notes', 'Mostly reads from paper', 'Hard to hear or follow'],
        ['Everyone had a role and helped others', 'Work shared by most members', 'One or two did most of it', 'Could not work together'],
      ];
      const x0 = 10;
      const lw = 45;
      const cw = 48;
      const y0 = 48;
      const hh = 17;
      const rh = 22.4;
      const els: El[] = [t('Project Rubric', 10, 7, 120, 30, { ...B, font: 'serif' }), t('Science exhibition  ·  Class IX', 10, 21.5, 110, 12.5), ...field('Group / student', 142, 10, 145, 12, { bold: true }), ...field('Topic', 142, 20, 92, 12, { bold: true }), ...field('Date', 238, 20, 49, 12, { bold: true }), t('Circle one number in each row, then add them.', 10, 36, 200, 11.5, { italic: true })];
      [['4', 'Excellent'], ['3', 'Good'], ['2', 'Fair'], ['1', 'Needs work']].forEach(([n, s], i) => {
        const x = x0 + lw + i * cw;
        els.push(rbox(x + 1, y0, cw - 2, hh - 2, 2.5, 0.9), tc(n, x + 4, y0 + 7.5, 10, 22, B), tc(s, x + 15, y0 + 7.5, cw - 17, 12.5, B));
      });
      els.push(rbox(x0 + lw + 4 * cw + 1, y0, 39, hh - 2, 2.5, 0.9), tc('MARKS', x0 + lw + 4 * cw + 1, y0 + 7.5, 39, 12.5, BC));
      crit.forEach((c, r) => {
        const y = y0 + hh + r * rh;
        els.push(hline(x0, y + rh, 277, r === 4 ? 1 : 0.4), t(c, x0, y + 4, lw, 15, B), t(sub[r], x0, y + 11.5, lw - 2, 11));
        for (let k = 0; k < 4; k += 1) els.push(t(txt[r][k], x0 + lw + k * cw + 2.5, y + 3.5, cw - 6, 11, { lineHeight: 1.22 }), vline(x0 + lw + k * cw, y + 1.5, rh - 3, 0.35));
        els.push(vline(x0 + lw + 4 * cw, y + 1.5, rh - 3, 0.35));
        for (let k = 0; k < 4; k += 1) els.push(icon('ellipse', x0 + lw + 4 * cw + 2 + k * 9.4, y + rh / 2 - 4.2, 8.4, 8.4, { fill: '', stroke: BLACK, strokeW: 0.45 }), tc(`${4 - k}`, x0 + lw + 4 * cw + 2 + k * 9.4, y + rh / 2, 8.4, 11.5, C));
      });
      els.push(hline(x0, y0 + hh, 277, 0.8), t('Teacher’s note', 10, 181, 40, 11.5, B), hline(40, 186, 178, 0.4), hline(10, 196, 208, 0.4), rbox(232, 180, 55, 19, 3, 1.2), tc('TOTAL', 236, 189.5, 22, 12, B), tc('/ 20', 258, 189.5, 25, 18, { ...B, align: 'right' }));
      return make('a4-land', 'Project rubric', els);
    },
  },
  {
    id: 'pro-class-seating-plan',
    label: 'Classroom seating plan',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Top view of a class: 20 double desks with names, blackboard, door and teacher’s table',
    tags: ['seating plan', 'sitting arrangement', 'baithak vyavastha', 'class chart', 'exam seating', 'desk'],
    build: () => {
      const n = ['Aarti', 'Abdul', 'Ajay', 'Anu', 'Arnav', 'Bina', 'Chirag', 'Devika', 'Esha', 'Faiz', 'Gopal', 'Hina', 'Indu', 'Jatin', 'Kajal', 'Kabir', 'Lata', 'Manav', 'Mitali', 'Naveen', 'Nisha', 'Om', 'Pooja', 'Pranav', 'Qasim', 'Radha', 'Ravi', 'Riya', 'Sahil', 'Sneha', 'Tanvi', 'Tarun', 'Uma', 'Varun', 'Vidya', 'Yash', 'Zoya', '', '', ''];
      const els: El[] = [
        t('SEATING PLAN', 10, 8, 100, 24, B),
        t('Class VII – C  ·  Room 12  ·  from 4 January 2027', 10, 19, 120, 12),
        t('Class teacher: Shri Prakash Nair', 177, 9, 110, 12, { ...B, align: 'right' }),
        t('37 students  ·  change seats every two weeks', 177, 16, 110, 11.5, { align: 'right' }),
        box(10, 29, 277, 172, 1.3),
        rbox(76, 33, 145, 12, 1.5, 0.9),
        rbox(78, 35, 141, 8, 1, 0.35),
        tc('BLACKBOARD', 76, 39, 145, 12, { ...BC, letterSpacing: 0.3 }),
        rbox(20, 41, 40, 15, 2, 0.8),
        tc('Teacher’s table', 20, 48.5, 40, 11, C),
      ];
      for (let r = 0; r < 5; r += 1)
        for (let c = 0; c < 4; c += 1) {
          const x = 18 + c * 67;
          const y = 64 + r * 26.6;
          const i = (r * 4 + c) * 2;
          els.push(rbox(x, y, 60, 14.5, 2, 0.8), vline(x + 30, y + 1.5, 11.5, 0.4, { dash: true }));
          for (const k of [0, 1]) els.push(rbox(x + 7 + k * 30, y + 16, 16, 5.5, 2.4, 0.5), tc(n[i + k] || '______', x + 1 + k * 30, y + 7.2, 28, 12.5, BC), tc(n[i + k] ? `${i + k + 1}` : '', x + 7 + k * 30, y + 18.8, 16, 10, C));
        }
      els.push(mm(262, 29, 25, 26, g(P('M25 24A22 22 0 0 1 3 2') + P('M25 24V2'), 0.6) + '<path d="M24.2 1.5H25V24H24.2Z" fill="#fff"/>', 'Door'), t('Door', 268, 33, 16, 10.5, C));
      return make('a4-land', 'Seating plan', els);
    },
  },
  {
    id: 'pro-homework-diary-week',
    label: 'Weekly homework diary',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six day cards with subject, task and due date, plus tests, things to carry and parent’s sign',
    tags: ['homework diary', 'school diary', 'grihkarya', 'assignment', 'weekly', 'parents sign'],
    build: () => {
      const days: [string, string, [string, string][]][] = [
        ['Monday', '11', [['Maths', 'Ex 9.3, sums 1 to 6'], ['Hindi', 'नमक का दारोगा, प्रश्न 1–4'], ['Science', 'Draw the human eye']]],
        ['Tuesday', '12', [['English', 'Letter to the editor'], ['SSt', 'Map: rivers of India'], ['Maths', 'Ex 9.3, sums 7 to 12']]],
        ['Wednesday', '13', [['Science', 'Lab record, experiment 6'], ['Computer', 'Practise HTML tags'], ['Hindi', 'निबंध: मेरा प्रिय मित्र']]],
        ['Thursday', '14', [['', ''], ['', ''], ['', '']]],
        ['Friday', '15', [['', ''], ['', ''], ['', '']]],
        ['Saturday', '16', [['', ''], ['', ''], ['', '']]],
      ];
      const els: El[] = [rbox(8, 8, 194, 26, 5, 1.1), pic('bag', 13, 11, 20, 0.6), t('Homework Diary', 37, 11, 90, 23, { ...B, font: 'casual' }), t('Ayaan Khan  ·  Class VIII – A  ·  Roll no. 5', 37, 24, 100, 11.5), t('WEEK', 160, 11.5, 36, 10, { ...BC, letterSpacing: 0.2 }), t('11–16 Jan', 156, 17.5, 44, 17, BC)];
      days.forEach(([d, n, rows], i) => {
        const x = 8 + (i % 2) * 98.5;
        const y = 39 + Math.floor(i / 2) * 65.5;
        const w = 95.5;
        els.push(rbox(x, y, w, 62, 4, 0.8), t(n, x + 3, y + 1.5, 16, 24, B), t(d, x + 19, y + 3.5, 46, 15, { ...B, font: 'casual' }), t('Done', x + 77, y + 5.5, 15, 10, C), hline(x, y + 13, w, 0.7));
        rows.forEach(([s, task], k) => {
          const ry = y + 13 + k * 12.2;
          els.push(hline(x, ry + 12.2, w, 0.35), ...tick(x + 82, ry + 3.6, 5, i < 2 && !!s));
          if (s) els.push(tc(s, x + 3, ry + 6.2, 22, 11, B), tc(task, x + 24, ry + 6.2, 56, 11));
        });
        els.push(vline(x + 23, y + 13, 36.6, 0.35), t('Parent', x + 3, y + 54, 15, 10), hline(x + 17, y + 58, 28, 0.35), t('Teacher', x + 48, y + 54, 16, 10), hline(x + 64, y + 58, 27, 0.35));
      });
      els.push(rbox(8, 236, 95.5, 52, 4, 0.8), t('Tests next week', 12, 239, 80, 14, { ...B, font: 'casual' }));
      [['Mon 18', 'Maths: Mensuration'], ['Wed 20', 'Science: Light'], ['', ''], ['', '']].forEach(([a, b], i) => els.push(t(a, 12, 249 + i * 9, 22, 11.5, B), t(b, 33, 249 + i * 9, 66, 11.5), hline(12, 255 + i * 9, 87, 0.35)));
      els.push(rbox(106.5, 236, 95.5, 52, 4, 0.8), t('Things to carry', 110.5, 239, 80, 14, { ...B, font: 'casual' }));
      ['Geometry box', 'Lab coat', 'Library book', 'PT shoes (Wed)', 'Art file', 'Water bottle', '____________', '____________'].forEach((s, i) => els.push(...tick(110.5 + (i % 2) * 45, 250 + Math.floor(i / 2) * 9, 4.6), t(s, 117 + (i % 2) * 45, 250 + Math.floor(i / 2) * 9, 38, 11.5)));
      return make('a4', 'Homework diary', els);
    },
  },
  {
    id: 'pro-exit-tickets',
    label: 'Exit tickets (4 on a page)',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Four quick end-of-class slips: what I learnt, a question, a quick sum and how sure I feel',
    tags: ['exit ticket', 'exit slip', 'feedback', 'quick check', 'formative assessment', 'teacher'],
    build: () => {
      const els: El[] = [vline(105, 6, 285, 0.45, { dash: true }), hline(6, 148.5, 198, 0.45, { dash: true })];
      const face = (x: number, y: number, mouth: string) => mm(x, y, 13, 13, g(`<circle cx="6.5" cy="6.5" r="5.9"/>` + P(mouth), 0.6) + '<g fill="#000"><circle cx="4.4" cy="5" r="0.75"/><circle cx="8.6" cy="5" r="0.75"/></g>', 'Face', false);
      const ticket = (x: number, y: number, k: number) => {
        const w = 85;
        els.push(...field('Name', x, y, 52, 11), ...field('Date', x + 55, y, 30, 11));
        const titles = ['EXIT TICKET', '3 – 2 – 1', 'MUDDY POINT', 'QUICK CHECK'];
        els.push(fill(x, y + 9, w, 12), tc(titles[k], x, y + 15, w, 18, { ...BC, color: WHITE, letterSpacing: 0.06 }));
        if (k === 0) {
          els.push(t('One thing I learnt today', x, y + 25, w, 12.5, B), ...writingLines(x, y + 38, w, 2, 9, 0.35), t('One question I still have', x, y + 53, w, 12.5, B), ...writingLines(x, y + 66, w, 2, 9, 0.35), t('How sure do I feel?', x, y + 84, w, 12.5, B), face(x + 6, y + 92, 'M3.6 8 C5 10.6 8 10.6 9.4 8'), face(x + 36, y + 92, 'M4 9 H9'), face(x + 66, y + 92, 'M3.8 9.6 C5 7.4 8 7.4 9.2 9.6'));
          ['I can teach it', 'Almost there', 'Help me'].forEach((s, i) => els.push(t(s, x - 3 + i * 30, y + 107, 31, 10.5, C)));
        } else if (k === 1) {
          [['3', 'things I found out'], ['2', 'words I will remember'], ['1', 'thing I want to try']].forEach(([n, s], i) => {
            const yy = y + 25 + i * 31;
            const lines = 3 - i;
            els.push(t(n, x, yy - 2, 16, 40, { ...B, font: 'serif' }), t(s, x + 16, yy + 1, 68, 12.5, B), ...writingLines(x + 16, yy + 13, 69, Math.max(2, lines) - (i === 0 ? 1 : 0), 8.5, 0.35));
          });
        } else if (k === 2) {
          els.push(pic('cloud', x + 4, y + 18, 78, 0.9), t('The part that is\nstill cloudy for me…', x + 14, y + 52, 58, 13, { ...BC, lineHeight: 1.3 }), hline(x + 18, y + 72, 50, 0.35), t('I will make it clear by', x, y + 86, w, 12.5, B));
          ['asking a friend', 'reading again', 'asking the teacher', 'watching a video'].forEach((s, i) => els.push(...tick(x + (i % 2) * 42, y + 95 + Math.floor(i / 2) * 9, 5), t(s, x + 7 + (i % 2) * 42, y + 95 + Math.floor(i / 2) * 9, 36, 11)));
        } else {
          els.push(t('Solve any two', x, y + 25, w, 12.5, B));
          ['A shirt costs ₹500. Find the price after a 20% discount.', 'Find the perimeter of a square of side 7 cm.', 'Write 0.75 as a fraction in its simplest form.'].forEach((s, i) => els.push(rbox(x, y + 33 + i * 26, w, 23, 2.5, 0.6), t(`${i + 1}.  ${s}`, x + 3, y + 35 + i * 26, w - 6, 11, { lineHeight: 1.2 }), t('Answer ____________', x + 35, y + 49 + i * 26, w - 38, 11, { align: 'right' })));
        }
      };
      ticket(10, 12, 0);
      ticket(115, 12, 1);
      ticket(10, 160, 2);
      ticket(115, 160, 3);
      return make('a4', 'Exit tickets', els);
    },
  },
  {
    id: 'pro-ptm-record',
    label: 'Parent–teacher meeting sheet',
    category: 'Study',
    audience: ['teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Talking points, agreed actions and signatures, with a tear-off time slip for the parent',
    tags: ['ptm', 'parent teacher meeting', 'abhibhavak baithak', 'school', 'feedback form'],
    build: () => {
      const els: El[] = [
        t('Parent–Teacher Meeting', 12, 10, 130, 25, { ...B, font: 'serif' }),
        t('Green Valley School, Dehradun', 12, 22, 120, 12),
        fill(150, 10, 48, 18),
        t('Saturday', 150, 11.5, 48, 11, { align: 'center', color: WHITE }),
        t('23 Jan 2027', 150, 17, 48, 17, { ...BC, color: WHITE }),
      ];
      const info: [string, string][] = [['Student', 'Tara Bisht'], ['Class', 'IV – B'], ['Parent', 'Smt. Kamla Bisht'], ['Teacher', 'Ms. Joanna D’Cruz']];
      els.push(box(12, 34, 186, 20, 0.7), vline(105, 34, 20, 0.4), hline(12, 44, 186, 0.4));
      info.forEach(([a, b], i) => els.push(tc(a, 15 + (i % 2) * 93, 39 + Math.floor(i / 2) * 10, 20, 10.5), tc(b, 35 + (i % 2) * 93, 39 + Math.floor(i / 2) * 10, 66, 12.5, B)));
      const rate: [string, number][] = [['Class work', 3], ['Homework', 2], ['Reading', 4], ['Behaviour', 4], ['Attendance', 3]];
      els.push(t('How is the child doing?', 12, 60, 90, 14, B), t('1 needs help  ·  4 very good', 110, 61, 88, 11, { align: 'right' }));
      rate.forEach(([s, v], i) => {
        const y = 69 + i * 9.6;
        els.push(t(s, 12, y + 1, 40, 12), hline(12, y + 8.4, 186, 0.35));
        for (let k = 1; k <= 4; k += 1) els.push(icon('star', 56 + (k - 1) * 9, y, 7, 7, { fill: k <= v ? BLACK : '', stroke: BLACK, strokeW: 0.4 }));
        els.push(t(['Neat, finishes on time', 'Often late on Mondays', 'Reads two levels ahead', 'Helpful and polite', '92%, two late arrivals'][i], 98, y + 1, 100, 12));
      });
      const bx = [['Going well', 'Reading, art and making friends.\nLoves the class library.'], ['Needs support', 'Tables of 6 to 9.\nNeeds to start homework by 5 pm.']];
      bx.forEach(([a, b], i) => els.push(rbox(12 + i * 95, 122, 91, 35, 3, 0.8), t(a, 16 + i * 95, 125, 80, 13, B), t(b, 16 + i * 95, 133, 84, 12, { lineHeight: 1.35 })));
      const cols = [84, 46, 56];
      els.push(t('What we agreed', 12, 162, 90, 14, B), ...table(12, 170, cols, 10, 3, { header: ['Action', 'Who', 'By when'], headerH: 8.5, size: 11 }), ...cells(12, 170, 8.5, cols, 10, [['10 minutes of tables after dinner', 'Parent', 'Every day'], ['Homework note in the diary', 'Teacher', 'Every Friday'], ['', '', '']], 12, { color: BLACK, align: 'center' }));
      els.push(...signature(12, 222, 60, 'Parent'), ...signature(138, 222, 60, 'Teacher'));
      els.push(hline(6, 236, 198, 0.5, { dash: true }), t('Cut here and send home', 75, 237, 60, 9.5, C));
      els.push(rbox(12, 244, 186, 42, 4, 1), t('YOUR TIME SLOT', 18, 248, 70, 11, { ...B, letterSpacing: 0.12 }), t('10:20 am', 18, 254.5, 70, 34, B), t('Room 6, first floor. Please bring the school diary.', 18, 273, 84, 11.5, { lineHeight: 1.25 }), vline(106, 249, 32, 0.4), t('To the parent of', 111, 249, 60, 11), t('Tara Bisht, IV – B', 111, 254.5, 80, 15, B), t('Can’t come? Tick another time and return:', 111, 264, 84, 11), ...tick(111, 272, 5), t('25 Jan, 2:30 pm', 118, 272, 34, 11.5), ...tick(155, 272, 5), t('Phone call', 162, 272, 32, 11.5));
      return make('a4', 'PTM record', els);
    },
  },
  {
    id: 'pro-lab-experiment-sheet',
    label: 'Experiment record with graph',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Aim, apparatus, circuit, observation table, a plotted graph and result on one page (Ohm’s law)',
    tags: ['practical file', 'lab record', 'ohms law', 'prayog', 'physics practical', 'experiment'],
    build: () => {
      const els: El[] = [
        rbox(12, 10, 28, 28, 14, 1.1),
        t('EXPT', 12, 14, 28, 9.5, { ...BC, letterSpacing: 0.15 }),
        tc('4', 12, 26.5, 28, 32, BC),
        t('Ohm’s Law', 46, 10, 100, 26, { ...B, font: 'serif' }),
        t('To find the resistance of a wire from its V–I graph', 46, 22.5, 104, 12),
        t('Date  18.01.2027\nPage  11', 158, 12, 40, 11.5, { align: 'right', lineHeight: 1.5 }),
        t('Roll no. 24156  ·  Class X', 46, 30, 100, 11),
        hline(12, 42, 186, 0.9),
      ];
      const sec = (n: string, s: string, x: number, y: number) => els.push(t(`${n}`, x, y, 8, 12, B), t(s, x + 7, y, 80, 12, { ...B, letterSpacing: 0.05 }));
      sec('1', 'APPARATUS', 12, 46);
      els.push(t('Battery eliminator, ammeter (0–1 A), voltmeter (0–3 V), resistance wire, rheostat, plug key, connecting wires.', 12, 52.5, 92, 12, { lineHeight: 1.28 }));
      sec('2', 'THEORY', 12, 74);
      els.push(t('At constant temperature the current through a conductor is directly proportional to the potential difference across it.', 12, 80.5, 92, 12, { lineHeight: 1.28 }), rbox(12, 100, 92, 12, 2, 0.9), tc('V = I R      so      R = V ÷ I', 12, 106, 92, 15, BC));
      sec('3', 'CIRCUIT', 110, 46);
      // circuit diagram
      els.push(
        box(110, 52.5, 88, 59.5, 0.5),
        mm(110, 52.5, 88, 59.5, g(P('M34 11H10V23M10 33V49H26M62 49H78V33M78 23V11H60M50 11H40') + P('M34 7V15', 'stroke-width="0.8"') + P('M37 5V17') + P('M40 11H37') + `<circle cx="10" cy="28" r="5"/><circle cx="51" cy="11" r="0.9"/><circle cx="59" cy="11" r="0.9"/>` + P('M51.8 10.6L58.2 8') + P('M26 49l2-3l4 6l4-6l4 6l4-6l4 6l4-6l4 6l4-6l2 3') + `<circle cx="43" cy="33" r="5"/>` + P('M20 49V33H38M48 33H68V49') + P('M76 23h4v10h-4zM72 31l4-3') + P('M74.4 27.6L76 28L75 29.4'), 0.6) +
          '<g fill="#000"><circle cx="20" cy="49" r="1"/><circle cx="68" cy="49" r="1"/></g>' + g(glyphs('A', 10, 28, 4) + glyphs('V', 43, 33, 4), 0.55), 'Circuit'),
        t('+', 138, 55.5, 6, 11, B), t('–', 148.5, 55.5, 6, 11, B), t('Key', 160, 66, 14, 10, C), t('Wire (R)', 142, 105.7, 24, 10, C), t('Rheostat', 166, 75, 19, 10, { align: 'right' })
      );
      sec('4', 'OBSERVATIONS', 12, 118);
      const V = [0.5, 1.0, 1.5, 2.0, 2.5];
      const I = [0.1, 0.2, 0.3, 0.4, 0.5];
      const cols = [13, 26, 26, 27];
      els.push(...table(12, 125, cols, 9.5, 5, { header: ['No.', 'V (volt)', 'I (ampere)', 'R = V/I (ohm)'], headerH: 13, size: 11 }), ...cells(12, 125, 13, cols, 9.5, V.map((v, i) => [`${i + 1}`, v.toFixed(1), I[i].toFixed(2), (v / I[i]).toFixed(1)]), 12.5, { color: BLACK, align: 'center' }));
      els.push(rbox(12, 190, 92, 12, 2, 0.9), tc('Mean R = 5.0 ohm', 12, 196, 92, 14, BC));
      sec('5', 'GRAPH OF V AGAINST I', 110, 118);
      const gx = 122;
      const gy = 125;
      const gw = 72;
      const gh = 72;
      let grid = '';
      for (let k = 0; k <= 12; k += 1) grid += `M${k * 6} 0V${gh}M0 ${k * 6}H${gw}`;
      els.push(mm(gx, gy, gw, gh, g(P(grid), 0.35) + g(P(`M0 0V${gh}H${gw}`), 1) + g(P(`M0 ${gh}L66 ${r2(gh - 66)}`), 0.9) + `<g fill="#000">${V.map((v, i) => `<circle cx="${r2(I[i] * 120)}" cy="${r2(gh - v * 24)}" r="1.4"/>`).join('')}</g>`, 'V–I graph', false));
      [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((n) => els.push(t(n ? n.toFixed(1) : '0', gx + n * 120 - 6, gy + gh + 1.2, 12, 9.5, C)));
      [0.5, 1, 1.5, 2, 2.5].forEach((n) => els.push(tc(n.toFixed(1), gx - 9.5, gy + gh - n * 24, 8.5, 9.5, { align: 'right' })));
      els.push(t('Current I (A)', gx, gy + gh + 5.5, gw, 10, C), tc('V', gx - 9.5, gy + 2.5, 8.5, 11, { ...B, align: 'right' }));
      sec('6', 'RESULT', 12, 213);
      els.push(t('The V–I graph is a straight line through the origin, so V is proportional to I. The resistance of the given wire is 5.0 ohm.', 12, 219.5, 186, 12.5, { lineHeight: 1.3 }));
      sec('7', 'PRECAUTIONS', 12, 236);
      els.push(t('•  Keep the key closed only while taking readings, or the wire heats up.\n•  Connect the ammeter in series and the voltmeter in parallel.\n•  Note the zero error and the least count of both meters.', 12, 242.5, 150, 12, { lineHeight: 1.3 }));
      els.push(rbox(166, 236, 32, 24, 2, 0.6), t('Marks', 166, 238, 32, 10, C), t('/ 10', 166, 248, 28, 14, { ...B, align: 'right' }), ...signature(12, 280, 60, 'Student'), ...signature(138, 280, 60, 'Teacher'));
      return make('a4', 'Experiment record', els);
    },
  },
  {
    id: 'pro-coordinate-graph-sheet',
    label: 'Graph sheet with four planes',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Four numbered x–y planes with room for the equation, a value table and the answer',
    tags: ['graph paper', 'coordinate plane', 'nirdeshank', 'linear equations', 'maths', 'graph copy'],
    build: () => {
      const els: El[] = [...field('Name', 12, 10, 84, 11.5, { bold: true }), ...field('Class', 100, 10, 40, 11.5, { bold: true }), ...field('Date', 144, 10, 54, 11.5, { bold: true })];
      for (let q = 0; q < 4; q += 1) {
        const x = 12 + (q % 2) * 97;
        const y = 21 + Math.floor(q / 2) * 133;
        const s = 89;
        const u = s / 13.7;
        const c = s / 2;
        let grid = '';
        let marks = '';
        for (let k = -6; k <= 6; k += 1) if (k) grid += `M${r2(c + k * u)} 0V${s}M0 ${r2(c + k * u)}H${s}`;
        for (const [a, b] of [[c, 0.4], [c, s - 0.4]]) marks += b < 5 ? `M${a - 1.3} 2.6L${a} 0.5L${a + 1.3} 2.6M2.6 ${a - 1.3}L0.5 ${a}L2.6 ${a + 1.3}` : `M${a - 1.3} ${s - 2.6}L${a} ${s - 0.5}L${a + 1.3} ${s - 2.6}M${s - 2.6} ${a - 1.3}L${s - 0.5} ${a}L${s - 2.6} ${a + 1.3}`;
        els.push(tc(`${q + 1}`, x, y + 5, 8, 15, B), ...field('Equation', x + 9, y + 2, 80, 11.5));
        els.push(mm(x, y + 11, s, s, g(P(grid), 0.35) + g(P(`M${c} 0V${s}M0 ${c}H${s}`) + P(marks), 0.9), 'Plane'));
        for (let k = -6; k <= 6; k += 1) {
          if (!k) continue;
          const lab = `${k < 0 ? '–' : ''}${Math.abs(k)}`;
          els.push(t(lab, x + c + k * u - 6.3, y + 11 + c + 0.5, 6, 9, { align: 'right', h: 3.6 }), t(lab, x + c - 6.6, y + 11 + c - k * u + 0.4, 6, 9, { align: 'right', h: 3.6 }));
        }
        els.push(t('x', x + s - 4, y + 11 + c - 5.5, 4, 11, { ...B, italic: true }), t('y', x + c + 1.6, y + 11, 4, 11, { ...B, italic: true }));
        const ty = y + 104;
        els.push(box(x, ty, s, 15, 0.6), hline(x, ty + 7.5, s, 0.4), ...[1, 2, 3, 4, 5, 6].map((k) => vline(x + 11 + (k - 1) * 13, ty, 15, 0.4)), tc('x', x, ty + 3.8, 11, 12, { ...BC, italic: true }), tc('y', x, ty + 11.3, 11, 12, { ...BC, italic: true }), ...field('Answer', x, ty + 18, s, 11.5));
      }
      return make('a4', 'Graph sheet', els);
    },
  },
  {
    id: 'pro-mind-map',
    label: 'Mind map chapter summary',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'A whole chapter on one page: six curved branches with key points around a centre (the water cycle)',
    tags: ['mind map', 'concept map', 'chapter summary', 'revision notes', 'jal chakra', 'brainstorm'],
    build: () => {
      const els: El[] = [t('Mind map  ·  Geography  ·  Class VII', 12, 9, 110, 11.5), t('Key words in boxes, facts on the lines', 175, 9, 110, 11.5, { align: 'right' })];
      const nodes: [number, number, string, string[], string][] = [
        [12, 20, 'EVAPORATION', ['Sun heats seas, rivers, lakes', 'Water turns into vapour', 'Faster when hot, dry and windy'], 'sun'],
        [12, 82, 'TRANSPIRATION', ['Leaves release water vapour', 'A forest helps to make rain', 'Roots draw water from soil'], 'leaf'],
        [12, 144, 'GROUNDWATER', ['Rain seeps down to the aquifer', 'Wells and tube wells use it', 'Save it: recharge pits, tanks'], 'tap'],
        [201, 20, 'CONDENSATION', ['Vapour rises and cools', 'Tiny drops form clouds', 'Needs dust to settle on'], 'cloud'],
        [201, 82, 'PRECIPITATION', ['Rain, snow, sleet and hail', 'Falls when drops grow heavy', 'Measured with a rain gauge'], 'umbrella'],
        [201, 144, 'RUN-OFF', ['Flows over land to rivers', 'Rivers carry it to the sea', 'Causes floods and erosion'], 'boat'],
      ];
      let curves = '';
      nodes.forEach(([x, y], i) => {
        const left = i < 3;
        const ex = left ? x + 84 : x;
        const ey = y + 24;
        const sx = 148.5 + (left ? -27 : 27);
        const sy = 104 + (i % 3 === 0 ? -14 : i % 3 === 2 ? 14 : 0);
        const mid = (sx + ex) / 2;
        curves += `M${sx} ${sy}C${mid} ${sy} ${mid} ${ey} ${ex} ${ey}`;
      });
      els.push(mm(0, 0, 297, 210, g(P(curves), 1.6), 'Branches'));
      els.push(icon('ellipse', 115, 78, 67, 52, { fill: WHITE, stroke: BLACK, strokeW: 1.6 }), icon('ellipse', 118, 81, 61, 46, { fill: '', stroke: BLACK, strokeW: 0.4 }), icon('drop', 143, 84, 11, 14), t('THE WATER\nCYCLE', 118, 100.5, 61, 19, { ...BC, lineHeight: 1.05 }));
      nodes.forEach(([x, y, title, pts, p]) => {
        els.push(rbox(x, y, 84, 48, 5, 0.9, { fill: WHITE }), pic(p, x + 65, y + 2.5, 15, 0.55), t(title, x + 5, y + 5, 60, 13.5, B));
        pts.forEach((s, k) => els.push(t(s, x + 5, y + 18.4 + k * 9.4, 76, 11.5), hline(x + 5, y + 24 + k * 9.4, 74, 0.35)));
      });
      els.push(rbox(112, 147, 73, 45, 5, 0.9, { dash: true }), t('REMEMBER', 104, 150, 89, 11, { ...BC, letterSpacing: 0.15 }), t('97% of all water is salty.\nOnly about 3% is fresh, and\nmost of that is ice. The same\nwater goes round for ever.', 114, 157, 69, 11.5, { align: 'center', lineHeight: 1.35 }));
      els.push(rbox(112, 20, 73, 42, 5, 0.9, { dash: true }), t('EXAM QUESTION', 104, 23, 89, 11, { ...BC, letterSpacing: 0.15 }), t('Explain the water cycle with a labelled diagram.  (5 marks)', 115, 30, 67, 12, { align: 'center', lineHeight: 1.3 }), t('Revised on  ____ / ____ / ____', 112, 52, 73, 11, C));
      return make('a4-land', 'Mind map', els);
    },
  },
  {
    id: 'pro-book-review-log',
    label: 'Reading log and book review',
    category: 'Study',
    audience: ['student', 'teacher', 'kids'],
    premium: true,
    presetId: 'a4',
    blurb: 'Shelf of book spines to write titles on, and a one-book review with stars and best line',
    tags: ['reading log', 'book review', 'library', 'kitab', 'pustak samiksha', 'holiday homework'],
    build: () => {
      const els: El[] = [t('My Reading Shelf', 12, 9, 130, 28, { ...B, font: 'serif' }), t('Write each title on a spine when you finish the book.', 12, 22, 130, 12), rbox(150, 10, 48, 17, 3, 0.9), t('MY GOAL THIS YEAR', 150, 11.5, 48, 9, BC), tc('24 books', 150, 20.5, 48, 17, BC)];
      let seed = 11;
      const rnd = () => (seed = (seed * 97 + 31) % 1009) / 1009;
      const filled = ['Malgudi Days', 'Panchatantra', 'Wings of Fire'];
      let n = 0;
      for (let s = 0; s < 2; s += 1) {
        const base = 92 + s * 62;
        let x = 15;
        let d = '';
        for (let i = 0; i < 12; i += 1) {
          const w = 13.2 + Math.round(rnd() * 3);
          const h = 44 + Math.round(rnd() * 11);
          const y = base - h;
          d += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2"/>`;
          const k = i % 4;
          if (k === 0) d += `<path d="M${x} ${y + 5}h${w}M${x} ${y + 7}h${w}M${x} ${base - 6}h${w}"/>`;
          if (k === 1) d += `<path d="M${x} ${base - 8}h${w}M${x + w / 2} ${base - 5.6}l1.6 1.8l-1.6 1.8l-1.6 -1.8z"/>`;
          if (k === 2) d += `<path d="M${x + 2} ${y + 4}h${w - 4}v${h - 12}h-${w - 4}z"/>`;
          if (k === 3) d += `<circle cx="${x + w / 2}" cy="${y + 5}" r="2.2"/><path d="M${x} ${y + 9.5}h${w}"/>`;
          if (filled[n]) els.push(t(filled[n], x + w / 2 - 20, base - h / 2 - 2.8 - 1, 40, 13, { rot: -90, bold: true, align: 'center', font: 'serif', h: 5.6 }));
          n += 1;
          x += w + 0.4;
        }
        els.push(mm(0, 0, 210, 297, g(d, 0.6) + `<rect x="10" y="${base}" width="190" height="3.4" fill="#fff" stroke="#000" stroke-width="0.9"/>`, 'Shelf'));
      }
      els.push(...head('BOOK OF THE MONTH', 12, 166, 186, 13));
      els.push(rbox(12, 176, 50, 66, 2, 0.8), t('Draw the cover here', 12, 205, 50, 11, { align: 'center', color: GREY, size: 14 }));
      els.push(...field('Title', 68, 177, 130, 12, { bold: true }), ...field('Author', 68, 187, 80, 12, { bold: true }), ...field('Pages', 152, 187, 46, 12, { bold: true }), t('What is it about?', 68, 198, 80, 12, B), ...writingLines(68, 211, 130, 3, 8.5, 0.35), t('My rating', 68, 234, 30, 12, B));
      for (let i = 0; i < 5; i += 1) els.push(icon('star', 92 + i * 12, 231.5, 10, 10, { fill: '', stroke: BLACK, strokeW: 0.5 }));
      els.push(rbox(12, 247, 90, 38, 4, 0.7), t('The line I loved most', 16, 249.5, 80, 12, B), ...writingLines(16, 263, 82, 3, 8.3, 0.35), rbox(108, 247, 90, 38, 4, 0.7), t('I would give this book to', 112, 249.5, 80, 12, B), hline(112, 263, 82, 0.35), t('because', 112, 266.5, 30, 12, B), hline(130, 271.3, 64, 0.35), hline(112, 279.6, 82, 0.35));
      return make('a4', 'Reading log', els);
    },
  },
  {
    id: 'pro-essay-planner',
    label: 'Essay planner',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Plan an essay as a flow: opening hook, three paragraphs with proof, and a closing thought',
    tags: ['essay', 'nibandh', 'writing plan', 'paragraph', 'english', 'upsc essay', 'composition'],
    build: () => {
      const els: El[] = [t('ESSAY PLANNER', 12, 10, 120, 24, B), t('Topic', 12, 23, 16, 12, B), t('“Should mobile phones be allowed in schools?”', 27, 22, 130, 14, { font: 'serif', italic: true }), rbox(160, 10, 38, 20, 3, 0.8), t('WORDS', 160, 12, 38, 9.5, BC), tc('500', 160, 22.5, 38, 22, BC), hline(12, 34, 186, 1)];
      els.push(rbox(12, 39, 186, 35, 4, 0.9), t('OPENING', 17, 42, 50, 13, B), t('Hook: a question, fact or quote', 60, 42.5, 130, 11), t('A class of forty, and thirty-nine pockets buzzing. Are phones our best teachers or our worst distraction?', 17, 50, 176, 12.5, { font: 'serif', italic: true, lineHeight: 1.25 }), t('My view:', 17, 64, 22, 12, B), t('Yes, but only for lessons and with clear rules.', 37, 64, 150, 12));
      els.push(icon('arrow', 102, 75.5, 6, 6, { rot: 90 }));
      const pts: [string, string, string][] = [['A point for', 'Phones make quick research and digital lessons possible.', 'Rural schools use them to show science videos.'], ['A point against', 'Messages and games break attention in class.', 'It takes several minutes to focus again.'], ['The balance', 'A phone box at the door, opened only when the teacher asks.', 'Our library period already works this way.']];
      pts.forEach(([a, p, e], i) => {
        const y = 84 + i * 52;
        els.push(rbox(12, y, 186, 46, 4, 0.7), rbox(12, y, 34, 46, 4, 0.7), tc(`${i + 1}`, 12, y + 16, 34, 34, { ...BC, font: 'serif' }), t(a, 13, y + 30, 32, 11.5, BC), t('Point', 51, y + 4, 24, 11.5, B), t(p, 76, y + 4, 118, 12), t('Example', 51, y + 15, 24, 11.5, B), t(e, 76, y + 15, 118, 12), t('Explain', 51, y + 26, 24, 11.5, B), hline(76, y + 31, 117, 0.35), t('Link word', 51, y + 37, 24, 11.5, B));
        els.push(...['Firstly, …', 'However, …', 'Therefore, …'].map((s, k) => [rbox(76 + k * 39, y + 35.5, 36, 7.5, 3.7, k === i ? 1.1 : 0.4), tc(s, 76 + k * 39, y + 39.4, 36, 11, { align: 'center', bold: k === i })]).flat());
      });
      els.push(icon('arrow', 102, 239, 6, 6, { rot: 90 }));
      els.push(rbox(12, 247, 120, 38, 4, 0.9), t('CLOSING', 17, 250, 50, 13, B), t('Say your view again in new words. End with hope.', 17, 257, 112, 11), ...writingLines(17, 271, 110, 2, 8.5, 0.35));
      els.push(rbox(137, 247, 61, 38, 4, 0.9), t('BEFORE I SUBMIT', 142, 250, 54, 11.5, B));
      ['Spelling checked', 'New para, new idea', 'Ends strongly'].forEach((s, i) => els.push(...tick(142, 258.5 + i * 8.3, 4.6), t(s, 149, 258.3 + i * 8.3, 46, 11.5)));
      return make('a4', 'Essay planner', els);
    },
  },
  {
    id: 'pro-science-exhibition-board',
    label: 'Science exhibition board',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Display sheet for a science model: question, method, result bars and how it helps people',
    tags: ['science fair', 'vigyan pradarshani', 'project chart', 'working model', 'inspire', 'rainwater harvesting'],
    build: () => {
      const els: El[] = [
        box(8, 8, 281, 194, 1.6),
        t('RAIN ON OUR ROOF', 14, 12, 190, 34, { ...B, letterSpacing: -0.01 }),
        t('How much water can one school roof save in a year?', 14, 27, 190, 15),
        t('Team: Ritu, Sameer, Pallavi\nClass IX, Adarsh Vidyalaya, Ajmer\nGuide: Shri Om Prakash', 206, 13, 77, 12, { align: 'right', lineHeight: 1.35 }),
        hline(8, 37, 281, 1.2),
        vline(98, 37, 165, 0.6),
        vline(199, 37, 165, 0.6),
      ];
      els.push(t('1  OUR QUESTION', 14, 42, 80, 14, B), t('Ajmer gets most of its rain in only three months. Can we store it for the dry ones?', 14, 50, 79, 13, { lineHeight: 1.28 }), hline(14, 72, 78, 0.4), t('2  WHAT WE USED', 14, 76, 80, 14, B), t('•  gutter and PVC pipes\n•  filter of gravel, sand, charcoal\n•  storage drum with a tap\n•  rain gauge made from a bottle', 14, 84, 80, 13, { lineHeight: 1.35 }), hline(14, 112, 78, 0.4), t('3  HOW WE MEASURED', 14, 116, 80, 14, B), t('Roof area × rainfall × run-off factor', 14, 124, 80, 12.5), rbox(14, 133, 79, 24, 3, 1), t('200 m² × 0.5 m × 0.8', 14, 136, 79, 14, C), tc('= 80,000 litres', 14, 150, 79, 20, BC), t('0.8 is used because some water splashes, leaks or evaporates.', 14, 162, 79, 11.5, { lineHeight: 1.3 }), hline(14, 176, 78, 0.4), t('Roof: 20 m × 10 m.   Rain: about 500 mm yearly.', 14, 180, 80, 11.5, { lineHeight: 1.3 }));
      // drawing of the system
      els.push(t('OUR MODEL', 104, 42, 90, 14, BC));
      els.push(
        mm(103, 50, 92, 108, g(
          P('M6 40L36 18L66 40Z') + P('M11 40V104H61V40') + P('M30 104V78H42V104M17 50h10v10h-10zM45 50h10v10h-10z') +
          P('M4 40H70V43H4Z', 'fill="#fff"') + P('M67 43V60H74V43') + P('M70.5 60V64') +
          P('M62 64H84V104H62Z', 'fill="#fff"') + P('M62 72H84M62 80H84M62 88H84', 'stroke-dasharray="0.3 1.6"') + P('M62 72H84') + P('M62 80H84') + P('M2 104H92', 'stroke-width="0.9"') +
          P('M84 98H89V101') + P('M8 6l-2 6M20 3l-2 6M32 6l-2 6M46 3l-2 6M58 7l-2 6M70 4l-2 6M82 8l-2 6M14 15l-2 6M50 15l-2 5M62 18l-2 6M76 18l-2 6'), 0.6) +
          '<g fill="#000"><circle cx="66" cy="76" r="0.9"/><circle cx="71" cy="75" r="0.9"/><circle cx="76" cy="77" r="0.9"/><circle cx="81" cy="75.5" r="0.9"/><circle cx="68.5" cy="78" r="0.7"/><circle cx="79" cy="78" r="0.7"/></g>', 'Model drawing', false),
      );
      els.push(t('Roof', 128, 79, 14, 11.5, BC), t('Gutter', 130, 94.2, 14, 11, BC), t('Filter', 165, 115.8, 22, 11, BC), t('Drum', 166, 141, 20, 11.5, { ...BC }), t('Tap', 188, 142.5, 10, 11, B));
      els.push(hline(104, 163, 90, 0.4), t('FUN FACT', 104, 167, 90, 12, { ...BC, letterSpacing: 0.12 }), t('1 mm of rain on 1 square metre\ngives exactly 1 litre of water.', 104, 174, 90, 14, { align: 'center', lineHeight: 1.3, font: 'serif', italic: true }));
      // results
      const gx = 224;
      const res: [string, number][] = [['Roof can save', 80], ['Toilets use', 54], ['Garden uses', 18]];
      els.push(t('4  WHAT WE FOUND', 205, 42, 80, 14, B), t('Thousand litres in a year', 205, 50, 80, 11.5));
      res.forEach(([s, n], i) => els.push(t(s, 205, 59 + i * 15, 60, 12), fill(205, 65 + i * 15, n * 0.8, 6.5), t(`${n}`, 205 + n * 0.8 + 2, 65 + i * 15 + 0.6, 12, 12.5, B)));
      els.push(hline(205, 107, 78, 0.4), t('5  CONCLUSION', 205, 111, 80, 14, B), t('One roof can meet all the water needs of our toilets and garden, with 8,000 litres left over.', 205, 119, 78, 13, { lineHeight: 1.28 }), hline(205, 143, 78, 0.4), t('6  HOW IT HELPS', 205, 147, 80, 14, B), t('•  fewer tankers in May and June\n•  wells near the school refill\n•  any house can build it', 205, 155, 80, 13, { lineHeight: 1.35 }), rbox(205, 179, 78, 17, 3, 1), tc('Try it at home! Ask us how.', gx - 19, 187.5, 78, 14, BC));
      return make('a4-land', 'Science exhibition board', els);
    },
  },
  {
    id: 'pro-project-gantt',
    label: 'Project plan, 16 weeks',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Semester project Gantt chart with who does what, review dates and a risk list',
    tags: ['gantt chart', 'final year project', 'b.tech', 'group project', 'timeline', 'semester plan'],
    build: () => {
      const tasks: [string, string, number, number][] = [['Choose topic, meet guide', 'All', 1, 2], ['Read 15 papers', 'Ishaan', 2, 3], ['Write synopsis', 'Fatima', 4, 1], ['Collect soil data', 'Dev, Ishaan', 5, 3], ['Build sensor circuit', 'Dev', 6, 4], ['Write mobile app', 'Fatima', 7, 5], ['Field test, Nashik farm', 'All', 11, 2], ['Analyse results', 'Ishaan', 12, 2], ['Write report', 'Fatima', 13, 3], ['Slides and viva practice', 'All', 15, 2]];
      const x0 = 97;
      const cw = 190 / 16;
      const y0 = 50;
      const rh = 11;
      const els: El[] = [t('PROJECT PLAN', 10, 8, 110, 25, B), t('Smart irrigation for onion farms', 10, 19.5, 110, 14, { font: 'serif', italic: true }), t('B.Tech. Semester VII  ·  Group 9', 187, 9, 100, 12, { ...B, align: 'right' }), t('Ishaan Gokhale, Fatima Shaikh, Dev Pawar\nGuide: Dr. Meenal Kshirsagar', 170, 15.5, 117, 11.5, { align: 'right', lineHeight: 1.3 }), hline(10, 30, 277, 1)];
      const months: [string, number][] = [['JANUARY', 4], ['FEBRUARY', 4], ['MARCH', 5], ['APRIL', 3]];
      let mx = x0;
      months.forEach(([m, n], i) => {
        els.push(tc(m, mx, 37, n * cw, 11, BC), ...(i ? [vline(mx, 33, 17 + rh * 10, 0.8)] : []));
        mx += n * cw;
      });
      els.push(tc('TASK', 10, 43, 50, 11, B), tc('WHO', 69, 43, 26, 11, B));
      let grid = '';
      for (let k = 1; k < 16; k += 1) grid += `M${r2(k * cw)} 0V${rh * 10}`;
      els.push(mm(x0, y0, 190, rh * 10, g(P(grid), 0.35, 'stroke-dasharray="0.4 1.8"'), 'Weeks'), vline(x0, 33, 17 + rh * 10, 0.8), hline(10, y0, 277, 0.8));
      for (let k = 1; k <= 16; k += 1) els.push(tc(`${k}`, x0 + (k - 1) * cw, 45.5, cw, 11, C));
      tasks.forEach(([s, w, a, n], i) => {
        const y = y0 + i * rh;
        const bx = x0 + (a - 1) * cw + 0.6;
        const bw = n * cw - 1.2;
        els.push(hline(10, y + rh, 277, i === 9 ? 0.8 : 0.35), tc(s, 10, y + rh / 2, 58, 12, B), tc(w, 69, y + rh / 2, 27, 11));
        if (i < 2) els.push(fill(bx, y + 2.6, bw, rh - 5.2));
        else els.push(rbox(bx, y + 2.6, bw, rh - 5.2, 1, 0.7, { fill: WHITE }), ...(w === 'All' ? [hatch(bx + 0.5, y + 3.1, bw - 1, rh - 6.2, 2)] : []));
      });
      [[4, 2], [9, 5], [14, 8]].forEach(([w, row], i) => els.push(icon('diamond', x0 + w * cw - 3.5, y0 + row * rh + 2, 7, 7, { fill: BLACK, stroke: WHITE, strokeW: 0.8 }), ...(i < 0 ? [] : [])));
      const by = 166;
      els.push(icon('diamond', 10, by, 6, 6), t('Review with guide: end of week 4, 9 and 14', 18, by + 0.4, 84, 11.5), fill(10, by + 9, 12, 5), t('Done', 24, by + 9, 20, 11.5), rbox(40, by + 9, 12, 5, 1, 0.7), t('One person', 54, by + 9, 26, 11.5), rbox(80, by + 9, 12, 5, 1, 0.7), hatch(80.5, by + 9.5, 11, 4, 2), t('Whole team', 94, by + 9, 26, 11.5));
      els.push(t('Semester begins 4 January 2027. Report due 23 April 2027.', 10, by + 19, 110, 11.5));
      els.push(t('IF THINGS GO WRONG', 128, by - 1, 70, 12, B), ...table(128, by + 5.5, [66, 93], 7.5, 3, {}), ...[['Sensor arrives late', 'Order by week 3; borrow one from the lab'], ['Rain stops field test', 'Keep week 13 as a spare week'], ['Files lost', 'Copy to the shared drive every Friday']].flatMap(([a, b], i) => [tc(a, 130, by + 9.3 + i * 7.5, 62, 11.5, B), tc(b, 196, by + 9.3 + i * 7.5, 90, 11.5)]));
      return make('a4-land', 'Project plan', els);
    },
  },
  {
    id: 'pro-dissertation-front-pages',
    label: 'Dissertation front pages',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Three ready pages: title page, supervisor’s certificate with declaration, and contents',
    tags: ['thesis', 'dissertation', 'title page', 'shodh prabandh', 'm.a.', 'phd', 'declaration', 'index'],
    build: () => {
      const frame = (): El[] => [box(12, 12, 186, 273, 1.1), box(14.5, 14.5, 181, 268, 0.4)];
      const S: TO = { font: 'serif', align: 'center' };
      const p1: El[] = [
        ...frame(),
        t('WOMEN’S SELF-HELP GROUPS\nAND HOUSEHOLD SAVINGS', 24, 32, 162, 25, { ...S, bold: true, lineHeight: 1.25 }),
        t('A study of four villages in Barmer district, Rajasthan', 24, 59, 162, 15, { ...S, italic: true }),
        mm(75, 73, 60, 8, g(P('M0 4H24M36 4H60'), 0.6) + P('M30 0.5L33.5 4L30 7.5L26.5 4Z', 'fill="#000"')),
        t('A dissertation submitted in partial fulfilment\nof the requirements for the degree of', 24, 88, 162, 14, { ...S, lineHeight: 1.4 }),
        t('MASTER OF ARTS', 24, 106, 162, 21, { ...S, bold: true, letterSpacing: 0.06 }),
        t('in Economics', 24, 116, 162, 15, S),
        mm(85, 132, 40, 40, g('<circle cx="20" cy="20" r="19"/><circle cx="20" cy="20" r="16.5" stroke-dasharray="1 1.4"/>' + P('M20 15C15.5 11.5 10 12 8 13V26C11 25 16 25 20 28C24 25 29 25 32 26V13C30 12 24.5 11.5 20 15ZM20 15V28'), 0.7), 'College emblem space', false),
        t('Submitted by', 24, 182, 162, 12.5, { ...S, italic: true }),
        t('SUNITA CHOUDHARY', 24, 188, 162, 17, { ...S, bold: true }),
        t('Roll No. MA/ECO/2025/014', 24, 196, 162, 12.5, S),
        t('Under the supervision of', 24, 210, 162, 12.5, { ...S, italic: true }),
        t('Dr. Raghunath Sisodia', 24, 216, 162, 17, { ...S, bold: true }),
        t('Associate Professor', 24, 224, 162, 12.5, S),
        t('DEPARTMENT OF ECONOMICS\nMARUDHAR COLLEGE, JODHPUR', 24, 245, 162, 15, { ...S, bold: true, lineHeight: 1.35 }),
        t('May 2027', 24, 265, 162, 14, S),
      ];
      const body: TO = { font: 'serif', lineHeight: 1.6 };
      const p2: El[] = [
        ...frame(),
        t('CERTIFICATE', 24, 27, 162, 20, { ...S, bold: true, letterSpacing: 0.15 }),
        t('This is to certify that the dissertation titled “Women’s Self-Help Groups and Household Savings: A study of four villages in Barmer district, Rajasthan” is the original work of Ms. Sunita Choudhary, carried out under my supervision during the academic year 2026–27. To the best of my knowledge, it has not been submitted earlier for any degree or diploma.', 27, 42, 156, 14, body),
        ...signature(27, 122, 56, 'Head of Department', undefined, 11),
        ...signature(127, 122, 56, 'Supervisor', undefined, 11),
        t('Place: Jodhpur', 27, 104, 60, 12.5, { font: 'serif' }),
        t('Date: 10 May 2027', 123, 104, 60, 12.5, { font: 'serif', align: 'right' }),
        hline(27, 141, 156, 0.5),
        t('DECLARATION', 24, 151, 162, 20, { ...S, bold: true, letterSpacing: 0.15 }),
        t('I, Sunita Choudhary, declare that this dissertation is my own work. Every source I have used has been acknowledged in the text and in the list of references. I understand that copying without acknowledgement is a breach of academic rules.', 27, 166, 156, 14, body),
        t('Place: Jodhpur\nDate: 10 May 2027', 27, 222, 70, 12.5, { font: 'serif', lineHeight: 1.5 }),
        ...signature(117, 240, 66, 'Sunita Choudhary', 'Roll No. MA/ECO/2025/014', 11),
      ];
      const rows: [string, string, string][] = [['', 'Certificate and declaration', 'i'], ['', 'Acknowledgements', 'ii'], ['', 'List of tables and figures', 'iii'], ['1', 'Introduction', '1'], ['2', 'Review of literature', '11'], ['3', 'The study area', '24'], ['4', 'Research method', '31'], ['5', 'Results and discussion', '40'], ['6', 'Conclusion and suggestions', '68'], ['', 'References', '74'], ['', 'Appendix: questionnaire', '79']];
      const p3: El[] = [...frame(), t('CONTENTS', 24, 27, 162, 20, { ...S, bold: true, letterSpacing: 0.15 }), t('Chapter', 24, 46, 26, 12.5, { font: 'serif', italic: true }), t('Title', 50, 46, 60, 12.5, { font: 'serif', italic: true }), t('Page', 160, 46, 24, 12.5, { font: 'serif', italic: true, align: 'right' }), hline(24, 53, 160, 0.9)];
      rows.forEach(([c, s, p], i) => {
        const y = 58 + i * 13.6;
        p3.push(t(c, 24, y, 20, 15, { font: 'serif', bold: true, align: 'center' }), t(s, 50, y, 112, 15, { font: 'serif', bold: !!c }), t(p, 160, y, 24, 15, { font: 'serif', align: 'right' }), hline(50, y + 8.6, 134, 0.35, { dash: true }));
      });
      p3.push(t('SHORT FORMS USED', 24, 217, 162, 13, { ...S, bold: true, letterSpacing: 0.1 }), ...table(27, 226, [34, 122], 9, 4, {}), ...[['SHG', 'Self-help group'], ['NABARD', 'National Bank for Agriculture and Rural Development'], ['NRLM', 'National Rural Livelihoods Mission'], ['HH', 'Household']].flatMap(([a, b], i) => [tc(a, 30, 230.5 + i * 9, 30, 12, { font: 'serif', bold: true }), tc(b, 64, 230.5 + i * 9, 118, 12, { font: 'serif' })]));
      return makePages('a4', 'Dissertation front pages', [p1, p2, p3]);
    },
  },
  {
    id: 'pro-internship-logbook',
    label: 'Internship logbook',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Weekly training log: daily work, hours, skills learnt and the industry guide’s remarks',
    tags: ['internship', 'training diary', 'apprentice', 'iti', 'polytechnic', 'industrial training', 'log book'],
    build: () => {
      const els: El[] = [
        fill(12, 10, 30, 30),
        t('WEEK', 12, 13, 30, 11, { ...BC, color: WHITE, letterSpacing: 0.15 }),
        tc('03', 12, 28, 30, 38, { ...BC, color: WHITE }),
        t('INTERNSHIP LOGBOOK', 47, 10, 150, 23, B),
        t('Diploma in Civil Engineering, 6th Semester  ·  Govt. style summer training', 47, 21, 150, 11.5),
        t('18 – 23 January 2027', 47, 29, 80, 15, B),
        t('Total hours so far: 126', 128, 30, 70, 12, { ...B, align: 'right' }),
      ];
      els[4] = t('Diploma in Civil Engineering, 6th Semester  ·  Six-week industrial training', 47, 21, 150, 11.5);
      const info: [string, string][] = [['Trainee', 'Prakash Munda'], ['Enrolment no.', 'DCE/24/0317'], ['Company', 'Hillview Builders, Ranchi'], ['Guide', 'Er. Sushma Toppo, Site Engineer']];
      els.push(box(12, 45, 186, 21, 0.7), hline(12, 55.5, 186, 0.4), vline(100, 45, 21, 0.4));
      info.forEach(([a, b], i) => els.push(tc(a, 15 + (i % 2) * 88, 50.3 + Math.floor(i / 2) * 10.5, 27, 10.5), tc(b, 42 + (i % 2) * 86, 50.3 + Math.floor(i / 2) * 10.5, i % 2 ? 70 : 57, 11.5, B)));
      const cols = [30, 92, 18, 46];
      const rows: [string, string, string, string][] = [['Mon\n18 Jan', 'Checked column reinforcement on the second floor against the drawing. Counted stirrups.', '7', 'Reading bar bending schedules'], ['Tue\n19 Jan', 'Watched M25 concrete being mixed. Took six cube samples with the lab boy.', '8', 'Slump test, cube casting'], ['Wed\n20 Jan', 'Column casting. Noted start and end time, and vibrator use.', '8', 'Site safety, formwork check'], ['Thu\n21 Jan', 'Prepared the quantity sheet of bricks for the first floor.', '7', 'Measurement book entries'], ['Fri\n22 Jan', 'Used the auto level to check floor levels at nine points.', '7', 'Auto level, reduced levels'], ['Sat\n23 Jan', 'Weekly meeting. Presented my notes on curing.', '5', 'Speaking in a meeting']];
      const y0 = 72;
      const hh = 10;
      const rh = 20.5;
      els.push(...table(12, y0, cols, rh, 6, { header: ['Day', 'Work done', 'Hours', 'What I learnt'], headerH: hh, size: 11.5 }));
      rows.forEach(([d, w, h, l], i) => {
        const y = y0 + hh + i * rh;
        els.push(tc(d, 12, y + rh / 2, 30, 12.5, { ...BC, lineHeight: 1.2 }), t(w, 45, y + 3, 86, 11.5, { lineHeight: 1.25 }), tc(h, 134, y + rh / 2, 18, 15, BC), t(l, 155, y + 3, 41, 11.5, { lineHeight: 1.25 }));
      });
      const sy = 211;
      els.push(t('Sketch or photo of the week', 12, sy, 90, 12, B), box(12, sy + 7, 86, 48, 0.6));
      els.push(mm(12, sy + 7, 86, 48, g(P('M6 42H80M14 42V12H26V42M54 42V12H66V42M14 12H66M14 18H66') + P('M17 42V12M23 42V12M57 42V12M63 42V12', 'stroke-dasharray="1.4 1"') + P('M14 36h12M14 30h12M14 24h12M54 36h12M54 30h12M54 24h12', 'stroke-width="0.35"') + P('M73 12V42M71 12h4M71 42h4'), 0.55), 'Sketch', false), t('3.0 m', 86.5, sy + 30, 11, 10), t('Column steel, second floor', 24, sy + 49.5, 62, 10, C));
      els.push(t('Guide’s remarks', 104, sy, 90, 12, B), rbox(104, sy + 7, 94, 31, 3, 0.6), t('Punctual and careful. Ready to take levels without help from next week.', 108, sy + 10.5, 86, 12.5, { italic: true, font: 'serif', lineHeight: 1.35 }));
      ['Discipline', 'Skill', 'Interest'].forEach((s, i) => {
        els.push(t(s, 104 + i * 32, sy + 41.5, 30, 10.5));
        for (let k = 0; k < 5; k += 1) els.push(icon('ellipse', 104 + i * 32 + k * 5.4, sy + 48, 4.4, 4.4, { fill: k < [5, 3, 4][i] ? BLACK : '', stroke: BLACK, strokeW: 0.4 }));
      });
      els.push(...signature(12, 281, 50, 'Trainee'), ...signature(80, 281, 50, 'Industry guide'), ...signature(148, 281, 50, 'College mentor'));
      return make('a4', 'Internship logbook', els);
    },
  },
  {
    id: 'pro-hostel-budget',
    label: 'Hostel monthly budget',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Pocket-money planner for hostel and PG students with a spending ring and daily expense lines',
    tags: ['budget', 'hostel', 'pg', 'kharcha', 'pocket money', 'expense tracker', 'student budget'],
    build: () => {
      const items: [string, number, number][] = [['Mess and food', 4200, 4350], ['Room and electricity', 3500, 3500], ['Books and prints', 900, 760], ['Travel', 800, 720], ['Phone recharge', 300, 299], ['Fun and festivals', 800, 940], ['Savings', 1500, 1500]];
      const inc = 12000;
      const els: El[] = [t('Where did my money go?', 12, 9, 150, 26, B), t('January 2027  ·  Priyanka Mahato  ·  Kaveri Girls’ Hostel, Room 214', 12, 21, 186, 12), hline(12, 29, 186, 1)];
      // ring chart
      const cx = 52;
      const cy = 76;
      const R = 34;
      const q = 19;
      let a = -Math.PI / 2;
      let d = '';
      let lines = '';
      const pt = (r: number, x: number) => `${r2(cx + r * Math.cos(x))} ${r2(cy + r * Math.sin(x))}`;
      items.forEach(([, p], i) => {
        const b = a + (p / inc) * Math.PI * 2;
        const big = b - a > Math.PI ? 1 : 0;
        d += `<path d="M${pt(R, a)}A${R} ${R} 0 ${big} 1 ${pt(R, b)}L${pt(q, b)}A${q} ${q} 0 ${big} 0 ${pt(q, a)}Z" ${i === 6 ? 'fill="#000"' : ''}/>`;
        if (i % 2 === 1 && i < 6) for (let k = a + 0.045; k < b - 0.01; k += 0.055) lines += `M${pt(q + 0.5, k)}L${pt(R - 0.5, k)}`;
        const m = (a + b) / 2;
        els.push(tc(`${i + 1}`, cx + (R + 5) * Math.cos(m) - 5, cy + (R + 5) * Math.sin(m), 10, 12, BC));
        a = b;
      });
      els.unshift(mm(0, 0, 210, 297, g(d, 0.8) + g(P(lines), 0.35), 'Spending ring'));
      els.push(t('PLANNED', cx - 18, cy - 9, 36, 10, BC), tc('₹12,000', cx - 18, cy + 1.5, 36, 17, BC));
      const cols = [10, 44, 24, 24];
      const tx = 96;
      els.push(...table(tx, 34, cols, 9.2, 8, { header: ['', 'Item', 'Plan ₹', 'Spent ₹'], headerH: 9.2, size: 11 }));
      const inr = (n: number) => n.toLocaleString('en-IN');
      items.forEach(([s, p, v], i) => {
        const y = 34 + 9.2 * (i + 1.5);
        els.push(tc(`${i + 1}`, tx, y, 10, 11.5, BC), tc(s, tx + 12, y, 42, 11.5), tc(inr(p), tx + 54, y, 21.5, 12, { align: 'right' }), tc(inr(v), tx + 78, y, 21.5, 12, { align: 'right' }));
      });
      const ty = 34 + 9.2 * 8.5;
      const spent = items.reduce((x, i) => x + i[2], 0);
      els.push(tc('TOTAL', tx + 12, ty, 42, 11.5, B), tc(inr(items.reduce((x, i) => x + i[1], 0)), tx + 54, ty, 21.5, 12, { ...B, align: 'right' }), tc(inr(spent), tx + 78, ty, 21.5, 12, { ...B, align: 'right' }));
      [['MONEY IN', `₹${inr(inc)}`, 'from home 10,000 + tuition 2,000'], ['MONEY OUT', `₹${inr(spent)}`, 'savings included'], ['OVERSPENT', `₹${inr(spent - inc)}`, 'cut eating out next month']].forEach(([h, n, s], i) => els.push(rbox(12 + i * 63, 125, 60, 27, 3, i === 2 ? 1.3 : 0.7), t(h, 12 + i * 63, 127.5, 60, 10, { ...BC, letterSpacing: 0.1 }), tc(n, 12 + i * 63, 138.5, 60, 20, BC), t(s, 13 + i * 63, 145, 58, 9.5, C)));
      els.push(...head('EVERY RUPEE, EVERY DAY', 12, 158, 186, 12));
      const c2 = [14, 52, 26];
      for (const k of [0, 1]) els.push(...table(12 + k * 94, 167, c2, 8, 12, { header: ['Date', 'Spent on', '₹'], headerH: 8, size: 11 }));
      [['1', 'Bus pass', '350'], ['2', 'Dosa with Ruhi', '90'], ['3', 'Photocopy, unit 2', '64'], ['4', 'Recharge, 28 days', '299'], ['5', 'Chai and samosa', '40']].forEach(([x, s, n], i) => els.push(tc(x, 12, 179 + i * 8, 14, 11.5, C), tc(s, 28, 179 + i * 8, 48, 11.5), tc(n, 78, 179 + i * 8, 23.5, 11.5, { align: 'right' })));
      els.push(t('Rule of thumb: needs first, savings second, treats last.', 12, 277, 186, 12, { align: 'center', italic: true, font: 'serif' }));
      return make('a4', 'Hostel budget', els);
    },
  },
  {
    id: 'pro-freedom-timeline',
    label: 'History timeline chart',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'India’s freedom struggle, 1857 to 1947, in twelve dated steps on either side of a line',
    tags: ['timeline', 'history', 'freedom struggle', 'swatantrata sangram', 'samay rekha', 'dates chart', 'class 8'],
    build: () => {
      const ev: [string, string, string][] = [
        ['1857', 'The Great Revolt', 'Begins at Meerut on 10 May and spreads across north and central India.'],
        ['1885', 'Congress founded', 'First session of the Indian National Congress, in Bombay.'],
        ['1905', 'Partition of Bengal', 'Swadeshi and boycott of foreign cloth follow.'],
        ['1915', 'Gandhiji returns', 'He comes home from South Africa on 9 January.'],
        ['1917', 'Champaran', 'First satyagraha in India, for indigo farmers of Bihar.'],
        ['1919', 'Jallianwala Bagh', 'Troops fire on a peaceful crowd at Amritsar, 13 April.'],
        ['1920', 'Non-Cooperation', 'Students, lawyers and workers leave British institutions.'],
        ['1922', 'Chauri Chaura', 'After violence in February, the movement is called off.'],
        ['1930', 'Dandi March', 'The salt law is broken on 6 April after 24 days on foot.'],
        ['1931', 'Gandhi–Irwin Pact', 'Signed on 5 March. Prisoners are released.'],
        ['1942', 'Quit India', '“Do or Die”: the call is given in Bombay on 8 August.'],
        ['1947', 'Independence', 'India is free on 15 August.'],
      ];
      const els: El[] = [t('THE ROAD TO FREEDOM', 12, 10, 186, 27, BC), t('India’s freedom struggle in twelve steps, 1857 – 1947', 12, 22.5, 186, 13, { align: 'center', font: 'serif', italic: true })];
      let d = '';
      ev.forEach((_, i) => {
        const y = 45 + i * 19.6;
        const left = i % 2 === 0;
        d += left ? `M105 ${r2(y)}H95` : `M105 ${r2(y)}H115`;
      });
      els.push(mm(0, 0, 210, 297, g(P('M105 32V276') + P('M101.5 272L105 277.5L108.5 272'), 1.6) + g(P(d), 0.7), 'Time line'));
      ev.forEach(([y, h, s], i) => {
        const cy = 45 + i * 19.6;
        const left = i % 2 === 0;
        els.push(icon('ellipse', 101.8, cy - 3.2, 6.4, 6.4, { fill: i === 11 ? BLACK : WHITE, stroke: BLACK, strokeW: 1.1 }));
        const x = left ? 12 : 115;
        els.push(rbox(x, cy - 12.5, 83, 27.5, 3, i === 11 ? 1.5 : 0.6), tc(y, x + 2, cy - 5.3, 24, 18, BC), tc(h, x + 27, cy - 5.3, 55, 13, B), hline(x + 4, cy + 0.2, 75, 0.35), t(s, x + 4, cy + 1.8, 76, 11, { lineHeight: 1.2 }));
      });
      els.push(t('Learn them in groups of four. Cover the dates and test yourself.', 12, 281, 186, 10.5, { align: 'center' }));
      return make('a4', 'Freedom timeline', els);
    },
  },
  {
    id: 'pro-current-affairs-notes',
    label: 'Current affairs notes',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Daily newspaper sheet: headline, syllabus link, facts, arguments for and against, and a practice question',
    tags: ['current affairs', 'newspaper notes', 'samsamayiki', 'upsc', 'ssc', 'gk', 'editorial'],
    build: () => {
      const els: El[] = [
        hline(12, 11, 186, 1.6),
        t('The Daily Notes', 12, 13, 186, 34, { ...BC, font: 'serif' }),
        hline(12, 30, 186, 0.5),
        t('Tuesday, 19 January 2027', 12, 31.8, 70, 11),
        t('CURRENT AFFAIRS', 75, 31.8, 60, 11, { ...BC, letterSpacing: 0.12 }),
        t('Sheet no. 19', 138, 31.8, 60, 11, { align: 'right' }),
        hline(12, 38.5, 186, 1),
      ];
      els.push(t('Lead story', 12, 42, 60, 11, { italic: true, font: 'serif' }), t('Cities look to lakes to cool hot summers', 12, 47, 122, 22, { ...B, font: 'serif', lineHeight: 1.1 }));
      els.push(rbox(140, 43, 58, 36, 2, 0.8), t('Syllabus link', 144, 45, 50, 10.5, B));
      ['GS I   Geography', 'GS II  Governance', 'GS III  Environment', 'GS IV  Ethics'].forEach((s, i) => els.push(...tick(144, 52 + i * 6.5, 4.2, i === 2), t(s, 150.5, 51.7 + i * 6.5, 46, 11)));
      els.push(t('What happened', 12, 68, 60, 12, B), t('Several towns plan to revive old lakes and wetlands, as built-up areas stay warmer than the villages around them.', 12, 74, 122, 12, { lineHeight: 1.28 }));
      els.push(hline(12, 91, 186, 0.5), t('Facts to quote', 12, 94, 60, 12, B));
      ['Wetlands store flood water and recharge wells', 'The Ramsar Convention on wetlands: signed 1971, Iran', 'World Wetlands Day: 2 February'].forEach((s, i) => els.push(tc(`${i + 1}`, 12, 105 + i * 8, 8, 13, { ...B, font: 'serif' }), tc(s, 21, 105 + i * 8, 174, 12)));
      els.push(hline(12, 127, 186, 0.5), vline(105, 130, 56, 0.5));
      els.push(t('In favour', 12, 130, 60, 13, { ...B, font: 'serif' }), t('But', 110, 130, 60, 13, { ...B, font: 'serif' }));
      ['Cooler evenings and cleaner air', 'Birds and fish return', 'Costs less than new drains'].forEach((s, i) => els.push(t(s, 12, 139 + i * 11, 88, 12), hline(12, 145.5 + i * 11, 88, 0.35)));
      ['Houses already stand on old lake beds', 'Sewage must be stopped first', 'Who pays for upkeep each year?'].forEach((s, i) => els.push(t(s, 110, 139 + i * 11, 88, 12), hline(110, 145.5 + i * 11, 88, 0.35)));
      els.push(hline(12, 178.5, 88, 0.35), hline(110, 178.5, 88, 0.35));
      els.push(hline(12, 189, 186, 0.5), t('Way forward', 12, 192, 60, 13, { ...B, font: 'serif' }), ...writingLines(12, 206, 186, 2, 8.5, 0.35));
      els.push(hline(12, 221, 186, 1), t('Five quick headlines', 12, 224, 90, 13, { ...B, font: 'serif' }), t('Words and people', 118, 224, 80, 13, { ...B, font: 'serif' }), vline(113, 224, 40, 0.5));
      for (let i = 0; i < 5; i += 1) els.push(tc(`${i + 1}`, 12, 234.5 + i * 6.8, 6, 11, B), hline(19, 237 + i * 6.8, 90, 0.35), hline(118, 237 + i * 6.8, 80, 0.35));
      els.push(rbox(12, 269, 186, 17, 2, 1.1), t('Practice question', 16, 271, 60, 10.5, B), t('“Urban lakes are natural air conditioners.” Examine.  (10 marks, 150 words)', 16, 277, 178, 12.5, { font: 'serif', italic: true }));
      return make('a4', 'Current affairs notes', els);
    },
  },
  {
    id: 'pro-vocabulary-ladder',
    label: 'Word power sheet',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six new English words a day with Hindi meaning, synonym, antonym and your own sentence',
    tags: ['vocabulary', 'shabdkosh', 'english words', 'synonym', 'antonym', 'ssc english', 'spoken english'],
    build: () => {
      const w: [string, string, string, string, string, string][] = [
        ['Candid', 'adjective', 'स्पष्टवादी', 'frank', 'guarded', 'She gave a candid answer to the principal.'],
        ['Frugal', 'adjective', 'मितव्ययी', 'thrifty', 'wasteful', 'My grandfather lived a frugal life.'],
        ['Lucid', 'adjective', 'सुबोध', 'clear', 'confusing', 'His notes are so lucid that a child can follow.'],
        ['Hinder', 'verb', 'बाधा डालना', 'obstruct', 'assist', 'Fog can hinder the morning trains.'],
        ['Obsolete', 'adjective', 'अप्रचलित', 'outdated', 'modern', ''],
        ['Zeal', 'noun', 'उत्साह', 'passion', 'apathy', ''],
      ];
      const els: El[] = [t('Word Power', 12, 8, 100, 32, { ...B, font: 'serif' }), t('Six words a day = 2,190 words a year', 12, 22, 110, 12), rbox(140, 10, 58, 19, 3, 0.8), t('Day 19', 145, 12, 30, 15, B), t('19 January 2027', 145, 20, 50, 11.5)];
      w.forEach(([a, pos, hi, syn, ant, s], i) => {
        const y = 34 + i * 37.5;
        els.push(rbox(12, y, 186, 34, 3, 0.7), vline(70, y + 3, 28, 0.4), t(a, 17, y + 4, 52, 22, { ...B, font: 'serif' }), t(pos, 17, y + 15, 50, 11, { italic: true, font: 'serif' }), t(hi, 17, y + 21.5, 50, 15));
        els.push(t('Same', 75, y + 4, 16, 11, B), t(syn, 92, y + 3.8, 40, 13), t('Opposite', 133, y + 4, 22, 11, B), t(ant, 154, y + 3.8, 42, 13), hline(75, y + 12, 118, 0.35));
        els.push(t(s || 'My sentence', 75, y + 15, 118, 12.5, s ? { font: 'serif', italic: true } : { ...B, size: 11 }), hline(75, y + 21.5, 118, 0.35), hline(75, y + 29.5, 118, 0.35));
      });
      els.push(t('TEST YOURSELF TONIGHT', 12, 262, 90, 12, B), t('Cover the left side and say each word aloud.', 12, 268.5, 100, 11.5));
      w.forEach((_, i) => els.push(icon('ellipse', 118 + i * 13.6, 262, 11, 11, { fill: '', stroke: BLACK, strokeW: 0.6 }), tc(`${i + 1}`, 118 + i * 13.6, 267.6, 11, 12, C)));
      els.push(t('Old word to revise today:  ______________________      from Day ______', 12, 279, 186, 11.5));
      return make('a4', 'Word power sheet', els);
    },
  },
  {
    id: 'pro-exam-day-checklist',
    label: 'Exam day checklist',
    category: 'Study',
    audience: ['student', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Stick-on-the-door poster: night before, morning, at the gate and inside the hall',
    tags: ['exam checklist', 'pariksha', 'admit card', 'neet', 'board exam', 'exam tips', 'poster'],
    build: () => {
      const els: El[] = [
        box(8, 8, 194, 281, 1.8),
        t('EXAM DAY', 14, 11, 120, 50, { ...B, letterSpacing: -0.02 }),
        t('Calm mind. Packed bag. On time.', 16, 32, 120, 15),
        rbox(142, 15, 54, 26, 3, 1.1),
        t('REPORT BY', 142, 17, 54, 10.5, { ...BC, letterSpacing: 0.15 }),
        tc('9:15 am', 142, 29, 54, 24, BC),
        t('Exam starts 10:30', 142, 35, 54, 10.5, C),
        hline(8, 46, 194, 1.2),
      ];
      const q: [string, string, string[]][] = [
        ['moon', 'NIGHT BEFORE', ['Admit card printed, 2 copies', 'Photo ID, same name as form', '2 passport photos', 'Clear bottle and pens', 'Route and bus time checked', 'Asleep by 10 pm']],
        ['sun', 'MORNING', ['Up two hours early', 'Light breakfast, water', 'Read only the formula sheet', 'No new topic today', 'Plain clothes, no metal', 'Leave 45 minutes spare']],
        ['house', 'AT THE GATE', ['Find the right entry gate', 'Phone and watch left outside', 'Keep admit card in hand', 'Check room and seat number', 'Use the washroom', 'Three slow deep breaths']],
        ['pencil', 'IN THE HALL', ['Read instructions fully', 'Fill roll number, check twice', 'Easy questions first', 'Mark doubts, move on', 'Look at the clock hourly', 'Last 10 min: recheck sheet']],
      ];
      els.push(vline(105, 46, 196, 0.7), hline(8, 144, 194, 0.7));
      q.forEach(([p, h, list], i) => {
        const x = 14 + (i % 2) * 97;
        const y = 50 + Math.floor(i / 2) * 98;
        els.push(pic(p, x, y, 19, 0.7), t(h, x + 23, y + 5.5, 66, 17, B));
        list.forEach((s, k) => els.push(...tick(x, y + 24 + k * 11.2, 6), t(s, x + 9.5, y + 24.2 + k * 11.2, 79, 13)));
      });
      els.push(hline(8, 242, 194, 1.2), t('Centre', 16, 247, 30, 12, B), hline(33, 252, 100, 0.45), t('Roll no.', 138, 247, 24, 12, B), hline(155, 252, 41, 0.45), t('You have done the work.\nNow go and show it.', 14, 259, 182, 22, { ...BC, font: 'serif', lineHeight: 1.15 }));
      return make('a4', 'Exam day checklist', els);
    },
  },
  {
    id: 'pro-squares-cubes-chart',
    label: 'Squares, cubes and fractions chart',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Fast-maths wall chart: squares to 30, cubes to 20, roots, and fractions as per cent',
    tags: ['square cube', 'varg ghan', 'fraction to percentage', 'fast maths', 'ssc cgl', 'bank exam', 'tables'],
    build: () => {
      const els: El[] = [t('FAST MATHS CHART', 12, 9, 130, 27, B), t('Ten minutes a day. Say them aloud.', 12, 21.5, 120, 12.5), mm(160, 8, 38, 24, g(P('M2 20L14 4L26 20Z') + '<rect x="20" y="6" width="15" height="15" fill="#fff"/>' + P('M20 6L22.5 3H37.3V18L35 21M35 6L37.3 3'), 0.7)), hline(12, 30, 186, 1)];
      const grid = (title: string, x: number, y: number, n: number, per: number, cw: number[], rh: number, fn: (k: number) => [string, string]) => {
        els.push(t(title, x, y, 62, 13, B));
        const cols = Math.ceil(n / per);
        for (let c = 0; c < cols; c += 1) {
          const tx = x + c * (cw[0] + cw[1] + 3);
          els.push(box(tx, y + 7.5, cw[0] + cw[1], per * rh, 0.7), vline(tx + cw[0], y + 7.5, per * rh, 0.4));
          for (let r = 0; r < per; r += 1) {
            const k = c * per + r + 1;
            const [a, b] = fn(k);
            const cy = y + 7.5 + (r + 0.5) * rh;
            if (r) els.push(hline(tx, y + 7.5 + r * rh, cw[0] + cw[1], 0.35));
            els.push(tc(a, tx, cy, cw[0], 12, C), tc(b, tx + cw[0], cy, cw[1], 13, BC));
          }
        }
      };
      grid('Squares', 12, 34, 30, 10, [15, 17], 8.3, (k) => [`${k}²`, `${k * k}`]);
      grid('Cubes', 122, 34, 20, 10, [15, 21.5], 8.3, (k) => [`${k}³`, `${k ** 3}`]);
      const fr: [string, string][] = [['1/2', '50%'], ['1/3', '33.33%'], ['1/4', '25%'], ['1/5', '20%'], ['1/6', '16.67%'], ['1/7', '14.29%'], ['1/8', '12.5%'], ['1/9', '11.11%'], ['1/10', '10%'], ['1/11', '9.09%'], ['1/12', '8.33%'], ['1/15', '6.67%'], ['1/16', '6.25%'], ['1/20', '5%'], ['2/3', '66.67%'], ['3/4', '75%'], ['2/5', '40%'], ['3/5', '60%'], ['3/8', '37.5%'], ['5/8', '62.5%'], ['7/8', '87.5%'], ['5/6', '83.33%'], ['2/7', '28.57%'], ['4/9', '44.44%']];
      grid('Fractions as per cent', 12, 130, 24, 8, [15, 22.3], 8.3, (k) => fr[k - 1]);
      grid('Square roots', 136, 130, 8, 8, [26, 36], 8.3, (k) => [[2, 3, 5, 6, 7, 8, 10, 11].map((n) => `√${n}`)[k - 1], [2, 3, 5, 6, 7, 8, 10, 11].map((n) => Math.sqrt(n).toFixed(3))[k - 1]]);
      els.push(t('Shortcuts that save a minute', 12, 210, 120, 13, B));
      const tips: [string, string, string][] = [['Square a number ending in 5', '35²:  3 × 4 = 12, then write 25', '1225'], ['Multiply by 11', '43 × 11:  4, 4 + 3, 3', '473'], ['Multiply by 25', '48 × 25:  48 ÷ 4 = 12, then × 100', '1200'], ['Percentages swap', '16% of 50 = 50% of 16', '8'], ['Near 100', '97 × 96:  97 – 4 = 93, and 3 × 4 = 12', '9312'], ['Square by a² – b²', '52 × 48 = 50² – 2²', '2496']];
      tips.forEach(([a, b, c], i) => {
        const x = 12 + (i % 2) * 94;
        const y = 218 + Math.floor(i / 2) * 20;
        els.push(rbox(x, y, 92, 18, 2.5, 0.6), t(a, x + 3.5, y + 2, 66, 11.5, B), t(b, x + 3.5, y + 9, 68, 11), tc(c, x + 68, y + 9, 21, 16, { ...B, align: 'right' }));
      });
      els.push(t('Test day:  Mon ____   Tue ____   Wed ____   Thu ____   Fri ____   Sat ____      out of 20', 12, 281, 186, 10.5, C));
      return make('a4', 'Fast maths chart', els);
    },
  },
];
