/** A1 sample content: the four desks, their tools, and the tools that sit across every desk. */
import type { ComponentType, ReactNode } from 'react';

import {
  IcCanvas, IcConvert, IcDoc, IcIdPhoto, IcKids, IcLabel, IcLegal, IcMerge, IcOcr, IcOffice, IcPdf, IcScan,
  IcStamp, IcStudy, IcTattoo, IcTemplates, type IconProps,
} from './icons';
import type { MiniKind } from './minidoc';

export type DeskId = 'office' | 'legal' | 'study' | 'kids';

export interface Tool {
  name: string;
  hint: string;
  icon: (p: IconProps) => ReactNode;
  plus?: boolean;
  /** opens the address-affidavit demo */
  demo?: boolean;
}

export interface Desk {
  id: DeskId;
  name: string;
  short: string;
  line: string;
  hindi: string;
  Icon: ComponentType<IconProps>;
  count: number;
  tools: Tool[];
}

const txt = (s: string, size = 10) => (
  <text x="23" y="31" textAnchor="middle" className="ic-tx ink" style={{ fontSize: size }}>
    {s}
  </text>
);
const lines = <path d="M15 21h16M15 27h16M15 33h10" className="ic-s thin" />;
const grid = <path d="M14 18h18v18H14zM14 24h18M14 30h18M20 18v18M26 18v18" className="ic-s thin" />;
const check = <path d="M16 27l5 5 9-10" className="ic-s" />;
const rupee = txt('₹', 15);

const doc = (glyph: ReactNode) => (p: IconProps) => <IcDoc glyph={glyph} {...p} />;

export const DESKS: Desk[] = [
  {
    id: 'office',
    name: 'Office desk',
    short: 'Office',
    line: 'Receipts, slips, certificates and registers',
    hindi: 'दफ़्तर',
    Icon: IcOffice,
    count: 9,
    tools: [
      { name: 'Rent receipt', hint: 'Monthly, with revenue stamp box', icon: doc(rupee) },
      { name: 'Salary slip', hint: 'Earnings, deductions, net pay', icon: doc(txt('₹', 12)) },
      { name: 'Certificate', hint: 'Experience, character, award', icon: doc(<path d="M23 16l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" className="ic-i" />) },
      { name: 'Visiting card', hint: '10 cards on one A4', icon: doc(<path d="M14 20h18v12H14zM17 25h7M17 28h5" className="ic-s thin" />) },
      { name: 'Letterhead', hint: 'Your logo, address, GSTIN', icon: doc(<path d="M14 18h18M14 22h10" className="ic-s" />) },
      { name: 'Attendance register', hint: '31 days × 30 names', icon: doc(grid) },
      { name: 'Visitor register', hint: 'Name, phone, purpose, time', icon: doc(lines) },
      { name: 'Bill / invoice', hint: 'GST bill with items', icon: doc(txt('GST', 8)) },
      { name: 'Notice', hint: 'Office notice or circular', icon: doc(txt('!', 15)) },
    ],
  },
  {
    id: 'legal',
    name: 'Legal desk',
    short: 'Legal',
    line: 'Affidavits, agreements, RTI and complaints',
    hindi: 'क़ानूनी',
    Icon: IcLegal,
    count: 22,
    tools: [
      { name: 'Address affidavit', hint: 'For bank, passport, school', icon: IcStamp, demo: true },
      { name: 'Rent agreement', hint: '11 months, both parties', icon: doc(txt('11m', 9)) },
      { name: 'Name change affidavit', hint: 'After marriage or by choice', icon: doc(txt('Aa', 10)) },
      { name: 'Police complaint (SHO)', hint: 'To the Station House Officer', icon: doc(txt('SHO', 8)) },
      { name: 'RTI application', hint: 'Under RTI Act, 2005', icon: doc(txt('RTI', 8)) },
      { name: 'NOC', hint: 'No objection certificate', icon: doc(check) },
      { name: 'Undertaking', hint: 'For college, office, society', icon: doc(lines) },
      { name: 'Special power of attorney', hint: 'One task, one person', icon: doc(txt('SPA', 8)) },
      { name: 'Gap year affidavit', hint: 'For admission', icon: doc(txt('gap', 8)) },
      { name: 'Lost document affidavit', hint: 'Marksheet, ID, RC', icon: doc(txt('?', 14)) },
      { name: 'Income affidavit', hint: 'Self-declared income', icon: doc(rupee) },
    ],
  },
  {
    id: 'study',
    name: 'Study desk',
    short: 'Study',
    line: 'Worksheets, timetables and note pages',
    hindi: 'पढ़ाई',
    Icon: IcStudy,
    count: 14,
    tools: [
      { name: 'Worksheet', hint: 'Maths, English, Hindi, EVS', icon: doc(txt('1+2', 8)) },
      { name: 'Timetable', hint: 'School week, 8 periods', icon: doc(grid) },
      { name: 'Revision sheet', hint: 'One chapter on one page', icon: doc(lines) },
      { name: 'Exam planner', hint: 'Countdown to board exams', icon: doc(txt('30d', 8)) },
      { name: 'Lined page', hint: 'Single, double, 4-line', icon: doc(lines) },
      { name: 'Grid page', hint: '5 mm and 1 cm squares', icon: doc(grid) },
      { name: 'Cornell notes', hint: 'Cue, notes, summary', icon: doc(<path d="M14 17h18v19H14zM20 17v14M14 31h18" className="ic-s thin" />) },
    ],
  },
  {
    id: 'kids',
    name: 'Kids desk',
    short: 'Kids',
    line: 'Tracing, colouring, charts and stickers',
    hindi: 'बच्चे',
    Icon: IcKids,
    count: 12,
    tools: [
      { name: 'Tracing A–Z', hint: 'Capital and small letters', icon: doc(txt('A', 13)) },
      { name: 'Tracing अ–ज्ञ', hint: 'Hindi varnamala', icon: doc(txt('अ', 13)) },
      { name: 'Colouring', hint: 'Animals, fruits, festivals', icon: doc(<circle cx="23" cy="27" r="6" className="ic-s thin" />) },
      { name: 'Charts', hint: 'Tables 1–20, shapes, months', icon: doc(txt('×', 15)) },
      { name: 'Stickers', hint: 'Name labels and star stickers', icon: doc(<path d="M23 19l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" className="ic-i" />) },
      { name: 'Number tracing', hint: '1 to 100', icon: doc(txt('123', 8)) },
    ],
  },
];

/** Tools that sit across every desk. */
export const EVERYWHERE: (Tool & { count?: string })[] = [
  { name: 'PDF & Convert', hint: 'Merge, split, compress, Word to PDF', icon: IcPdf, count: '41 tools' },
  { name: 'Canvas', hint: 'Design any page freely', icon: IcCanvas },
  { name: 'Templates', hint: '108 ready pages · 50 Plus', icon: IcTemplates, count: '108' },
  { name: 'Scan & sign', hint: 'Camera to clean A4', icon: IcScan },
  { name: 'Text from photo', hint: 'English and हिन्दी', icon: IcOcr },
  { name: 'ID & passport photo', hint: '35 × 45 mm sheets', icon: IcIdPhoto },
  { name: 'Labels', hint: 'Address, file, book, jar', icon: IcLabel },
  { name: 'Tattoo stencils', hint: '72 flash designs', icon: IcTattoo },
];

export const PDF_TOOLS: { name: string; icon: (p: IconProps) => ReactNode }[] = [
  { name: 'Edit PDF', icon: doc(<path d="M15 33h4l10-10-4-4-10 10z" className="ic-i" />) },
  { name: 'Merge', icon: IcMerge },
  { name: 'Word to PDF', icon: IcConvert },
  { name: 'OCR', icon: IcOcr },
  { name: 'Compress', icon: doc(<path d="M23 16v6m0 0l-3-3m3 3l3-3M23 38v-6m0 0l-3 3m3-3l3 3" className="ic-s" />) },
  { name: 'Split', icon: doc(<path d="M14 27h18" className="ic-s" strokeDasharray="3 3" />) },
  { name: 'Resize to A4', icon: doc(txt('A4', 10)) },
  { name: '2 per sheet', icon: doc(<path d="M15 18h16v8H15zM15 28h16v8H15z" className="ic-s thin" />) },
  { name: 'Darken for thermal', icon: doc(<circle cx="23" cy="27" r="6" className="ic-i" />) },
  { name: 'Protect', icon: doc(<path d="M18 26v-3a5 5 0 0 1 10 0v3M17 26h12v8H17z" className="ic-s thin" />) },
  { name: 'Rotate', icon: doc(<path d="M29 24a6 6 0 1 0-1.5 6M29 19v5h-5" className="ic-s thin" />) },
  { name: 'Excel to PDF', icon: doc(txt('XLS', 8)) },
];

export const RECENT: { title: string; who: string; when: string; kind: DeskId; mini: MiniKind }[] = [
  { title: 'Rent receipt · Dec', who: 'Office', when: 'Today, 10:12', kind: 'office', mini: 'receipt' },
  { title: 'Class 4 maths sheet', who: 'Study', when: 'Yesterday', kind: 'study', mini: 'sheet' },
  { title: 'Name change affidavit', who: 'Legal', when: 'Mon', kind: 'legal', mini: 'affidavit' },
  { title: 'Tracing अ आ इ', who: 'Kids', when: 'Sun', kind: 'kids', mini: 'trace' },
];

/** Remembers the desk across lab screens (each screen remounts). */
export const deskMemory = { desk: 'legal' as DeskId };
