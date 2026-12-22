/**
 * Real Seznik A4 copy for the V7 variation, taken from the live site (Landing, Features, Printers,
 * HowItWorks) and the assistant / MCP docs. Counts come from the same registries the app uses.
 */
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS } from '@/lib/tools/registry';
import { TOOL_COUNT, TOOL_SECTIONS } from '~/tools';

export { TOOL_COUNT, TOOL_SECTIONS };

export const KIDS_COUNT = KIDS_TOOLS.filter((tool) => !tool.href).length;
export const STUDY_COUNT = STUDY_TOOLS.filter((tool) => !tool.href).length;
export const AGREEMENT_COUNT = AGREEMENT_DOCS.length;
export const LABEL_COUNT = LABEL_PRESETS.length;
export const PAPER_COUNT = PAPER_TYPES.length;
export const KIDS_GROUPS = KIDS_SECTIONS.map((s) => s.title);
export const STUDY_GROUPS = STUDY_SECTIONS.map((s) => s.title);
export const AGREEMENT_TITLES = AGREEMENT_DOCS.map((d) => d.title);

export type DocKind = 'bill' | 'resume' | 'agreement' | 'label' | 'poster' | 'worksheet' | 'photo' | 'biodata' | 'tag' | 'design' | 'pdf';

export const PRINTABLES: { label: string; kind: DocKind; note: string }[] = [
  { label: 'GST bills', kind: 'bill', note: 'CGST, SGST, IGST worked out' },
  { label: 'Resumes', kind: 'resume', note: 'Clean, one-page layouts' },
  { label: 'Rent agreements', kind: 'agreement', note: `${AGREEMENT_DOCS.length} legal formats` },
  { label: 'Shipping labels', kind: 'label', note: 'Address stickers, barcodes' },
  { label: 'Big posters', kind: 'poster', note: 'Across 4, 9 or 16 sheets' },
  { label: 'Kids worksheets', kind: 'worksheet', note: 'Tracing, maths, puzzles' },
  { label: 'Passport photos', kind: 'photo', note: 'A full sheet, cut and go' },
  { label: 'Marriage biodata', kind: 'biodata', note: 'Ready to share or print' },
  { label: 'Price tags', kind: 'tag', note: 'For the shop shelf' },
  { label: 'Your own designs', kind: 'design', note: 'Canvas: text, photos, QR' },
  { label: 'PDFs from WhatsApp', kind: 'pdf', note: 'Notes, tickets, forms' },
];

export const NO_INK = [
  { title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
];

export const HOW_STEPS = [
  {
    title: 'Turn on and connect',
    body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once in Bluetooth settings, then tap Connect in Chrome or Edge on this website.',
  },
  {
    title: 'Make or pick a page',
    body: 'Fill in a ready-made tool like a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.',
  },
  {
    title: 'Tap Print',
    body: 'The page is turned into fine black dots and sent over Bluetooth. The printer heats them onto the paper and the sheet slides out. No ink anywhere.',
  },
];

export const FREE_POINTS = ['Every tool and template', 'Unlimited printing on your Seznik', 'Works fully offline on your phone', 'Save PDFs and share on WhatsApp'];
export const PLUS_POINTS = [
  'Everything in Free',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT · 200 messages a month',
  'Seznik MCP: Claude, ChatGPT and Cursor make and print bills',
  'Backup of documents, designs and photos',
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  {
    q: 'Do I have to sign in?',
    a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync or printing from anywhere, which are part of Seznik Plus.',
  },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. The app needs to be open and connected to the printer; jobs wait in its queue until then.',
  },
  {
    q: 'Which AI does the assistant use?',
    a: 'Your own. Connect a Claude, Gemini or ChatGPT API key and the assistant runs on it. Seznik has no AI key of its own. The assistant is part of Plus, with 200 messages a month, and it never prints by itself: you tap Print on the bill it makes.',
  },
  {
    q: 'What is the Seznik MCP?',
    a: 'A connector that lets AI apps such as Claude, ChatGPT and Cursor create, edit and print your bills. Add it once, sign in with your Seznik Plus account and press Allow.',
  },
  {
    q: 'Can I print straight from my computer?',
    a: 'Yes. In Chrome or Edge on a computer, pair the printer in Bluetooth settings and connect from the Printer page. Every tool also has Print… and Save PDF for any printer the computer already uses.',
  },
  {
    q: 'Does it work on iPhone?',
    a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.',
  },
  {
    q: 'What happens to my data?',
    a: 'In "This phone only" mode nothing leaves your phone. With cloud sync, your pages are stored in your Seznik account; you can export everything or delete your account from the app or website.',
  },
  {
    q: 'Which printers work?',
    a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.',
  },
];

export const PRINTERS = [
  {
    id: 'a4-lite' as const,
    name: 'Seznik A4 Lite',
    short: 'A4 Lite',
    family: 'A80 family',
    src: '/printers/a4-lite.webp',
    aspect: 2000 / 459,
    slot: { y: 0.81, x0: 0.145, x1: 0.855 },
    body: 'Dark',
    tagline: 'Seznik’s A4 thermal printer for bills, documents, homework and designs.',
    forWho: 'The counter and the bag',
    forBody: 'A slim, dark bar that lives next to the till or travels in a backpack. Bills at the counter, receipts on a delivery run, notes before class.',
    forList: ['Shops and small business', 'Delivery and field work', 'Students on the move'],
  },
  {
    id: 'a4-hd' as const,
    name: 'Seznik A4 HD',
    short: 'A4 HD',
    family: 'TEJ / Y50 family',
    src: '/printers/a4-hd.webp',
    aspect: 2000 / 655,
    slot: { y: 0.765, x0: 0.117, x1: 0.883 },
    body: 'White',
    tagline: 'Seznik’s A4 HD thermal printer, with the same full-width A4 pages.',
    forWho: 'The desk and the home',
    forBody: 'A white body that sits quietly on a desk or a shelf. Agreements and letters at the office, worksheets and colouring pages at home.',
    forList: ['Offices and landlords', 'Homes with kids', 'Tattoo stations and studios'],
  },
];

export const SPEC_ROWS: { label: string; lite: string; hd: string }[] = [
  { label: 'Family', lite: 'A80', hd: 'TEJ / Y50' },
  { label: 'Paper', lite: '216 mm thermal, full A4', hd: '216 mm thermal, full A4' },
  { label: 'Resolution', lite: '8 dots/mm ≈ 200 dpi', hd: '8 dots/mm ≈ 200 dpi' },
  { label: 'Ink', lite: 'None, ever', hd: 'None, ever' },
  { label: 'Connection', lite: 'Bluetooth', hd: 'Bluetooth' },
  { label: 'Phone app', lite: 'Yes, Android', hd: 'Yes, Android' },
  { label: 'Website direct print', lite: 'Chrome or Edge', hd: 'Chrome or Edge' },
  { label: 'Body', lite: 'Dark', hd: 'White' },
];

export const COMPARE: { label: string; note?: string; web: boolean; app: boolean }[] = [
  { label: 'All the Studio tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];

export const CLOUD_POINTS = [
  { title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { title: 'Or stay offline', body: '"This phone only" mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const ANYWHERE_STEPS = [
  { title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on this website, on a computer or on another phone.' },
  { title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const AI_PROVIDERS = [
  { id: 'claude', name: 'Claude', mark: 'C' },
  { id: 'gemini', name: 'Gemini', mark: 'G' },
  { id: 'chatgpt', name: 'ChatGPT', mark: 'O' },
];

export const MCP_APPS = ['Claude', 'ChatGPT', 'Cursor'];

export const FOOTER_COLS: { title: string; links: { label: string; to: string; page?: 'home' | 'features' | 'printers' }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', to: '/features', page: 'features' },
      { label: 'Printers', to: '/printers', page: 'printers' },
      { label: 'Studio', to: '/studio' },
      { label: 'Download the app', to: '/download' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'How it works', to: '/how-it-works' },
      { label: 'Use cases', to: '/use-cases' },
      { label: 'Support', to: '/support' },
      { label: 'Shop paper', to: '/store' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/about' },
      { label: 'Privacy', to: '/privacy' },
      { label: 'Terms', to: '/terms' },
      { label: 'Sign in', to: '/login' },
    ],
  },
];
