/** V6 "Bazaar Bright": real Seznik copy and counts, from the current site, the app's use cases and the tool lists. */
import {
  BookOpen,
  Bluetooth,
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

export const COUNTS = {
  tools: TOOL_COUNT,
  agreements: AGREEMENT_DOCS.length,
  labels: LABEL_PRESETS.length,
  papers: PAPER_TYPES.length,
  kids: KIDS_TOOLS.filter((tool) => !tool.href).length,
  study: STUDY_TOOLS.filter((tool) => !tool.href).length,
};

/** The sample bill used across the page: four kirana items, 5% and 18% GST, intra-state. */
export const BILL_ROWS = [
  { name: 'Basmati rice 5 kg', hi: 'बासमती चावल', hsn: '1006', qty: 2, rate: 540, gst: 5 },
  { name: 'Sunflower oil 1 L', hi: 'सूरजमुखी तेल', hsn: '1512', qty: 3, rate: 160, gst: 5 },
  { name: 'Toor dal 1 kg', hi: 'तूर दाल', hsn: '0713', qty: 2, rate: 148, gst: 0 },
  { name: 'Detergent 2 kg', hi: 'डिटर्जेंट', hsn: '3402', qty: 1, rate: 300, gst: 18 },
];
export const BILL = { taxable: 2156, tax: 132, total: 2288, words: 'Rupees Two Thousand Two Hundred Eighty Eight Only', no: 'INV/25-26/104' };

export const inr = (n: number, paise = false) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: paise ? 2 : 0, maximumFractionDigits: paise ? 2 : 0 });

export const SHOP_TYPES = [
  { hi: 'किराना', en: 'Kirana' },
  { hi: 'मेडिकल', en: 'Pharmacy' },
  { hi: 'ट्यूशन', en: 'Tuition' },
  { hi: 'दर्ज़ी', en: 'Tailor' },
  { hi: 'स्टेशनरी', en: 'Stationery' },
  { hi: 'हार्डवेयर', en: 'Hardware' },
  { hi: 'मोबाइल शॉप', en: 'Mobile shop' },
  { hi: 'बुटीक', en: 'Boutique' },
  { hi: 'क्लिनिक', en: 'Clinic' },
  { hi: 'ऑफ़िस', en: 'Office' },
];

export const PRINTABLES: { label: string; note: string; icon: LucideIcon; href: string }[] = [
  { label: 'GST bills', note: 'Tax invoice, bill of supply, estimate', icon: Receipt, href: '/bills' },
  { label: 'Price tags', note: 'MRP, % off and barcodes', icon: Tag, href: '/shop-kit' },
  { label: 'Rent agreements', note: `${AGREEMENT_DOCS.length} legal formats`, icon: Scale, href: '/agreements' },
  { label: 'Shipping labels', note: 'Address stickers, barcodes', icon: Package, href: '/labels' },
  { label: 'Big posters', note: 'Across 4, 9 or 16 sheets', icon: Maximize2, href: '/poster' },
  { label: 'Kids worksheets', note: 'Tracing, maths, colouring', icon: BookOpen, href: '/kids' },
  { label: 'Passport photos', note: 'And both sides of an ID', icon: IdCard, href: '/id-photos' },
  { label: 'Marriage biodata', note: 'English, Hindi or both', icon: Heart, href: '/biodata' },
  { label: 'Resumes', note: 'Fits on one page', icon: FileText, href: '/resume' },
  { label: 'Your own designs', note: 'Canvas, true to size', icon: PenTool, href: '/canvas' },
  { label: 'PDFs from WhatsApp', note: 'Notes, forms, tickets', icon: FileDown, href: '/print' },
];

export const CLOUD_POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: RefreshCw, title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { icon: Cloud, title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { icon: Lock, title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { icon: CloudOff, title: 'Or stay offline', body: '"This phone only" mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const ANYWHERE_STEPS: { icon: LucideIcon; hi: string; title: string; body: string }[] = [
  { icon: Laptop, hi: 'बनाइए', title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on the website, on a computer or on another phone.' },
  { icon: Cloud, hi: 'भेजिए', title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { icon: Smartphone, hi: 'पहुँचा', title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { icon: Printer, hi: 'छप गया', title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const HOW_STEPS = [
  {
    n: '१',
    title: 'Turn on and connect',
    body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once in Bluetooth settings, then tap Connect in Chrome or Edge.',
    icon: Bluetooth,
  },
  {
    n: '२',
    title: 'Make or pick a page',
    body: 'Fill in a ready-made tool like a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.',
    icon: FileText,
  },
  {
    n: '३',
    title: 'Tap Print',
    body: 'The page is turned into fine black dots and sent over Bluetooth. The printer heats them onto the paper and the sheet slides out.',
    icon: Printer,
  },
];

export const FREE_POINTS = ['Every tool and template', 'Unlimited printing on your Seznik', 'Works fully offline on your phone', 'Save PDFs and share on WhatsApp'];
export const PLUS_POINTS = [
  'Everything in Free',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT key',
  'Seznik MCP for Claude, ChatGPT and Cursor',
  'Backup of documents, designs and photos',
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  { q: 'Do I have to sign in?', a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync, printing from anywhere or the AI assistant, which are part of Seznik Plus.' },
  { q: 'Are the GST bills proper tax invoices?', a: 'Yes. Save your GSTIN and state once. Each bill gets HSN codes, the GST rate per item, CGST + SGST inside your state or IGST across states, the amount in words and a number per financial year. Composition dealers get a bill of supply.' },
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
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'Which printers work?', a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.' },
];

export const FAMILIES = [
  { name: 'A4 Lite', family: 'A80', paper: '216 mm thermal A4', res: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth', finish: 'Charcoal' },
  { name: 'A4 HD', family: 'TEJ / Y50', paper: '216 mm thermal A4', res: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth', finish: 'White' },
  { name: 'Label printers', family: 'TSPL', paper: '100 mm labels', res: '8 dots/mm', link: 'Bluetooth', finish: '—' },
];

export const AI_FACTS = [
  { k: 'Whose AI', v: 'Yours. Paste your own Claude, Gemini or ChatGPT API key. Seznik has no AI key and never pays for a model call.' },
  { k: 'Your key', v: 'Checked, then stored encrypted. You only ever see a short preview like sk-…abcd.' },
  { k: 'What it does', v: 'Makes and edits bills, looks up customers and documents, and shows each bill as a card with an A4 preview.' },
  { k: 'Printing', v: 'Never by the AI. Each bill card has a Print button that you tap.' },
  { k: 'How much', v: 'Up to 200 messages a month on Plus, in the phone app and on the website.' },
];

export const MCP_TOOLS = [
  ['search_documents', 'Find bills and documents'],
  ['get_document', 'Open one in full'],
  ['list_customers', 'Look up customers'],
  ['create_bill', 'Make a new GST bill'],
  ['update_bill', 'Change items, customer or status'],
  ['printer_status', 'Is the phone and printer ready?'],
  ['print_document', 'Send a bill to your phone to print'],
  ['get_print_job', 'Check if it printed'],
] as const;
