/** Sample content for A10 "Make · Print · Files". */
import type { IconName } from './icons';
import type { CloudState } from './icons';

export interface Section { id: string; t: string; short: string; icon: IconName; color: string; tools: string[]; note?: string }

export const SECTIONS: Section[] = [
  { id: 'office', t: 'Office forms', short: 'Office', icon: 'brief', color: '#d9f1e3', tools: ['Certificate', 'Experience letter', 'Rent receipt', 'Salary slip', 'Visiting card', 'Letterhead', 'Attendance register', 'Visitor register', 'Leave application', 'Meeting minutes', 'Notice', 'ID card'] },
  { id: 'legal', t: 'Legal & government', short: 'Legal', icon: 'scales', color: '#ece6ff', tools: ['Address affidavit', 'Name change affidavit', 'Gap year affidavit', 'Lost document affidavit', 'Income affidavit', 'Rent agreement', 'Undertaking', 'NOC', 'Special power of attorney', 'RTI application', 'Complaint to SHO', 'Legal notice', 'Indemnity bond', 'Vakalatnama cover', 'List of dates', 'Case index', 'Office order', 'Office memorandum', 'Govt. circular', 'Public notice', 'Lost article report', 'Character certificate'] },
  { id: 'study', t: 'Study', short: 'Study', icon: 'book', color: '#dff0ff', tools: ['Worksheet', 'Maths worksheet', 'Timetable', 'Revision sheet', 'Exam planner', 'Lined page', 'Grid page', 'Cornell notes', 'Syllabus tracker', 'Lesson plan', 'Lab record', 'Assignment cover', 'Project report', 'Handwriting'] },
  { id: 'kids', t: 'Kids', short: 'Kids', icon: 'star', color: '#ffe2d9', tools: ['Letter tracing', 'Number tracing', 'Colouring train', 'Colouring frame', 'Reward chart', 'Star award', 'All about me', 'Name stickers', 'Birthday invite', 'Gift tags'] },
  { id: 'pdf', t: 'PDF & convert', short: 'PDF', icon: 'convert', color: '#fff1c7', tools: ['Edit PDF', 'Merge', 'Split', 'Compress', 'Word to PDF', 'Excel to PDF', 'PowerPoint to PDF', 'Image to PDF', 'PDF to Word', 'PDF to image', 'OCR PDF', 'Rotate', 'Resize to A4', '2 pages per sheet', '4 pages per sheet', 'Darken for thermal', 'Protect', 'Unlock', 'Watermark', 'Page numbers', 'Delete pages', 'Reorder pages', 'Extract pages', 'Crop', 'Sign PDF', 'Flatten', 'Grayscale', 'HTML to PDF', 'Text to PDF', 'Remove blank pages', 'Header & footer', 'Booklet', 'Invert colours', 'Repair', 'Compare', 'Fill a form', 'Redact', 'Edit details', 'Optimise for print', 'Split by size', 'PDF to text'] },
  { id: 'photo', t: 'Photo & scan', short: 'Photo', icon: 'scan', color: '#d9f1e3', tools: ['Scan & sign', 'Text from photo', 'ID card copy', 'Passport photo', 'ID photo sheet', 'Tattoo stencil'] },
  { id: 'labels', t: 'Labels', short: 'Labels', icon: 'tag', color: '#fff1c7', tools: ['Address label', 'File label', 'Book label', 'Jar label', 'Name tag', 'Price tag', 'Shipping label', 'Gift tag', 'Sticker sheet'] },
  { id: 'design', t: 'Design', short: 'Design', icon: 'canvas', color: '#ece6ff', tools: ['Canvas designer', 'Templates'], note: '108 templates · 50 Plus' },
];

export const TOOL_COUNT = SECTIONS.reduce((n, s) => n + s.tools.length, 0);

/** Which act-out icon a tool gets in the index (falls back to its section's icon). */
export function toolIcon(t: string, s: Section): IconName {
  if (/affidavit|undertaking|NOC|attorney|bond|order|certificate/i.test(t)) return 'stamp';
  if (/^Merge/.test(t)) return 'merge';
  if (/^Split|Extract/.test(t)) return 'split';
  if (/Compress|Optimise/.test(t)) return 'compress';
  if (/OCR|Text from|to text/i.test(t)) return 'ocr';
  if (/ to PDF|PDF to /.test(t)) return 'convert';
  if (/Scan|copy/i.test(t)) return 'scan';
  if (/photo|stencil/i.test(t)) return 'photo';
  if (/Sign|agreement|notice|letter|application/i.test(t)) return 'pen';
  if (/Templates/.test(t)) return 'template';
  return s.icon;
}

export const QUICK: { t: string; icon: IconName; tool?: boolean }[] = [
  { t: 'Affidavit', icon: 'stamp', tool: true },
  { t: 'Scan', icon: 'scan' },
  { t: 'Text from photo', icon: 'ocr' },
  { t: 'To PDF', icon: 'convert' },
  { t: 'Merge PDF', icon: 'merge' },
  { t: 'ID photo', icon: 'photo' },
  { t: 'Canvas', icon: 'canvas' },
  { t: 'Labels', icon: 'tag' },
];

export type MiniKind = 'affidavit' | 'certificate' | 'register' | 'receipt' | 'worksheet' | 'tracing' | 'poster' | 'rti';
export const TEMPLATES: { t: string; kind: MiniKind; plus?: boolean; sec: string }[] = [
  { t: 'Address affidavit', kind: 'affidavit', sec: 'Legal' },
  { t: 'Merit certificate', kind: 'certificate', sec: 'Office', plus: true },
  { t: 'Rent receipt', kind: 'receipt', sec: 'Office' },
  { t: 'RTI application', kind: 'rti', sec: 'Legal' },
  { t: 'Visitor register', kind: 'register', sec: 'Office' },
  { t: 'Maths worksheet', kind: 'worksheet', sec: 'Study' },
  { t: 'Letter tracing', kind: 'tracing', sec: 'Kids' },
  { t: 'Missing person', kind: 'poster', sec: 'Legal', plus: true },
];

export const INBOX: { t: string; from: string; pages: number; when: string }[] = [
  { t: 'Rent receipt · December 2026', from: 'Claude', pages: 1, when: '10:42' },
  { t: 'Class 7B fractions worksheet', from: 'ChatGPT', pages: 2, when: '09:58' },
  { t: 'Hearing list, Court 14.pdf', from: 'Website', pages: 3, when: '09:15' },
];

export interface FileRow { id: string; t: string; type: 'PDF' | 'IMG' | 'A4'; meta: string; cloud: CloudState; folder: string }
export const FILES: FileRow[] = [
  { id: 'f1', t: 'Address affidavit (draft)', type: 'A4', meta: '1 page · 12 KB · 10:12', cloud: 'syncing', folder: 'Affidavits' },
  { id: 'f2', t: 'Rent receipt · December', type: 'A4', meta: '1 page · 9 KB · 09:40', cloud: 'synced', folder: 'Bills' },
  { id: 'f3', t: 'Aadhaar front and back', type: 'IMG', meta: 'Scan · 1.2 MB · Yesterday', cloud: 'offline', folder: 'Scans' },
  { id: 'f4', t: 'Hearing list, Court 14', type: 'PDF', meta: '3 pages · 248 KB · Yesterday', cloud: 'synced', folder: 'From AI' },
  { id: 'f5', t: 'Fractions worksheet 7B', type: 'PDF', meta: '2 pages · 96 KB · 24 Dec', cloud: 'queued', folder: 'School' },
  { id: 'f6', t: 'Gas connection NOC', type: 'A4', meta: '1 page · 14 KB · 22 Dec', cloud: 'synced', folder: 'Affidavits' },
  { id: 'f7', t: 'Passport photos ×8', type: 'IMG', meta: 'Sheet · 640 KB · 20 Dec', cloud: 'synced', folder: 'Scans' },
];

export const FOLDERS: { t: string; n: number; cloud: CloudState }[] = [
  { t: 'Affidavits', n: 6, cloud: 'syncing' },
  { t: 'Bills', n: 12, cloud: 'synced' },
  { t: 'School', n: 9, cloud: 'queued' },
  { t: 'Scans', n: 21, cloud: 'offline' },
  { t: 'From AI', n: 4, cloud: 'synced' },
  { t: 'Templates', n: 7, cloud: 'synced' },
];

export const PRINTERS = [
  { id: 'lite' as const, name: 'A4 Lite', full: 'Seznik A4 Lite', level: 0.82, dark: true, note: 'Last used' },
  { id: 'hd' as const, name: 'A4 HD', full: 'Seznik A4 HD', level: 0.46, dark: false, note: 'Nearby' },
];
export type PrinterId = (typeof PRINTERS)[number]['id'];

export const ME = {
  name: 'Ankit Verma', initials: 'AV', phone: '+91 98290 •••10', father: 'Ramesh Chandra Verma', age: '32',
  address: 'Flat 302, Shanti Residency, Malviya Nagar, Jaipur 302017', since: 'April 2019', place: 'Jaipur',
};
