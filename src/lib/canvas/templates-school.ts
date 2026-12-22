/** Templates for students, teachers and children: covers, notes, planners, worksheets and charts. */
import { atomArt, balloonArt, bookArt, confettiArt, crownArt, flaskArt, houseArt, rocketArt, scallopFrameArt, scissorsArt, stampArt, treeArt } from './ornaments';
import {
  art,
  BLACK,
  box,
  divider,
  doubleFrame,
  field,
  fill,
  GREY,
  hline,
  icon,
  INK2,
  make,
  makePages,
  rbox,
  ruledHeading,
  signature,
  t,
  table,
  vline,
  WHITE,
  writingLines,
  type CanvasTemplate,
} from './template-kit';
import type { El } from './types';

const W = 210;
const H = 297;

function nameRow(y = 12): El[] {
  return [...field('Name', 14, y, 110, 12), ...field('Date', 130, y, 66, 12), ...field('Class', 14, y + 11, 60, 12), ...field('Roll no.', 80, y + 11, 44, 12), ...field('Score', 130, y + 11, 66, 12)];
}

export const SCHOOL_TEMPLATES: CanvasTemplate[] = [
  /* ---------------- study ---------------- */
  {
    id: 'assignment-cover',
    label: 'Assignment cover',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4',
    blurb: 'Front page with subject, topic and submitted by / to',
    tags: ['front page', 'project file', 'college'],
    build: () =>
      make('a4', 'Assignment cover', [
        ...doubleFrame(W, H, 9, 1.6, 0.45, 2),
        art(stampArt(), 90, 20, 30, 30, { name: 'Logo placeholder' }),
        t('LOGO', 90, 32, 30, 9, { align: 'center', color: GREY, letterSpacing: 0.3 }),
        t('SCHOOL / COLLEGE NAME', 20, 56, 170, 17, { align: 'center', bold: true, letterSpacing: 0.12 }),
        t('City · Affiliation', 20, 64, 170, 10.5, { align: 'center', color: INK2 }),
        divider(105, 74, 70),
        t('ASSIGNMENT', 20, 88, 170, 40, { align: 'center', bold: true, font: 'serif', letterSpacing: 0.15 }),
        t('Subject', 20, 112, 170, 18, { align: 'center', italic: true, font: 'serif' }),
        t('Topic: ____________________________', 20, 126, 170, 14, { align: 'center' }),
        art(bookArt(), 80, 142, 50, undefined, { name: 'Book' }),
        box(22, 190, 80, 64, 0.6),
        box(108, 190, 80, 64, 0.6),
        fill(22, 190, 80, 10),
        fill(108, 190, 80, 10),
        t('SUBMITTED BY', 22, 192, 80, 11, { align: 'center', bold: true, color: WHITE, letterSpacing: 0.15 }),
        t('SUBMITTED TO', 108, 192, 80, 11, { align: 'center', bold: true, color: WHITE, letterSpacing: 0.15 }),
        t('Name: ______________\n\nClass: ______________\n\nRoll no.: ____________', 26, 206, 72, 11, { lineHeight: 1.3 }),
        t('Name: ______________\n\nDesignation: _________\n\nDepartment: _________', 112, 206, 72, 11, { lineHeight: 1.3 }),
        t('Session 20____ – 20____', 20, 266, 170, 12, { align: 'center', bold: true, letterSpacing: 0.12 }),
      ]),
  },
  {
    id: 'lab-record',
    label: 'Lab record (cover + index)',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Practical file cover with certificate, plus an index page',
    tags: ['practical file', 'physics', 'chemistry', 'biology'],
    build: () =>
      makePages('a4', 'Lab record', [
        [
          fill(0, 0, W, 60),
          art(atomArt(), 18, 12, 36, 36, { name: 'Atom', invert: true }),
          art(flaskArt(), 162, 12, 30, undefined, { name: 'Flask', invert: true }),
          t('PRACTICAL', 56, 16, 98, 30, { align: 'center', bold: true, color: WHITE, letterSpacing: 0.2 }),
          t('RECORD FILE', 56, 30, 98, 18, { align: 'center', color: WHITE, letterSpacing: 0.4 }),
          t('Subject', 20, 76, 170, 30, { align: 'center', bold: true, font: 'serif' }),
          divider(105, 92, 60),
          ...field('Name', 30, 108, 150, 13),
          ...field('Class & section', 30, 121, 150, 13),
          ...field('Roll no.', 30, 134, 150, 13),
          ...field('School', 30, 147, 150, 13),
          ...field('Session', 30, 160, 150, 13),
          rbox(24, 186, 162, 66, 3, 0.8),
          t('CERTIFICATE', 24, 191, 162, 14, { align: 'center', bold: true, letterSpacing: 0.3 }),
          t('Certified that this is the bonafide record of the practical work done by the above student in the laboratory during the session 20___–___.', 32, 201, 146, 11, { align: 'center', lineHeight: 1.5 }),
          ...signature(32, 240, 56, 'Teacher'),
          ...signature(122, 240, 56, 'External examiner'),
        ],
        [
          ...ruledHeading('INDEX', 70, 14, 70, 20, { letterSpacing: 0.5 }),
          ...table(12, 36, [12, 24, 98, 18, 34], 10.6, 23, { header: ['No.', 'Date', 'Name of the experiment', 'Page', "Teacher's sign"], headerH: 11, size: 10, solid: true, numbered: true }),
        ],
      ]),
  },
  {
    id: 'cornell-notes',
    label: 'Cornell notes',
    category: 'Study',
    audience: ['student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Cue column, note area and summary box',
    tags: ['notes', 'study method', 'revision'],
    build: () => {
      const els: El[] = [
        t('Topic', 14, 10, 60, 10, { bold: true, color: INK2, letterSpacing: 0.15 }),
        hline(14, 26, 130, 0.5),
        t('Subject ____________', 148, 10, 48, 10, { align: 'right' }),
        t('Date ____/____/____', 148, 18, 48, 10, { align: 'right' }),
        hline(14, 30, 182, 1.4),
        t('CUES · QUESTIONS', 14, 33, 56, 9.5, { bold: true, letterSpacing: 0.12 }),
        t('NOTES', 76, 33, 120, 9.5, { bold: true, letterSpacing: 0.12 }),
        vline(70, 30, 190, 0.8),
        ...writingLines(74, 48, 122, 21, 8.4, 0.2),
        hline(14, 220, 182, 1.4),
        t('SUMMARY', 14, 224, 100, 9.5, { bold: true, letterSpacing: 0.12 }),
        ...writingLines(14, 238, 182, 6, 8.4, 0.2),
      ];
      return make('a4', 'Cornell notes', els);
    },
  },
  {
    id: 'revision-planner',
    label: 'Exam revision planner',
    category: 'Study',
    audience: ['student'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Week grid by subject, exam countdown and goals',
    tags: ['exam', 'study plan', 'board exam', 'timetable'],
    build: () => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const els: El[] = [
        t('REVISION PLANNER', 10, 8, 160, 22, { bold: true, letterSpacing: 0.12 }),
        t('Week of ____/____/20____', 10, 18, 160, 11, { color: INK2 }),
        rbox(212, 8, 75, 20, 3, 0.8),
        t('DAYS TO EXAM', 214, 10, 46, 9, { bold: true, letterSpacing: 0.12 }),
        t('__', 260, 8.5, 25, 26, { bold: true, align: 'center' }),
        t('Exam: ______________', 214, 18, 46, 8.5, { color: INK2 }),
        ...table(10, 32, [34, ...days.map(() => 31)], 17, 7, { header: ['Subject', ...days], headerH: 9, size: 10.5, solid: true }),
      ];
      for (let r = 0; r < 7; r += 1) for (let d = 0; d < 7; d += 1) els.push(box(44 + d * 31 + 25, 41 + r * 17 + 2, 4, 4, 0.35));
      els.push(
        t('GOALS THIS WEEK', 10, 166, 120, 10, { bold: true, letterSpacing: 0.15 }),
        ...writingLines(10, 180, 130, 3, 8),
        t('TOPICS TO ASK THE TEACHER', 150, 166, 137, 10, { bold: true, letterSpacing: 0.15 }),
        ...writingLines(150, 180, 137, 3, 8),
        t('Tick the box when a session is done.  Short sessions, every day, beat one long night.', 10, 200, 277, 9, { italic: true, color: GREY })
      );
      return make('a4-land', 'Revision planner', els);
    },
  },
  {
    id: 'notes-page',
    label: 'Ruled notes page',
    category: 'Study',
    audience: ['student', 'teacher', 'everyday'],
    presetId: 'a4',
    blurb: 'Lined page with margin, subject and date',
    tags: ['ruled', 'lines', 'copy page'],
    build: () =>
      make('a4', 'Notes page', [
        t('Subject: ________________', 14, 10, 120, 11),
        t('Date: ____/____/____', 140, 10, 56, 11, { align: 'right' }),
        hline(10, 20, 190, 0.8),
        vline(30, 20, 270, 0.5),
        ...writingLines(10, 29, 190, 31, 8.6, 0.2),
      ]),
  },
  {
    id: 'admit-card-holder',
    label: 'Admit card holder',
    category: 'Study',
    audience: ['student'],
    presetId: 'a4',
    blurb: 'Fold-over holder with roll number and exam centre',
    tags: ['hall ticket', 'roll number', 'board exam'],
    build: () =>
      make('a4', 'Admit card holder', [
        art(scissorsArt(), 12, 9, 12, undefined, { name: 'Scissors' }),
        box(25, 12, 160, 120, 0.5, { dash: true }),
        rbox(31, 18, 148, 108, 4, 1.4),
        t('ADMIT CARD', 31, 24, 148, 22, { align: 'center', bold: true, letterSpacing: 0.3 }),
        t('Keep this with your hall ticket', 31, 33, 148, 10, { align: 'center', italic: true, color: INK2 }),
        t('ROLL NUMBER', 31, 46, 148, 10, { align: 'center', letterSpacing: 0.3 }),
        box(45, 52, 120, 22, 1),
        t('__________', 45, 55, 120, 30, { align: 'center', bold: true, font: 'mono' }),
        ...field('Name', 39, 82, 132, 11),
        ...field('Exam centre', 39, 93, 132, 11),
        ...field('Reporting time', 39, 104, 132, 11),
        t('Pen · Pencil · Water bottle · ID card', 31, 115, 148, 10, { align: 'center', bold: true }),
        t('- - - - - - - - - - - - - - - - - fold here - - - - - - - - - - - - - - - - -', 25, 138, 160, 9, { align: 'center', color: GREY }),
        box(25, 146, 160, 120, 0.5, { dash: true }),
        t('Slip your admit card in here', 25, 200, 160, 13, { align: 'center', color: GREY, italic: true }),
      ]),
  },
  {
    id: 'project-report',
    label: 'Project report cover',
    category: 'Study',
    audience: ['student', 'teacher'],
    presetId: 'a4',
    blurb: 'Modern cover: title, team, guide and institution',
    tags: ['project file', 'dissertation', 'report'],
    build: () =>
      make('a4', 'Project report', [
        fill(0, 0, 18, H),
        t('PROJECT REPORT', 30, 30, 166, 14, { bold: true, letterSpacing: 0.4, color: INK2 }),
        t('Title of the Project Goes Here', 30, 40, 166, 34, { bold: true, font: 'serif', lineHeight: 1.1 }),
        hline(30, 80, 40, 2.2),
        t('Submitted in partial fulfilment of the requirements for ____________________ (Class / Course), 20____–____', 30, 88, 160, 12, { lineHeight: 1.5, color: INK2 }),
        t('SUBMITTED BY', 30, 130, 80, 10, { bold: true, letterSpacing: 0.2 }),
        t('Name 1  ·  Roll no.\nName 2  ·  Roll no.\nName 3  ·  Roll no.', 30, 137, 90, 12, { lineHeight: 1.6 }),
        t('UNDER THE GUIDANCE OF', 120, 130, 76, 10, { bold: true, letterSpacing: 0.2 }),
        t('Guide name\nDesignation\nDepartment', 120, 137, 76, 12, { lineHeight: 1.6 }),
        art(stampArt(), 30, 222, 26, 26, { name: 'Logo placeholder' }),
        t('LOGO', 30, 232, 26, 8, { align: 'center', color: GREY }),
        t('INSTITUTION NAME\nDepartment of ____________\nCity · 20____', 62, 223, 134, 12, { bold: true, lineHeight: 1.45 }),
      ]),
  },

  /* ---------------- kids ---------------- */
  {
    id: 'maths-worksheet',
    label: 'Maths worksheet',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    presetId: 'a4',
    blurb: '20 addition sums with name, date and score',
    tags: ['addition', 'sums', 'practice', 'math'],
    build: () => {
      const els: El[] = [...nameRow(), t('Addition practice', 14, 38, 182, 24, { bold: true, align: 'center', font: 'casual' }), t('Add the numbers. Show your working in the box.', 14, 50, 182, 11, { align: 'center', color: INK2 })];
      const pairs = [[23, 45], [17, 32], [56, 21], [34, 48], [62, 19], [15, 77], [41, 36], [28, 54], [73, 18], [39, 26], [12, 85], [47, 33], [66, 27], [58, 14], [21, 69], [35, 35], [44, 29], [81, 16], [26, 57], [53, 38]];
      pairs.forEach(([a, b], i) => {
        const x = 18 + (i % 4) * 46;
        const y = 64 + Math.floor(i / 4) * 44;
        els.push(rbox(x, y, 40, 38, 3, 0.5), t(`${i + 1}.`, x + 2, y + 1.5, 10, 9, { color: GREY }), t(`  ${a}\n+ ${b}`, x + 8, y + 5, 28, 16, { font: 'mono', bold: true, align: 'right', lineHeight: 1.1 }), hline(x + 8, y + 23, 28, 0.6));
      });
      els.push(icon('star', 92, 280, 8, 8), t('Well done!', 102, 280.5, 40, 11, { font: 'casual' }));
      return make('a4', 'Maths worksheet', els);
    },
  },
  {
    id: 'handwriting',
    label: 'Handwriting practice',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    presetId: 'a4',
    blurb: 'Four-line ruling for neat letters',
    tags: ['cursive', 'four line', 'writing', 'english'],
    build: () => {
      const els: El[] = [...field('Name', 14, 10, 110, 12), ...field('Date', 130, 10, 66, 12), t('Handwriting practice', 14, 22, 182, 20, { bold: true, font: 'casual', align: 'center' })];
      for (let r = 0; r < 11; r += 1) {
        const y = 42 + r * 22.5;
        els.push(hline(14, y, 182, 0.25), hline(14, y + 5, 182, 0.25, { dash: true }), hline(14, y + 10, 182, 0.5), hline(14, y + 15, 182, 0.25));
      }
      els.push(t('Aa  Bb  Cc', 16, 42, 120, 27, { font: 'casual', color: '#9A9A9A', lineHeight: 1 }));
      return make('a4', 'Handwriting practice', els);
    },
  },
  {
    id: 'letter-tracing',
    label: 'Letter tracing',
    category: 'Kids',
    audience: ['kids'],
    presetId: 'a4',
    blurb: 'Trace the light letters, then write your own',
    tags: ['alphabet', 'abc', 'nursery', 'trace'],
    build: () => {
      const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
      const els: El[] = [...field('Name', 14, 10, 182, 12), t('Trace and write', 14, 21, 182, 22, { bold: true, font: 'casual', align: 'center' })];
      letters.forEach((l, i) => {
        const y = 40 + i * 31;
        els.push(rbox(14, y, 24, 24, 4, 1), t(l, 14, y + 1, 24, 50, { bold: true, align: 'center' }), t(`${l}  ${l}  ${l}  ${l}  ${l}`, 44, y - 1, 152, 50, { color: '#B5B5B5', letterSpacing: 0.12 }), hline(44, y + 24, 152, 0.4));
      });
      return make('a4', 'Letter tracing', els);
    },
  },
  {
    id: 'reward-chart',
    label: 'Reward chart',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Seven-day star chart with tasks and a prize goal',
    tags: ['star chart', 'habits', 'good behaviour', 'chores'],
    build: () => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const tasks = ['Brush my teeth', 'Make my bed', 'Homework done', 'Read a story', 'Help at home', 'Kind to others'];
      const els: El[] = [
        rbox(8, 8, 281, 194, 12, 2),
        art(crownArt(), 18, 14, 30, undefined, { name: 'Crown' }),
        t('My Reward Chart', 52, 13, 180, 40, { bold: true, font: 'casual' }),
        t('Name: ______________', 52, 30, 120, 13, { font: 'casual' }),
        icon('star', 250, 14, 28, 28),
        ...table(18, 46, [64, ...days.map(() => 28)], 17, 6, { header: ['', ...days], headerH: 12, size: 13, solid: true }),
      ];
      tasks.forEach((task, i) => {
        els.push(t(task, 21, 58 + i * 17 + 4, 60, 13, { font: 'casual', bold: true }));
        for (let d = 0; d < 7; d += 1) els.push(icon('star', 82 + d * 28 + 9, 58 + i * 17 + 4, 10, 10, { fill: '', stroke: '#9A9A9A', strokeW: 0.4 }));
      });
      els.push(rbox(18, 172, 261, 22, 8, 1), t('When I get ____ stars, I get: ________________________!', 24, 177.5, 249, 15, { font: 'casual', bold: true, align: 'center' }));
      return make('a4-land', 'Reward chart', els);
    },
  },
  {
    id: 'name-labels',
    label: 'Book name labels',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: '12 notebook labels on one sheet: name, class, subject',
    tags: ['notebook labels', 'stickers', 'school labels'],
    build: () => {
      const els: El[] = [];
      const icons = ['star', 'heart', 'sun', 'moon', 'bolt', 'cloud'];
      for (let i = 0; i < 12; i += 1) {
        const x = 12 + (i % 2) * 96;
        const y = 10 + Math.floor(i / 2) * 47;
        els.push(rbox(x, y, 90, 42, 7, 1.2), rbox(x + 2.5, y + 2.5, 85, 37, 5, 0.3, { dash: true }));
        els.push(icon(icons[i % icons.length], x + 6, y + 6, 11, 11));
        els.push(t('Name  ________________\nClass  ______  Sec  ____\nSubject  ______________\nSchool  _______________', x + 20, y + 6, 66, 10, { lineHeight: 1.55, bold: true }));
      }
      return make('a4', 'Name labels', els);
    },
  },
  {
    id: 'colouring-frame',
    label: 'Colouring page',
    category: 'Kids',
    audience: ['kids'],
    presetId: 'a4',
    blurb: 'House, tree and sun to colour inside a bumpy frame',
    tags: ['colouring', 'drawing', 'art'],
    build: () =>
      make('a4', 'Colouring page', [
        art(scallopFrameArt(W, H), 0, 0, W, H, { name: 'Frame', locked: true }),
        t('Colour me!', 20, 20, 170, 34, { bold: true, align: 'center', font: 'casual' }),
        icon('sun', 150, 44, 34, 34, { fill: '', stroke: BLACK, strokeW: 0.8 }),
        icon('cloud', 26, 50, 40, 26, { fill: '', stroke: BLACK, strokeW: 0.8 }),
        art(houseArt(), 40, 100, 90, 90, { name: 'House' }),
        art(treeArt(), 132, 118, 54, undefined, { name: 'Tree' }),
        hline(22, 196, 166, 1),
        ...[30, 60, 90, 120, 150].map((x) => icon('heart', x, 205, 14, 12, { fill: '', stroke: BLACK, strokeW: 0.6 })),
        t('My name is ________________', 24, 262, 162, 14, { font: 'casual', align: 'center' }),
      ]),
  },
  {
    id: 'birthday-invite',
    label: 'Birthday invitation',
    category: 'Kids',
    audience: ['kids', 'everyday'],
    premium: true,
    presetId: 'a5',
    blurb: 'Balloons, confetti and party details on A5',
    tags: ['party', 'invite', 'birthday'],
    build: () =>
      make('a5', 'Birthday invitation', [
        art(confettiArt(), 4, 4, 140, undefined, { name: 'Confetti' }),
        art(balloonArt(), 12, 30, 22, undefined, { name: 'Balloon' }),
        art(balloonArt(), 114, 26, 24, undefined, { name: 'Balloon' }),
        t('You’re invited to', 20, 50, 108, 16, { align: 'center', italic: true, font: 'serif' }),
        t('AARAV’S', 20, 60, 108, 30, { align: 'center', bold: true, letterSpacing: 0.15 }),
        t('7th', 20, 72, 108, 60, { align: 'center', bold: true, font: 'casual' }),
        t('BIRTHDAY PARTY', 20, 100, 108, 16, { align: 'center', bold: true, letterSpacing: 0.25 }),
        divider(74, 110, 60),
        t('SUNDAY\n21 DECEMBER', 14, 120, 56, 13, { align: 'center', bold: true, lineHeight: 1.25 }),
        vline(74, 120, 16, 0.5),
        t('4:00 PM\nONWARDS', 78, 120, 56, 13, { align: 'center', bold: true, lineHeight: 1.25 }),
        t('12, Green Park, New Delhi', 14, 145, 120, 12, { align: 'center' }),
        rbox(34, 162, 80, 18, 9, 1),
        t('RSVP  98765 43210', 34, 166.5, 80, 12, { align: 'center', bold: true }),
        t('Cake · games · return gifts', 14, 190, 120, 11, { align: 'center', italic: true, color: INK2 }),
      ]),
  },
  {
    id: 'all-about-me',
    label: 'All about me',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'First-week-of-school poster: photo, favourites and dreams',
    tags: ['about me', 'poster', 'introduction'],
    build: () =>
      make('a4', 'All about me', [
        art(scallopFrameArt(W, H, 6, 8), 0, 0, W, H, { name: 'Frame', locked: true }),
        t('ALL ABOUT ME', 20, 20, 170, 36, { bold: true, align: 'center', font: 'casual', letterSpacing: 0.06 }),
        icon('star', 22, 22, 14, 14),
        icon('star', 174, 22, 14, 14),
        rbox(24, 46, 70, 80, 6, 1),
        t('My photo or drawing', 24, 82, 70, 10, { align: 'center', color: GREY, font: 'casual' }),
        t('My name is\n________________\n\nI am ____ years old\n\nMy birthday is\n____/____', 102, 50, 86, 14, { font: 'casual', lineHeight: 1.25 }),
        ...[
          ['My favourite colour', 136],
          ['My favourite food', 154],
          ['My best friend', 172],
          ['I love to', 190],
        ].flatMap(([label, y]) => [t(`${label}:`, 26, Number(y), 70, 14, { font: 'casual', bold: true }), hline(98, Number(y) + 6.5, 88, 0.5)]),
        art(rocketArt(), 26, 210, 22, undefined, { name: 'Rocket' }),
        t('When I grow up I want to be', 52, 214, 136, 15, { font: 'casual', bold: true }),
        hline(52, 236, 134, 0.5),
        hline(52, 250, 134, 0.5),
      ]),
  },
];

void stampArt;
