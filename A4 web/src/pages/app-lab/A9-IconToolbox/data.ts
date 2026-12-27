import type { ToolIconName } from './icons';

export type CatId = 'all' | 'legal' | 'office' | 'study' | 'kids' | 'pdf' | 'photo' | 'labels' | 'design';

export interface Cat {
  id: CatId;
  name: string;
  /** Pastel tile colour. */
  soft: string;
  /** Strong colour for the chip, accents and text on the pastel. */
  c: string;
  icon: ToolIconName;
  count: number;
}

export const CATS: Cat[] = [
  { id: 'all', name: 'For you', soft: '#d9f1e3', c: '#007a36', icon: 'templates', count: 0 },
  { id: 'legal', name: 'Legal', soft: '#d9f1e3', c: '#007a36', icon: 'affidavit', count: 22 },
  { id: 'office', name: 'Office', soft: '#ffe2d9', c: '#c4532f', icon: 'receipt', count: 14 },
  { id: 'study', name: 'Study', soft: '#dff0ff', c: '#1d5d94', icon: 'worksheet', count: 16 },
  { id: 'kids', name: 'Kids', soft: '#fff1c7', c: '#a86f00', icon: 'trace', count: 12 },
  { id: 'pdf', name: 'PDF & Convert', soft: '#ece6ff', c: '#5b3fb3', icon: 'convert', count: 41 },
  { id: 'photo', name: 'Scan & Photo', soft: '#dff0ff', c: '#1d5d94', icon: 'scan', count: 5 },
  { id: 'labels', name: 'Labels', soft: '#fff1c7', c: '#8a5a00', icon: 'labels', count: 9 },
  { id: 'design', name: 'Design', soft: '#ffe2d9', c: '#9a3f24', icon: 'canvas', count: 109 },
];

export const catOf = (id: CatId) => CATS.find((c) => c.id === id) ?? CATS[0];

export interface ToolDef {
  id: string;
  name: string;
  cat: Exclude<CatId, 'all'>;
  icon: ToolIconName;
  /** On the home toolbox. */
  fav?: boolean;
  plus?: boolean;
  isNew?: boolean;
  /** One plain line saying what it does. */
  says: string;
}

export const TOOLS: ToolDef[] = [
  { id: 'aff-address', name: 'Address affidavit', cat: 'legal', icon: 'affidavit', fav: true, says: 'Fill 8 boxes, get a court-ready page' },
  { id: 'aff-name', name: 'Name change affidavit', cat: 'legal', icon: 'affidavit', says: 'Old name, new name, reason' },
  { id: 'aff-gap', name: 'Gap year affidavit', cat: 'legal', icon: 'affidavit', says: 'For college admission' },
  { id: 'aff-lost', name: 'Lost document affidavit', cat: 'legal', icon: 'affidavit', says: 'Lost marksheet, PAN or RC' },
  { id: 'aff-income', name: 'Income affidavit', cat: 'legal', icon: 'affidavit', says: 'For scholarships and schemes' },
  { id: 'rent-agr', name: 'Rent agreement', cat: 'legal', icon: 'agreement', fav: true, says: '11 months, both sign' },
  { id: 'undertaking', name: 'Undertaking', cat: 'legal', icon: 'agreement', says: 'A promise on paper' },
  { id: 'noc', name: 'NOC', cat: 'legal', icon: 'noc', says: 'No objection certificate' },
  { id: 'spa', name: 'Special power of attorney', cat: 'legal', icon: 'agreement', plus: true, says: 'Let someone act for you' },
  { id: 'rti', name: 'RTI application', cat: 'legal', icon: 'rti', fav: true, says: 'Ask any government office' },
  { id: 'police', name: 'Police complaint to SHO', cat: 'legal', icon: 'police', isNew: true, says: 'Theft, loss or harassment' },

  { id: 'rent-receipt', name: 'Rent receipt', cat: 'office', icon: 'receipt', fav: true, says: 'Two receipts on one page' },
  { id: 'salary', name: 'Salary slip', cat: 'office', icon: 'salary', says: 'Earnings and deductions' },
  { id: 'cert', name: 'Certificate', cat: 'office', icon: 'certificate', fav: true, plus: true, says: 'Merit, thanks, completion' },
  { id: 'vcard', name: 'Visiting cards', cat: 'office', icon: 'card', says: '10 cards on a page' },
  { id: 'letterhead', name: 'Letterhead', cat: 'office', icon: 'letterhead', says: 'Your name on every letter' },
  { id: 'attendance', name: 'Attendance register', cat: 'office', icon: 'register', says: 'Names down, days across' },
  { id: 'visitor', name: 'Visitor register', cat: 'office', icon: 'register', says: 'Who came, when, why' },

  { id: 'worksheet', name: 'Worksheet', cat: 'study', icon: 'worksheet', fav: true, says: 'Maths, English, Hindi' },
  { id: 'timetable', name: 'Timetable', cat: 'study', icon: 'timetable', says: 'Class or study timetable' },
  { id: 'revision', name: 'Revision sheet', cat: 'study', icon: 'lined', says: 'Key points on one page' },
  { id: 'exam', name: 'Exam planner', cat: 'study', icon: 'planner', plus: true, says: 'Count down to the exam' },
  { id: 'lined', name: 'Lined, grid & Cornell', cat: 'study', icon: 'lined', says: 'Blank pages to write on' },

  { id: 'tracing', name: 'Letter tracing', cat: 'kids', icon: 'trace', fav: true, says: 'A B C and क ख ग' },
  { id: 'colouring', name: 'Colouring pages', cat: 'kids', icon: 'colour', fav: true, says: 'Animals, festivals, shapes' },
  { id: 'charts', name: 'Charts', cat: 'kids', icon: 'chart', says: 'Reward and habit charts' },
  { id: 'stickers', name: 'Stickers', cat: 'kids', icon: 'sticker', plus: true, says: 'Print on label paper' },

  { id: 'merge', name: 'Merge PDF', cat: 'pdf', icon: 'merge', fav: true, says: 'Many PDFs into one' },
  { id: 'split', name: 'Split PDF', cat: 'pdf', icon: 'split', says: 'Pull pages apart' },
  { id: 'compress', name: 'Compress', cat: 'pdf', icon: 'compress', says: 'Smaller file, same look' },
  { id: 'edit', name: 'Edit PDF', cat: 'pdf', icon: 'editpdf', says: 'Type on any PDF' },
  { id: 'word', name: 'Word to PDF', cat: 'pdf', icon: 'word2pdf', fav: true, says: '.docx in, PDF out' },
  { id: 'excel', name: 'Excel to PDF', cat: 'pdf', icon: 'excel2pdf', says: 'Sheets that fit the page' },
  { id: 'ppt', name: 'PowerPoint to PDF', cat: 'pdf', icon: 'ppt2pdf', says: 'Slides as pages' },
  { id: 'img', name: 'Image to PDF', cat: 'pdf', icon: 'img2pdf', says: 'Photos into a PDF' },
  { id: 'pdfword', name: 'PDF to Word', cat: 'pdf', icon: 'pdf2word', says: 'Edit it in Word' },
  { id: 'rotate', name: 'Rotate', cat: 'pdf', icon: 'rotate', says: 'Turn pages the right way' },
  { id: 'resize', name: 'Resize to A4', cat: 'pdf', icon: 'resize', says: 'Any size onto A4' },
  { id: 'nup', name: '2 or 4 per sheet', cat: 'pdf', icon: 'nup', says: 'Save paper' },
  { id: 'darken', name: 'Darken for thermal', cat: 'pdf', icon: 'darken', isNew: true, says: 'Faint scans print dark' },
  { id: 'protect', name: 'Protect & unlock', cat: 'pdf', icon: 'protect', says: 'Add or remove a password' },

  { id: 'scan', name: 'Scan & sign', cat: 'photo', icon: 'scan', fav: true, says: 'Camera to clean page' },
  { id: 'ocr', name: 'Text from photo', cat: 'photo', icon: 'ocr', fav: true, says: 'English and हिंदी, then edit' },
  { id: 'idphoto', name: 'ID & passport photos', cat: 'photo', icon: 'idphoto', fav: true, says: '8 photos on one page' },
  { id: 'sign', name: 'Add signature', cat: 'photo', icon: 'sign', says: 'Sign with your finger' },

  { id: 'addr-labels', name: 'Address labels', cat: 'labels', icon: 'labels', fav: true, says: '12 per sheet' },
  { id: 'file-labels', name: 'File & book labels', cat: 'labels', icon: 'labels', says: 'Name, class, subject' },
  { id: 'jar-labels', name: 'Jar labels', cat: 'labels', icon: 'sticker', says: 'Kitchen and shop' },
  { id: 'stencil', name: 'Tattoo stencils', cat: 'labels', icon: 'stencil', plus: true, says: '72 flash designs' },

  { id: 'canvas', name: 'Canvas designer', cat: 'design', icon: 'canvas', fav: true, says: 'Drag text, shapes, photos' },
  { id: 'templates', name: 'Templates', cat: 'design', icon: 'templates', says: '108 ready pages, 50 Plus' },
];

export interface Inbox {
  id: string;
  title: string;
  from: string;
  when: string;
}

export const INBOX: Inbox[] = [
  { id: 'i1', title: 'Rent receipt, December', from: 'Claude', when: '2 min ago' },
  { id: 'i2', title: 'Class 4 maths worksheet', from: 'Website', when: '1 h ago' },
  { id: 'i3', title: 'NOC for passport', from: 'ChatGPT', when: 'Yesterday' },
];

export function debugParam<T extends string>(key: string, allowed: readonly T[]): T | null {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get(key);
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}
