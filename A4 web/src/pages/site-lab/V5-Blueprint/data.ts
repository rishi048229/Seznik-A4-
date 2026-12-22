/** V5 "Blueprint": real Seznik copy and counts, taken from the current site and the app's own lists. */
import {
  Bluetooth,
  BookOpen,
  Cloud,
  CloudOff,
  FileDown,
  FileText,
  Heart,
  IdCard,
  Laptop,
  Lock,
  Maximize2,
  Package,
  PenTool,
  Printer,
  Receipt,
  RefreshCw,
  Scale,
  Smartphone,
  Tag,
  type LucideIcon,
} from 'lucide-react';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { TOOL_COUNT } from '~/tools';

import type { Callout } from './drawings';

export const COUNTS = {
  tools: TOOL_COUNT,
  agreements: AGREEMENT_DOCS.length,
  labels: LABEL_PRESETS.length,
  papers: PAPER_TYPES.length,
  kids: KIDS_TOOLS.filter((tool) => !tool.href).length,
  study: STUDY_TOOLS.filter((tool) => !tool.href).length,
};

export const PRINTABLES: { label: string; note: string; icon: LucideIcon }[] = [
  { label: 'GST bills', note: 'Tax invoice, bill of supply, estimate', icon: Receipt },
  { label: 'Resumes', note: 'Clean one-page layouts', icon: FileText },
  { label: 'Rent agreements', note: `${AGREEMENT_DOCS.length} legal formats`, icon: Scale },
  { label: 'Shipping labels', note: 'Address stickers, barcodes', icon: Package },
  { label: 'Big posters', note: 'Across 4, 9 or 16 sheets', icon: Maximize2 },
  { label: 'Kids worksheets', note: 'Tracing, maths, colouring', icon: BookOpen },
  { label: 'Passport photos', note: 'And both sides of an ID', icon: IdCard },
  { label: 'Marriage biodata', note: 'Ready-made formats', icon: Heart },
  { label: 'Price tags', note: 'With MRP and barcodes', icon: Tag },
  { label: 'Your own designs', note: 'Canvas, true to size', icon: PenTool },
  { label: 'PDFs from WhatsApp', note: 'Notes, forms, tickets', icon: FileDown },
];

export const HERO_CALLOUTS: Callout[] = [
  { n: '01', title: 'Power key', sub: 'Green ring when ready', at: [0.105, 0.27], label: [30, 6], side: 'l', via: [[49.4, 6]] },
  { n: '02', title: 'Bluetooth + battery', sub: 'Pairs with phone or PC', at: [0.86, 0.3], label: [170, 6], side: 'r', via: [[146.1, 6]] },
  { n: '03', title: 'Paper slot', sub: 'Full A4, 216 mm wide', at: [0.145, 0.81], label: [30, 46], side: 'l', via: [[44, 46]] },
  { n: '04', title: 'Thermal head', sub: '8 heating dots per mm', at: [0.855, 0.81], label: [170, 46], side: 'r', via: [[156, 46]] },
  { n: '05', title: 'No ink, ever', sub: 'Heat turns paper black', at: [0.145, 1.75], label: [30, 63.5], side: 'l' },
  { n: '06', title: 'Line by line', sub: 'The page builds from the top', at: [0.855, 1.75], label: [170, 63.5], side: 'r' },
];

export const NO_INK = [
  { title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
];

export const CLOUD_POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: RefreshCw, title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { icon: Cloud, title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { icon: Lock, title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { icon: CloudOff, title: 'Or stay offline', body: '"This phone only" mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const ANYWHERE_STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Laptop, title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on the website, on a computer or on another phone.' },
  { icon: Cloud, title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { icon: Smartphone, title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { icon: Printer, title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const HOW_STEPS = [
  {
    title: 'Turn on and connect',
    body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once in Bluetooth settings, then tap Connect in Chrome or Edge.',
    icon: Bluetooth,
  },
  {
    title: 'Make or pick a page',
    body: 'Fill in a ready-made tool like a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.',
    icon: FileText,
  },
  {
    title: 'Tap Print',
    body: 'The page is turned into fine black dots and sent over Bluetooth. The printer heats them onto the paper and the sheet slides out.',
    icon: Printer,
  },
];

export const PLAN_ROWS: { label: string; free: boolean; plus: boolean }[] = [
  { label: 'Every tool and template', free: true, plus: true },
  { label: 'Unlimited printing on your Seznik', free: true, plus: true },
  { label: 'Works fully offline on your phone', free: true, plus: true },
  { label: 'Save PDFs and share on WhatsApp', free: true, plus: true },
  { label: 'Cloud sync between phone and website', free: false, plus: true },
  { label: 'Print from anywhere to your phone', free: false, plus: true },
  { label: 'AI assistant on your own Claude, Gemini or ChatGPT', free: false, plus: true },
  { label: 'Seznik MCP for Claude, ChatGPT and Cursor', free: false, plus: true },
  { label: 'Backup of documents, designs and photos', free: false, plus: true },
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  { q: 'Do I have to sign in?', a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync, printing from anywhere or the AI assistant, which are part of Seznik Plus.' },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. Jobs wait in its queue until the app is open and connected.',
  },
  {
    q: 'Does Seznik pay for the AI?',
    a: 'No. You connect your own Claude, Gemini or ChatGPT API key, and your provider bills you for what you use. Seznik has no AI key of its own. Plus includes up to 200 assistant messages a month.',
  },
  {
    q: 'What is the Seznik MCP?',
    a: 'A connector for AI apps like Claude, ChatGPT and Cursor. After you sign in and allow it, the AI can find your bills and customers, create and edit bills, and send a bill to your phone to print.',
  },
  { q: 'Can I print straight from my computer?', a: 'Yes. In Chrome or Edge on a computer, connect the printer from the Printer page over Bluetooth or a serial port. Every tool also has Print… and Save PDF for any printer the computer already uses.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'Which printers work?', a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.' },
];

/** The printer families the app supports (the only specs the current site states). */
export const FAMILIES = [
  { name: 'A4 Lite', family: 'A80', paper: '216 mm thermal A4', res: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth', finish: 'Charcoal' },
  { name: 'A4 HD', family: 'TEJ / Y50', paper: '216 mm thermal A4', res: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth', finish: 'White' },
  { name: 'Label printers', family: 'TSPL', paper: '100 mm labels', res: '8 dots/mm', link: 'Bluetooth', finish: '—' },
];
