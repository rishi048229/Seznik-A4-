/** V12 "The Story Reel" copy. Facts come from the current site (src/pages/site, src/constants/store.ts) and the tool list. */
import type { DocKind } from './docs';

export interface Flow {
  mode: 'convert' | 'template';
  file: string;
  kind: 'DOCX' | 'MD' | 'JPG' | 'PDF' | 'TPL';
  tool: string;
  fields: string[];
  doc: DocKind;
}

export type SetId = 'court' | 'night' | 'patrol' | 'morning';

export interface Chapter {
  id: SetId;
  numeral: string;
  title: string;
  place: string;
  time: string;
  accent: string;
  printer: 'a4-lite' | 'a4-hd';
  flow: Flow;
  beats: [string, string];
  dur: number;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'court',
    numeral: 'I',
    title: 'The advocate at court',
    place: 'District court corridor',
    time: '09:40',
    accent: '#d9b46a',
    printer: 'a4-hd',
    flow: { mode: 'convert', file: 'Affidavit_draft.docx', kind: 'DOCX', tool: 'Word → PDF', fields: [], doc: 'affidavit' },
    beats: ['The client’s draft arrives as a Word file.', 'One drop and it is a PDF. The affidavit prints in the corridor.'],
    dur: 9,
  },
  {
    id: 'night',
    numeral: 'II',
    title: 'The student at night',
    place: 'Hostel room',
    time: '23:10',
    accent: '#9db1ff',
    printer: 'a4-lite',
    flow: { mode: 'convert', file: 'Biology_ch6.md', kind: 'MD', tool: 'Markdown → PDF', fields: [], doc: 'notes' },
    beats: ['Notes written in Markdown, the night before the exam.', 'A tidy PDF, printed at eleven. No shop is open, no ink runs out.'],
    dur: 9,
  },
  {
    id: 'patrol',
    numeral: 'III',
    title: 'The officer on patrol',
    place: 'Market road',
    time: '11:15',
    accent: '#f2b25c',
    printer: 'a4-hd',
    flow: { mode: 'template', file: 'Notice · Plain', kind: 'TPL', tool: 'Canvas', fields: ['Ref. 214/2026', 'Suresh Kumar'], doc: 'notice' },
    beats: ['The notice format is a template saved on the phone.', 'Name, date, Print. A clean copy is handed over on the spot.'],
    dur: 9,
  },
  {
    id: 'morning',
    numeral: 'IV',
    title: 'The kid’s worksheet',
    place: 'Kitchen table',
    time: '07:50',
    accent: '#ff8a3d',
    printer: 'a4-lite',
    flow: { mode: 'template', file: 'Kids corner · Tracing', kind: 'TPL', tool: 'Kids corner', fields: ['Aarav', 'Letters A to D'], doc: 'worksheet' },
    beats: ['Letter tracing, with Aarav’s name on top.', 'Printed before breakfast. No ink anywhere near little hands.'],
    dur: 9,
  },
];

export const PEOPLE = [
  { name: 'Government offices', line: 'Certificates, notices and forms, printed at the counter or the camp table.', doc: 'certificate' as DocKind },
  { name: 'Advocates', line: 'Affidavits and agreements from a Word file or a ready format, printed in the corridor.', doc: 'affidavit' as DocKind },
  { name: 'Police', line: 'Notice copies and memos from your own templates, printed on the spot.', doc: 'notice' as DocKind },
  { name: 'Students', line: 'Notes to PDF, PDF to paper. Study sheets, ruled and graph paper.', doc: 'notes' as DocKind },
  { name: 'Kids & parents', line: 'Tracing, maths, colouring pages and name stickers with their name on top.', doc: 'worksheet' as DocKind },
  { name: 'Shopkeepers', line: 'Price tags, labels and offer posters. A GST bill when a customer asks.', doc: 'tags' as DocKind },
  { name: 'Tattoo artists', line: 'Stencils from the Tattoo studio in the app, on thermal transfer paper.', doc: 'stencil' as DocKind },
  { name: 'Everyone else', line: 'Resumes, biodata, ID and passport photos, letters and certificates.', doc: 'resume' as DocKind },
];

export const CONVERTERS = [
  { from: 'Word', to: 'PDF', ext: 'DOCX', note: 'Letters, drafts and forms keep their layout.' },
  { from: 'Markdown', to: 'PDF', ext: 'MD', note: 'Headings, lists and tables become a clean page.' },
  { from: 'Image', to: 'PDF', ext: 'JPG', note: 'Several photos become one multi-page PDF.' },
  { from: 'Camera scan', to: 'PDF', ext: 'SCAN', note: 'Scan papers with the phone camera. In the app.' },
  { from: 'Photo', to: 'Poster', ext: 'IMG', note: 'One picture across 4, 9 or 16 A4 sheets.' },
  { from: 'Photo', to: 'Passport sheet', ext: 'ID', note: 'Passport-size photos on one page.' },
];

export const TEMPLATES: { name: string; kind: DocKind; section: string; plus: boolean }[] = [
  { name: 'Residence certificate', kind: 'certificate', section: 'Office', plus: true },
  { name: 'Office notice', kind: 'notice', section: 'Office', plus: false },
  { name: 'Affidavit format', kind: 'affidavit', section: 'Legal', plus: false },
  { name: 'Chapter notes', kind: 'notes', section: 'School', plus: false },
  { name: 'Letter tracing', kind: 'worksheet', section: 'Kids', plus: false },
  { name: 'Mandala colouring', kind: 'stencil', section: 'Kids', plus: true },
  { name: 'Price tags · 8 up', kind: 'tags', section: 'Shop', plus: false },
  { name: 'Two-column resume', kind: 'resume', section: 'Personal', plus: true },
];

export const FREE = ['Canvas designer with free templates', 'PDF editor and converters, limited use', 'Every printable: worksheets, labels, resumes, agreements', 'Print on your Seznik over Bluetooth', 'Works fully offline on your phone'];
export const PLUS = [
  'Very high limits on editors and converters',
  'Premium Canvas templates in every section',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT',
  'Seznik MCP for Claude, ChatGPT and Cursor',
];

export const FAQ = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  {
    q: 'Will my prints last?',
    a: 'Thermal prints can fade over time, faster in heat and sunlight. Everyday paper stays readable for years stored away from heat and sun. For papers that must last, use Seznik long-life paper, made to stay readable for 10+ years.',
  },
  { q: 'What is free?', a: 'The Canvas designer, the PDF editor and the converters, with limited use, plus every printable. Plus gives very high limits, premium templates, cloud sync, printing from anywhere, the AI assistant and the MCP. The Plus price is coming soon.' },
  { q: 'Whose AI is it?', a: 'Yours. Connect your own Claude, Gemini or ChatGPT key in the app or on the website. Seznik has no AI key of its own.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. Make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'Can I print from a computer?', a: 'Yes, in Chrome or Edge after pairing once. Or tap Send to phone and your phone prints it.' },
];
