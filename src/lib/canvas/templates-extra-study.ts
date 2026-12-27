/**
 * More prefilled templates for students, children and labels: exam plan, syllabus tracker,
 * monthly planner, dotted alphabet and number tracing, a colouring page built from shapes, a file
 * label sheet, book labels and address labels. Tracing letters are drawn with a small stroke font
 * (below) so they print as real dotted lines, not pale grey text.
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
  t,
  table,
  vline,
  WHITE,
  writingLines,
  type CanvasTemplate,
} from './template-kit';
import { cells } from './templates-extra';
import type { El, ShapeEl } from './types';

const W = 210;

/* ---------------- stroke font for tracing ---------------- */

/** Single-stroke capitals and digits on a 100-unit cap height (y down); `w` is the advance. */
const GLYPHS: Record<string, { w: number; d: string }> = {
  A: { w: 64, d: 'M0 100 L32 0 L64 100 M13 62 H51' },
  B: { w: 58, d: 'M0 100 V0 H32 C46 0 54 10 54 24 C54 38 46 47 32 47 H0 M32 47 C48 47 58 58 58 73 C58 90 48 100 32 100 H0' },
  C: { w: 60, d: 'M60 20 C54 7 43 0 32 0 C13 0 0 22 0 50 C0 78 13 100 32 100 C43 100 54 93 60 80' },
  D: { w: 60, d: 'M0 0 V100 H24 C47 100 60 80 60 50 C60 20 47 0 24 0 Z' },
  E: { w: 52, d: 'M52 0 H0 V100 H52 M0 50 H42' },
  F: { w: 52, d: 'M52 0 H0 V100 M0 50 H42' },
  G: { w: 62, d: 'M60 20 C54 7 43 0 32 0 C13 0 0 22 0 50 C0 78 13 100 32 100 C50 100 62 86 62 62 V56 H36' },
  H: { w: 60, d: 'M0 0 V100 M60 0 V100 M0 50 H60' },
  I: { w: 36, d: 'M18 0 V100 M0 0 H36 M0 100 H36' },
  J: { w: 50, d: 'M14 0 H50 M38 0 V70 C38 90 30 100 18 100 C8 100 2 94 0 84' },
  K: { w: 56, d: 'M0 0 V100 M54 0 L0 62 M20 40 L56 100' },
  L: { w: 50, d: 'M0 0 V100 H50' },
  M: { w: 72, d: 'M0 100 V0 L36 64 L72 0 V100' },
  N: { w: 60, d: 'M0 100 V0 L60 100 V0' },
  O: { w: 64, d: 'M32 0 C50 0 64 22 64 50 C64 78 50 100 32 100 C14 100 0 78 0 50 C0 22 14 0 32 0 Z' },
  P: { w: 56, d: 'M0 100 V0 H32 C47 0 56 11 56 26 C56 41 47 52 32 52 H0' },
  Q: { w: 64, d: 'M32 0 C50 0 64 22 64 50 C64 78 50 100 32 100 C14 100 0 78 0 50 C0 22 14 0 32 0 Z M38 72 L64 104' },
  R: { w: 58, d: 'M0 100 V0 H32 C47 0 56 11 56 26 C56 41 47 52 32 52 H0 M28 52 L58 100' },
  S: { w: 56, d: 'M54 16 C48 5 39 0 28 0 C13 0 3 8 3 24 C3 40 17 44 28 47 C45 52 56 58 56 75 C56 92 44 100 28 100 C14 100 4 93 0 82' },
  T: { w: 60, d: 'M0 0 H60 M30 0 V100' },
  U: { w: 60, d: 'M0 0 V66 C0 88 12 100 30 100 C48 100 60 88 60 66 V0' },
  V: { w: 64, d: 'M0 0 L32 100 L64 0' },
  W: { w: 84, d: 'M0 0 L20 100 L42 28 L64 100 L84 0' },
  X: { w: 60, d: 'M0 0 L60 100 M60 0 L0 100' },
  Y: { w: 62, d: 'M0 0 L31 50 L62 0 M31 50 V100' },
  Z: { w: 58, d: 'M0 0 H58 L0 100 H58' },
  '0': { w: 52, d: 'M26 0 C41 0 52 22 52 50 C52 78 41 100 26 100 C11 100 0 78 0 50 C0 22 11 0 26 0 Z' },
  '1': { w: 30, d: 'M2 20 L26 0 V100' },
  '2': { w: 52, d: 'M2 22 C4 8 14 0 27 0 C41 0 51 10 51 24 C51 42 34 58 0 100 H52' },
  '3': { w: 50, d: 'M2 14 C8 4 16 0 25 0 C39 0 48 9 48 23 C48 37 38 46 22 46 C40 46 50 57 50 72 C50 89 39 100 25 100 C14 100 5 95 0 85' },
  '4': { w: 54, d: 'M40 100 V0 L0 68 H54' },
  '5': { w: 50, d: 'M46 0 H8 L4 44 C10 40 18 38 26 38 C40 38 50 50 50 68 C50 88 38 100 24 100 C13 100 5 95 0 86' },
  '6': { w: 52, d: 'M46 10 C41 3 34 0 27 0 C10 0 2 24 2 56 C2 84 12 100 27 100 C42 100 52 88 52 70 C52 52 41 42 27 42 C15 42 5 50 2 60' },
  '7': { w: 50, d: 'M0 0 H50 L18 100' },
  '8': { w: 50, d: 'M25 46 C12 46 4 37 4 23 C4 9 13 0 25 0 C37 0 46 9 46 23 C46 37 38 46 25 46 C10 46 0 56 0 73 C0 90 11 100 25 100 C39 100 50 90 50 73 C50 56 40 46 25 46 Z' },
  '9': { w: 52, d: 'M50 42 C47 52 37 58 25 58 C10 58 0 47 0 29 C0 12 11 0 25 0 C42 0 50 16 50 44 C50 76 40 100 22 100 C13 100 6 96 2 88' },
};

const LETTER_GAP = 14;

function wordWidth(word: string) {
  return [...word].reduce((sum, ch, i) => sum + (GLYPHS[ch]?.w ?? 40) + (i ? LETTER_GAP : 0), 0);
}

/**
 * `word` drawn `copies` times, `pitch` mm apart, with its cap height `capH` mm and the top of the
 * caps at `capTop`. Dotted for tracing, solid for the model letter.
 */
function strokeWord(word: string, x: number, capTop: number, capH: number, o: { dotted?: boolean; copies?: number; pitch?: number } = {}) {
  const s = capH / 100;
  const dotted = o.dotted ?? true;
  const sw = dotted ? 6.5 : 10;
  const pad = sw;
  const copies = o.copies ?? 1;
  const pitchU = (o.pitch ?? 0) / s;
  const ww = wordWidth(word);
  const groups: string[] = [];
  for (let c = 0; c < copies; c += 1) {
    let gx = c * pitchU;
    for (const ch of word) {
      const g = GLYPHS[ch];
      if (g) groups.push(`<path transform="translate(${Math.round(gx * 100) / 100} 0)" d="${g.d}"/>`);
      gx += (g?.w ?? 40) + LETTER_GAP;
    }
  }
  const totalU = (copies - 1) * pitchU + ww;
  const vbW = totalU + pad * 2;
  const vbH = 100 + pad * 2;
  const dash = dotted ? ' stroke-dasharray="0.1 11"' : '';
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${Math.round(vbW * 100) / 100} ${vbH}">` +
    `<g fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}>${groups.join('')}</g></svg>`;
  return art(markup, x - pad * s, capTop - pad * s, vbW * s, vbH * s, { name: dotted ? `Trace ${word}` : word });
}

/** Four-line style guide: top, dashed middle and a firm base line. */
function guides(x: number, top: number, base: number, w: number): El[] {
  return [hline(x, top, w, 0.3), hline(x, (top + base) / 2, w, 0.25, { dash: true }), hline(x, base, w, 0.6)];
}

const OUTLINE: Partial<ShapeEl> = { fill: '', stroke: BLACK, strokeW: 0.8 };

function alphabetPage(letters: string[], title: string): El[] {
  const els: El[] = [...field('Name', 14, 10, 116, 12), ...field('Date', 136, 10, 60, 12), t(title, 14, 19.5, 182, 20, { bold: true, font: 'casual', align: 'center' })];
  letters.forEach((l, i) => {
    const y = 35 + i * 19.3;
    els.push(rbox(14, y, 17, 17, 3, 0.8));
    const cap = 11;
    els.push(strokeWord(l, 22.5 - ((GLYPHS[l]?.w ?? 60) * cap) / 200, y + 3, cap, { dotted: false }));
    els.push(...guides(36, y + 1, y + 16, 160));
    els.push(strokeWord(l, 40, y + 1, 15, { copies: 7, pitch: 22 }));
  });
  return els;
}

export const EXTRA_STUDY_TEMPLATES: CanvasTemplate[] = [
  /* ---------------- study ---------------- */
  {
    id: 'exam-study-plan',
    label: 'Exam date sheet & study plan',
    category: 'Study',
    audience: ['student'],
    presetId: 'a4',
    blurb: 'Board exam dates with what to revise, a daily routine, weekly targets and a countdown',
    tags: ['date sheet', 'board exam', 'study timetable', 'routine', 'schedule', 'class 12', 'cbse'],
    build: () => {
      const dCols = [12, 28, 16, 44, 56, 26];
      const rCols = [36, 100, 46];
      const targets = ['Finish two Physics sample papers (timed, 3 hours)', 'Revise all named reactions in Chemistry', 'Integration: 40 questions from the NCERT exemplar', 'English: practise one letter and one article'];
      const els: El[] = [
        t('EXAM DATE SHEET & STUDY PLAN', 14, 11, 182, 17, { bold: true, letterSpacing: 0.08 }),
        t('Ananya Gupta  ·  Class XII (Science)  ·  Roll No. 24156  ·  CBSE Board Exams 2027', 14, 19.5, 182, 10.5, { color: INK2 }),
        hline(14, 27, 182, 1.2),
        t('DATE SHEET', 14, 31, 90, 10.5, { bold: true, letterSpacing: 0.2 }),
        ...table(14, 37, dCols, 9, 6, { header: ['No.', 'Date', 'Day', 'Subject', 'Revise on the last day', 'Gap (days)'], headerH: 9, size: 9.5, solid: true }),
        ...cells(14, 37, 9, dCols, 9, [
          ['1.', '17.02.2027', 'Wed', 'English Core', 'Writing formats, poetry', '—'],
          ['2.', '20.02.2027', 'Sat', 'Physics', 'Optics, modern physics', '2'],
          ['3.', '24.02.2027', 'Wed', 'Chemistry', 'Named organic reactions', '3'],
          ['4.', '27.02.2027', 'Sat', 'Physical Education', 'Units 6 to 10', '2'],
          ['5.', '03.03.2027', 'Wed', 'Mathematics', 'Integrals, probability', '3'],
          ['6.', '10.03.2027', 'Wed', 'Computer Science', 'SQL, Python file handling', '6'],
        ], 10, { color: BLACK }),
        t('DAILY STUDY ROUTINE', 14, 106, 90, 10.5, { bold: true, letterSpacing: 0.2 }),
        t('School days', 106, 106, 90, 10, { italic: true, color: INK2, align: 'right' }),
        ...table(14, 112, rCols, 8.2, 10, { header: ['Time', 'What I do', 'Notes'], headerH: 8.5, size: 9.5, solid: true }),
        ...cells(14, 112, 8.5, rCols, 8.2, [
          ['5:30 – 6:00 am', 'Wake up, water, a short walk', ''],
          ['6:00 – 8:00 am', 'Hardest subject first: new problems (Maths / Physics)', 'Phone off'],
          ['8:00 am – 2:00 pm', 'School', 'Note doubts'],
          ['2:00 – 3:00 pm', 'Lunch and rest', ''],
          ['3:00 – 5:00 pm', 'Chemistry: NCERT reading and reactions', ''],
          ['5:00 – 5:30 pm', 'Break, snacks, stretch', ''],
          ['5:30 – 7:30 pm', 'Practice questions and sample papers', 'Use a timer'],
          ['7:30 – 8:30 pm', 'Dinner and family time', ''],
          ['8:30 – 10:00 pm', 'Revise the day, formula sheet, English', ''],
          ['10:00 pm', 'Sleep (7 to 8 hours)', ''],
        ], 9.5, { color: BLACK }),
        t('TARGETS THIS WEEK', 14, 209, 110, 10.5, { bold: true, letterSpacing: 0.2 }),
        rbox(132, 209, 64, 38, 4, 1),
        t('DAYS TO THE FIRST EXAM', 132, 212, 64, 8.5, { bold: true, align: 'center', letterSpacing: 0.12 }),
        t('56', 132, 217, 64, 40, { bold: true, align: 'center' }),
        t('English Core  ·  17 Feb', 132, 239.5, 64, 9, { align: 'center', color: INK2 }),
        t('Tip: study in 50-minute blocks with 10-minute breaks, and sleep well before every exam.', 14, 258, 182, 9.5, { italic: true, color: GREY }),
        ...writingLines(14, 274, 182, 1, 8, 0.3),
        t('Parent’s signature', 14, 276, 60, 8.5, { color: GREY }),
      ];
      targets.forEach((text, i) => {
        const y = 216 + i * 8.5;
        els.push(box(14, y, 4.5, 4.5, 0.5), t(text, 21, y - 0.2, 106, 10));
        if (i < 2) els.push(icon('check', 14.4, y + 0.3, 3.8, 3.8));
      });
      return make('a4', 'Exam study plan', els);
    },
  },
  {
    id: 'syllabus-tracker',
    label: 'Syllabus tracker',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Chapter-by-chapter tracker: read, notes, questions, two revisions and a confidence rating',
    tags: ['chapter tracker', 'progress', 'revision', 'physics', 'board exam', 'checklist', 'ncert'],
    build: () => {
      const cols = [10, 68, 15, 15, 15, 15, 15, 33];
      const rowH = 12.6;
      const top = 43;
      const headerH = 10;
      const chapters = [
        'Electric Charges and Fields',
        'Electrostatic Potential and Capacitance',
        'Current Electricity',
        'Moving Charges and Magnetism',
        'Magnetism and Matter',
        'Electromagnetic Induction',
        'Alternating Current',
        'Electromagnetic Waves',
        'Ray Optics and Optical Instruments',
        'Wave Optics',
        'Dual Nature of Radiation and Matter',
        'Atoms',
        'Nuclei',
        'Semiconductor Electronics',
      ];
      const done = [5, 5, 5, 3, 2];
      const confidence = [5, 4, 4, 3, 2];
      const els: El[] = [
        fill(0, 0, W, 32),
        t('SYLLABUS TRACKER', 14, 8, 110, 22, { bold: true, color: WHITE, letterSpacing: 0.15 }),
        t('Physics  ·  Class XII  ·  Session 2026–27', 14, 19, 110, 11, { color: WHITE }),
        t('Ananya Gupta', 130, 8.5, 66, 12, { bold: true, color: WHITE, align: 'right' }),
        t('Board exam: 20.02.2027\nTarget: 90+ marks', 130, 15, 66, 9.5, { color: WHITE, align: 'right', lineHeight: 1.35 }),
        t('Tick each step when it is done, and rate how sure you feel from 1 to 5.', 12, 36, 186, 9.5, { italic: true, color: INK2 }),
        ...table(12, top, cols, rowH, chapters.length, { header: ['No.', 'Chapter', 'Read', 'Notes', 'Qs', 'Rev 1', 'Rev 2', 'Confidence'], headerH, size: 9.5, solid: true, numbered: true }),
        ...cells(12, top, headerH, cols, rowH, chapters.map((c) => ['', c]), 10, { color: BLACK }),
      ];
      chapters.forEach((_, r) => {
        const cy = top + headerH + r * rowH + rowH / 2;
        let cx = 12 + cols[0] + cols[1];
        for (let c = 0; c < 5; c += 1) {
          const bx = cx + (cols[2 + c] - 4.6) / 2;
          els.push(box(bx, cy - 2.3, 4.6, 4.6, 0.45));
          if (c < (done[r] ?? 0)) els.push(icon('check', bx + 0.4, cy - 1.9, 3.8, 3.8));
          cx += cols[2 + c];
        }
        const level = confidence[r] ?? 0;
        for (let k = 0; k < 5; k += 1) {
          els.push(icon('ellipse', cx + 2.2 + k * 6.2, cy - 1.9, 3.8, 3.8, { fill: k < level ? BLACK : '', stroke: BLACK, strokeW: 0.35 }));
        }
      });
      const segW = (186 - 13 * 1.2) / 14;
      els.push(t('PROGRESS', 12, 234, 80, 10, { bold: true, letterSpacing: 0.2 }), t('Chapters done:  3 of 14', 118, 234, 80, 10, { bold: true, align: 'right' }));
      for (let i = 0; i < 14; i += 1) els.push(i < 3 ? fill(12 + i * (segW + 1.2), 240, segW, 6) : box(12 + i * (segW + 1.2), 240, segW, 6, 0.4));
      els.push(
        t('WEAK TOPICS TO REVISIT', 12, 252, 120, 10, { bold: true, letterSpacing: 0.2 }),
        t('1.  Capacitors in series and parallel; energy stored in a capacitor\n2.  Kirchhoff’s loop rule with two batteries\n3.  ______________________________________________', 12, 258.5, 186, 10.5, { lineHeight: 1.55 })
      );
      return make('a4', 'Syllabus tracker', els);
    },
  },
  {
    id: 'monthly-study-planner',
    label: 'Monthly study planner',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Month calendar with tests and holidays filled in, goals, study hours and notes',
    tags: ['calendar', 'month', 'planner', 'january', 'tests', 'goals', 'study hours'],
    build: () => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const cw = 30;
      const top = 30;
      const headerH = 9;
      const rowH = 32;
      const first = 4; // 1 January 2027 is a Friday.
      const events: Record<number, string> = {
        1: 'New Year – rest day',
        9: 'Physics unit test',
        14: 'Makar Sankranti',
        16: 'Maths mock test 1',
        23: 'Chemistry practical file due',
        26: 'Republic Day',
        30: 'Pre-board exams begin',
      };
      const tests = new Set([9, 16, 30]);
      const els: El[] = [
        t('JANUARY 2027', 10, 7, 160, 26, { bold: true, font: 'serif', letterSpacing: 0.15 }),
        t('Monthly study planner  ·  Ananya Gupta, Class XII', 10, 19, 160, 10.5, { italic: true, color: INK2 }),
        icon('star', 196, 20.5, 4, 4),
        t('= test day', 201, 20, 19, 9, { color: INK2 }),
        ...table(10, top, days.map(() => cw), rowH, 5, { header: days, headerH, size: 10, solid: true }),
      ];
      for (let i = 0; i < 35; i += 1) {
        const day = i - first + 1;
        if (day < 1 || day > 31) continue;
        const cx = 10 + (i % 7) * cw;
        const cy = top + headerH + Math.floor(i / 7) * rowH;
        els.push(t(String(day), cx + 2, cy + 1.5, 12, 11, { bold: true }));
        if (tests.has(day)) els.push(icon('star', cx + cw - 7, cy + 2, 4.5, 4.5));
        if (events[day]) els.push(t(events[day], cx + 2, cy + 9, cw - 4, 8.5, { lineHeight: 1.1 }));
        else if (i % 7 === 6) els.push(t('Weekly revision', cx + 2, cy + 9, cw - 4, 8.5, { italic: true, color: INK2 }));
      }
      const px = 228;
      const pw = 59;
      els.push(t('MONTHLY GOALS', px, top, pw, 10, { bold: true, letterSpacing: 0.15 }), hline(px, top + 6, pw, 0.8));
      ['Finish the Physics syllabus', 'Two full mock tests a week', 'Revise organic reactions', 'Sleep by 10:30 pm'].forEach((g, i) => {
        const y = top + 9.5 + i * 8;
        els.push(box(px, y, 4.2, 4.2, 0.45), t(g, px + 6.5, y - 0.3, pw - 6.5, 9.5));
        if (i === 2) els.push(icon('check', px + 0.3, y + 0.2, 3.6, 3.6));
      });
      const hCols = [27, 16, 16];
      els.push(
        t('STUDY HOURS', px, 78, pw, 10, { bold: true, letterSpacing: 0.15 }),
        ...table(px, 84, hCols, 7, 5, { header: ['Subject', 'Goal', 'Done'], headerH: 7, size: 8.5, solid: true }),
        ...cells(px, 84, 7, hCols, 7, [
          ['Physics', '40 h', ''],
          ['Chemistry', '35 h', ''],
          ['Maths', '45 h', ''],
          ['English', '15 h', ''],
          ['Comp. Sci.', '20 h', ''],
        ], 9, { color: BLACK }),
        t('NOTES', px, 133, pw, 10, { bold: true, letterSpacing: 0.15 }),
        t('Ask about the viva date', px, 140, pw, 9.5, { italic: true, color: INK2 }),
        ...writingLines(px, 146, pw, 6, 8.6, 0.25)
      );
      return make('a4-land', 'Monthly study planner', els);
    },
  },

  /* ---------------- kids ---------------- */
  {
    id: 'alphabet-tracing',
    label: 'Dotted alphabet A–Z',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    presetId: 'a4',
    blurb: 'Two pages of dotted capital letters to trace on four-line guides, A to M and N to Z',
    tags: ['alphabet', 'abc', 'tracing', 'capital letters', 'nursery', 'lkg', 'ukg', 'dotted', 'handwriting'],
    build: () => {
      const all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      return makePages('a4', 'Alphabet tracing', [alphabetPage(all.slice(0, 13), 'Trace the letters  A to M'), alphabetPage(all.slice(13), 'Trace the letters  N to Z')]);
    },
  },
  {
    id: 'number-tracing',
    label: 'Count and trace 1–10',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Numbers 1 to 10 with things to count and colour, and dotted numbers to trace',
    tags: ['numbers', 'counting', '123', 'tracing', 'nursery', 'lkg', 'maths', 'dotted'],
    build: () => {
      const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
      const shapes = ['sun', 'heart', 'star', 'flower', 'leaf', 'moon', 'drop', 'cloud', 'paw', 'smile'];
      const els: El[] = [...field('Name', 14, 10, 116, 12), ...field('Date', 136, 10, 60, 12), t('Count, colour and trace  1 to 10', 14, 19.5, 182, 20, { bold: true, font: 'casual', align: 'center' })];
      for (let n = 1; n <= 10; n += 1) {
        const y = 34 + (n - 1) * 25.2;
        const word = String(n);
        els.push(rbox(14, y, 24, 23, 4, 1));
        els.push(strokeWord(word, 26 - (wordWidth(word) * 12) / 200, y + 2.5, 12, { dotted: false }));
        els.push(t(words[n - 1], 14, y + 16.2, 24, 9, { font: 'casual', align: 'center', bold: true }));
        const size = 8.5;
        const gap = 2.6;
        for (let k = 0; k < n; k += 1) {
          const row = n > 5 ? Math.floor(k / 5) : 0;
          const col = n > 5 ? k % 5 : k;
          const iy = n > 5 ? y + 2.5 + row * 10 : y + (23 - size) / 2;
          els.push(icon(shapes[n - 1], 42 + col * (size + gap), iy, size, size, { fill: '', stroke: BLACK, strokeW: 0.45 }));
        }
        els.push(vline(99, y + 1.5, 20, 0.3));
        els.push(...guides(104, y + 4.5, y + 18.5, 92));
        const two = n === 10;
        els.push(strokeWord(word, 107, y + 4.5, 14, { copies: two ? 4 : 6, pitch: two ? 23 : 15 }));
      }
      return make('a4', 'Number tracing', els);
    },
  },
  {
    id: 'colouring-train',
    label: 'Colouring page: train and garden',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    presetId: 'a4',
    blurb: 'A steam train, flowers, a butterfly, sun and clouds drawn as outlines to colour in',
    tags: ['colouring', 'coloring', 'drawing', 'train', 'flowers', 'art', 'shapes'],
    build: () => {
      const o = OUTLINE;
      const els: El[] = [
        rbox(8, 8, 194, 281, 10, 1.6),
        rbox(11.5, 11.5, 187, 274, 8, 0.35, { dash: true }),
        t('Colour the train and the garden', 20, 17, 170, 22, { bold: true, font: 'casual', align: 'center' }),
        icon('sun', 158, 34, 30, 30, o),
        icon('cloud', 22, 40, 38, 22, o),
        icon('cloud', 92, 48, 30, 18, o),
        // smoke
        icon('ellipse', 31, 97, 9, 7, o),
        icon('ellipse', 37, 85, 13, 10, o),
        icon('ellipse', 47, 71, 18, 12, o),
        // engine
        box(29, 108, 11, 4, 0.8),
        box(31, 112, 7, 14, 0.8),
        rbox(18, 126, 46, 30, 4, 0.8),
        icon('ellipse', 21, 130, 7, 7, o),
        icon('star', 37, 132, 13, 13, o),
        box(64, 110, 26, 46, 0.8),
        rbox(61, 104, 32, 6, 2, 0.8),
        box(68, 115, 18, 14, 0.8),
        icon('ellipse', 21, 150, 17, 17, o),
        icon('ellipse', 41, 150, 17, 17, o),
        icon('ellipse', 67, 150, 17, 17, o),
        // wagons and their loads
        hline(90, 146, 6, 1.2),
        rbox(96, 124, 44, 32, 2, 0.8),
        icon('ellipse', 99, 112, 12, 12, o),
        icon('ellipse', 112, 112, 12, 12, o),
        icon('ellipse', 125, 112, 12, 12, o),
        icon('ellipse', 99, 152, 15, 15, o),
        icon('ellipse', 122, 152, 15, 15, o),
        hline(140, 146, 8, 1.2),
        rbox(148, 124, 44, 32, 2, 0.8),
        box(152, 108, 16, 16, 0.8),
        icon('triangle', 171, 108, 17, 16, o),
        icon('ellipse', 151, 152, 15, 15, o),
        icon('ellipse', 174, 152, 15, 15, o),
        // track
        hline(14, 168, 182, 1),
      ];
      for (let x = 16; x < 190; x += 12) els.push(box(x, 169.5, 7, 3, 0.5));
      for (const k of [0, 1, 2]) els.push(icon('ellipse', [27.5, 47.5, 73.5][k], [156.5, 156.5, 156.5][k], 4, 4, o));
      // garden
      for (const cx of [38, 105, 172]) {
        els.push(
          vline(cx, 211, 41, 0.8),
          icon('flower', cx - 11, 190, 22, 22, o),
          icon('ellipse', cx - 3.5, 197.5, 7, 7, o),
          icon('leaf', cx - 14, 226, 13, 9, { ...o, rot: -20 }),
          icon('leaf', cx + 1, 234, 13, 9, { ...o, rot: 20 })
        );
      }
      els.push(
        icon('heart', 62, 198, 12, 11, { ...o, rot: -90 }),
        icon('heart', 77, 198, 12, 11, { ...o, rot: 90 }),
        icon('ellipse', 72.5, 196, 4, 14, o),
        icon('heart', 128, 214, 9, 8, { ...o, rot: -90 }),
        icon('heart', 139, 214, 9, 8, { ...o, rot: 90 }),
        icon('ellipse', 136, 212.5, 3, 11, o),
        hline(14, 252, 182, 1)
      );
      for (let x = 16; x < 192; x += 9) els.push(icon('triangle', x, 246, 6, 6, o));
      els.push(t('My name is ____________________', 20, 262, 170, 15, { font: 'casual', align: 'center' }));
      return make('a4', 'Colouring page', els);
    },
  },

  /* ---------------- cards & labels ---------------- */
  {
    id: 'file-label-sheet',
    label: 'File label sheet (14 up)',
    category: 'Cards & labels',
    audience: ['government', 'advocate', 'teacher', 'shop'],
    premium: true,
    presetId: 'a4',
    blurb: 'Fourteen 99×38 mm file and folder labels on A4: file no., subject, department and year',
    tags: ['file labels', 'folder labels', 'spine', 'office', 'record room', 'stickers', '99x38'],
    build: () => {
      const files: [string, string, string, string, string][] = [
        ['14', 'PWD/ESTT/2026/14', 'Annual maintenance of office vehicles', 'Establishment', '2026–27'],
        ['15', 'PWD/ACC/2026/15', 'Contractor bills – Road Division 2', 'Accounts', '2026–27'],
        ['16', 'PWD/ADM/2026/16', 'RTI applications and replies', 'Administration', '2026–27'],
        ['17', 'PWD/ESTT/2026/17', 'Service books – Group C staff', 'Establishment', '2026'],
        ['18', 'PWD/TECH/2026/18', 'Estimates – Faizabad Road repair', 'Technical', '2026–27'],
        ['19', 'PWD/LEG/2026/19', 'Court cases and legal notices', 'Legal cell', '2026–27'],
      ];
      const els: El[] = [];
      for (let i = 0; i < 14; i += 1) {
        const x = 4.5 + (i % 2) * 102;
        const y = 9.5 + Math.floor(i / 2) * 40;
        const f = files[i];
        els.push(box(x, y, 99, 38, 0.8), fill(x, y, 19, 38), box(x + 21, y + 2, 76, 34, 0.25));
        els.push(t('FILE', x, y + 5, 19, 8, { bold: true, color: WHITE, align: 'center', letterSpacing: 0.2 }));
        els.push(t(f ? f[0] : '__', x, y + 12, 19, 20, { bold: true, color: WHITE, align: 'center' }));
        els.push(t(f ? f[4] : '20__', x, y + 28, 19, 7.5, { color: WHITE, align: 'center' }));
        els.push(t('File No.', x + 24, y + 4, 14, 7.5, { color: INK2, letterSpacing: 0.05 }));
        els.push(t(f ? f[1] : '________________', x + 39, y + 3.3, 56, 10, { bold: true }));
        els.push(hline(x + 23, y + 10.5, 72, 0.25));
        els.push(t('Subject', x + 24, y + 12.5, 20, 7.5, { color: INK2 }));
        els.push(t(f ? f[2] : '______________________________\n______________________________', x + 24, y + 16.5, 71, 9.5, { bold: true, lineHeight: 1.1 }));
        els.push(hline(x + 23, y + 28.5, 72, 0.25));
        els.push(t(`Dept.  ${f ? f[3] : '____________'}`, x + 24, y + 30.3, 46, 8.5));
        els.push(t(`Year  ${f ? f[4] : '______'}`, x + 70, y + 30.3, 25, 8.5, { align: 'right' }));
      }
      return make('a4', 'File labels', els);
    },
  },
  {
    id: 'book-label',
    label: 'Book name label 70×25',
    category: 'Cards & labels',
    audience: ['kids', 'student', 'teacher'],
    presetId: 'label-70x25',
    blurb: 'Small notebook label: name, class, roll no., subject and school',
    tags: ['notebook label', 'name sticker', 'school', 'copy label', '70x25'],
    build: () =>
      make('label-70x25', 'Book label', [
        rbox(1, 1, 68, 23, 3, 0.6),
        icon('star', 4, 7.5, 9, 9),
        vline(16, 3.5, 18, 0.3),
        t('Ishaan Verma', 18.5, 2.8, 49, 11, { bold: true, font: 'casual' }),
        t('Class III-B  ·  Roll No. 14', 18.5, 8.8, 49, 7.5, { bold: true }),
        t('Subject:  English', 18.5, 12.8, 49, 7.5),
        t('Delhi Public School, Vasant Kunj', 18.5, 16.9, 49, 6.8, { color: INK2 }),
      ]),
  },
  {
    id: 'address-label',
    label: 'Address label 99×38',
    category: 'Cards & labels',
    audience: ['shop', 'everyday', 'government'],
    presetId: 'label-99x38',
    blurb: 'To address with PIN and phone, and a small From line, for parcels and envelopes',
    tags: ['address', 'courier', 'parcel', 'envelope', 'to from', 'shipping', '99x38'],
    build: () =>
      make('label-99x38', 'Address label', [
        rbox(1, 1, 97, 36, 2.5, 0.8),
        fill(4, 4, 10, 5.5),
        t('TO', 4, 4.6, 10, 8, { bold: true, color: WHITE, align: 'center' }),
        t('Smt. Lakshmi Narayanan', 17, 3.4, 78, 11, { bold: true }),
        t('14, 2nd Cross Street, Gandhi Nagar,\nAdyar, Chennai, Tamil Nadu', 17, 9.4, 78, 8.5, { lineHeight: 1.2 }),
        t('PIN 600 020', 17, 18.8, 40, 12, { bold: true, letterSpacing: 0.05 }),
        t('Ph 98400 12345', 60, 19.8, 35, 9, { align: 'right' }),
        hline(4, 28.3, 91, 0.3, { dash: true }),
        t('From: Ravi Kumar, 7 MG Road, Bengaluru – 560001  ·  98450 67890', 4, 30.2, 91, 6.8, { color: INK2 }),
      ]),
  },
];

