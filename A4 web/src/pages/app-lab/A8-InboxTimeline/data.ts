import type { Badge, GlyphName, Tint } from './icons';
import type { PageKind } from './pages';

export type EvKind = 'inbox' | 'printed' | 'sync' | 'draft' | 'scheduled' | 'scan' | 'failed';
export type Source = 'Claude' | 'ChatGPT' | 'Gemini' | 'Cursor' | 'Website' | 'This phone';

export interface Ev {
  id: string;
  day: 'Today' | 'Yesterday';
  time: string;
  kind: EvKind;
  source?: Source;
  title: string;
  meta: string;
  thumb?: PageKind;
  pages?: number;
}

export const ARRIVING: Ev = {
  id: 'e0',
  day: 'Today',
  time: '10:45',
  kind: 'inbox',
  source: 'ChatGPT',
  title: 'Fractions worksheet, Class 7',
  meta: '2 pages · just arrived',
  thumb: 'worksheet',
  pages: 2,
};

export const EVENTS: Ev[] = [
  { id: 'e2', day: 'Today', time: '10:42', kind: 'printed', source: 'This phone', title: 'Address affidavit', meta: 'Printed on A4 HD at 10:42 · 1 page', thumb: 'affidavit', pages: 1 },
  { id: 'e1', day: 'Today', time: '10:38', kind: 'inbox', source: 'Claude', title: 'Rent agreement: Kamla Devi and Anil Mehta', meta: '3 pages · waiting to print', thumb: 'agreement', pages: 3 },
  { id: 'e3', day: 'Today', time: '10:30', kind: 'sync', title: '4 pages synced with seznik.in', meta: 'Affidavit, receipt and 2 more · 1.2 MB' },
  { id: 'e4', day: 'Today', time: '10:12', kind: 'draft', source: 'This phone', title: 'Police complaint to the SHO, Laxmi Nagar', meta: 'Draft · 2 of 5 parts filled', thumb: 'rti', pages: 1 },
  { id: 'e5', day: 'Today', time: '09:40', kind: 'scheduled', source: 'Website', title: 'Attendance register, Class 7-A', meta: 'Prints at 5:00 pm on A4 Lite', thumb: 'register', pages: 1 },
  { id: 'e6', day: 'Today', time: '09:15', kind: 'printed', source: 'Website', title: 'Salary slips, November', meta: 'Printed on A4 HD at 09:20 · 12 pages', thumb: 'salary', pages: 12 },
  { id: 'e7', day: 'Yesterday', time: '18:05', kind: 'printed', source: 'Gemini', title: 'Hindi tracing sheet, क to ज्ञ', meta: 'Printed on A4 Lite at 18:06 · 4 pages', thumb: 'tracing', pages: 4 },
  { id: 'e8', day: 'Yesterday', time: '16:30', kind: 'scan', source: 'This phone', title: 'Aadhaar card copy, both sides', meta: 'Scanned and signed · saved as PDF', thumb: 'certificate', pages: 1 },
  { id: 'e9', day: 'Yesterday', time: '14:10', kind: 'failed', source: 'Cursor', title: 'Invoice 0142, Sharma & Associates', meta: 'Not printed: the printer was off', thumb: 'receipt', pages: 1 },
  { id: 'e10', day: 'Yesterday', time: '11:00', kind: 'sync', title: 'Back online · 2 pages synced', meta: 'Was offline for 2 h 10 min' },
];

export const KIND_LOOK: Record<EvKind, { glyph: GlyphName; tint: Tint; badge: Badge; label: string }> = {
  inbox: { glyph: 'inbox', tint: 'green', badge: 'new', label: 'Inbox' },
  printed: { glyph: 'printer', tint: 'grey', badge: 'ok', label: 'Printed' },
  sync: { glyph: 'cloud', tint: 'sky', badge: 'ok', label: 'Sync' },
  draft: { glyph: 'draft', tint: 'sun', badge: null, label: 'Draft' },
  scheduled: { glyph: 'clock', tint: 'lilac', badge: 'wait', label: 'Scheduled' },
  scan: { glyph: 'scan', tint: 'peach', badge: 'ok', label: 'Scan' },
  failed: { glyph: 'printer', tint: 'red', badge: 'err', label: 'Failed' },
};

export interface LibItem {
  name: string;
  glyph: GlyphName;
  sub?: string;
  tag?: 'Plus' | 'New' | 'Hindi' | 'Thermal' | 'Popular';
}

export interface LibSection {
  id: string;
  name: string;
  glyph: GlyphName;
  tint: Tint;
  count: number;
  grid?: boolean;
  items: LibItem[];
}

export const LIBRARY: LibSection[] = [
  {
    id: 'legal',
    name: 'Legal & government',
    glyph: 'stamp',
    tint: 'peach',
    count: 22,
    items: [
      { name: 'Address affidavit', glyph: 'stamp', sub: 'Proof of address for bank, school, gas', tag: 'Popular' },
      { name: 'Name change affidavit', glyph: 'stamp', sub: 'After marriage or a spelling fix' },
      { name: 'Gap year affidavit', glyph: 'stamp', sub: 'For college admission' },
      { name: 'Lost document affidavit', glyph: 'stamp', sub: 'Marksheet, ID or certificate lost' },
      { name: 'Income affidavit', glyph: 'stamp', sub: 'Self-declared yearly income' },
      { name: 'Rent agreement', glyph: 'certificate', sub: '11 months, with witnesses' },
      { name: 'Undertaking', glyph: 'certificate' },
      { name: 'NOC', glyph: 'certificate', sub: 'No objection certificate' },
      { name: 'Special power of attorney', glyph: 'certificate' },
      { name: 'RTI application', glyph: 'worksheet', sub: 'Section 6(1), with fee details' },
      { name: 'Police complaint to the SHO', glyph: 'worksheet', sub: 'Theft, loss or nuisance' },
    ],
  },
  {
    id: 'pdf',
    name: 'PDF & convert',
    glyph: 'convert',
    tint: 'sky',
    count: 41,
    grid: true,
    items: [
      { name: 'Edit PDF', glyph: 'draft' },
      { name: 'Merge', glyph: 'merge' },
      { name: 'Split', glyph: 'split' },
      { name: 'Compress', glyph: 'compress' },
      { name: 'Word to PDF', glyph: 'convert' },
      { name: 'Excel to PDF', glyph: 'convert' },
      { name: 'PowerPoint to PDF', glyph: 'convert' },
      { name: 'Image to PDF', glyph: 'convert' },
      { name: 'PDF to Word', glyph: 'convert' },
      { name: 'OCR', glyph: 'ocr' },
      { name: 'Rotate', glyph: 'rotate' },
      { name: 'Resize to A4', glyph: 'compress' },
      { name: '2 or 4 per sheet', glyph: 'templates' },
      { name: 'Darken for thermal', glyph: 'printer', tag: 'Thermal' },
      { name: 'Protect', glyph: 'lock' },
      { name: 'Unlock', glyph: 'lock' },
    ],
  },
  {
    id: 'office',
    name: 'Office',
    glyph: 'office',
    tint: 'green',
    count: 12,
    items: [
      { name: 'Certificates', glyph: 'certificate', sub: 'Merit, experience, thanks' },
      { name: 'Rent receipts', glyph: 'page', sub: 'Monthly, with landlord PAN' },
      { name: 'Salary slips', glyph: 'page', sub: 'Basic, HRA, PF' },
      { name: 'Visiting cards', glyph: 'idphoto', sub: '10 on one A4' },
      { name: 'Letterheads', glyph: 'page' },
      { name: 'Attendance register', glyph: 'worksheet' },
      { name: 'Visitor register', glyph: 'worksheet' },
    ],
  },
  {
    id: 'photo',
    name: 'Scan & photo',
    glyph: 'scan',
    tint: 'lilac',
    count: 5,
    items: [
      { name: 'Scan & sign', glyph: 'scan', sub: 'Camera to clean PDF, add your signature' },
      { name: 'Text from photo', glyph: 'ocr', sub: 'English and Hindi, then edit', tag: 'Hindi' },
      { name: 'ID & passport photos', glyph: 'idphoto', sub: '8 passport photos on one sheet' },
    ],
  },
  {
    id: 'study',
    name: 'Study',
    glyph: 'study',
    tint: 'sun',
    count: 9,
    items: [
      { name: 'Worksheets', glyph: 'worksheet', sub: 'Maths, English, Hindi' },
      { name: 'Timetable', glyph: 'templates' },
      { name: 'Revision sheets', glyph: 'worksheet' },
      { name: 'Exam planner', glyph: 'clock' },
      { name: 'Lined, grid and Cornell pages', glyph: 'page' },
    ],
  },
  {
    id: 'kids',
    name: 'Kids',
    glyph: 'kids',
    tint: 'peach',
    count: 4,
    items: [
      { name: 'Tracing', glyph: 'kids', sub: 'A–Z, अ–ज्ञ, 1–100' },
      { name: 'Colouring', glyph: 'canvas' },
      { name: 'Charts', glyph: 'templates' },
      { name: 'Stickers', glyph: 'label' },
    ],
  },
  {
    id: 'design',
    name: 'Design',
    glyph: 'canvas',
    tint: 'sky',
    count: 110,
    items: [
      { name: 'Canvas designer', glyph: 'canvas', sub: 'Text, shapes, photos on A4' },
      { name: 'Templates', glyph: 'templates', sub: '108 with real previews · 50 Plus', tag: 'Plus' },
      { name: 'Tattoo stencils', glyph: 'kids', sub: '72 flash designs', tag: 'New' },
    ],
  },
  {
    id: 'labels',
    name: 'Labels',
    glyph: 'label',
    tint: 'sun',
    count: 4,
    items: [
      { name: 'Address labels', glyph: 'label' },
      { name: 'File labels', glyph: 'label' },
      { name: 'Book labels', glyph: 'label' },
      { name: 'Jar labels', glyph: 'label' },
    ],
  },
  {
    id: 'shop',
    name: 'Shop paper',
    glyph: 'shop',
    tint: 'green',
    count: 3,
    items: [
      { name: 'Long-life A4 paper', glyph: 'shop', sub: 'For documents that must last years' },
      { name: 'Regular thermal A4', glyph: 'shop', sub: 'Everyday prints' },
      { name: 'Label rolls', glyph: 'label' },
    ],
  },
];

export const TEMPLATES: { kind: PageKind; name: string; plus?: boolean; uses: string }[] = [
  { kind: 'certificate', name: 'Merit certificate', uses: '12k' },
  { kind: 'agreement', name: 'Rent agreement', plus: true, uses: '8.1k' },
  { kind: 'salary', name: 'Salary slip', plus: true, uses: '5.4k' },
  { kind: 'tracing', name: 'Hindi tracing', uses: '9.9k' },
  { kind: 'register', name: 'Attendance', uses: '3.2k' },
  { kind: 'cornell', name: 'Cornell notes', uses: '2.7k' },
];

export interface Job {
  id: string;
  title: string;
  source: Source;
  pages: number;
  kind: PageKind;
  note?: string;
}

export const QUEUE: Job[] = [
  { id: 'j1', title: 'Address affidavit', source: 'This phone', pages: 1, kind: 'affidavit' },
  { id: 'j2', title: 'Rent agreement', source: 'Claude', pages: 3, kind: 'agreement' },
  { id: 'j3', title: 'Fractions worksheet', source: 'ChatGPT', pages: 2, kind: 'worksheet' },
  { id: 'j4', title: 'Attendance register', source: 'Website', pages: 1, kind: 'register', note: 'Scheduled 5:00 pm' },
];

export const DONE: { title: string; source: Source; printer: string; time: string; pages: number; kind: PageKind }[] = [
  { title: 'Salary slips, November', source: 'Website', printer: 'A4 HD', time: '09:20', pages: 12, kind: 'salary' },
  { title: 'Rent receipt, December', source: 'This phone', printer: 'A4 HD', time: '08:51', pages: 1, kind: 'receipt' },
];
