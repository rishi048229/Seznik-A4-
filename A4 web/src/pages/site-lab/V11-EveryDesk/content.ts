/** V11 "Every Desk" copy. Facts come from the current site (src/pages/site, src/constants/store.ts) and the tool list. */
import {
  Baby,
  Building2,
  GraduationCap,
  Landmark,
  Scale,
  ShieldCheck,
  Store,
  type LucideIcon,
} from 'lucide-react';

import type { DocKind } from './docs';

export type PersonaId = 'gov' | 'advocate' | 'police' | 'student' | 'kids' | 'shop';

export interface Flow {
  /** 'convert': a file is dropped and becomes a PDF. 'template': a template is picked and filled in. */
  mode: 'convert' | 'template';
  file: string;
  kind: 'DOCX' | 'MD' | 'JPG' | 'PDF' | 'TPL';
  tool: string;
  fields: string[];
  doc: DocKind;
}

export interface Persona {
  id: PersonaId;
  label: string;
  icon: LucideIcon;
  accent: string;
  tint: string;
  kicker: string;
  title: [string, string];
  lead: string;
  uses: string[];
  flow: Flow;
  helps: string;
  prints: string[];
}

export const PERSONAS: Persona[] = [
  {
    id: 'gov',
    label: 'Government office',
    icon: Landmark,
    accent: '#1f5fbf',
    tint: '#e9f0fb',
    kicker: 'For government offices and camps',
    title: ['Certificates and notices,', 'printed at the counter.'],
    lead: 'Fill a certificate from a template, turn a Word form into a PDF and print it on the spot. No ink, no toner, no waiting for the office printer.',
    uses: ['Certificates from Canvas templates', 'Word and scanned forms to clean PDFs', 'Runs on battery at camps and counters', 'Long-life paper for records that must last'],
    flow: { mode: 'template', file: 'Certificate · Classic border', kind: 'TPL', tool: 'Canvas', fields: ['Ananya Sharma', 'Ward 14, Block B'], doc: 'certificate' },
    helps: 'Print certificates, notices and acknowledgement slips right at the counter or the camp table, from a phone.',
    prints: ['Certificates', 'Notices', 'Forms as PDF', 'Acknowledgements'],
  },
  {
    id: 'advocate',
    label: 'Advocate',
    icon: Scale,
    accent: '#8a2b2b',
    tint: '#f7ecea',
    kicker: 'For advocates and legal clerks',
    title: ['Affidavit drafts, printed', 'before your matter is called.'],
    lead: 'The client sends a Word file. Drop it in, it becomes a PDF, edit a line, and the draft prints in the corridor. The printer fits in your bag.',
    uses: ['Word to PDF in one drop', 'Edit the PDF: add text, sign, reorder pages', 'Affidavit, NOC and rent agreement formats', 'Prints from your phone over Bluetooth'],
    flow: { mode: 'convert', file: 'Affidavit_draft.docx', kind: 'DOCX', tool: 'Word → PDF', fields: [], doc: 'affidavit' },
    helps: 'Drafts, affidavits and agreements printed wherever the client meets you, from a Word file or a ready format.',
    prints: ['Affidavits', 'Agreements', 'NOCs', 'Drafts from Word'],
  },
  {
    id: 'police',
    label: 'Police',
    icon: ShieldCheck,
    accent: '#6d5a2a',
    tint: '#f4efe2',
    kicker: 'For officers in the field',
    title: ['Notice copies,', 'printed on the spot.'],
    lead: 'Keep your notice format as a Canvas template on your phone. Fill the name and date, tap Print, and hand over a clean copy before you leave.',
    uses: ['Your notice formats saved as templates', 'Photo of a paper to PDF', 'No shop, no socket: battery powered', 'Fits the patrol bag, prints true A4'],
    flow: { mode: 'template', file: 'Notice · Plain', kind: 'TPL', tool: 'Canvas', fields: ['Ref. 214/2026', 'Suresh Kumar'], doc: 'notice' },
    helps: 'Notice copies, memos and acknowledgements printed in the field, from a template you made once.',
    prints: ['Notice copies', 'Memos', 'Receipts', 'Photo to PDF'],
  },
  {
    id: 'student',
    label: 'Student',
    icon: GraduationCap,
    accent: '#5b45e0',
    tint: '#efecfd',
    kicker: 'For students and teachers',
    title: ['Notes to PDF. PDF to paper.', 'Before the exam.'],
    lead: 'Write notes in Markdown or Word, convert them to a tidy PDF and print the chapter at night without going to a shop. No ink to run out.',
    uses: ['Markdown and Word notes to PDF', 'Study sheets, ruled and graph paper', 'Print any chapter from a PDF', 'AI on your own key makes revision sheets'],
    flow: { mode: 'convert', file: 'Biology_ch6.md', kind: 'MD', tool: 'Markdown → PDF', fields: [], doc: 'notes' },
    helps: 'Notes, assignments, graph paper and study sheets printed at home, at 11 at night if needed.',
    prints: ['Notes', 'Assignments', 'Study sheets', 'Graph paper'],
  },
  {
    id: 'kids',
    label: 'Kids',
    icon: Baby,
    accent: '#e0640f',
    tint: '#fdf0e5',
    kicker: 'For parents, kids and play schools',
    title: ['Worksheets they', 'actually want to finish.'],
    lead: 'Letter tracing, maths practice, times tables, colouring pages and name stickers. Pick one, add their name and print. Nothing to spill.',
    uses: ['Letter tracing and maths practice', 'Colouring pages and name stickers', 'Times tables and star charts', 'No ink or toner near little hands'],
    flow: { mode: 'template', file: 'Kids corner · Tracing', kind: 'TPL', tool: 'Kids corner', fields: ['Aarav', 'Letters A to D'], doc: 'worksheet' },
    helps: 'A fresh worksheet every morning: tracing, sums, colouring and charts with their own name on top.',
    prints: ['Worksheets', 'Colouring pages', 'Name stickers', 'Star charts'],
  },
  {
    id: 'shop',
    label: 'Shop',
    icon: Store,
    accent: '#0a7a3e',
    tint: '#e7f5ec',
    kicker: 'For shopkeepers',
    title: ['Price tags and labels.', 'No ink, ever.'],
    lead: 'Make price tags, shelf labels and offer posters on Canvas, and a GST bill when a customer asks for one. All on one small printer.',
    uses: ['Price tags and shelf labels', 'Shipping labels for parcels', 'Offer posters across 4, 9 or 16 sheets', 'GST bills when you need them'],
    flow: { mode: 'template', file: 'Price tags · 8 per page', kind: 'TPL', tool: 'Canvas', fields: ['Basmati rice 1 kg', '₹ 129'], doc: 'tags' },
    helps: 'Price tags, labels, offer posters and the occasional GST bill, without a cartridge to buy.',
    prints: ['Price tags', 'Labels', 'Posters', 'GST bills'],
  },
];

/** Extra persona cards that only appear in the "How A4 helps" grid. */
export const MORE_PEOPLE = [
  { label: 'Offices & professionals', icon: Building2, accent: '#334155', helps: 'Letters, visiting cards, salary slips and certificates. Resumes and biodata at home.', prints: ['Letters', 'Visiting cards', 'Resumes'] },
];

export const STORY = [
  {
    id: 'court',
    time: '09:40',
    place: 'Court corridor',
    who: 'Advocate',
    caption: 'The client’s Word file arrives. One drop, it is a PDF. The draft prints before the matter is called.',
    flow: PERSONAS[1].flow,
    accent: PERSONAS[1].accent,
    dur: 7,
  },
  {
    id: 'patrol',
    time: '11:15',
    place: 'On patrol',
    who: 'Police officer',
    caption: 'The notice format is a saved template. Name, date, Print. A clean copy is handed over on the spot.',
    flow: PERSONAS[2].flow,
    accent: PERSONAS[2].accent,
    dur: 7,
  },
  {
    id: 'camp',
    time: '14:00',
    place: 'Government camp',
    who: 'Camp officer',
    caption: 'Forty certificates from one template, printed on battery at the camp table. No socket needed.',
    flow: PERSONAS[0].flow,
    accent: PERSONAS[0].accent,
    dur: 7,
  },
  {
    id: 'kids',
    time: '17:30',
    place: 'At home',
    who: 'Parent',
    caption: 'A tracing worksheet with Aarav’s name on top. Printed before the milk gets cold.',
    flow: PERSONAS[4].flow,
    accent: PERSONAS[4].accent,
    dur: 7,
  },
  {
    id: 'hostel',
    time: '22:10',
    place: 'Hostel room',
    who: 'Student',
    caption: 'Markdown notes become a tidy PDF. The whole chapter prints quietly at night.',
    flow: PERSONAS[3].flow,
    accent: PERSONAS[3].accent,
    dur: 7,
  },
];

export const CONVERTERS = [
  { from: 'Word', to: 'PDF', ext: 'DOCX', note: 'Letters, drafts and forms keep their layout.' },
  { from: 'Markdown', to: 'PDF', ext: 'MD', note: 'Headings, lists and tables become a clean page.' },
  { from: 'Image', to: 'PDF', ext: 'JPG', note: 'Several photos become one multi-page PDF.' },
  { from: 'Camera scan', to: 'PDF', ext: 'SCAN', note: 'Scan papers with the phone camera. App only.' },
  { from: 'Photo', to: 'Poster', ext: 'IMG', note: 'One picture across 4, 9 or 16 A4 sheets.' },
  { from: 'Photo', to: 'Passport sheet', ext: 'ID', note: 'Passport-size photos on one page.' },
];

export const PRINTABLES = [
  'Kids worksheets',
  'Study sheets',
  'Labels',
  'Tattoo stencils',
  'Resumes',
  'Marriage biodata',
  'Rent agreements',
  'Affidavits',
  'ID & passport photos',
  'Certificates',
  'Visiting cards',
  'Big posters',
  'Graph paper',
  'GST bills',
];

export const FREE = [
  'Canvas designer with free templates',
  'PDF editor and converters, limited use',
  'Every printable: worksheets, labels, resumes, agreements',
  'Print on your Seznik over Bluetooth',
  'Works fully offline on your phone',
];

export const PLUS = [
  'Very high limits on editors and converters',
  'Premium Canvas templates in every section',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT',
  'Seznik MCP for Claude, ChatGPT and Cursor',
];

export const FAQ = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill and nothing to spill.' },
  {
    q: 'Will the print last?',
    a: 'Thermal prints can fade over time, faster in heat and sunlight. Everyday paper stays readable for years when stored away from heat and sun. For documents that must last, like agreements, certificates and records, use Seznik long-life paper, made to stay readable for 10+ years.',
  },
  { q: 'Which converters are there?', a: 'Word to PDF, Markdown to PDF and Image to PDF, plus camera scan to PDF in the phone app, a photo to a multi-sheet poster and passport photo sheets.' },
  {
    q: 'What is free and what is Plus?',
    a: 'Free includes the Canvas designer, the PDF editor and the converters with limited use, and every printable. Plus gives very high limits, premium templates, cloud sync, printing from anywhere, the AI assistant and the MCP connector. The Plus price is coming soon.',
  },
  { q: 'Can I print from a computer?', a: 'Yes. In Chrome or Edge on a computer, pair the printer once and connect from the website. Or tap Send to phone and your phone prints it.' },
  { q: 'Whose AI does the assistant use?', a: 'Yours. Connect your own Claude, Gemini or ChatGPT key in the app or on the website. Seznik has no AI key of its own.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can make pages on the website and send them to an Android phone with the app, or save a PDF.' },
];
