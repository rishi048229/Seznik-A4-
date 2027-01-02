/** Templates for government offices, police stations, schools and offices: notices, orders, registers, letterheads. */
import { bellArt, phoneArt, shieldArt, stampArt, warningArt } from './ornaments';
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
  INK2,
  make,
  rbox,
  ruledHeading,
  signature,
  t,
  table,
  vline,
  WHITE,
  writingLines,
  rowLabels,
  type CanvasTemplate,
} from './template-kit';
import type { El } from './types';

const W = 210;

/** Government office header: emblem placeholder, three centred lines and a double rule. */
function govHeader(dept = 'Department of Revenue', office = 'Office of the Sub-Divisional Magistrate, District ________', top = 12): El[] {
  return [
    art(stampArt(), 16, top + 2, 24, 24, { name: 'Emblem placeholder' }),
    t('EMBLEM\n/ LOGO', 16, top + 9.5, 24, 6.5, { align: 'center', bold: true, color: INK2, lineHeight: 1.1 }),
    t('GOVERNMENT OF ____________', 44, top, 150, 10, { align: 'center', letterSpacing: 0.22, color: INK2 }),
    t(dept, 44, top + 6, 150, 18, { align: 'center', bold: true, font: 'serif' }),
    t(office, 44, top + 15.5, 150, 10.5, { align: 'center' }),
    t('Phone 0000-000000  ·  office@example.gov.in', 44, top + 21.5, 150, 9, { align: 'center', color: GREY }),
    hline(14, top + 31, W - 28, 1.4),
    hline(14, top + 33.2, W - 28, 0.4),
  ];
}

function refRow(y: number, ref = 'No. F.1/____/2025-Admn'): El[] {
  return [t(ref, 18, y, 100, 11, { bold: true }), t('Dated: ____ / ____ / 20____', 112, y, 80, 11, { align: 'right', bold: true })];
}

const BODY =
  'It is hereby notified for the information of all concerned that ____________________________________ ' +
  '__________________________________________________________________________.\n\n' +
  'All officers and staff are directed to ______________________________________ and ensure compliance with immediate effect.';

export const OFFICE_TEMPLATES: CanvasTemplate[] = [
  {
    id: 'gov-office-notice',
    label: 'Office notice',
    category: 'Notices & orders',
    audience: ['government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Formal government notice with emblem, ref no. and copy-to list',
    tags: ['sarkari', 'notification', 'department'],
    build: () =>
      make('a4', 'Office notice', [
        ...govHeader(),
        ...refRow(52),
        t('NOTICE', 18, 64, 174, 28, { bold: true, align: 'center', letterSpacing: 0.35, font: 'serif' }),
        divider(105, 77.5, 64),
        t(BODY, 22, 92, 166, 12, { lineHeight: 1.55 }),
        ...signature(124, 205, 64, '(Name of the Officer)', 'Designation\nOffice name, District'),
        t('Copy forwarded for information and necessary action to:', 18, 232, 174, 10.5, { bold: true }),
        t('1.  ______________________________________\n2.  ______________________________________\n3.  Notice board / Office file', 18, 239, 174, 10.5, { lineHeight: 1.5 }),
        hline(14, 283, W - 28, 0.4),
      ]),
  },
  {
    id: 'gov-circular',
    label: 'Circular',
    category: 'Notices & orders',
    audience: ['government', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Numbered circular with subject, reference and distribution',
    tags: ['school circular', 'department'],
    build: () =>
      make('a4', 'Circular', [
        ...govHeader('Directorate of Education', 'Office of the District Education Officer, ________'),
        ...refRow(52, 'Circular No. ____/20____'),
        fill(18, 63, 174, 12),
        t('CIRCULAR', 18, 64.4, 174, 20, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.4 }),
        t('Subject:', 18, 84, 22, 11.5, { bold: true }),
        t('_______________________________________________________________', 40, 84, 152, 11.5),
        t('Reference:', 18, 92, 24, 11.5, { bold: true }),
        t('This office letter No. ________ dated ________', 42, 92, 150, 11.5),
        t(BODY, 22, 106, 166, 12, { lineHeight: 1.55 }),
        ...signature(124, 208, 64, '(Name)', 'Designation'),
        t('Distribution:', 18, 230, 60, 10.5, { bold: true }),
        t('1.  All Heads of Offices / Schools\n2.  All Section Officers\n3.  Guard file', 18, 237, 174, 10.5, { lineHeight: 1.5 }),
      ]),
  },
  {
    id: 'gov-office-order',
    label: 'Office order',
    category: 'Notices & orders',
    audience: ['government', 'police'],
    premium: true,
    presetId: 'a4',
    blurb: 'Office order with order no., "by order" and endorsement',
    tags: ['transfer', 'posting', 'duty order'],
    build: () =>
      make('a4', 'Office order', [
        ...govHeader('Department of Home', 'Office of the Superintendent, District ________'),
        ...refRow(52, 'Order No. ________/20____'),
        ...ruledHeading('OFFICE ORDER', 50, 64, 110, 20, { font: 'serif' }),
        t('In exercise of the powers conferred under ____________________, the undersigned hereby orders that:', 22, 88, 166, 12, { lineHeight: 1.5 }),
        t('1.  ______________________________________________________________\n\n2.  ______________________________________________________________\n\n3.  This order shall come into force with immediate effect.', 22, 104, 166, 12, { lineHeight: 1.4 }),
        t('By order,', 124, 186, 64, 11.5, { align: 'center', italic: true }),
        ...signature(124, 204, 64, '(Name of the Officer)', 'Designation'),
        hline(18, 222, 174, 0.3),
        t('Endst. No. ________  Dated ________\nCopy to:  1. ____________  2. ____________  3. Office file', 18, 226, 174, 10, { lineHeight: 1.5 }),
      ]),
  },
  {
    id: 'police-public-notice',
    label: 'Police public notice',
    category: 'Notices & orders',
    audience: ['police', 'government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Bold public notice from a police station with helpline numbers',
    tags: ['thana', 'station', 'public'],
    build: () =>
      make('a4', 'Public notice', [
        ...doubleFrame(W, 297, 8),
        art(shieldArt(), 89, 17, 32, undefined, { name: 'Badge' }),
        t('POLICE STATION ____________', 16, 55, 178, 13, { bold: true, align: 'center', letterSpacing: 0.15 }),
        t('District ____________', 16, 62, 178, 11, { align: 'center', color: INK2 }),
        fill(16, 72, 178, 26),
        t('PUBLIC NOTICE', 16, 75, 178, 40, { bold: true, align: 'center', color: WHITE, letterSpacing: 0.12, font: 'condensed' }),
        t('Write the notice here. Say clearly what happened, what people must do and from which date.', 24, 108, 162, 14, { align: 'center', lineHeight: 1.45 }),
        t('•  Point one  ______________________________\n•  Point two  ______________________________\n•  Point three  ____________________________', 28, 138, 154, 13, { lineHeight: 1.7 }),
        hline(16, 200, 178, 0.6),
        art(phoneArt(), 26, 208, 16, 16, { name: 'Phone' }),
        t('In an emergency call', 46, 207, 80, 12, { color: INK2 }),
        t('112', 46, 213, 60, 30, { bold: true }),
        t('Station: 0000-000000\nWomen helpline: 1091\nCyber crime: 1930', 116, 208, 72, 12, { lineHeight: 1.45, bold: true }),
        ...signature(116, 262, 72, 'Station House Officer', 'Police Station ____________'),
        t('Dated: ____/____/20____', 22, 257, 80, 11),
      ]),
  },
  {
    id: 'notice',
    label: 'Notice board',
    category: 'Notices & orders',
    audience: ['everyday', 'teacher', 'government'],
    presetId: 'a4',
    blurb: 'Notice with heading and date',
    build: () =>
      make('a4', 'Notice', [
        fill(15, 15, 180, 30),
        t('NOTICE', 15, 19, 180, 40, { color: WHITE, bold: true, align: 'center', letterSpacing: 0.15 }),
        t('Date: ____ / ____ / ______', 15, 54, 180, 14),
        t('Subject: ______________________________', 15, 68, 180, 14, { bold: true }),
        t('Write the notice here…', 15, 90, 180, 16, { color: GREY, italic: true }),
        t('Signature\nAuthorised signatory', 120, 240, 75, 12, { align: 'center' }),
      ]),
  },
  {
    id: 'class-notice',
    label: 'Class notice',
    category: 'Notices & orders',
    audience: ['teacher', 'student'],
    presetId: 'a4',
    blurb: 'School notice with a bell, for the class board',
    tags: ['school', 'homework', 'exam'],
    build: () =>
      make('a4', 'Class notice', [
        rbox(12, 12, 186, 273, 8, 1.2),
        art(bellArt(), 22, 22, 24, 24, { name: 'Bell' }),
        t('SCHOOL NAME', 52, 22, 136, 20, { bold: true }),
        t('Class ____  ·  Section ____', 52, 32, 136, 12, { color: INK2 }),
        hline(22, 52, 166, 1),
        t('NOTICE', 22, 60, 166, 30, { bold: true, align: 'center', letterSpacing: 0.3 }),
        t('Dear students and parents,', 26, 82, 158, 13, { italic: true }),
        t('Write the notice here: exam dates, holidays, fee dates, homework or an event.', 26, 92, 158, 13, { lineHeight: 1.5 }),
        ...writingLines(26, 122, 158, 8, 10),
        t('Date: ____/____/20____', 26, 242, 80, 12),
        ...signature(120, 252, 64, 'Class Teacher'),
      ]),
  },
  {
    id: 'meeting-notice',
    label: 'Meeting notice',
    category: 'Notices & orders',
    audience: ['government', 'everyday', 'teacher'],
    presetId: 'a4',
    blurb: 'Notice of meeting with date, venue and agenda',
    tags: ['agenda', 'society', 'committee'],
    build: () =>
      make('a4', 'Meeting notice', [
        ...ruledHeading('NOTICE OF MEETING', 18, 20, 174, 20),
        t('A meeting of the ______________________ will be held as below. All members are requested to attend.', 18, 44, 174, 12, { lineHeight: 1.5 }),
        ...table(18, 64, [44, 130], 12, 4, { size: 11 }),
        ...rowLabels(['Date', 'Time', 'Venue', 'Chaired by'], 21, 64, 12, 40, 11),
        t('AGENDA', 18, 122, 174, 14, { bold: true, letterSpacing: 0.15 }),
        hline(18, 130, 174, 0.6),
        t('1.  Confirmation of the minutes of the last meeting\n2.  ________________________________________\n3.  ________________________________________\n4.  ________________________________________\n5.  Any other matter with the permission of the chair', 18, 135, 174, 12, { lineHeight: 1.8 }),
        ...signature(124, 240, 64, 'Secretary', 'Date: ____/____/20____'),
      ]),
  },
  {
    id: 'office-closed',
    label: 'Holiday / office closed',
    category: 'Notices & orders',
    audience: ['government', 'shop', 'everyday'],
    presetId: 'a4',
    blurb: 'Big closed-on notice for the door',
    tags: ['holiday', 'closed', 'band'],
    build: () =>
      make('a4', 'Office closed', [
        ...doubleFrame(W, 297, 10, 2.2, 0.6, 2.4),
        t('THE OFFICE WILL REMAIN', 20, 40, 170, 18, { align: 'center', letterSpacing: 0.2 }),
        t('CLOSED', 20, 54, 170, 88, { bold: true, align: 'center', font: 'condensed' }),
        divider(105, 98, 90),
        t('on', 20, 110, 170, 18, { align: 'center', italic: true, font: 'serif' }),
        t('Monday, 26 January', 20, 122, 170, 34, { bold: true, align: 'center', font: 'serif' }),
        t('on account of ____________________', 20, 142, 170, 16, { align: 'center' }),
        t('Work resumes on ______________.\nFor urgent matters call 98765 43210.', 20, 176, 170, 15, { align: 'center', lineHeight: 1.5, color: INK2 }),
        ...signature(68, 252, 74, 'By order', 'Office in-charge'),
      ]),
  },

  /* ---------------- forms & registers ---------------- */
  {
    id: 'attendance-sheet',
    label: 'Attendance sheet',
    category: 'Forms & registers',
    audience: ['teacher', 'government'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Monthly register: 25 names × 31 days with totals',
    tags: ['register', 'staff', 'students', 'hazri'],
    build: () => {
      const els: El[] = [
        t('ATTENDANCE REGISTER', 10, 8, 200, 18, { bold: true, letterSpacing: 0.15 }),
        t('Month ____________  Year ______', 160, 10, 127, 11, { align: 'right' }),
        t('Class / Section / Office: ________________________', 10, 17, 200, 10, { color: INK2 }),
      ];
      const day = 6.6;
      const cols = [8, 46, ...Array.from({ length: 31 }, () => day), 13];
      els.push(...table(8, 25, cols, 6.6, 25, { header: ['No.', 'Name', ...Array.from({ length: 31 }, (_, i) => `${i + 1}`), 'Total'], headerH: 8, size: 7.5, numbered: true, sw: 0.25 }));
      els.push(t('P = Present   A = Absent   L = Leave   H = Holiday', 8, 200, 180, 8.5, { color: INK2 }), t('Signature: ______________', 200, 200, 87, 9, { align: 'right' }));
      return make('a4-land', 'Attendance register', els);
    },
  },
  {
    id: 'visitor-log',
    label: 'Visitor register',
    category: 'Forms & registers',
    audience: ['police', 'government', 'everyday'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Visitor log: name, address, purpose, whom to meet, in/out, sign',
    tags: ['gate', 'reception', 'entry'],
    build: () =>
      make('a4-land', 'Visitor register', [
        art(shieldArt(), 10, 7, 12, undefined, { name: 'Badge' }),
        t('VISITOR REGISTER', 26, 7, 160, 18, { bold: true, letterSpacing: 0.15 }),
        t('Office / Police Station: ______________________   Date: ____/____/20____', 26, 15.5, 260, 10, { color: INK2 }),
        ...table(10, 24, [11, 44, 58, 44, 36, 20, 20, 34], 9.5, 18, {
          header: ['No.', 'Name of visitor', 'Address / Mobile', 'Purpose of visit', 'Whom to meet', 'Time in', 'Time out', 'Signature'],
          headerH: 10,
          size: 9,
          solid: true,
          numbered: true,
        }),
      ]),
  },
  {
    id: 'duty-roster',
    label: 'Duty roster',
    category: 'Forms & registers',
    audience: ['police', 'government'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Weekly duty chart: names × days with shift codes',
    tags: ['shift', 'beat', 'chart'],
    build: () => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return make('a4-land', 'Duty roster', [
        t('WEEKLY DUTY ROSTER', 10, 8, 200, 18, { bold: true, letterSpacing: 0.15 }),
        t('Unit / Station: ____________________     Week: ____/____ to ____/____/20____', 10, 17, 270, 10.5, { color: INK2 }),
        ...table(10, 26, [10, 50, 26, ...days.map(() => 23.2), 28.6], 9, 15, { header: ['No.', 'Name', 'Rank / ID', ...days, 'Remarks'], headerH: 10, size: 10, solid: true, numbered: true }),
        box(10, 174, 277, 20, 0.5),
        t('Shift codes:   M = Morning 6–14    E = Evening 14–22    N = Night 22–6    O = Off    L = Leave', 14, 177, 268, 10.5, { bold: true }),
        t('Prepared by: ________________          Approved by: ________________', 14, 185, 268, 10, { color: INK2 }),
      ]);
    },
  },
  {
    id: 'noting-sheet',
    label: 'Noting sheet',
    category: 'Forms & registers',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'File noting page with margin, para numbers and sign-off',
    tags: ['file', 'note sheet', 'green sheet'],
    build: () =>
      make('a4', 'Noting sheet', [
        t('NOTING', 18, 12, 174, 18, { bold: true, align: 'center', letterSpacing: 0.4, font: 'serif' }),
        t('File No. ________________', 18, 22, 90, 10.5, { bold: true }),
        t('Section: ____________', 112, 22, 80, 10.5, { bold: true, align: 'right' }),
        hline(14, 30, 182, 1.2),
        hline(14, 31.8, 182, 0.35),
        vline(40, 32, 250, 0.6),
        t('Para', 14, 34, 26, 9, { align: 'center', bold: true, color: INK2 }),
        ...Array.from({ length: 28 }, (_, i) => hline(40, 44 + i * 8.6, 156, 0.2, { stroke: '#555555' })),
        t('1.', 16, 37.5, 22, 11, { align: 'center', bold: true }),
        t('Subject: ________________________________', 44, 36.5, 150, 11, { bold: true }),
        hline(14, 284, 182, 0.35),
        t('Initials & date: ____________', 120, 286, 76, 9, { align: 'right', color: INK2 }),
      ]),
  },
  {
    id: 'police-daily-diary',
    label: 'Daily diary register',
    category: 'Forms & registers',
    audience: ['police'],
    presetId: 'a4',
    blurb: 'General diary page: entry no., time, details, officer',
    tags: ['GD', 'roznamcha', 'station diary'],
    build: () =>
      make('a4', 'Daily diary', [
        t('GENERAL DIARY', 14, 10, 182, 18, { bold: true, align: 'center', letterSpacing: 0.3 }),
        t('Police Station ____________   District ____________   Date ____/____/20____', 14, 19, 182, 10, { align: 'center', color: INK2 }),
        ...table(10, 27, [18, 20, 116, 36], 10.8, 23, { header: ['Entry No.', 'Time', 'Details of the report / occurrence', 'Name & sign of officer'], headerH: 11, size: 9.5, solid: true }),
      ]),
  },
  {
    id: 'mark-sheet',
    label: 'Mark sheet',
    category: 'Forms & registers',
    audience: ['teacher', 'student'],
    presetId: 'a4-land',
    blurb: 'Class result sheet: 20 students × 6 subjects with totals',
    tags: ['result', 'marks', 'exam'],
    build: () =>
      make('a4-land', 'Mark sheet', [
        t('MARK SHEET', 10, 8, 180, 18, { bold: true, letterSpacing: 0.2 }),
        t('Exam ____________  Class ____  Section ____  Session 20___–___', 10, 17, 277, 10.5, { color: INK2 }),
        ...table(10, 26, [11, 50, 22, 26, 26, 26, 26, 26, 26, 20, 18], 7.8, 20, {
          header: ['No.', 'Student name', 'Roll no.', 'Subject 1', 'Subject 2', 'Subject 3', 'Subject 4', 'Subject 5', 'Subject 6', 'Total', 'Grade'],
          headerH: 10,
          size: 9,
          numbered: true,
        }),
        t('Max marks per subject: ____     Pass marks: ____', 10, 195, 160, 10),
        t('Class teacher: ______________', 190, 195, 97, 10, { align: 'right' }),
      ]),
  },
  {
    id: 'stock-register',
    label: 'Stock register',
    category: 'Forms & registers',
    audience: ['shop', 'government'],
    presetId: 'a4',
    blurb: 'Item, opening, in, out and balance by date',
    tags: ['inventory', 'godown', 'store'],
    build: () =>
      make('a4', 'Stock register', [
        t('STOCK REGISTER', 12, 10, 186, 18, { bold: true, align: 'center', letterSpacing: 0.25 }),
        t('Item / store: ____________________   Unit: ______   Page ____', 12, 19, 186, 10, { align: 'center', color: INK2 }),
        ...table(10, 27, [22, 58, 24, 24, 24, 38], 10.6, 23, { header: ['Date', 'Particulars', 'Received', 'Issued', 'Balance', 'Signature'], headerH: 11, size: 10, solid: true }),
      ]),
  },
  {
    id: 'leave-application',
    label: 'Leave application',
    category: 'Forms & registers',
    audience: ['government', 'everyday', 'teacher', 'student'],
    presetId: 'a4',
    blurb: 'Fill-in leave form with dates, reason and approval',
    tags: ['chutti', 'casual leave', 'form'],
    build: () =>
      make('a4', 'Leave application', [
        ...ruledHeading('APPLICATION FOR LEAVE', 18, 18, 174, 18),
        ...field('Name', 18, 44, 174, 12),
        ...field('Designation / Class', 18, 56, 108, 12),
        ...field('Employee / Roll no.', 130, 56, 62, 12, { labelW: 32 }),
        ...field('Department / Section', 18, 68, 174, 12),
        ...field('Kind of leave', 18, 80, 174, 12),
        ...field('From', 18, 92, 84, 12),
        ...field('To', 108, 92, 84, 12),
        ...field('Number of days', 18, 104, 84, 12),
        t('Reason for leave', 18, 118, 174, 12, { bold: true }),
        ...writingLines(18, 132, 174, 4, 10),
        ...field('Address during leave & phone', 18, 172, 174, 12),
        ...signature(124, 200, 68, 'Signature of applicant', 'Date: ____/____/20____'),
        box(18, 220, 174, 56, 0.6),
        t('FOR OFFICE USE', 22, 223, 100, 10.5, { bold: true, letterSpacing: 0.12 }),
        t('Leave recommended / not recommended:  ______________\nLeave sanctioned for ______ days from __________ to __________', 22, 232, 166, 11, { lineHeight: 1.8 }),
        ...signature(130, 266, 56, 'Sanctioning authority'),
      ]),
  },

  /* ---------------- letterheads & office ---------------- */
  {
    id: 'gov-letterhead',
    label: 'Office letterhead',
    category: 'Letterheads & office',
    audience: ['government'],
    premium: true,
    presetId: 'a4',
    blurb: 'Government letter format: To, subject, sir/madam, yours faithfully',
    tags: ['letter', 'patra', 'official letter'],
    build: () =>
      make('a4', 'Official letter', [
        ...govHeader(),
        ...refRow(52),
        t('To,\n        ____________________\n        ____________________\n        ____________________', 18, 64, 120, 11.5, { lineHeight: 1.45 }),
        t('Subject:', 18, 94, 22, 11.5, { bold: true }),
        t('________________________________________________________', 40, 94, 152, 11.5, { bold: true }),
        t('Sir / Madam,', 18, 106, 80, 11.5),
        t('With reference to the subject cited above, ________________________________________________ ____________________________________________________________________.\n\nThis is for your kind information and necessary action.', 26, 115, 164, 11.5, { lineHeight: 1.6 }),
        t('Yours faithfully,', 124, 190, 64, 11.5, { align: 'center' }),
        ...signature(124, 214, 64, '(Name)', 'Designation'),
        hline(14, 276, W - 28, 0.4),
        t('Office address · PIN ______ · www.example.gov.in', 14, 279, W - 28, 8.5, { align: 'center', color: GREY }),
      ]),
  },
  {
    id: 'file-cover',
    label: 'File cover',
    category: 'Letterheads & office',
    audience: ['government', 'advocate'],
    premium: true,
    presetId: 'a4',
    blurb: 'Government file cover: file no., subject, section and movement',
    tags: ['file', 'folder', 'record'],
    build: () =>
      make('a4', 'File cover', [
        ...doubleFrame(W, 297, 9, 1.8, 0.5, 2.2),
        t('GOVERNMENT OF ____________', 20, 22, 170, 11, { align: 'center', letterSpacing: 0.25 }),
        t('Department / Office of ____________', 20, 30, 170, 15, { align: 'center', bold: true, font: 'serif' }),
        hline(40, 42, 130, 0.5),
        t('FILE', 20, 50, 170, 42, { align: 'center', bold: true, letterSpacing: 0.5, font: 'serif' }),
        ...table(24, 78, [44, 118], 13, 5, { size: 12 }),
        ...rowLabels(['File No.', 'Subject', 'Section', 'Opened on', 'Closed on'], 27, 78, 13, 40, 12),
        t('MOVEMENT OF FILE', 24, 152, 162, 11, { bold: true, letterSpacing: 0.15 }),
        ...table(24, 160, [36, 54, 36, 36], 9.5, 9, { header: ['Date', 'Sent to', 'Date back', 'Initials'], headerH: 9, size: 10 }),
        t('Record class:  A  /  B  /  C  /  D          Retention: ______ years', 24, 260, 162, 10.5, { align: 'center', color: INK2 }),
      ]),
  },
  {
    id: 'meeting-minutes',
    label: 'Minutes of meeting',
    category: 'Letterheads & office',
    audience: ['government', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Attendees, agenda points, decisions and action owners',
    tags: ['MoM', 'minutes', 'committee'],
    build: () =>
      make('a4', 'Minutes of meeting', [
        fill(0, 0, W, 34),
        t('MINUTES OF MEETING', 16, 10, 178, 22, { bold: true, color: WHITE, letterSpacing: 0.12 }),
        t('Committee / office: ____________________', 16, 21.5, 178, 10.5, { color: WHITE }),
        ...table(16, 42, [32, 57, 32, 57], 9, 2, { size: 10 }),
        t('Date', 18, 44.5, 28, 10, { bold: true }),
        t('Time', 107, 44.5, 28, 10, { bold: true }),
        t('Venue', 18, 53.5, 28, 10, { bold: true }),
        t('Chair', 107, 53.5, 28, 10, { bold: true }),
        t('PRESENT', 16, 68, 100, 11, { bold: true, letterSpacing: 0.15 }),
        t('1. ______________   2. ______________   3. ______________\n4. ______________   5. ______________   6. ______________', 16, 75, 178, 10.5, { lineHeight: 1.6 }),
        t('DISCUSSION AND DECISIONS', 16, 94, 178, 11, { bold: true, letterSpacing: 0.15 }),
        ...table(16, 101, [12, 96, 40, 30], 13, 10, { header: ['No.', 'Point discussed / decision', 'Action by', 'By date'], headerH: 9, size: 10, solid: true, numbered: true }),
        t('The meeting ended with a vote of thanks to the chair.', 16, 245, 178, 10.5, { italic: true, color: INK2 }),
        ...signature(16, 270, 60, 'Recorded by'),
        ...signature(134, 270, 60, 'Approved by (Chair)'),
      ]),
  },
  {
    id: 'lesson-plan',
    label: 'Lesson plan',
    category: 'Letterheads & office',
    audience: ['teacher'],
    presetId: 'a4',
    blurb: 'Daily lesson plan: objectives, method, activity, homework',
    tags: ['teacher diary', 'plan', 'B.Ed'],
    build: () => {
      const rows: [string, number][] = [
        ['Learning objectives', 26],
        ['Teaching aids', 16],
        ['Introduction (5 min)', 22],
        ['Presentation / method', 40],
        ['Activity', 28],
        ['Recap & assessment', 24],
        ['Homework', 18],
      ];
      const els: El[] = [
        t('LESSON PLAN', 14, 10, 182, 20, { bold: true, letterSpacing: 0.25 }),
        ...table(14, 22, [30, 61, 30, 61], 8, 3, { size: 10 }),
        ...rowLabels(['Teacher', 'Subject', 'Topic'], 16, 22, 8, 26, 10),
        ...rowLabels(['Class', 'Date', 'Period'], 107, 22, 8, 26, 10),
      ];
      let y = 52;
      for (const [label, h] of rows) {
        els.push(box(14, y, 182, h, 0.5), t(label, 16, y + 2, 36, 10, { bold: true }));
        els.push(vline(54, y, h, 0.4));
        y += h;
      }
      els.push(t('Remarks of the head: ____________________________', 14, y + 6, 182, 10, { color: INK2 }));
      return make('a4', 'Lesson plan', els);
    },
  },
  {
    id: 'personal-letterhead',
    label: 'Personal letterhead',
    category: 'Letterheads & office',
    audience: ['everyday', 'advocate', 'shop'],
    presetId: 'a4',
    blurb: 'Clean letterhead with name, contact line and footer',
    tags: ['letter pad', 'company'],
    build: () =>
      make('a4', 'Letterhead', [
        fill(0, 0, 8, 297),
        t('YOUR NAME', 20, 16, 120, 26, { bold: true, letterSpacing: 0.08 }),
        t('Profession · Company', 20, 27, 120, 11.5, { color: INK2, letterSpacing: 0.1 }),
        t('+91 98765 43210\nyou@email.com\nAddress line, City', 130, 16, 66, 9.5, { align: 'right', lineHeight: 1.45 }),
        hline(20, 38, 176, 0.8),
        t('Date: ____/____/20____', 20, 46, 176, 11, { align: 'right' }),
        t('Write your letter here…', 20, 60, 176, 12, { color: GREY, italic: true }),
        hline(20, 280, 176, 0.3),
        t('Registered office · GSTIN (optional) · www.yoursite.in', 20, 283, 176, 8.5, { align: 'center', color: GREY }),
      ]),
  },
  {
    id: 'daily-planner',
    label: 'Daily planner',
    category: 'Letterheads & office',
    audience: ['everyday', 'student', 'teacher'],
    presetId: 'a4',
    blurb: 'Hour-by-hour plan with priorities and to-dos',
    tags: ['to do', 'schedule', 'diary'],
    build: () => {
      const els: El[] = [
        t('Today', 14, 12, 100, 34, { bold: true, font: 'serif' }),
        t('Date ____/____/20____', 120, 20, 76, 11, { align: 'right' }),
        hline(14, 30, 182, 1),
        t('SCHEDULE', 14, 36, 100, 10, { bold: true, letterSpacing: 0.2 }),
        t('TOP 3', 122, 36, 74, 10, { bold: true, letterSpacing: 0.2 }),
      ];
      for (let i = 0; i < 14; i += 1) {
        const y = 44 + i * 16;
        els.push(t(`${((i + 6) % 12) + 1}:00`, 14, y + 2, 16, 10, { bold: true, color: INK2 }), hline(32, y + 12, 82, 0.25));
      }
      for (let i = 0; i < 3; i += 1) els.push(rbox(122, 44 + i * 14, 6, 6, 1, 0.5), hline(131, 50 + i * 14, 65, 0.25));
      els.push(t('TO DO', 122, 92, 74, 10, { bold: true, letterSpacing: 0.2 }));
      for (let i = 0; i < 10; i += 1) els.push(box(122, 100 + i * 12, 5, 5, 0.45), hline(130, 105 + i * 12, 66, 0.25));
      els.push(t('NOTES', 122, 226, 74, 10, { bold: true, letterSpacing: 0.2 }), box(122, 233, 74, 48, 0.4, { dash: true }));
      return make('a4', 'Daily planner', els);
    },
  },
];

void BLACK;
void warningArt;
