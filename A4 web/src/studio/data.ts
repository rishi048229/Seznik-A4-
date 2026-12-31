import { LABEL_PAPER } from '@/lib/paper-features';
import {
  Cloud,
  Atom,
  Banknote,
  BatteryFull,
  Bluetooth,
  Briefcase,
  Brush,
  Calculator,
  Car,
  CheckCheck,
  Clock,
  Construction,
  Copy,
  Expand,
  Combine,
  FileLock,
  FilePen,
  FileText,
  Flame,
  Gift,
  Globe,
  Hand,
  Heart,
  House,
  IdCard,
  Image,
  Images,
  KeyRound,
  Laugh,
  LayoutGrid,
  Mail,
  MailOpen,
  Map,
  Medal,
  Megaphone,
  MessageCircle,
  NotebookPen,
  Palette,
  Pencil,
  Plane,
  QrCode,
  Receipt,
  Ribbon,
  ScanLine,
  School,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Trophy,
  Type,
  User,
  Zap,
  type LucideIcon,
  ExtractText,
  PosterIcon,
  CollageIcon,
  VisitingCard,
  RentReceipt,
  DocRupee,
  IdPhoto,
  CashIcon,
  Maze,
  RuledPaper,
  FileQuestion,
  OmrSheet,
  CalendarDays,
  Flashcards,
} from '~/components/icons/glyph';

/**
 * The phone app's Studio, as data: tabs, the + menu, the home sections and the use cases.
 * Copied from src/app/(tabs)/index.tsx, src/lib/quick-actions.ts and src/constants/use-cases.ts
 * (those import React Native, so the web keeps its own copy). Routes point at the web pages;
 * where the app has a phone-only screen the web route says so on the page it opens.
 */

export type Tone = 'mint' | 'peach' | 'lilac' | 'sun' | 'sky';

export type StudioItem = { key: string; label: string; icon: LucideIcon; to: string; tag?: string };

export type StudioSection = { title: string; caption: string; tone: Tone; items: StudioItem[] };

/** Home is grouped by what people are doing; each group is a row or two of small round icons. */
export const HOME_SECTIONS: StudioSection[] = [
  {
    title: 'Print & scan',
    caption: 'Files, links, photos',
    tone: 'mint',
    items: [
      { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, to: '/print?from=whatsapp' },
      { key: 'scan', label: 'Scan & sign', icon: ScanLine, to: '/scan' },
      { key: 'extract', label: 'Extract text', icon: ExtractText, to: '/extract' },
      { key: 'web', label: 'Webpage', icon: Globe, to: '/browser' },
      { key: 'poster', label: 'Big poster', icon: PosterIcon, to: '/poster' },
      { key: 'collage', label: 'Collage', icon: CollageIcon, to: '/collage' },
      ...(LABEL_PAPER ? [{ key: 'label', label: 'Labels', icon: Tag, to: '/labels' }] : []),
      { key: 'canvas', label: 'Canvas', icon: Brush, to: '/canvas' },
      { key: 'text', label: 'Notes & QR', icon: QrCode, to: '/notes' },
    ],
  },
  {
    title: 'PDF & Convert',
    caption: 'Edit PDFs, Word and photos to PDF',
    tone: 'sky',
    items: [
      { key: 'pdf-edit', label: 'Edit PDF', icon: FilePen, to: '/pdf/edit', tag: 'New' },
      { key: 'pdf-word', label: 'Word to PDF', icon: FileText, to: '/pdf/word', tag: 'New' },
      { key: 'pdf-images', label: 'Images to PDF', icon: Images, to: '/pdf/images', tag: 'New' },
      { key: 'pdf-merge', label: 'Merge PDFs', icon: Combine, to: '/pdf/merge' },
      { key: 'cloud-files', label: 'Cloud files', icon: Cloud, to: '/files', tag: 'New' },
      { key: 'pdf-all', label: 'All PDF tools', icon: LayoutGrid, to: '/pdf' },
    ],
  },
  {
    title: 'Business',
    caption: 'Bills, shop, office',
    tone: 'peach',
    items: [
      { key: 'bills', label: 'GST bills', icon: Receipt, to: '/bills' },
      { key: 'shop', label: 'Shop kit', icon: Store, to: '/shop-kit' },
      { key: 'office', label: 'Office forms', icon: Briefcase, to: '/office', tag: 'New' },
      { key: 'card', label: 'Visiting card', icon: VisitingCard, to: '/office/visiting-card', tag: 'New' },
      { key: 'rent', label: 'Rent receipt', icon: RentReceipt, to: '/office/rent-receipt' },
      { key: 'salary', label: 'Salary slip', icon: DocRupee, to: '/office/salary-slip' },
      { key: 'map', label: 'Site plans', icon: Map, to: '/construction' },
      { key: 'templates', label: 'Templates', icon: LayoutGrid, to: '/templates' },
    ],
  },
  {
    title: 'Personal',
    caption: 'Life’s paperwork',
    tone: 'lilac',
    items: [
      { key: 'biodata', label: 'Marriage biodata', icon: Heart, to: '/biodata', tag: 'New' },
      { key: 'resume', label: 'Resume', icon: User, to: '/resume', tag: 'New' },
      { key: 'cards', label: 'Cards & invites', icon: MailOpen, to: '/cards', tag: 'New' },
      { key: 'id', label: 'ID & passport', icon: IdPhoto, to: '/id-photos' },
    ],
  },
  {
    title: 'Agreements & letters',
    caption: 'Legal formats, ready to sign',
    tone: 'sun',
    items: [
      { key: 'rent-agreement', label: 'Rent agreement', icon: KeyRound, to: '/agreements/rent-agreement', tag: 'New' },
      { key: 'affidavit', label: 'Affidavit', icon: FileLock, to: '/agreements/general-affidavit', tag: 'New' },
      { key: 'noc', label: 'NOC', icon: CheckCheck, to: '/agreements/noc-landlord' },
      { key: 'vehicle', label: 'Vehicle sale', icon: Car, to: '/agreements/vehicle-sale' },
      { key: 'loan', label: 'Loan / pro-note', icon: Banknote, to: '/agreements/loan-agreement' },
      { key: 'receipt', label: 'Money receipt', icon: CashIcon, to: '/agreements/money-receipt' },
      { key: 'leave', label: 'Leave letter', icon: Mail, to: '/agreements/leave-application' },
      { key: 'all-agreements', label: 'All formats', icon: Images, to: '/agreements' },
    ],
  },
  {
    title: 'Kids',
    caption: 'Play and learn',
    tone: 'peach',
    items: [
      { key: 'kids', label: 'Kids corner', icon: Laugh, to: '/kids', tag: 'New' },
      { key: 'trace', label: 'Tracing', icon: Pencil, to: '/kids/abc-tracing', tag: 'New' },
      { key: 'maze', label: 'Mazes', icon: Maze, to: '/kids/maze', tag: 'New' },
      { key: 'wordsearch', label: 'Word search', icon: Search, to: '/kids/word-search', tag: 'New' },
      { key: 'colour', label: 'Colouring', icon: Palette, to: '/kids/colouring' },
      { key: 'stickers', label: 'Stickers', icon: Star, to: '/kids/stickers' },
      { key: 'party', label: 'Party kit', icon: Gift, to: '/kids/party-kit', tag: 'New' },
      { key: 'chores', label: 'Reward chart', icon: Trophy, to: '/kids/chores', tag: 'New' },
    ],
  },
  {
    title: 'Study',
    caption: 'School, exams, notes',
    tone: 'sky',
    items: [
      { key: 'study', label: 'Study hub', icon: School, to: '/study', tag: 'New' },
      { key: 'maths', label: 'Maths sheets', icon: Calculator, to: '/study/maths', tag: 'New' },
      { key: 'paper', label: 'Ruled & graph', icon: RuledPaper, to: '/paper' },
      { key: 'qpaper', label: 'Question paper', icon: FileQuestion, to: '/study/question-paper', tag: 'New' },
      { key: 'omr', label: 'OMR sheet', icon: OmrSheet, to: '/study/omr', tag: 'New' },
      { key: 'timetable', label: 'Timetable', icon: CalendarDays, to: '/study/timetable', tag: 'New' },
      { key: 'flash', label: 'Flashcards', icon: Flashcards, to: '/study/flashcards', tag: 'New' },
      { key: 'periodic', label: 'Periodic table', icon: Atom, to: '/study/periodic', tag: 'New' },
    ],
  },
  {
    title: 'Fun & certificates',
    caption: 'Awards and tattoos',
    tone: 'sun',
    items: [
      { key: 'cert', label: 'Certificate', icon: Ribbon, to: '/office/certificate' },
      { key: 'kcert', label: 'Kids award', icon: Medal, to: '/kids/kids-certificate', tag: 'New' },
      { key: 'tattoo', label: 'Fun tattoos', icon: Sparkles, to: '/tattoos' },
      { key: 'document', label: 'Homework PDF', icon: FileText, to: '/print' },
    ],
  },
];

export type QuickAction = { key: string; label: string; hint: string; icon: LucideIcon; to: string };

/** The + menu, in the app's order (most used first). "From WhatsApp" is phone-only, so the web leaves it out. */
export const QUICK_ACTIONS: QuickAction[] = [
  { key: 'document', label: 'PDF & Docs', hint: 'PDF, photos, text files', icon: FileText, to: '/print' },
  { key: 'canvas', label: 'Canvas design', hint: 'Lay out your own page', icon: Brush, to: '/canvas' },
  { key: 'pdf-tools', label: 'PDF & Convert', hint: 'Edit, sign, Word / images to PDF', icon: FilePen, to: '/pdf' },
  { key: 'photo', label: 'Photo', hint: 'From this device', icon: Image, to: '/print?photo=1' },
  { key: 'bills', label: 'GST bills', hint: 'Invoices, UPI QR', icon: Receipt, to: '/bills' },
  { key: 'shop', label: 'Shop kit', hint: 'Price tags, signs, UPI QR', icon: Store, to: '/shop-kit' },
  { key: 'office', label: 'Office forms', hint: 'Rent, salary, certificates', icon: Briefcase, to: '/office' },
  { key: 'biodata', label: 'Biodata & resume', hint: 'Marriage biodata, CV', icon: User, to: '/biodata' },
  { key: 'agreements', label: 'Agreements', hint: 'Rent, affidavit, NOC, letters', icon: FileLock, to: '/agreements' },
  { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen, to: '/cards' },
  { key: 'kids', label: 'Kids corner', hint: 'Tracing, mazes, party kits', icon: Laugh, to: '/kids' },
  { key: 'study', label: 'Study', hint: 'Worksheets, exams, notes', icon: School, to: '/study' },
  { key: 'scan', label: 'Scan & sign', hint: 'Camera or photos, crop by hand', icon: ScanLine, to: '/scan' },
  { key: 'extract', label: 'Extract text', hint: 'Text from a photo or PDF', icon: Type, to: '/extract' },
  { key: 'id', label: 'ID & passport', hint: 'Photos & card copies', icon: IdCard, to: '/id-photos' },
  { key: 'paper', label: 'Paper & sheets', hint: 'Ruled, grid, tracing', icon: NotebookPen, to: '/paper' },
  { key: 'text', label: 'Notes & QR', hint: 'Text, QR, barcodes', icon: Pencil, to: '/notes' },
  { key: 'map', label: 'Site plans', hint: 'Construction maps', icon: Map, to: '/construction' },
  { key: 'tattoo', label: 'Tattoo studio', hint: 'Stencils & flash', icon: Sparkles, to: '/tattoos' },
  { key: 'collage', label: 'Collage', hint: 'Up to 9 photos', icon: Images, to: '/collage' },
  { key: 'poster', label: 'Poster', hint: 'Big, across sheets', icon: Expand, to: '/poster' },
  ...(LABEL_PAPER ? [{ key: 'label', label: 'Labels', hint: 'Sticker sheets, 34 sizes', icon: Tag, to: '/labels' }] : []),
  { key: 'web', label: 'Webpage', hint: 'Paste text or open a link', icon: Globe, to: '/browser' },
  { key: 'store', label: 'Seznik Shop', hint: 'Paper, rolls, printers', icon: ShoppingBag, to: '/store' },
];

/* ---------- Use cases ---------- */

export type UseCaseGroup = 'work' | 'study' | 'creative' | 'home';
export type UseCaseTint = 'mint' | 'peach' | 'grey';

export type UseCase = {
  id: string;
  title: string;
  who: string;
  pitch: string;
  bullets: [string, string, string];
  icon: LucideIcon;
  tint: UseCaseTint;
  groups: UseCaseGroup[];
  actions: { label: string; to: string }[];
};

export const USE_CASE_GROUPS: { key: 'all' | UseCaseGroup; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'work', label: 'Work' },
  { key: 'study', label: 'Study' },
  { key: 'creative', label: 'Creative' },
  { key: 'home', label: 'Home' },
];

export const USE_CASES: UseCase[] = [
  {
    id: 'tattoo',
    title: 'Tattoo stencils',
    who: 'Tattoo artists',
    pitch: 'Clean thermal stencils at your station, no stencil machine needed.',
    bullets: ['Print flash designs as ready stencils', "Turn a client's photo into line art", 'Mirrored and true to size in cm'],
    icon: Brush,
    tint: 'peach',
    groups: ['creative', 'work'],
    actions: [
      { label: 'Browse flash', to: '/tattoos' },
      { label: 'Photo to stencil', to: '/tattoo/stencil' },
    ],
  },
  {
    id: 'students',
    title: 'Notes and assignments',
    who: 'Students',
    pitch: 'Print the PDF your friend sent on WhatsApp, right before class.',
    bullets: ['Notes, assignments and study PDFs', 'Graph and ruled paper on demand', 'Print in the library, hostel or bus'],
    icon: School,
    tint: 'mint',
    groups: ['study'],
    actions: [{ label: 'Print paper', to: '/paper' }],
  },
  {
    id: 'teachers',
    title: 'Worksheets for little ones',
    who: 'Teachers and parents',
    pitch: 'Fresh practice sheets in seconds, as many copies as the class needs.',
    bullets: ['Letter and number tracing sheets', 'Maths practice for any level', 'Homework sheets for tomorrow'],
    icon: Pencil,
    tint: 'mint',
    groups: ['study', 'home'],
    actions: [
      { label: 'Tracing sheets', to: '/kids/abc-tracing' },
      { label: 'Maths practice', to: '/study/maths' },
    ],
  },
  {
    id: 'whatsapp',
    title: 'Print from WhatsApp',
    who: 'Everyone',
    pitch: 'Got a PDF or photo on WhatsApp? On the phone app, share it to A4 Print and it prints.',
    bullets: ['Photos, PDFs, Word and Excel files', 'Many photos at once, 1, 2 or 4 a page', 'On a computer: save it, then pick it here'],
    icon: MessageCircle,
    tint: 'mint',
    groups: ['work', 'home', 'study'],
    actions: [{ label: 'Print a file', to: '/print?from=whatsapp' }],
  },
  {
    id: 'shop',
    title: 'GST bills at the counter',
    who: 'Shop owners',
    pitch: 'Proper GST invoices with a UPI QR, printed in seconds.',
    bullets: ['CGST/SGST or IGST worked out for you', 'Customer scans the bill to pay by UPI', 'Saved bills stay in this browser'],
    icon: Receipt,
    tint: 'peach',
    groups: ['work'],
    actions: [
      { label: 'Make a bill', to: '/bills' },
      { label: 'Your business', to: '/bills/business' },
    ],
  },
  {
    id: 'shop-kit',
    title: 'Shop kit',
    who: 'Kirana, medical and retail shops',
    pitch: 'Price tags, offer posters, signs and a UPI pay standee for your counter.',
    bullets: ['Price tags with MRP and % off', 'Hindi and English shop signs', 'Scan-to-pay UPI QR standee'],
    icon: Store,
    tint: 'mint',
    groups: ['work'],
    actions: [
      { label: 'Open shop kit', to: '/shop-kit' },
      { label: 'Price tags', to: '/shop/price-tags' },
    ],
  },
  {
    id: 'biodata-resume',
    title: 'Biodata & resume',
    who: 'Job seekers and families',
    pitch: 'A neat marriage biodata or a one-page resume, typed in and printed in a minute.',
    bullets: ['Biodata in English, Hindi or both, with photo', 'Resume layouts that fit on one page', 'Your details are saved for next time'],
    icon: User,
    tint: 'peach',
    groups: ['home', 'work'],
    actions: [
      { label: 'Marriage biodata', to: '/biodata' },
      { label: 'Resume', to: '/resume' },
    ],
  },
  {
    id: 'office',
    title: 'Office forms',
    who: 'Landlords, small offices, schools',
    pitch: 'Rent receipts, salary slips, certificates and visiting cards without Word.',
    bullets: ['Rent receipts for many months at once', 'Salary slip with net pay in words', '10 visiting cards on one A4 sheet'],
    icon: Briefcase,
    tint: 'mint',
    groups: ['work'],
    actions: [
      { label: 'Open office forms', to: '/office' },
      { label: 'Visiting cards', to: '/office/visiting-card' },
    ],
  },
  {
    id: 'agreements',
    title: 'Agreements & letters',
    who: 'Tenants, landlords, families',
    pitch: 'Rent agreements, affidavits, NOCs and letters in proper format, printed ready to sign.',
    bullets: ['Rent agreement with stamp-paper space', 'Affidavits, NOCs and money receipts', 'Leave, resignation and authority letters'],
    icon: FileLock,
    tint: 'grey',
    groups: ['home', 'work'],
    actions: [
      { label: 'Rent agreement', to: '/agreements/rent-agreement' },
      { label: 'All formats', to: '/agreements' },
    ],
  },
  {
    id: 'cards',
    title: 'Cards & invitations',
    who: 'Birthdays, pujas, weddings',
    pitch: 'Invitations, greeting cards and thank-you notes, folded or flat, ready to hand out.',
    bullets: ['Birthday, puja, wedding and party invites', 'Fold-in-half greeting cards', 'Your words, date and venue filled in'],
    icon: MailOpen,
    tint: 'peach',
    groups: ['home', 'creative'],
    actions: [{ label: 'Make a card', to: '/cards' }],
  },
  {
    id: 'kids',
    title: 'Kids corner',
    who: 'Parents and teachers',
    pitch: 'Colouring pages, name stickers and learning charts for the fridge or the classroom.',
    bullets: ['Colouring pages for a rainy afternoon', 'Name stickers for books and bottles', 'Alphabet, numbers and times-table charts'],
    icon: Laugh,
    tint: 'mint',
    groups: ['study', 'home'],
    actions: [
      { label: 'Open kids corner', to: '/kids' },
      { label: 'Colouring', to: '/kids/colouring' },
    ],
  },
  {
    id: 'office-on-the-go',
    title: 'Office on the go',
    who: 'Field sales and consultants',
    pitch: 'Scan, sign and print contracts at the client, wherever that is.',
    bullets: ['Scan papers with your camera', 'Pull out the text and edit it', 'Print a fresh copy to sign on the spot'],
    icon: Briefcase,
    tint: 'grey',
    groups: ['work'],
    actions: [
      { label: 'Scan a page', to: '/scan' },
      { label: 'Extract text', to: '/extract' },
    ],
  },
  {
    id: 'construction',
    title: 'Site plans to scale',
    who: 'Site engineers and contractors',
    pitch: 'Big drawings on the site, printed to scale across A4 sheets.',
    bullets: ['Floor plans and drawings to scale', 'Large plans split across sheets', 'A fresh copy when the old one tears'],
    icon: Construction,
    tint: 'grey',
    groups: ['work'],
    actions: [{ label: 'Print a plan', to: '/construction' }],
  },
  {
    id: 'id-photos',
    title: 'ID and photo copies',
    who: 'Everyone, for every form',
    pitch: 'No more running to the xerox shop for one more copy.',
    bullets: ['Aadhaar and PAN, front and back on one page', 'Passport-size photos on a sheet', 'Copies for bank, school and office forms'],
    icon: IdCard,
    tint: 'mint',
    groups: ['home', 'work'],
    actions: [{ label: 'Copy an ID', to: '/id-photos' }],
  },
  {
    id: 'home',
    title: 'Home and family',
    who: 'Home and family',
    pitch: 'Little things for the house: memories, posters and recipes.',
    bullets: ['Photo collages for the fridge', "Big posters for the kids' room", 'Recipes pasted from a website'],
    icon: House,
    tint: 'peach',
    groups: ['home', 'creative'],
    actions: [
      { label: 'Make a collage', to: '/collage' },
      { label: 'Poster', to: '/poster' },
    ],
  },
  {
    id: 'travel',
    title: 'On the road',
    who: 'Travellers and delivery',
    pitch: 'It runs on battery, so it prints in the car, van or station.',
    bullets: ['Boarding passes and train tickets', 'Order slips and return forms', 'Text pasted from any website'],
    icon: Plane,
    tint: 'grey',
    groups: ['work', 'home'],
    actions: [
      { label: 'Print a webpage', to: '/browser' },
    ],
  },
  {
    id: 'marketing',
    title: 'Flyers and menus',
    who: 'Events and small business',
    pitch: 'Get the word out today with flyers, menus and QR codes.',
    bullets: ['Flyers for a sale or an event', "Menus for today's specials", 'QR codes for UPI, Wi-Fi or your shop'],
    icon: Megaphone,
    tint: 'peach',
    groups: ['work', 'creative'],
    actions: [
      { label: 'Create', to: '/notes' },
      { label: 'Templates', to: '/templates' },
    ],
  },
];

export const NO_INK_BENEFITS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Flame, title: 'No ink or toner, ever', body: 'Heat draws on thermal paper, so there are no cartridges to buy or dry out.' },
  { icon: Hand, title: 'Palm-size', body: 'Small enough for a bag, a drawer or a shop counter.' },
  { icon: BatteryFull, title: 'Runs on battery', body: 'Print where there is no plug point.' },
  { icon: Bluetooth, title: 'Bluetooth', body: 'Pairs with your phone or computer. No cables, no Wi-Fi setup.' },
  { icon: Zap, title: 'A4 in seconds', body: 'Tap print and the page is in your hand.' },
];

export const STUDIO_TABS: { to: string; label: string; icon: LucideIcon; match: (path: string) => boolean }[] = [
  { to: '/studio', label: 'Home', icon: House, match: (path) => path === '/studio' },
  { to: '/tattoos', label: 'Tattoos', icon: Sparkles, match: (path) => path === '/tattoos' || path.startsWith('/tattoo/') },
  { to: '/jobs', label: 'Jobs', icon: Clock, match: (path) => path === '/jobs' },
  { to: '/profile', label: 'Me', icon: User, match: (path) => path === '/profile' },
];

