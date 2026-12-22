/**
 * Copy shared by V14–V16: who uses Seznik, what they print, the plans, the paper note and printer facts.
 * Facts come from the current site (src/pages/site) and the brief; nothing here should promise more.
 */
import {
  Baby,
  BookOpen,
  Car,
  FileCheck,
  FileLock,
  GraduationCap,
  Heart,
  Home,
  IdCard,
  KeyRound,
  Landmark,
  Mail,
  Megaphone,
  NotebookPen,
  PenTool,
  Receipt,
  Scale,
  School,
  ShieldCheck,
  Star,
  Sticker,
  Store,
  Tag,
  User,
  type LucideIcon,
} from 'lucide-react';

import type { PersonaTask } from './screens';
import type { DocKind } from './docs';

export interface Persona {
  id: string;
  who: string;
  short: string;
  icon: LucideIcon;
  line: string;
  tasks: PersonaTask[];
  doc: DocKind;
}

export const PERSONAS: Persona[] = [
  {
    id: 'kids',
    who: 'Kids',
    short: 'Kids',
    icon: Baby,
    line: 'Worksheets, colouring pages and name stickers, printed at home in a minute.',
    doc: 'worksheet',
    tasks: [
      { icon: NotebookPen, label: 'Tracing worksheet', sub: 'Letters A to C', doc: 'worksheet' },
      { icon: Star, label: 'Name stickers', sub: '14 labels on one sheet', doc: 'labels' },
      { icon: School, label: 'Times tables', sub: '2 to 9, for the wall', doc: 'tables' },
    ],
  },
  {
    id: 'students',
    who: 'Students',
    short: 'Students',
    icon: GraduationCap,
    line: 'Notes from Markdown, study sheets, assignments and the forms college keeps asking for.',
    doc: 'study',
    tasks: [
      { icon: BookOpen, label: 'Study sheet', sub: 'Chemistry, first 20 elements', doc: 'study' },
      { icon: NotebookPen, label: 'Notes → PDF', sub: 'physics-notes.md', doc: 'notes' },
      { icon: Megaphone, label: 'Event poster', sub: 'Science fair, Canvas', doc: 'poster' },
    ],
  },
  {
    id: 'teachers',
    who: 'Teachers',
    short: 'Teachers',
    icon: School,
    line: 'Worksheets for the whole class, certificates on prize day, notices for parents.',
    doc: 'certificate',
    tasks: [
      { icon: NotebookPen, label: 'Class worksheet', sub: '40 copies', doc: 'worksheet' },
      { icon: Star, label: 'Certificates', sub: 'Plus template', doc: 'certificate' },
      { icon: Mail, label: 'Leave letter', sub: 'From a Word file', doc: 'letter' },
    ],
  },
  {
    id: 'advocates',
    who: 'Advocates',
    short: 'Advocates',
    icon: Scale,
    line: 'Affidavits, agreements and notices, edited and signed as PDFs, printed at the court.',
    doc: 'affidavit',
    tasks: [
      { icon: FileLock, label: 'Affidavit', sub: 'Ready format', doc: 'affidavit' },
      { icon: KeyRound, label: 'Rent agreement', sub: 'Edit, sign, print', doc: 'agreement' },
      { icon: FileCheck, label: 'Client’s PDF', sub: 'Highlight and stamp', doc: 'notice' },
    ],
  },
  {
    id: 'government',
    who: 'Government offices',
    short: 'Govt. offices',
    icon: Landmark,
    line: 'Office notices, application forms and copies, even where there is no printer on the desk.',
    doc: 'notice',
    tasks: [
      { icon: Megaphone, label: 'Office notice', sub: 'From a Word file', doc: 'notice' },
      { icon: FileCheck, label: 'Scanned form', sub: 'Scan → PDF', doc: 'scan' },
      { icon: Mail, label: 'Letter copy', sub: 'Print anywhere', doc: 'letter' },
    ],
  },
  {
    id: 'police',
    who: 'Police stations',
    short: 'Police',
    icon: ShieldCheck,
    line: 'Copies of forms and notices on the move, from a printer that fits in a bag.',
    doc: 'scan',
    tasks: [
      { icon: FileCheck, label: 'Form copy', sub: 'Scan → PDF', doc: 'scan' },
      { icon: Megaphone, label: 'Public notice', sub: 'A4, ready format', doc: 'notice' },
      { icon: IdCard, label: 'ID photos', sub: '8 on one sheet', doc: 'idphotos' },
    ],
  },
  {
    id: 'shops',
    who: 'Shopkeepers',
    short: 'Shops',
    icon: Store,
    line: 'Price labels, a poster for the window and, when needed, a GST bill.',
    doc: 'bill',
    tasks: [
      { icon: Tag, label: 'Price labels', sub: 'Labels sheet', doc: 'labels' },
      { icon: Megaphone, label: 'Offer poster', sub: 'Canvas', doc: 'poster' },
      { icon: Receipt, label: 'GST bill', sub: 'When a customer asks', doc: 'bill' },
    ],
  },
  {
    id: 'tattoo',
    who: 'Tattoo artists',
    short: 'Tattoo',
    icon: PenTool,
    line: 'Stencils at true size, mirrored, on stencil paper, straight from a design.',
    doc: 'stencil',
    tasks: [
      { icon: PenTool, label: 'Stencil', sub: 'Mirrored, 1:1', doc: 'stencil' },
      { icon: Sticker, label: 'Flash sheet', sub: 'Canvas', doc: 'poster' },
      { icon: FileCheck, label: 'Consent form', sub: 'PDF, signed', doc: 'scan' },
    ],
  },
  {
    id: 'home',
    who: 'Families',
    short: 'Home',
    icon: Home,
    line: 'Resumes, marriage biodata, passport photos and the odd vehicle sale letter.',
    doc: 'biodata',
    tasks: [
      { icon: User, label: 'Resume', sub: 'Plus template', doc: 'resume' },
      { icon: Heart, label: 'Marriage biodata', sub: 'With photo', doc: 'biodata' },
      { icon: Car, label: 'Vehicle sale', sub: 'Agreement format', doc: 'agreement' },
    ],
  },
];

export const persona = (id: string) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];

export const CONVERTER_LIST = [
  { kind: 'word' as const, title: 'Word → PDF', body: 'Letters, notices and assignments keep their layout on A4.' },
  { kind: 'md' as const, title: 'Markdown → PDF', body: 'Headings, lists, checkboxes and code become a clean page.' },
  { kind: 'image' as const, title: 'Image → PDF', body: 'Photos and screenshots fitted to A4, one or many per page.' },
  { kind: 'scan' as const, title: 'Scan → PDF', body: 'Photograph a page with the phone and get a straight, clean copy.' },
];

export const PLANS = {
  free: {
    name: 'Free',
    price: '₹0',
    note: 'With an account',
    points: ['Converters: Word, Markdown, Image, Scan → PDF', 'PDF editor and Canvas', 'Free templates and ready-made tools', 'Print to your A4 over Bluetooth', 'Limited use every month'],
  },
  plus: {
    name: 'Plus',
    price: 'Price soon',
    note: 'For people who print every day',
    points: ['Very high limits on every converter and editor', 'Premium templates in every section', 'Cloud sync between phone and website', 'Print from anywhere through your phone', 'Everything in Free'],
  },
};

export const PAPER_NOTE = {
  title: 'Thermal prints can fade.',
  body: 'Seznik printers use heat-sensitive paper. Everyday thermal paper can fade over time, faster in heat and sunlight. For documents that must last (office records, legal papers, certificates), print on Seznik long-life paper and store pages away from heat and sun.',
  short: 'Everyday thermal paper can fade over time. For records that must last, use Seznik long-life paper.',
};

export const PRINTER_FACTS = [
  { k: 'Paper', v: '216 mm', d: 'Full-width A4 thermal sheets' },
  { k: 'Sharpness', v: '8 dots/mm', d: 'About 200 dpi' },
  { k: 'Ink', v: 'None', d: 'Heat does the printing' },
  { k: 'Connection', v: 'Bluetooth', d: 'Phone app, or Chrome and Edge on a computer' },
];

export const PRINTER_MODELS = [
  {
    id: 'lite' as const,
    name: 'A4 Lite',
    family: 'A80',
    line: 'Dark grey and compact. The everyday A4 that lives in a bag.',
    points: ['216 mm thermal paper, full A4 pages', '8 dots per mm (about 200 dpi)', 'Bluetooth: phone app and Chrome or Edge on a computer'],
  },
  {
    id: 'hd' as const,
    name: 'A4 HD',
    family: 'TEJ / Y50',
    line: 'White, for the desk and the counter.',
    points: ['216 mm thermal paper, full A4 pages', '8 dots per mm (about 200 dpi)', 'Bluetooth: phone app and Chrome or Edge on a computer'],
  },
];
