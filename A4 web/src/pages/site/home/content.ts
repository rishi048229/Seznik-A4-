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

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill and nothing to spill.' },
  {
    q: 'Will the print last?',
    a: 'Thermal prints can fade over time, faster with heat, sunlight and plastic sleeves, so they are not permanent records. For documents you must keep, like agreements, certificates and government records, make a photocopy.',
  },
  {
    q: 'Do I need an account?',
    a: 'Yes, a free one. You sign in once on the phone app or in the Workspace, and the same account works on both. After that it keeps working without internet.',
  },
  {
    q: 'Will my work show on both my phone and the website?',
    a: 'With Professional, yes: your phone and every browser stay in sync, and you can turn sync off on any device. On Starter each device shows only the work made on it.',
  },
  {
    q: 'How does printing from anywhere work?',
    a: 'It is part of Professional. Make a page on the website and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the Seznik it is connected to. Jobs wait in the app until the phone is connected.',
  },
  {
    q: 'What is free and what is Professional?',
    a: 'Starter is free: every tool, free templates and printing on your own printer, with 5 conversions and 5 edited PDF saves a day. Professional adds 500 files a day for every converter, 3,000 far prints a month, 300 MB of cloud with live sync, premium templates, priority support, and connecting Claude, ChatGPT or Gemini.',
  },
  {
    q: 'What does Professional cost?',
    a: '₹199 a month or ₹999 a year, plus 18% GST. That is ₹234.82 a month or ₹1,178.82 a year in all. It renews by itself until you stop autopay, and what you paid for stays yours until its end.',
  },
  { q: 'Can I print from a computer?', a: 'Yes. In Chrome or Edge on a computer, pair the printer once and connect from the website. With Professional you can also tap Send to phone and your phone prints it.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can make pages on the website and save them as a PDF, or with Professional send them to an Android phone with the app.' },
];
