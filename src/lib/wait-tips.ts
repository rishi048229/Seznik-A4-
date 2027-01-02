/**
 * What people read while something opens: the name of the page that is coming, and one thing they can do with the app.
 * Shared by the phone app and the website. Only things that exist, and nothing about prices.
 */
export type WaitTip = { title: string; text: string };

/** The rough layout of a page: tools to pick from, a shelf of pictures, a form beside its page, or rows. */
export type PageShape = 'picker' | 'shelf' | 'editor' | 'rows';
export type WaitPage = { title: string | null; eyebrow: string | null; shape: PageShape; tips: readonly WaitTip[] };

/** How long one tip stays, in ms. Long enough to read two short lines. */
export const TIP_MS = 4200;

const PDF: WaitTip[] = [
  { title: 'Sign without printing', text: 'Draw your signature once and put it on any PDF.' },
  { title: 'Join files into one', text: 'Merge several PDFs, then drag the pages into order.' },
  { title: 'Photos become a PDF', text: 'Pick your pictures and get one clean A4 file.' },
];
const KIDS: WaitTip[] = [
  { title: 'Your child’s name to trace', text: 'Type a name and print it as a tracing sheet.' },
  { title: 'Colour your own photo', text: 'Turn a photo into an outline to colour in.' },
  { title: 'ABC and अ आ इ', text: 'Tracing sheets in English and Hindi.' },
];
const STUDY: WaitTip[] = [
  { title: 'A question paper in minutes', text: 'Add questions and marks, and print it on A4.' },
  { title: 'Practise with OMR sheets', text: 'Print bubble sheets before the real exam.' },
  { title: 'Any ruled paper', text: 'Lines, squares or graph paper, whenever you need it.' },
];
const LEGAL: WaitTip[] = [
  { title: 'Fill in, then print', text: 'Type the names and dates, and the words fall into place.' },
  { title: 'Check before you sign', text: 'The full page is shown before it prints.' },
  { title: 'Rent, NOC, affidavit', text: 'Start from a ready draft, not from a blank page.' },
];
const SHOP: WaitTip[] = [
  { title: 'GST bills that add up', text: 'Enter the items and the tax is worked out for you.' },
  { title: 'A UPI stand for the counter', text: 'Print your own QR code for payments.' },
  { title: 'Price tags for the shelf', text: 'Fill one sheet with tags and cut them out.' },
];
const TATTOO: WaitTip[] = [
  { title: 'A photo becomes a stencil', text: 'Turn any picture into clean lines for transfer paper.' },
  { title: 'Mirror it with one tap', text: 'So that it is the right way round on the skin.' },
];
const DESIGN: WaitTip[] = [
  { title: 'Start from a template', text: 'Change the words and keep the design.' },
  { title: 'Big posters on A4', text: 'Split one picture over many sheets and join them.' },
];
const STORE: WaitTip[] = [
  { title: 'Paper that fits your printer', text: 'Rolls, sheets and tattoo paper by Seznik.' },
  { title: 'You pay on Amazon', text: 'Pick it here. Amazon takes the order and brings it to you.' },
];
const ANY: WaitTip[] = [
  { title: 'ID photos at home', text: 'Passport size photos, several on one page.' },
  { title: 'Scan with your camera', text: 'Lay the paper down, and it becomes a straight PDF.' },
  { title: 'Print only the pages you need', text: 'Choose pages 2 to 5, or only the last one.' },
  { title: 'Keep a copy', text: 'Thermal prints fade in time. Save the PDF of important papers.' },
  PDF[0],
  SHOP[0],
  KIDS[1],
  STUDY[0],
  DESIGN[1],
];

/** For waits that belong to no section, such as opening a file. */
export const WAIT_TIPS: readonly WaitTip[] = ANY;

type Known = { title?: string; eyebrow?: string; shape: PageShape };
/** Section pages, with the title and small line they really have, so nothing moves when the page arrives. */
const PAGES: Record<string, Known> = {
  '/kids': { title: 'Kids corner', eyebrow: 'For little ones', shape: 'picker' },
  '/study': { title: 'Study', eyebrow: 'School and exams', shape: 'picker' },
  '/agreements': { title: 'Agreements & letters', eyebrow: 'Documents', shape: 'picker' },
  '/office': { title: 'Office forms', eyebrow: 'Work', shape: 'picker' },
  '/shop': { title: 'Shop kit', eyebrow: 'For your counter', shape: 'picker' },
  '/shop-kit': { title: 'Shop kit', eyebrow: 'For your counter', shape: 'picker' },
  '/store': { title: 'Seznik Shop', shape: 'shelf' },
  '/canvas': { title: 'Canvas', eyebrow: 'Design', shape: 'shelf' },
  '/templates': { title: 'Templates', shape: 'shelf' },
  '/tattoos': { shape: 'shelf' },
  '/workspace': { shape: 'shelf' },
  '/workspace/use-cases': { title: 'Use cases', eyebrow: 'Ideas', shape: 'shelf' },
  '/bills': { title: 'GST bills', shape: 'editor' },
  '/create': { shape: 'picker' },
  '/pdf': { title: 'PDF & Convert', shape: 'picker' },
  '/files': { title: 'Cloud files', shape: 'rows' },
  '/jobs': { shape: 'rows' },
  '/profile': { title: 'Me', shape: 'rows' },
  '/account': { title: 'Account', shape: 'rows' },
  '/account/ai': { title: 'Connect an AI app', shape: 'rows' },
  '/account/plus': { title: 'Plans', shape: 'shelf' },
  '/printer': { title: 'Printer', shape: 'rows' },
};

const TIPS: Record<string, readonly WaitTip[]> = {
  kids: KIDS,
  study: STUDY,
  paper: STUDY,
  agreements: LEGAL,
  shop: SHOP,
  'shop-kit': SHOP,
  bills: SHOP,
  office: SHOP,
  store: STORE,
  tattoo: TATTOO,
  tattoos: TATTOO,
  pdf: PDF,
  extract: PDF,
  canvas: DESIGN,
  templates: DESIGN,
};

/** The page that is opening at this website path. */
export function waitPage(path: string): WaitPage {
  const clean = path.replace(/[?#].*$/, '').replace(/(.)\/+$/, '$1');
  const known = PAGES[clean];
  return {
    title: known?.title ?? null,
    eyebrow: known?.eyebrow ?? null,
    shape: known?.shape ?? 'editor',
    tips: TIPS[clean.split('/')[1]] ?? ANY,
  };
}
