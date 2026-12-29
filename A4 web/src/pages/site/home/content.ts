/** Home page copy. Facts come from the live site, the phone app and the shared libraries in src/lib. */
import { Baby, GraduationCap, Landmark, Scale, ShieldCheck, Store, type LucideIcon } from '~/components/icons/glyph';

import type { DocKind } from './docs';

export type PersonaId = 'gov' | 'advocate' | 'police' | 'student' | 'kids' | 'shop';
/** Brand pastel tones from styles.css (they have light and dark values). */
export type Tone = 'mint' | 'sky' | 'peach' | 'lilac' | 'sun';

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
  tone: Tone;
  kicker: string;
  title: [string, string];
  lead: string;
  uses: string[];
  flow: Flow;
}

export const PERSONAS: Persona[] = [
  {
    id: 'gov',
    label: 'Government office',
    icon: Landmark,
    tone: 'sky',
    kicker: 'For government offices and camps',
    title: ['Certificates and notices,', 'printed at the counter.'],
    lead: 'Fill a certificate from a template, turn a Word form into a PDF and print it on the spot. No ink, no toner, no waiting for the office printer.',
    uses: ['Certificates from Canvas templates', 'Word and scanned forms to clean PDFs', 'Runs on battery at camps and counters', 'Keep a photocopy of records that must last'],
    flow: { mode: 'template', file: 'Certificate · Classic border', kind: 'TPL', tool: 'Canvas', fields: ['Ananya Sharma', 'Ward 14, Block B'], doc: 'certificate' },
  },
  {
    id: 'advocate',
    label: 'Advocate',
    icon: Scale,
    tone: 'peach',
    kicker: 'For advocates and legal clerks',
    title: ['Affidavit drafts, printed', 'before your matter is called.'],
    lead: 'The client sends a Word file. Drop it in, it becomes a PDF, edit a line, and the draft prints in the corridor. The printer fits in your bag.',
    uses: ['Word to PDF in one drop', 'Edit the PDF: add text, sign, reorder pages', 'Affidavit, NOC and rent agreement formats', 'Prints from your phone over Bluetooth'],
    flow: { mode: 'convert', file: 'Affidavit_draft.docx', kind: 'DOCX', tool: 'Word → PDF', fields: [], doc: 'affidavit' },
  },
  {
    id: 'police',
    label: 'Police',
    icon: ShieldCheck,
    tone: 'mint',
    kicker: 'For officers in the field',
    title: ['Notice copies,', 'printed on the spot.'],
    lead: 'Keep your notice format as a Canvas template on your phone. Fill the name and date, tap Print, and hand over a clean copy before you leave.',
    uses: ['Your notice formats saved as templates', 'Photo of a paper to PDF', 'No shop, no socket: battery powered', 'Fits the patrol bag, prints true A4'],
    flow: { mode: 'template', file: 'Notice · Plain', kind: 'TPL', tool: 'Canvas', fields: ['Ref. 214/2026', 'Suresh Kumar'], doc: 'notice' },
  },
  {
    id: 'student',
    label: 'Student',
    icon: GraduationCap,
    tone: 'lilac',
    kicker: 'For students and teachers',
    title: ['Notes to PDF. PDF to paper.', 'Before the exam.'],
    lead: 'Write notes in Markdown or Word, convert them to a tidy PDF and print the chapter at night without going to a shop. No ink to run out.',
    uses: ['Markdown and Word notes to PDF', 'Study sheets, ruled and graph paper', 'Print any chapter from a PDF', 'Revision planners and timetables'],
    flow: { mode: 'convert', file: 'Biology_ch6.md', kind: 'MD', tool: 'Markdown → PDF', fields: [], doc: 'notes' },
  },
  {
    id: 'kids',
    label: 'Kids',
    icon: Baby,
    tone: 'sun',
    kicker: 'For parents, kids and play schools',
    title: ['Worksheets they', 'actually want to finish.'],
    lead: 'Letter tracing, maths practice, times tables and colouring pages. Pick one, add their name and print. Nothing to spill.',
    uses: ['Letter tracing and maths practice', 'Colouring pages and mazes', 'Times tables and star charts', 'No ink or toner near little hands'],
    flow: { mode: 'template', file: 'Kids corner · Tracing', kind: 'TPL', tool: 'Kids corner', fields: ['Aarav', 'Letters A to D'], doc: 'worksheet' },
  },
  {
    id: 'shop',
    label: 'Shop',
    icon: Store,
    tone: 'mint',
    kicker: 'For shopkeepers',
    title: ['Offer posters and price lists.', 'No ink, ever.'],
    lead: 'Make offer posters, price lists and notices on Canvas, and a GST bill when a customer asks for one. All on A4, from one small printer.',
    uses: ['Offer posters and price lists', 'Notices for the shop front', 'Big posters across several A4 sheets', 'GST bills when you need them'],
    flow: { mode: 'template', file: 'Offer poster · A4', kind: 'TPL', tool: 'Canvas', fields: ['Basmati rice 1 kg', '₹ 129'], doc: 'offer' },
  },
];

export const FREE = [
  'Canvas designer with free templates',
  'PDF editor and converters, a few a day',
  'Every printable: worksheets, notices, resumes, agreements',
  'Print on your Seznik over Bluetooth',
  'Works offline; your work stays on the device you made it on',
];

export const PLUS = [
  'Very high daily limits on editors and converters',
  'Premium templates in every section',
  'Your phone and the website in sync, with 200 MB of storage',
  'Print from anywhere to your phone',
  'Connect an AI app you already use to make and print documents (MCP)',
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill and nothing to spill.' },
  {
    q: 'Will the print last?',
    a: 'Thermal prints can fade over time, faster with heat, sunlight and plastic sleeves, so they are not permanent records. For documents you must keep, like agreements, certificates and government records, make a photocopy.',
  },
  {
    q: 'Do I need an account?',
    a: 'Yes, a free one. You sign in once on the phone app or in the Studio, and the same account works on both. After that it keeps working without internet.',
  },
  {
    q: 'Will my work show on both my phone and the website?',
    a: 'With Plus, yes: your phone and every browser stay in sync. On the free plan each device shows only the work made on it. When Plus starts, what you already made is uploaded and appears on your other devices.',
  },
  {
    q: 'How does printing from anywhere work?',
    a: 'It is part of Plus. Make a page on the website and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the Seznik it is connected to. Jobs wait in the app until the phone is connected.',
  },
  {
    q: 'What is free and what is Plus?',
    a: 'Free includes the Canvas designer, the PDF editor and the converters with a few uses a day, and every printable. Your work stays on the device you made it on. Plus gives very high limits, premium templates, your phone and the website in sync with 200 MB of storage, printing from anywhere, and connecting an AI app you already use (MCP). The Plus price is coming soon.',
  },
  { q: 'Can I print from a computer?', a: 'Yes. In Chrome or Edge on a computer, pair the printer once and connect from the website. With Plus you can also tap Send to phone and your phone prints it.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can make pages on the website and save them as a PDF, or with Plus send them to an Android phone with the app.' },
];
