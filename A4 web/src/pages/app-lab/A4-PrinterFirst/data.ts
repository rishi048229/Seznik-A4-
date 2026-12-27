import type { GlyphName } from './icons';
import type { OrbitItem } from './printer';

export const ORBIT: OrbitItem[] = [
  { id: 'aff', name: 'Address affidavit', hint: 'Legal · fill in 2 min', glyph: 'aff', tone: '#3ee08a' },
  { id: 'receipt', name: 'Rent receipt', hint: 'Office · 2 per page', glyph: 'receipt', tone: '#ffb7a4' },
  { id: 'ws', name: 'Maths worksheet', hint: 'Study · Class 1 to 8', glyph: 'worksheet', tone: '#9cc8f2' },
  { id: 'trace', name: 'Letter tracing', hint: 'Kids · A B C and क ख ग', glyph: 'trace', tone: '#f4cd6a' },
  { id: 'pdf', name: 'Print a PDF', hint: 'PDF · darkened for thermal', glyph: 'pdf', tone: '#c2b2ff' },
  { id: 'id', name: 'Passport photos', hint: 'Photo · 8 on one page', glyph: 'idphoto', tone: '#ffb7a4' },
  { id: 'label', name: 'File labels', hint: 'Labels · 12 per sheet', glyph: 'label', tone: '#3ee08a' },
  { id: 'cert', name: 'Certificate', hint: 'Office · Plus designs', glyph: 'cert', tone: '#f4cd6a' },
];

export type Paper = 'a4' | 'label' | 'photo';
export interface Tool {
  name: string;
  glyph: GlyphName;
  paper: Paper;
  plus?: boolean;
  isNew?: boolean;
}
export interface Drawer {
  id: string;
  name: string;
  blurb: string;
  glyph: GlyphName;
  tone: string;
  count: number;
  tools: Tool[];
}

export const DRAWERS: Drawer[] = [
  {
    id: 'legal',
    name: 'Legal & government',
    blurb: 'Affidavits, agreements, RTI, police complaint',
    glyph: 'legal',
    tone: '#3ee08a',
    count: 22,
    tools: [
      { name: 'Address affidavit', glyph: 'aff', paper: 'a4' },
      { name: 'Name change affidavit', glyph: 'aff', paper: 'a4' },
      { name: 'Gap year affidavit', glyph: 'aff', paper: 'a4' },
      { name: 'Lost document affidavit', glyph: 'aff', paper: 'a4' },
      { name: 'Income affidavit', glyph: 'aff', paper: 'a4' },
      { name: 'Rent agreement', glyph: 'agreement', paper: 'a4' },
      { name: 'Undertaking', glyph: 'agreement', paper: 'a4' },
      { name: 'NOC', glyph: 'noc', paper: 'a4' },
      { name: 'Special power of attorney', glyph: 'poa', paper: 'a4', plus: true },
      { name: 'RTI application', glyph: 'rti', paper: 'a4' },
      { name: 'Police complaint to SHO', glyph: 'police', paper: 'a4', isNew: true },
    ],
  },
  {
    id: 'office',
    name: 'Office forms',
    blurb: 'Receipts, slips, cards, registers',
    glyph: 'office',
    tone: '#ffb7a4',
    count: 14,
    tools: [
      { name: 'Rent receipt', glyph: 'receipt', paper: 'a4' },
      { name: 'Salary slip', glyph: 'receipt', paper: 'a4' },
      { name: 'Certificate', glyph: 'cert', paper: 'a4', plus: true },
      { name: 'Visiting cards', glyph: 'card', paper: 'a4' },
      { name: 'Letterhead', glyph: 'agreement', paper: 'a4' },
      { name: 'Attendance register', glyph: 'register', paper: 'a4' },
      { name: 'Visitor register', glyph: 'register', paper: 'a4' },
    ],
  },
  {
    id: 'study',
    name: 'Study',
    blurb: 'Worksheets, planners, ruled pages',
    glyph: 'study',
    tone: '#9cc8f2',
    count: 16,
    tools: [
      { name: 'Worksheet', glyph: 'worksheet', paper: 'a4' },
      { name: 'Timetable', glyph: 'timetable', paper: 'a4' },
      { name: 'Revision sheet', glyph: 'lined', paper: 'a4' },
      { name: 'Exam planner', glyph: 'timetable', paper: 'a4', plus: true },
      { name: 'Lined page', glyph: 'lined', paper: 'a4' },
      { name: 'Grid page', glyph: 'grid', paper: 'a4' },
      { name: 'Cornell notes', glyph: 'lined', paper: 'a4' },
    ],
  },
  {
    id: 'kids',
    name: 'Kids',
    blurb: 'Tracing, colouring, charts, stickers',
    glyph: 'kids',
    tone: '#f4cd6a',
    count: 12,
    tools: [
      { name: 'Letter tracing', glyph: 'trace', paper: 'a4' },
      { name: 'Colouring pages', glyph: 'colour', paper: 'a4' },
      { name: 'Charts', glyph: 'chart', paper: 'a4' },
      { name: 'Stickers', glyph: 'sticker', paper: 'label', plus: true },
    ],
  },
  {
    id: 'pdf',
    name: 'PDF & convert',
    blurb: '41 tools: edit, merge, compress, convert',
    glyph: 'pdf',
    tone: '#c2b2ff',
    count: 41,
    tools: [
      { name: 'Edit PDF', glyph: 'pdf', paper: 'a4' },
      { name: 'Merge', glyph: 'merge', paper: 'a4' },
      { name: 'Split', glyph: 'split', paper: 'a4' },
      { name: 'Compress', glyph: 'compress', paper: 'a4' },
      { name: 'Word to PDF', glyph: 'convert', paper: 'a4' },
      { name: 'Excel to PDF', glyph: 'convert', paper: 'a4' },
      { name: 'PowerPoint to PDF', glyph: 'convert', paper: 'a4' },
      { name: 'Image to PDF', glyph: 'convert', paper: 'a4' },
      { name: 'PDF to Word', glyph: 'convert', paper: 'a4' },
      { name: 'OCR', glyph: 'ocr', paper: 'a4' },
      { name: 'Rotate', glyph: 'rotate', paper: 'a4' },
      { name: 'Resize to A4', glyph: 'compress', paper: 'a4' },
      { name: '2 or 4 per sheet', glyph: 'template', paper: 'a4' },
      { name: 'Darken for thermal', glyph: 'darken', paper: 'a4', isNew: true },
      { name: 'Protect / Unlock', glyph: 'pdf', paper: 'a4' },
    ],
  },
  {
    id: 'photo',
    name: 'Scan & photo',
    blurb: 'Scan & sign, ID photos, text from photo',
    glyph: 'photo',
    tone: '#ffb7a4',
    count: 5,
    tools: [
      { name: 'Scan & sign', glyph: 'sign', paper: 'a4' },
      { name: 'ID & passport photos', glyph: 'idphoto', paper: 'photo' },
      { name: 'Text from photo (English, हिंदी)', glyph: 'ocr', paper: 'a4' },
    ],
  },
  {
    id: 'labels',
    name: 'Labels & stencils',
    blurb: 'Address, file, book, jar, tattoo',
    glyph: 'label',
    tone: '#3ee08a',
    count: 9,
    tools: [
      { name: 'Address labels', glyph: 'label', paper: 'label' },
      { name: 'File labels', glyph: 'label', paper: 'label' },
      { name: 'Book labels', glyph: 'label', paper: 'label' },
      { name: 'Jar labels', glyph: 'label', paper: 'label' },
      { name: 'Tattoo stencils', glyph: 'stencil', paper: 'a4', plus: true },
    ],
  },
  {
    id: 'design',
    name: 'Design your own',
    blurb: 'Canvas designer and 108 templates',
    glyph: 'canvas',
    tone: '#c2b2ff',
    count: 109,
    tools: [
      { name: 'Canvas designer', glyph: 'canvas', paper: 'a4' },
      { name: 'Templates (108, 50 Plus)', glyph: 'template', paper: 'a4' },
    ],
  },
];

export interface InboxItem {
  id: string;
  title: string;
  from: string;
  via: 'ai' | 'web';
  when: string;
  pages: number;
}

export const INBOX: InboxItem[] = [
  { id: 'i1', title: 'Rent receipt, December', from: 'Claude', via: 'ai', when: '2 min ago', pages: 1 },
  { id: 'i2', title: 'Class 4 maths worksheet', from: 'Website', via: 'web', when: '1 h ago', pages: 2 },
  { id: 'i3', title: 'NOC for passport', from: 'ChatGPT', via: 'ai', when: 'Yesterday', pages: 1 },
];

/** Read a debug override from the URL once (screenshots). */
export function debugParam<T extends string>(key: string, allowed: readonly T[]): T | null {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get(key);
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}
