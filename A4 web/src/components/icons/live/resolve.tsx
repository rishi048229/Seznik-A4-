import type { ReactNode } from 'react';

import * as g from '@/components/icons/glyphs';

import { Glyph, type IconProps } from '~/components/icons/glyph/Glyph';

export type LiveIconProps = Omit<IconProps, 'size'> & {
  /** Pixel size (width and height). Default 24. */
  size?: number;
};

export type LiveIcon = (props: LiveIconProps) => ReactNode;

/** `words` turns a chip's own status words into the glyph's states. */
function live(glyph: string, words: Record<string, string> = {}): LiveIcon {
  return function LiveGlyph({ className, state, ...props }) {
    return <Glyph source={glyph} className={className ? `li ${className}` : 'li'} state={state && (words[state] ?? state)} {...props} />;
  };
}

export const LiveAssistant = live(g.chat);
export const LiveCloud = live(g.cloud);
export const LiveCreate = live(g.create);
export const LiveDrive = live(g.drive);
export const LiveGeneric = live(g.page);
export const LivePrinter = live(g.printer, { on: 'idle' });
export const LiveSearch = live(g.search);
export const LiveSync = live(g.sync, { done: 'ok' });

/** One icon per subject of the studio (tools, tabs, use cases). */
export const LIVE_ICONS = {
  home: live(g.home),
  create: LiveCreate,
  printer: LivePrinter,
  canvas: live(g.canvas),
  pdf: live(g.filePdf),
  pdfEdit: live(g.docPen),
  convert: live(g.convert),
  merge: live(g.merge),
  split: live(g.split),
  compress: live(g.compress),
  kids: live(g.kids),
  study: live(g.gradCap),
  assistant: LiveAssistant,
  bills: live(g.receipt),
  salary: live(g.docRupee),
  cash: live(g.cash),
  rent: live(g.rent),
  jobs: live(g.clock),
  me: live(g.userCircle),
  tattoo: live(g.tattoo),
  stencil: live(g.stencil),
  labels: live(g.tag),
  bag: live(g.bag),
  store: live(g.store),
  scan: live(g.scan),
  photo: live(g.photo),
  office: live(g.briefcase),
  agreements: live(g.docSign),
  affidavit: live(g.docLock),
  key: live(g.key),
  vehicle: live(g.car),
  checks: live(g.checks),
  letter: live(g.mail),
  id: live(g.idPhoto),
  card: live(g.visitingCard),
  paper: live(g.ruled),
  roll: live(g.paperRoll),
  sheet: live(g.a4),
  qr: live(g.qr),
  map: live(g.blueprint),
  maze: live(g.maze),
  collage: live(g.collage),
  poster: live(g.poster),
  web: live(g.globe),
  extract: live(g.extractText),
  cards: live(g.invite),
  heart: live(g.heart),
  templates: live(g.tiles),
  award: live(g.certificate),
  trophy: live(g.trophy),
  pencil: live(g.pencil),
  eraser: live(g.eraser),
  search: LiveSearch,
  palette: live(g.palette),
  gift: live(g.gift),
  star: live(g.star),
  calc: live(g.calculator),
  atom: live(g.atom),
  flashcards: live(g.flashcards),
  question: live(g.docHelp),
  omr: live(g.bubbles),
  calendar: live(g.calendar),
  construction: live(g.hardHat),
  travel: live(g.plane),
  marketing: live(g.megaphone),
  chat: live(g.whatsapp),
  cloud: LiveCloud,
  signature: live(g.signature),
  todo: live(g.clipboard),
  mindmap: live(g.mindmap),
  charts: live(g.photos),
  clients: live(g.users),
  plan: live(g.notebook),
  word: live(g.fileWord),
  jpg: live(g.fileJpg),
  generic: LiveGeneric,
} satisfies Record<string, LiveIcon>;

export type LiveIconName = keyof typeof LIVE_ICONS;

/** Tool keys used in ~/studio/data (QUICK_ACTIONS, HOME_SECTIONS) and the use cases. */
const BY_KEY: Record<string, LiveIconName> = {
  document: 'pdf',
  pdf: 'pdf',
  canvas: 'canvas',
  photo: 'photo',
  bills: 'bills',
  shop: 'store',
  office: 'office',
  biodata: 'heart',
  agreements: 'agreements',
  cards: 'cards',
  kids: 'kids',
  study: 'study',
  eraser: 'eraser',
  scan: 'scan',
  extract: 'extract',
  id: 'id',
  paper: 'paper',
  text: 'qr',
  map: 'map',
  tattoo: 'tattoo',
  collage: 'collage',
  poster: 'poster',
  label: 'labels',
  labels: 'labels',
  web: 'web',
  store: 'bag',
  whatsapp: 'chat',
  card: 'card',
  rent: 'rent',
  salary: 'salary',
  templates: 'templates',
  resume: 'me',
  'rent-agreement': 'key',
  affidavit: 'affidavit',
  noc: 'checks',
  vehicle: 'vehicle',
  loan: 'cash',
  receipt: 'bills',
  leave: 'letter',
  'all-agreements': 'agreements',
  trace: 'pencil',
  maze: 'maze',
  wordsearch: 'search',
  colour: 'palette',
  stickers: 'star',
  party: 'gift',
  chores: 'trophy',
  maths: 'calc',
  qpaper: 'question',
  omr: 'omr',
  timetable: 'calendar',
  flash: 'flashcards',
  periodic: 'atom',
  cert: 'award',
  kcert: 'trophy',
  'pdf-word': 'word',
  'pdf-to-word': 'word',
  'pdf-images': 'jpg',
  'pdf-sign': 'signature',
  'plan-month': 'calendar',
  'plan-todo': 'todo',
  'plan-week': 'plan',
  'plan-habit': 'star',
  application: 'letter',
  mindmap: 'mindmap',
  kcharts: 'charts',
  tclients: 'clients',
  quote: 'bills',
  'c-bonafide': 'award',
  'c-experience': 'award',
  'c-taking-part': 'award',
  'c-employee': 'trophy',
  assistant: 'assistant',
  jobs: 'jobs',
  printer: 'printer',
  // use cases (~/studio/data USE_CASES ids)
  students: 'study',
  teachers: 'pencil',
  'shop-kit': 'store',
  'biodata-resume': 'heart',
  'office-on-the-go': 'scan',
  construction: 'construction',
  'id-photos': 'id',
  home: 'home',
  travel: 'travel',
  marketing: 'marketing',
  // store categories
  rolls: 'roll',
  printers: 'printer',
  extras: 'bag',
};

/** Route prefixes, most specific first. */
const BY_ROUTE: [RegExp, LiveIconName][] = [
  [/^\/workspace\/?$/, 'home'],
  [/^\/create\b/, 'create'],
  [/^\/assistant\b/, 'assistant'],
  [/^\/jobs\b/, 'jobs'],
  [/^\/(profile|me)\b/, 'me'],
  [/^\/(account|files)\b/, 'cloud'],
  [/^\/printer\b/, 'printer'],
  [/^\/pdf[-/]?edit|^\/pdf-editor\b/, 'pdfEdit'],
  [/merge\b/, 'merge'],
  [/^\/pdf\/split\b/, 'split'],
  [/^\/pdf\/compress\b/, 'compress'],
  [/^\/office\/salary-slip\b/, 'salary'],
  [/^\/tattoo\/(stencil|paper)\b/, 'stencil'],
  [/^\/kids\/maze\b/, 'maze'],
  [/^\/(convert|converters?)\b|to-pdf\b/, 'convert'],
  [/^\/(print|pdf)\b/, 'pdf'],
  [/^\/canvas\b/, 'canvas'],
  [/^\/(bills|invoice)\b/, 'bills'],
  [/^\/tattoo/, 'tattoo'],
  [/^\/kids\/colouring\b/, 'palette'],
  [/^\/kids\b/, 'kids'],
  [/^\/study\/maths\b/, 'calc'],
  [/^\/study\b/, 'study'],
  [/^\/labels\b/, 'labels'],
  [/^\/(store|cart)\b/, 'bag'],
  [/^\/shop/, 'store'],
  [/^\/office\/rent-receipt\b/, 'rent'],
  [/^\/office\/certificate\b/, 'award'],
  [/^\/office\/visiting-card\b/, 'card'],
  [/^\/office\b/, 'office'],
  [/^\/agreements\b/, 'agreements'],
  [/^\/scan\b/, 'scan'],
  [/^\/remove-handwriting\b/, 'eraser'],
  [/^\/extract\b/, 'extract'],
  [/^\/id-photos\b/, 'id'],
  [/^\/exam-photo\b/, 'signature'],
  [/^\/paper\b/, 'paper'],
  [/^\/notes\b/, 'qr'],
  [/^\/construction\b/, 'map'],
  [/^\/collage\b/, 'collage'],
  [/^\/poster\b/, 'poster'],
  [/^\/browser\b/, 'web'],
  [/^\/cards\b/, 'cards'],
  [/^\/biodata\b/, 'heart'],
  [/^\/resume\b/, 'me'],
  [/^\/templates\b/, 'templates'],
  [/^\/svg\b/, 'canvas'],
];

/** Last resort: words in the label. */
const BY_WORD: [RegExp, LiveIconName][] = [
  [/\bto pdf\b|convert/i, 'convert'],
  [/pdf edit|edit pdf/i, 'pdfEdit'],
  [/\bpdf\b|document/i, 'pdf'],
  [/canvas|design|svg/i, 'canvas'],
  [/photo|image|picture/i, 'photo'],
  [/scan/i, 'scan'],
  [/bill|invoice|receipt/i, 'bills'],
  [/label|sticker/i, 'labels'],
  [/tattoo|stencil/i, 'tattoo'],
  [/kid/i, 'kids'],
  [/study|exam|school/i, 'study'],
  [/template/i, 'templates'],
  [/agreement|affidavit|letter/i, 'agreements'],
  [/print/i, 'printer'],
];

/**
 * The live icon for a tool, tab or link: by its key, then its route, then words in its label. Anything new
 * (another engineer's tool, a route this map has never heard of) gets the generic page icon.
 */
export function liveIconFor(tool: { key?: string; to?: string; label?: string }): LiveIcon {
  const byKey = tool.key ? BY_KEY[tool.key] : undefined;
  if (byKey) return LIVE_ICONS[byKey];
  const path = tool.to?.split(/[?#]/)[0];
  if (path) {
    for (const [pattern, name] of BY_ROUTE) if (pattern.test(path)) return LIVE_ICONS[name];
  }
  if (tool.label) {
    for (const [pattern, name] of BY_WORD) if (pattern.test(tool.label)) return LIVE_ICONS[name];
  }
  return LiveGeneric;
}
