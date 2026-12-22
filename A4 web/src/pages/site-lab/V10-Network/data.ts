/** Real Seznik A4 copy and counts for V10 "Connected Network" (from the current site, src/pages/site/*). */
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { LABEL_PRESETS } from '@/lib/printables/labels';
import { PAPER_TYPES } from '@/lib/printables/paper';
import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS } from '@/lib/tools/registry';
import { TOOL_COUNT } from '~/tools';

export { TOOL_COUNT };
export const KIDS_COUNT = KIDS_TOOLS.filter((tool) => !tool.href).length;
export const STUDY_COUNT = STUDY_TOOLS.filter((tool) => !tool.href).length;
export const LABEL_COUNT = LABEL_PRESETS.length;
export const PAPER_COUNT = PAPER_TYPES.length;
export const AGREEMENT_COUNT = AGREEMENT_DOCS.length;

/** Kids and study sheets grouped the same way as the app. */
export const KIDS_GROUPS = KIDS_SECTIONS.map((section) => ({
  title: section.title,
  hint: section.hint,
  tools: KIDS_TOOLS.filter((tool) => tool.section === section.id && !tool.href).map((tool) => tool.title),
})).filter((group) => group.tools.length > 0);

export const STUDY_GROUPS = STUDY_SECTIONS.map((section) => ({
  title: section.title,
  hint: section.hint,
  tools: STUDY_TOOLS.filter((tool) => tool.section === section.id && !tool.href).map((tool) => tool.title),
})).filter((group) => group.tools.length > 0);

export const PRINTABLES = [
  'Kids worksheets',
  'Name stickers',
  'Times tables',
  'GST bills',
  'Colouring pages',
  'Resumes',
  'Shipping labels',
  'Rent agreements',
  'Star charts',
  'Big posters',
  'Passport photos',
  'Marriage biodata',
  'Price tags',
  'PDFs from WhatsApp',
];

export const ANYWHERE_STEPS = [
  { title: 'Make it anywhere', body: 'Fill a bill, a resume or a Canvas design on the website, on a computer or on another phone.' },
  { title: 'Send to your phone', body: 'Tap Send to phone. The page goes through your Seznik account to the phone signed in to it.' },
  { title: 'Phone picks it up', body: 'The Seznik A4 app shows the print job and keeps it in a queue until it can print.' },
  { title: 'Seznik prints it', body: 'The app prints the page on the printer it is connected to. No ink, true A4.' },
];

export const CLOUD_POINTS = [
  { title: 'Real-time sync', body: 'Save a bill on the phone and it shows up on the website moments later, and the other way round.' },
  { title: 'Backed up to your account', body: 'Documents, Canvas designs, photos, settings and recent prints are kept in your Seznik account.' },
  { title: 'Your data, your control', body: 'See your signed-in devices, sign out everywhere, export everything or delete your account.' },
  { title: 'Or stay offline', body: '“This phone only” mode keeps everything on the phone and sends nothing. Printing works the same.' },
];

export const HOW_STEPS = [
  {
    title: 'Turn on and connect',
    body: 'Switch on your Seznik printer. In the phone app, tap Connect and pick it. On a computer, pair it once, then tap Connect in Chrome or Edge on the website.',
  },
  {
    title: 'Make or pick a page',
    body: 'Fill in a ready-made tool like a worksheet, a GST bill or a resume, or drop in your own PDF or photo. The A4 preview shows exactly what will print.',
  },
  {
    title: 'Tap Print',
    body: 'The page is turned into fine black dots and sent to the printer. It heats them onto the paper and the sheet slides out. No ink anywhere.',
  },
];

export const FREE_POINTS = ['Every tool and template', 'Unlimited printing on your Seznik', 'Works fully offline on your phone', 'Save PDFs and share on WhatsApp'];
export const PLUS_POINTS = [
  'Everything in Free',
  'Cloud sync between phone and website',
  'Print from anywhere to your phone',
  'AI assistant on your own Claude, Gemini or ChatGPT',
  'Seznik MCP for Claude, ChatGPT and Cursor',
  'Backup of documents, designs and photos',
];

export const FAQ = [
  { q: 'Do I need ink or toner?', a: 'No. Seznik printers print with heat on thermal paper, so there is nothing to refill.' },
  {
    q: 'Do I have to sign in?',
    a: 'No. The app works fully on your phone without an account. Sign in only if you want cloud sync, printing from anywhere or the AI assistant, which are part of Seznik Plus.',
  },
  {
    q: 'How does printing from anywhere work?',
    a: 'Make or open a page on the website (or on another phone signed in to your account) and tap Send to phone. Your phone with the Seznik A4 app receives the job and prints it on the printer it is connected to. The app needs to be open and connected; jobs wait in its queue until then.',
  },
  {
    q: 'Whose AI does the assistant use?',
    a: 'Yours. You connect your own Claude, Gemini or ChatGPT key in the app or on the website. Seznik has no AI key of its own, and your key is stored encrypted. Plus includes 200 assistant messages a month.',
  },
  {
    q: 'Can the AI print by itself?',
    a: 'No. The assistant makes and edits bills and shows them as cards with an A4 preview. You tap Print. With the Seznik MCP, apps like Claude, ChatGPT and Cursor can send a bill to your phone to print.',
  },
  {
    q: 'Can I print straight from my computer?',
    a: 'Yes. In Chrome or Edge on a computer, pair the printer and connect from the Printer page. Every tool also has Print and Save PDF for any printer the computer already uses.',
  },
  { q: 'Does it work on iPhone?', a: 'iPhone browsers cannot reach Bluetooth printers. You can still make pages on the website and send them to an Android phone with the app, or save a PDF.' },
  { q: 'Which printers work?', a: 'The Seznik A4 Lite and A4 HD print full A4 pages. Seznik label printers work for labels too. The app picks the right setup when it connects.' },
];

/** Printer families the app supports: the only specs the site states. */
export const FAMILIES = [
  { name: 'A4 Lite', family: 'A80 family', paper: '216 mm wide', resolution: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth' },
  { name: 'A4 HD', family: 'TEJ / Y50 family', paper: '216 mm wide', resolution: '8 dots/mm ≈ 200 dpi', link: 'Bluetooth' },
  { name: 'Label printers', family: 'TSPL', paper: '100 mm labels', resolution: '8 dots/mm', link: 'Bluetooth' },
];

export const COMPARE = [
  { label: 'All the Studio tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];
