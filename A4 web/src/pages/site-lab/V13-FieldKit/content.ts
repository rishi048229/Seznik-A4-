/** V13 "Field Kit" copy. Facts come from the current site (src/pages/site, src/constants/store.ts) and the tool list. */
import type { DocKind } from './docs';

export interface Flow {
  mode: 'convert' | 'template';
  file: string;
  kind: 'DOCX' | 'MD' | 'JPG' | 'PDF' | 'TPL';
  tool: string;
  fields: string[];
  doc: DocKind;
}

export interface Scene {
  id: string;
  code: string;
  title: string;
  place: string;
  time: string;
  who: string;
  printer: 'a4-lite' | 'a4-hd';
  flow: Flow;
  log: [string, string, string];
  tag: (t: number) => string;
  dur: number;
}

export const SCENES: Scene[] = [
  {
    id: 'patrol',
    code: 'F-01',
    title: 'Notice copy on the spot',
    place: 'Market road checkpoint',
    time: '11:15',
    who: 'Police officer',
    printer: 'a4-lite',
    flow: { mode: 'template', file: 'Notice · Plain', kind: 'TPL', tool: 'Canvas', fields: ['Ref. 214/2026', 'Suresh Kumar'], doc: 'notice' },
    log: ['Saved notice template opened', 'Reference and name typed in', 'Copy printed and handed over'],
    tag: () => 'On battery · no socket',
    dur: 8,
  },
  {
    id: 'court',
    code: 'F-02',
    title: 'Affidavit draft in the corridor',
    place: 'District court, block C',
    time: '09:40',
    who: 'Advocate',
    printer: 'a4-hd',
    flow: { mode: 'convert', file: 'Affidavit_draft.docx', kind: 'DOCX', tool: 'Word → PDF', fields: [], doc: 'affidavit' },
    log: ['Client’s Word file received', 'Converted to an A4 PDF', 'Draft printed before the hearing'],
    tag: () => 'Word → PDF → paper',
    dur: 8,
  },
  {
    id: 'camp',
    code: 'F-03',
    title: 'Certificates at the camp table',
    place: 'Ward 14 government camp',
    time: '14:00',
    who: 'Camp officer',
    printer: 'a4-hd',
    flow: { mode: 'template', file: 'Residence certificate', kind: 'TPL', tool: 'Canvas', fields: ['Ananya Sharma', 'Ward 14, Block B'], doc: 'certificate' },
    log: ['Certificate template filled', 'Name and address checked', 'Printed for the applicant'],
    tag: (t) => `Certificate ${Math.round(9 + t * 5)} of 40`,
    dur: 8,
  },
  {
    id: 'hostel',
    code: 'F-04',
    title: 'Notes the night before',
    place: 'Hostel room 212',
    time: '22:10',
    who: 'Student',
    printer: 'a4-lite',
    flow: { mode: 'convert', file: 'Biology_ch6.md', kind: 'MD', tool: 'Markdown → PDF', fields: [], doc: 'notes' },
    log: ['Markdown notes opened', 'Turned into a clean PDF', 'Chapter printed, no shop needed'],
    tag: () => 'Chapter 6 · 2 pages',
    dur: 8,
  },
];

export const CREW: { name: string; line: string; doc: DocKind; prints: string[] }[] = [
  { name: 'Police', line: 'Notice copies and memos from your own saved formats, printed at the spot.', doc: 'notice', prints: ['Notices', 'Memos', 'Receipts'] },
  { name: 'Advocates', line: 'Word drafts to PDF, affidavits and agreements, printed in the corridor.', doc: 'affidavit', prints: ['Affidavits', 'Agreements', 'Drafts'] },
  { name: 'Government camps', line: 'Certificates and forms filled from one template, printed at the table.', doc: 'certificate', prints: ['Certificates', 'Forms', 'Notices'] },
  { name: 'Students', line: 'Notes to PDF and PDF to paper, at any hour, without a shop.', doc: 'notes', prints: ['Notes', 'Study sheets', 'Graph paper'] },
  { name: 'Kids and parents', line: 'Tracing, maths and colouring sheets with the child’s name on top.', doc: 'worksheet', prints: ['Worksheets', 'Colouring', 'Name stickers'] },
  { name: 'Shopkeepers', line: 'Price tags, shelf labels and offer posters. A GST bill when asked.', doc: 'tags', prints: ['Price tags', 'Labels', 'GST bills'] },
];

export const CONVERTERS = [
  { from: 'Word', to: 'PDF', ext: 'DOCX', note: 'Drafts and letters keep their layout.' },
  { from: 'Markdown', to: 'PDF', ext: 'MD', note: 'Headings, lists and tables, cleanly set.' },
  { from: 'Image', to: 'PDF', ext: 'JPG', note: 'Several photos into one PDF.' },
  { from: 'Camera scan', to: 'PDF', ext: 'SCAN', note: 'Scan papers with the phone. In the app.' },
  { from: 'Photo', to: 'Poster', ext: 'IMG', note: 'Across 4, 9 or 16 A4 sheets.' },
  { from: 'Photo', to: 'Passport sheet', ext: 'ID', note: 'Passport photos on one page.' },
];

export const PAPERS = [
  { name: 'A4 thermal paper', use: 'Everyday copies, notes, worksheets', life: 5, note: '5+ years stored away from heat and sun' },
  { name: 'Long-life A4 paper', use: 'Agreements, certificates, records', life: 10, note: '10+ years. Resists water, oil and fading', best: true },
  { name: 'A4 fan-fold paper', use: 'Camps and big print runs', life: 5, note: '200 joined sheets, tear along the line' },
  { name: 'Tattoo stencil paper', use: 'Tattoo studio in the app', life: 0, note: '4-layer thermal transfer, A4' },
  { name: 'A4 sticker sheets', use: 'Name stickers, price tags, labels', life: 0, note: 'Peel-off backing, cut to size' },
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
  { q: 'Does it need a power socket?', a: 'No. It runs on its rechargeable battery, so it prints at a roadside, a camp table or a court corridor. With the fast charge kit a full charge takes about 2 hours.' },
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper. There is nothing to refill and nothing to spill in a bag.' },
  {
    q: 'Will the print last?',
    a: 'Thermal prints can fade over time, faster in heat and sunlight. Everyday paper stays readable for years stored away from heat and sun. For papers that must last, like certificates, agreements and records, use Seznik long-life paper, made to stay readable for 10+ years.',
  },
  { q: 'Does it work without internet?', a: 'Yes. The phone app prints over Bluetooth with no internet. Cloud sync and print from anywhere need a connection.' },
  { q: 'What is free and what is Plus?', a: 'The Canvas designer, the PDF editor and the converters are free with limited use, with every printable. Plus gives very high limits, premium templates, cloud sync, print from anywhere, the AI assistant and the MCP. The Plus price is coming soon.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. Make the page on the website and send it to an Android phone with the app, or save a PDF.' },
];
