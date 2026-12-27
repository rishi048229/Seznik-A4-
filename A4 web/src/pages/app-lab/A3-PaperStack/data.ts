import type { PageKind } from './pages';

export interface Sheet {
  id: string;
  kind: PageKind;
  title: string;
  meta: string;
  from?: string;
  isNew?: boolean;
}

export const STACK: Sheet[] = [
  { id: 's1', kind: 'affidavit', title: 'Address affidavit', meta: 'Edited 10:21 · 1 page' },
  { id: 's2', kind: 'worksheet', title: 'Fractions worksheet, Class 7', meta: 'Yesterday · 1 page' },
  { id: 's3', kind: 'receipt', title: 'Rent receipt, December', meta: 'Printed on A4 HD · 2 Dec' },
  { id: 's4', kind: 'certificate', title: 'Certificate: Priya Verma', meta: 'Draft · 1 page' },
  { id: 's5', kind: 'rti', title: 'RTI application, MCD', meta: '24 Dec · 1 page' },
  { id: 's6', kind: 'cornell', title: 'Cornell notes, History', meta: '9 Dec · 1 page' },
];

export const ARRIVAL: Sheet = { id: 'in1', kind: 'agreement', title: 'Rent agreement', meta: 'Sent from Claude · 3 pages', from: 'Claude' };

/** The paper drawer: new pages slide in from here. */
export const DRAWER: { kind: PageKind; title: string; hint: string; icon: string; tint: string }[] = [
  { kind: 'affidavit', title: 'Affidavit', hint: 'Address, name change, income', icon: 'stamp', tint: '#ffe2d9' },
  { kind: 'worksheet', title: 'Worksheet', hint: 'Maths, English, Hindi', icon: 'worksheet', tint: '#dff0ff' },
  { kind: 'certificate', title: 'Certificate', hint: 'Merit, sports, thanks', icon: 'certificate', tint: '#fff1c7' },
  { kind: 'receipt', title: 'Rent receipt', hint: 'Monthly, with PAN', icon: 'stack', tint: '#d9f1e3' },
  { kind: 'tracing', title: 'Tracing sheet', hint: 'A–Z, अ–ज्ञ, 1–100', icon: 'kids', tint: '#ece6ff' },
  { kind: 'cornell', title: 'Cornell notes', hint: 'Lined, grid, Cornell', icon: 'worksheet', tint: '#dff0ff' },
  { kind: 'register', title: 'Register', hint: 'Attendance, visitors', icon: 'certificate', tint: '#d9f1e3' },
  { kind: 'salary', title: 'Salary slip', hint: 'Basic, HRA, PF', icon: 'stack', tint: '#fff1c7' },
];

export interface Tool {
  name: string;
  icon: string;
  tag?: string;
}

export interface Section {
  id: string;
  name: string;
  count: string;
  tint: string;
  ink: string;
  icon: string;
  blurb: string;
  tools: Tool[];
  more?: string;
}

export const SECTIONS: Section[] = [
  {
    id: 'legal',
    name: 'Legal & government',
    count: '22',
    tint: '#ffe2d9',
    ink: '#9a3f24',
    icon: 'stamp',
    blurb: 'Affidavits, agreements, RTI, police complaints',
    tools: [
      { name: 'Address affidavit', icon: 'stamp', tag: 'Most used' },
      { name: 'Name change affidavit', icon: 'stamp' },
      { name: 'Gap year affidavit', icon: 'stamp' },
      { name: 'Lost document affidavit', icon: 'stamp' },
      { name: 'Income affidavit', icon: 'stamp' },
      { name: 'Rent agreement', icon: 'certificate' },
      { name: 'Undertaking', icon: 'certificate' },
      { name: 'NOC', icon: 'certificate' },
      { name: 'Special power of attorney', icon: 'certificate' },
      { name: 'RTI application', icon: 'worksheet' },
      { name: 'Police complaint to the SHO', icon: 'worksheet' },
    ],
    more: '+ 11 more',
  },
  {
    id: 'pdf',
    name: 'PDF & convert',
    count: '41',
    tint: '#dff0ff',
    ink: '#1d5d94',
    icon: 'convert',
    blurb: 'Edit, merge, compress, Word to PDF, OCR',
    tools: [
      { name: 'Edit PDF', icon: 'worksheet' },
      { name: 'Merge', icon: 'merge' },
      { name: 'Split', icon: 'templates' },
      { name: 'Compress', icon: 'compress' },
      { name: 'Word to PDF', icon: 'convert' },
      { name: 'Excel to PDF', icon: 'convert' },
      { name: 'PowerPoint to PDF', icon: 'convert' },
      { name: 'Image to PDF', icon: 'convert' },
      { name: 'PDF to Word', icon: 'convert' },
      { name: 'OCR', icon: 'ocr' },
      { name: 'Rotate', icon: 'rotate' },
      { name: 'Resize to A4', icon: 'compress' },
      { name: '2 or 4 pages per sheet', icon: 'templates' },
      { name: 'Darken for thermal', icon: 'printer', tag: 'Thermal' },
      { name: 'Protect', icon: 'lock' },
      { name: 'Unlock', icon: 'lock' },
    ],
    more: '+ 25 more',
  },
  {
    id: 'office',
    name: 'Office',
    count: '12',
    tint: '#d9f1e3',
    ink: '#005426',
    icon: 'certificate',
    blurb: 'Certificates, receipts, salary slips, registers',
    tools: [
      { name: 'Certificates', icon: 'certificate' },
      { name: 'Rent receipts', icon: 'stack' },
      { name: 'Salary slips', icon: 'stack' },
      { name: 'Visiting cards', icon: 'idphoto' },
      { name: 'Letterheads', icon: 'worksheet' },
      { name: 'Attendance register', icon: 'worksheet' },
      { name: 'Visitor register', icon: 'worksheet' },
    ],
  },
  {
    id: 'photo',
    name: 'Scan & photo',
    count: '5',
    tint: '#ece6ff',
    ink: '#5b3fb3',
    icon: 'scan',
    blurb: 'Scan & sign, text from photo, ID photos',
    tools: [
      { name: 'Scan & sign', icon: 'scan' },
      { name: 'Text from photo', icon: 'ocr', tag: 'English · हिंदी' },
      { name: 'ID & passport photos', icon: 'idphoto' },
    ],
  },
  {
    id: 'study',
    name: 'Study',
    count: '9',
    tint: '#fff1c7',
    ink: '#8a5a00',
    icon: 'worksheet',
    blurb: 'Worksheets, timetables, exam planners, ruled pages',
    tools: [
      { name: 'Worksheets', icon: 'worksheet' },
      { name: 'Timetable', icon: 'templates' },
      { name: 'Revision sheets', icon: 'worksheet' },
      { name: 'Exam planner', icon: 'templates' },
      { name: 'Lined page', icon: 'stack' },
      { name: 'Grid page', icon: 'stack' },
      { name: 'Cornell page', icon: 'stack' },
    ],
  },
  {
    id: 'kids',
    name: 'Kids',
    count: '4',
    tint: '#ffe2d9',
    ink: '#9a3f24',
    icon: 'kids',
    blurb: 'Tracing, colouring, charts, stickers',
    tools: [
      { name: 'Tracing', icon: 'kids' },
      { name: 'Colouring', icon: 'canvas' },
      { name: 'Charts', icon: 'templates' },
      { name: 'Stickers', icon: 'label' },
    ],
  },
  {
    id: 'design',
    name: 'Design',
    count: '110',
    tint: '#dff0ff',
    ink: '#1d5d94',
    icon: 'canvas',
    blurb: 'Canvas, 108 templates, tattoo stencils',
    tools: [
      { name: 'Canvas designer', icon: 'canvas' },
      { name: 'Templates', icon: 'templates', tag: '108 · 50 Plus' },
      { name: 'Tattoo stencils', icon: 'kids' },
    ],
  },
  {
    id: 'labels',
    name: 'Labels',
    count: '4',
    tint: '#fff1c7',
    ink: '#8a5a00',
    icon: 'label',
    blurb: 'Address, file, book and jar labels',
    tools: [
      { name: 'Address labels', icon: 'label' },
      { name: 'File labels', icon: 'label' },
      { name: 'Book labels', icon: 'label' },
      { name: 'Jar labels', icon: 'label' },
    ],
  },
  {
    id: 'shop',
    name: 'Shop paper',
    count: '3',
    tint: '#d9f1e3',
    ink: '#005426',
    icon: 'shop',
    blurb: 'Long-life paper for pages that must last',
    tools: [
      { name: 'Long-life A4 paper', icon: 'shop', tag: 'Lasts years' },
      { name: 'Regular thermal A4', icon: 'shop' },
      { name: 'Label rolls', icon: 'label' },
    ],
  },
];

export const TEMPLATES: { kind: PageKind; name: string; plus?: boolean }[] = [
  { kind: 'certificate', name: 'Merit certificate' },
  { kind: 'salary', name: 'Salary slip', plus: true },
  { kind: 'register', name: 'Attendance', plus: true },
  { kind: 'tracing', name: 'Hindi tracing' },
  { kind: 'cornell', name: 'Cornell notes' },
  { kind: 'agreement', name: 'Rent agreement', plus: true },
];
