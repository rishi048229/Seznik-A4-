/**
 * (V4 copy.)
 * Real Seznik A4 content for this variation: counts come from the same lists the Studio and the phone app use,
 * copy is taken from the live site (Landing, Features, Printers, HowItWorks) and the assistant / MCP pages.
 */
import { STORE_PRODUCTS } from '@/constants/store';
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { ANDROID_APP_URL } from '~/site';
import { TOOL_COUNT, TOOL_SECTIONS } from '~/tools';

export { TOOL_SECTIONS };

export const COUNTS = {
  tools: TOOL_COUNT,
  kids: KIDS_TOOLS.filter((tool) => !tool.href).length,
  study: STUDY_TOOLS.filter((tool) => !tool.href).length,
  labels: LABEL_PRESETS.length,
  agreements: AGREEMENT_DOCS.length,
  paper: PAPER_TYPES.length,
};

export const APP_HREF = ANDROID_APP_URL || '/download';
export const PRINTER_PRODUCTS = STORE_PRODUCTS.filter((item) => item.category === 'a4' && item.id.startsWith('a4-') && !/rolls|sheets/.test(item.id));

export type DocKind = 'invoice' | 'resume' | 'agreement' | 'labels' | 'worksheet' | 'poster' | 'biodata' | 'photos' | 'tags' | 'canvas' | 'pdf' | 'ruled';

export const PRINTABLES: { label: string; kind: DocKind; note: string }[] = [
  { label: 'GST bills', kind: 'invoice', note: 'CGST, SGST or IGST' },
  { label: 'Resumes', kind: 'resume', note: 'Clean, one page' },
  { label: 'Rent agreements', kind: 'agreement', note: 'Ready to sign' },
  { label: 'Shipping labels', kind: 'labels', note: 'From your phone' },
  { label: 'Big posters', kind: 'poster', note: '4, 9 or 16 sheets' },
  { label: 'Kids worksheets', kind: 'worksheet', note: 'Tracing and maths' },
  { label: 'Passport photos', kind: 'photos', note: 'A full sheet' },
  { label: 'Marriage biodata', kind: 'biodata', note: 'Share or print' },
  { label: 'Price tags', kind: 'tags', note: 'For the counter' },
  { label: 'Your own designs', kind: 'canvas', note: 'Canvas, true to size' },
  { label: 'PDFs from WhatsApp', kind: 'pdf', note: 'Open and print' },
];

export const NO_INK = [
  { title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
];

export const BILLING_POINTS = [
  { title: 'Tax worked out', body: 'CGST and SGST, or IGST for another state. Totals add up as you type.' },
  { title: 'Shop kit', body: 'Price tags, shop signs and a UPI QR standee for the counter.' },
  { title: 'Office papers', body: 'Rent receipts, salary slips, certificates and visiting cards.' },
];

export const CLOUD_POINTS = [
  { title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { title: 'Or stay offline', body: '“This phone only” mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const ANYWHERE_STEPS = [
  { title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on the website, on a computer or on another phone.' },
  { title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const AI_POINTS = [
  { title: 'Your own AI', body: 'Connect Claude, Gemini or ChatGPT with an API key from your account. Seznik has no AI of its own.' },
  { title: '200 messages a month', body: 'Part of Plus. Chat in plain words and the assistant makes and edits your bills.' },
  { title: 'Real bills', body: 'Saved to Bills, with CGST/SGST or IGST worked out, and ready to print in one tap.' },
];

export const MCP_POINTS = [
  { title: 'Claude, ChatGPT and Cursor', body: 'Add the Seznik connector to the AI app you already use.' },
  { title: 'Approve once', body: 'The app opens a Seznik page. Sign in and press Allow. Nothing else to set up.' },
  { title: 'Make and print', body: 'Ask it to create, find or edit a bill, then send it to your printer.' },
];

export const HOW_STEPS = [
  { title: 'Turn on and connect', body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once, then tap Connect in Chrome or Edge.' },
  { title: 'Make or pick a page', body: 'Fill in a ready-made tool like a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.' },
  { title: 'Tap Print', body: 'The page is turned into fine black dots and sent over Bluetooth. The printer heats them onto the paper. No ink anywhere.' },
];

export const FREE_POINTS = ['Every tool and template', 'Unlimited printing on your Seznik', 'Works fully offline on your phone', 'Save PDFs and share on WhatsApp'];
export const PLUS_POINTS = [
  'Everything in Free',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT · 200 messages a month',
  'Seznik MCP for Claude, ChatGPT and Cursor',
  'Backup of documents, designs and photos',
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  { q: 'Do I have to sign in?', a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync, printing from anywhere or the AI features, which are part of Seznik Plus.' },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. Jobs wait in its queue until the app is open and connected.',
  },
  { q: 'Which AI does the assistant use?', a: 'Your own. Connect Claude, Gemini or ChatGPT with an API key from your account. Seznik has no AI of its own. The assistant is part of Plus, with 200 messages a month.' },
  { q: 'What is the Seznik MCP connector?', a: 'A connector for AI apps. Add it in Claude, ChatGPT or Cursor, approve on a Seznik page, and the AI can create, find, edit and print your bills. It needs Plus.' },
  { q: 'Can I print straight from my computer?', a: 'Yes. In Chrome or Edge on a computer, pair the printer in Bluetooth settings and connect from the Printer page. Every tool also has Print… and Save PDF for any printer the computer already uses.' },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'Which printers work?', a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.' },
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

/** The only specs the live Printers page states. */
export const SPEC_ROWS: { label: string; lite: string; hd: string }[] = [
  { label: 'Family', lite: 'A80', hd: 'TEJ / Y50' },
  { label: 'Paper', lite: '216 mm thermal, full A4', hd: '216 mm thermal, full A4' },
  { label: 'Resolution', lite: '8 dots/mm ≈ 200 dpi', hd: '8 dots/mm ≈ 200 dpi' },
  { label: 'Ink', lite: 'None, ever', hd: 'None, ever' },
  { label: 'Phone app', lite: 'Bluetooth', hd: 'Bluetooth' },
  { label: 'Computer', lite: 'Chrome or Edge', hd: 'Chrome or Edge' },
  { label: 'Finish', lite: 'Dark', hd: 'White' },
];

export const CONNECT_WAYS = [
  { title: 'Phone app', tag: 'Android · Bluetooth', body: 'Tap Connect and pick your printer. The app recognises it by its Bluetooth name and sets the page width for it.' },
  { title: 'Website, direct', tag: 'Chrome or Edge', body: 'Pair the printer once in your computer’s Bluetooth settings (or plug in USB), then tap Connect on the Printer page. Nothing to install.' },
  { title: 'From anywhere', tag: 'Seznik Plus', body: 'Send a page from the website or another phone. Your phone with the app picks it up and prints it.' },
  { title: 'Any other printer', tag: 'Print… / Save PDF', body: 'Every tool also opens the normal print dialog, so any printer your computer already uses works, or keep a PDF.' },
];
