/**
 * Real Seznik A4 copy and counts for this variation, taken from the live site (Landing, Features, Printers,
 * HowItWorks) and the backend docs for the assistant and the MCP connector. Counts come from the same lists
 * the app uses, so they stay true.
 */
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS } from '@/lib/tools/registry';
import { TOOL_COUNT, TOOL_SECTIONS } from '~/tools';

export { KIDS_SECTIONS, STUDY_SECTIONS, TOOL_SECTIONS };

export const COUNTS = {
  tools: TOOL_COUNT,
  agreements: AGREEMENT_DOCS.length,
  labels: LABEL_PRESETS.length,
  paper: PAPER_TYPES.length,
  kids: KIDS_TOOLS.filter((tool) => !tool.href).length,
  study: STUDY_TOOLS.filter((tool) => !tool.href).length,
};

export const KIDS_SAMPLES = KIDS_TOOLS.filter((tool) => !tool.href).map((tool) => tool.title);
export const STUDY_SAMPLES = STUDY_TOOLS.filter((tool) => !tool.href).map((tool) => tool.title);
export const AGREEMENT_TITLES = AGREEMENT_DOCS.map((doc) => doc.title);

export const LINKS = {
  download: '/download',
  signIn: '/auth',
  signUp: '/auth/sign-up',
  studio: '/studio',
  assistant: '/assistant',
  printer: '/printer',
  store: '/store',
  storePrinters: '/store?cat=printers',
  mcpGuide: '/mcp.md',
};

export type DocKind = 'invoice' | 'resume' | 'agreement' | 'label' | 'poster' | 'worksheet' | 'photos' | 'biodata' | 'tags' | 'design' | 'pdf';

export const PRINTABLES: { label: string; kind: DocKind; note: string }[] = [
  { label: 'GST bills', kind: 'invoice', note: 'CGST, SGST, UPI QR' },
  { label: 'Resumes', kind: 'resume', note: 'Clean, one page' },
  { label: 'Rent agreements', kind: 'agreement', note: 'Fill in the blanks' },
  { label: 'Shipping labels', kind: 'label', note: 'Address stickers' },
  { label: 'Big posters', kind: 'poster', note: '4, 9 or 16 sheets' },
  { label: 'Kids worksheets', kind: 'worksheet', note: 'Tracing, maths' },
  { label: 'Passport photos', kind: 'photos', note: 'One sheet, many' },
  { label: 'Marriage biodata', kind: 'biodata', note: 'Ready to share' },
  { label: 'Price tags', kind: 'tags', note: 'For the shelf' },
  { label: 'Your own designs', kind: 'design', note: 'Canvas, true size' },
  { label: 'PDFs from WhatsApp', kind: 'pdf', note: 'Notes, tickets' },
];

export const NO_INK = [
  { title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
];

export const BILLING_POINTS = [
  { title: 'GST bills in a minute', body: 'Add your shop once. Each bill fills in GSTIN, HSN, CGST and SGST, the total in words and a UPI QR for payment.' },
  { title: `${AGREEMENT_DOCS.length} agreement and letter formats`, body: 'Rent agreements, affidavits, NOCs, money receipts, leave and resignation letters. Fill the blanks, print, sign.' },
  { title: 'Office papers', body: 'Rent receipts, salary slips, certificates and visiting cards, from the same saved details.' },
  { title: 'Shop kit', body: 'Price tags, shop signs and a UPI QR standee for the counter.' },
];

export const CLOUD_POINTS = [
  { title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { title: 'Or stay offline', body: '“This phone only” mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const SYNC_ITEMS = ['GST bill #104', 'Resume, final', 'Shop labels', 'Class 3 worksheet'];

export const ANYWHERE_STEPS = [
  { title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on this website, on a computer or on another phone.' },
  { title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const ANYWHERE_NOTE =
  'Seznik Cloud (part of Plus) signed in on both, and the Seznik A4 app open on the phone that is connected to the printer. Jobs sent while the phone is away wait in its queue.';

export const AI_PROVIDERS = ['Claude', 'Gemini', 'ChatGPT'];
export const MCP_APPS = ['Claude', 'ChatGPT', 'Cursor'];

export const AI_POINTS = [
  { title: 'Your own AI, not ours', body: 'Connect your own Claude, Gemini or ChatGPT key. Seznik has no AI of its own and never pays for, or resells, a model call.' },
  { title: 'Makes real bills', body: 'Ask in plain words. It creates and edits bills, looks up customers and past documents, and shows each bill with an A4 preview.' },
  { title: 'You press Print', body: 'The assistant never prints by itself. Every bill card has a Print button that uses your phone or the website, as usual.' },
  { title: '200 messages a month', body: 'Included with Plus. Your key is stored encrypted and is never shown again, only a short preview like sk-…abcd.' },
];

export const MCP_POINTS = [
  { title: 'Works in the apps you use', body: 'Add Seznik to Claude, ChatGPT or Cursor. Those apps can then create, edit and print your bills from the chat.' },
  { title: 'Connect with one prompt', body: 'Paste the setup guide into your AI app, sign in to Seznik once, and approve the connection.' },
];

export const CHAT = {
  ask: 'Make a GST bill for Sharma Traders: 20 notebooks at ₹45 and 5 pens at ₹10. 18% GST.',
  tool: 'Created INV/25-26/007',
  reply: 'Done. Bill INV/25-26/007 for Sharma Traders, ₹1,121.00 with GST. Tap Print to send it to your Seznik.',
};

export const BILL = {
  shop: 'Gupta General Store',
  gstin: '07ABCDE1234F1Z5',
  no: 'INV/25-26/007',
  date: '22 Dec 2026',
  customer: 'Sharma Traders',
  items: [
    { name: 'Notebook, 200 pages', hsn: '4820', qty: 20, rate: 45 },
    { name: 'Gel pen, blue', hsn: '9608', qty: 5, rate: 10 },
  ],
};
export const BILL_SUBTOTAL = BILL.items.reduce((sum, item) => sum + item.qty * item.rate, 0);
export const BILL_TAX = Math.round(BILL_SUBTOTAL * 0.09 * 100) / 100;
export const BILL_TOTAL = BILL_SUBTOTAL + BILL_TAX * 2;

export function rupees(value: number, decimals = false) {
  return '₹' + value.toLocaleString('en-IN', { minimumFractionDigits: decimals ? 2 : 0, maximumFractionDigits: 2 });
}

export const CORNERS = [
  {
    id: 'kids',
    title: 'Kids corner',
    count: KIDS_TOOLS.filter((tool) => !tool.href).length,
    unit: 'sheets',
    body: 'Tracing, puzzles, colouring, charts, crafts and routines. Letters in English and Hindi.',
    href: '/kids',
  },
  {
    id: 'study',
    title: 'Study',
    count: STUDY_TOOLS.filter((tool) => !tool.href).length,
    unit: 'sheets',
    body: `Worksheets, exam papers, planners and ${PAPER_TYPES.length} kinds of ruled and graph paper.`,
    href: '/study',
  },
  {
    id: 'labels',
    title: 'Labels',
    count: LABEL_PRESETS.length,
    unit: 'sizes',
    body: 'Sticker sheets, round labels, serial numbers and barcodes, on A4 or the label printer.',
    href: '/labels',
  },
  {
    id: 'canvas',
    title: 'Canvas',
    count: 0,
    unit: '',
    body: 'Design anything on A4, labels or cards. Text, photos, shapes, QR codes and barcodes, printed true to size.',
    href: '/canvas',
  },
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
  'AI assistant on your own Claude, Gemini or ChatGPT (200 messages a month)',
  'Seznik MCP connector for Claude, ChatGPT and Cursor',
  'Backup of documents, designs and photos',
];
export const PLANS_FOOT = 'If a plan ends, your data stays yours: you can still open, export and print everything on your phone.';

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  {
    q: 'Do I have to sign in?',
    a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync, printing from anywhere or the AI assistant, which are part of Seznik Plus.',
  },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. The app needs to be open and connected to the printer; jobs wait in its queue until then.',
  },
  {
    q: 'Which AI does the assistant use?',
    a: 'Yours. You connect your own Claude, Gemini or ChatGPT key, and usage is billed by that provider to your account. Seznik has no AI key and never pays for or resells model calls. Plus includes 200 assistant messages a month.',
  },
  {
    q: 'What is the Seznik MCP connector?',
    a: 'A way for AI apps like Claude, ChatGPT and Cursor to work with your Seznik account. Once connected, you can ask them to create, edit and print bills from the chat.',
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
    a: 'In “This phone only” mode nothing leaves your phone. With cloud sync, your pages are stored in your Seznik account; you can export everything or delete your account from the app or website.',
  },
  {
    q: 'Which printers work?',
    a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.',
  },
];

export type PrinterId = 'a4-lite' | 'a4-hd';

export const PRINTERS: {
  id: PrinterId;
  name: string;
  short: string;
  family: string;
  src: string;
  aspect: number;
  slot: { y: number; x0: number; x1: number };
  finish: string;
  tagline: string;
  forWho: string[];
}[] = [
  {
    id: 'a4-lite',
    name: 'Seznik A4 Lite',
    short: 'A4 Lite',
    family: 'A80 family',
    src: '/printers/a4-lite.webp',
    aspect: 2000 / 459,
    slot: { y: 0.81, x0: 0.145, x1: 0.855 },
    finish: 'Dark',
    tagline: 'Seznik’s A4 thermal printer for bills, documents, homework and designs.',
    forWho: ['Shop counters and billing', 'Students and homework', 'Carrying in a bag'],
  },
  {
    id: 'a4-hd',
    name: 'Seznik A4 HD',
    short: 'A4 HD',
    family: 'TEJ / Y50 family',
    src: '/printers/a4-hd.webp',
    aspect: 2000 / 655,
    slot: { y: 0.765, x0: 0.117, x1: 0.883 },
    finish: 'White',
    tagline: 'Seznik’s A4 HD thermal printer, with the same full-width A4 pages.',
    forWho: ['Office desks and landlords', 'Agreements, resumes and letters', 'Designs, posters and stencils'],
  },
];

/** The only specs the site states (from the Printers page). */
export const SPECS: { label: string; lite: string; hd: string }[] = [
  { label: 'Family', lite: 'A80', hd: 'TEJ / Y50' },
  { label: 'Paper', lite: '216 mm thermal, full A4', hd: '216 mm thermal, full A4' },
  { label: 'Resolution', lite: '8 dots/mm ≈ 200 dpi', hd: '8 dots/mm ≈ 200 dpi' },
  { label: 'Connection', lite: 'Bluetooth', hd: 'Bluetooth' },
  { label: 'Ink', lite: 'None, ever', hd: 'None, ever' },
  { label: 'Finish', lite: 'Dark', hd: 'White' },
];

export const LABEL_FAMILY = { name: 'Label printers (TSPL)', paper: '100 mm labels', resolution: '8 dots/mm', link: 'Bluetooth' };

export const CONNECT_WAYS = [
  { title: 'Phone app', body: 'Android. Tap Connect, pick your printer by its Bluetooth name. The app recognises the model and sets the page width.', tag: 'Bluetooth' },
  { title: 'Website, direct', body: 'Chrome or Edge on Windows, macOS, Linux or ChromeOS can talk to the printer over Bluetooth or a USB serial port. Nothing to install.', tag: 'Bluetooth · USB' },
  { title: 'From anywhere', body: 'Make the page on any browser or phone, send it to your phone, and the app prints it on its printer. Part of Plus.', tag: 'Plus' },
];

export const PAPER = [
  { title: 'Thermal A4 sheets', body: 'Everyday sheets, long-life paper for records, fan-fold stacks, sticker sheets and tattoo stencil paper.', href: '/store?cat=paper' },
  { title: 'Rolls and labels', body: '57 mm and 80 mm billing rolls for receipt printers, and label rolls for label printers.', href: '/store?cat=rolls' },
];

export const PAPER_TIPS = ['Keep printed pages away from heat.', 'Store them out of direct sun so they don’t fade.', 'Print looks light? Turn up the darkness before printing.', 'Page came out blank? Thermal paper prints on its coated side only.'];

export const HEAD_FACTS = [
  { title: 'A row of tiny heaters', body: 'The print head spans the page with a line of heating dots: 8 in every millimetre, over 1,600 across the sheet.' },
  { title: 'Paper that darkens with heat', body: 'Thermal paper has a coating that turns black where it is warmed. That coating does the job ink would.' },
  { title: 'Line after line', body: 'A small motor pulls the paper past the head. For every line, the right dots fire, and the page builds up from the top.' },
];

/* ---------- Features page ---------- */

export const STUDIO_FEATURES = [
  { title: 'See the A4 page as you type', body: 'Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises.' },
  { title: 'Save as PDF', body: 'Pick “Save as PDF” in the print dialog to keep a copy or send it on WhatsApp or email.' },
  { title: 'Ready formats', body: 'Fill in the blanks for GST bills, rent agreements, resumes and marriage biodata.' },
  { title: 'Big posters', body: 'Print one picture across 4, 9 or 16 A4 sheets and glue them into a poster.' },
  { title: 'ID & passport photos', body: 'Passport-size photos on one sheet, or both sides of an ID card on one page.' },
  { title: 'Text from photos', body: 'Photo of a page in, editable text out. Then fix a line and print it again.' },
  { title: 'Recent jobs', body: 'Your last prints stay in this browser, so printing again is one tap.' },
  { title: 'Light and dark', body: 'Easy on the eyes at night. It follows your device, or pick one yourself.' },
  { title: 'Phone or computer', body: 'The Studio works in the browser on your phone, tablet or computer. Nothing to install.' },
];

export const COMPARE: { label: string; note?: string; web: boolean; app: boolean }[] = [
  { label: 'All the Studio tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Works fully offline', web: false, app: true },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];

export const DATA_MODES = [
  {
    title: 'Offline: this device only',
    body: 'The default. Bills, designs and settings are saved on the phone or in the browser you are using. No account, and the app sends nothing to a server.',
  },
  {
    title: 'Cloud: signed in and synced',
    body: 'Sign in with email, Google or a mobile number. Saved bills, Canvas designs, shop details and settings follow you between the phone app and this website. You can download or delete it all.',
  },
];

export const AUDIENCES = [
  { title: 'Shops & small business', body: 'GST bills, price tags, shop signs and a UPI QR standee for the counter.' },
  { title: 'Students', body: 'Notes and assignments from WhatsApp, printed right before class.' },
  { title: 'Online sellers', body: 'Shipping labels and address stickers, straight from your phone.' },
  { title: 'Offices & landlords', body: 'Rent agreements, receipts, salary slips and certificates in minutes.' },
  { title: 'Job seekers', body: 'A clean resume and a marriage biodata, ready to share or print.' },
  { title: 'Tattoo artists', body: 'Thermal stencils at your station. Mirrored and true to size, in the phone app.' },
  { title: 'Home & kids', body: 'Colouring pages, charts, stickers and ruled paper for homework.' },
];
