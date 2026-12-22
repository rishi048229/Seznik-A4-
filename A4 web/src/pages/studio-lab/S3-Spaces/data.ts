import {
  Atom,
  Award,
  Banknote,
  Brush,
  Calculator,
  Car,
  CheckCheck,
  CircleDot,
  CircleHelp,
  Clock,
  Copy,
  CreditCard,
  Expand,
  FileLock,
  FileText,
  Gift,
  Globe,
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
  Megaphone,
  Navigation,
  NotebookPen,
  Palette,
  Pencil,
  QrCode,
  Receipt,
  Ribbon,
  ScanLine,
  School,
  Search,
  Sparkles,
  Star,
  Store,
  Tag,
  Tags,
  Trophy,
  Type,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import type { Bill, BusinessProfile } from '@/lib/bills/types';

/* ------------------------------------------------------------------ spaces */

export type SpaceId = 'business' | 'office' | 'personal' | 'kids' | 'study';

export interface Space {
  id: SpaceId;
  name: string;
  /** Strong colour (fills, dots). */
  c: string;
  /** Text-safe ink on white (AA). */
  ink: string;
  /** Soft fill for chips and icon wells. */
  soft: string;
  /** Page tint behind everything. */
  tint: string;
  line: string;
  blurb: string;
  newLabel: string;
}

export const SPACES: Space[] = [
  { id: 'business', name: 'Business', c: '#16a34a', ink: '#15703a', soft: '#e3f4e8', tint: '#f4faf5', line: '#cfe9d7', blurb: 'Bills, shop kit and labels for the counter', newLabel: 'New bill' },
  { id: 'office', name: 'Office', c: '#2563eb', ink: '#1d4ed8', soft: '#e6edfd', tint: '#f5f8fe', line: '#d3defb', blurb: 'Receipts, slips, letters and agreements', newLabel: 'New form' },
  { id: 'personal', name: 'Personal', c: '#7c3aed', ink: '#6d28d9', soft: '#efe8fd', tint: '#f9f6fe', line: '#e1d5fb', blurb: 'Resume, biodata, photos and cards', newLabel: 'New document' },
  { id: 'kids', name: 'Kids', c: '#ea580c', ink: '#b9440a', soft: '#fdeadd', tint: '#fff8f3', line: '#f9d6bf', blurb: 'Worksheets, colouring, stickers and charts', newLabel: 'New worksheet' },
  { id: 'study', name: 'Study', c: '#0d9488', ink: '#0f766e', soft: '#dcf3f0', tint: '#f3fbfa', line: '#c4e8e3', blurb: 'Sheets, papers, OMR and flashcards', newLabel: 'New sheet' },
];

export const spaceOf = (id: SpaceId) => SPACES.find((s) => s.id === id) ?? SPACES[0];

/* ------------------------------------------------------------------- tools */

export interface Tool {
  key: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tag?: 'New' | 'Popular' | 'Plus';
}

export const TOOLS: Record<SpaceId, Tool[]> = {
  business: [
    { key: 'bill', label: 'GST bill', hint: 'Tax invoice with UPI QR, CGST/SGST or IGST', icon: Receipt, tag: 'Popular' },
    { key: 'estimate', label: 'Estimate', hint: 'Quotation from your bill book', icon: FileText },
    { key: 'supply', label: 'Bill of supply', hint: 'For exempt goods or composition', icon: Receipt },
    { key: 'tags', label: 'Price tags', hint: 'MRP, % off and barcode', icon: Tags },
    { key: 'offer', label: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', icon: Megaphone },
    { key: 'signs', label: 'Shop signs', hint: 'Open, closed, no credit · Hindi & English', icon: Store },
    { key: 'upi', label: 'UPI pay standee', hint: 'Your QR for the counter', icon: QrCode },
    { key: 'labels', label: 'Labels', hint: 'Sticker sheets, 34 sizes', icon: Tag },
    { key: 'templates', label: 'Templates', hint: 'Letterheads and forms', icon: LayoutGrid },
  ],
  office: [
    { key: 'vcard', label: 'Visiting cards', hint: '10 on one A4, with crop marks', icon: CreditCard, tag: 'New' },
    { key: 'rent', label: 'Rent receipts', hint: 'One per month, for HRA', icon: House },
    { key: 'salary', label: 'Salary slip', hint: 'Net pay in words', icon: Wallet },
    { key: 'cert', label: 'Certificate', hint: 'Appreciation, completion', icon: Ribbon },
    { key: 'rentagr', label: 'Rent agreement', hint: 'With stamp-paper space', icon: KeyRound, tag: 'New' },
    { key: 'affidavit', label: 'Affidavit', hint: 'General formats, ready to sign', icon: FileLock },
    { key: 'noc', label: 'NOC', hint: 'Landlord, employer, society', icon: CheckCheck },
    { key: 'vehicle', label: 'Vehicle sale', hint: 'Sale letter for two- and four-wheelers', icon: Car },
    { key: 'loan', label: 'Loan / pro-note', hint: 'Promissory note and receipt', icon: Banknote },
    { key: 'leave', label: 'Leave letter', hint: 'Leave, resignation, authority', icon: Mail },
    { key: 'scan', label: 'Scan & sign', hint: 'Camera or photo, crop by hand', icon: ScanLine },
    { key: 'extract', label: 'Extract text', hint: 'Text from a photo or PDF', icon: Type },
    { key: 'plans', label: 'Site plans', hint: 'Drawings to scale across sheets', icon: Map },
  ],
  personal: [
    { key: 'resume', label: 'Resume', hint: 'One clean page, six designs', icon: User, tag: 'New' },
    { key: 'biodata', label: 'Marriage biodata', hint: 'English, Hindi or both, with photo', icon: Heart },
    { key: 'id', label: 'ID & passport', hint: 'Photo sheets and card copies', icon: IdCard },
    { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen },
    { key: 'pdf', label: 'PDF & docs', hint: 'PDF, photos and text files', icon: FileText },
    { key: 'photo', label: 'Photo', hint: 'Smooth greys, true size', icon: Image },
    { key: 'collage', label: 'Collage', hint: 'Up to 9 photos', icon: Images },
    { key: 'poster', label: 'Big poster', hint: 'Across many A4 sheets', icon: Expand },
    { key: 'canvas', label: 'Canvas', hint: 'Lay out your own page', icon: Brush },
    { key: 'notes', label: 'Notes & QR', hint: 'Text, QR codes, barcodes', icon: Pencil },
    { key: 'web', label: 'Webpage', hint: 'Paste text or open a link', icon: Globe },
    { key: 'tattoo', label: 'Tattoo studio', hint: 'Stencils and flash, mirrored', icon: Sparkles },
  ],
  kids: [
    { key: 'trace', label: 'Tracing', hint: 'ABC, 123 and Hindi letters', icon: Pencil, tag: 'Popular' },
    { key: 'maze', label: 'Mazes', hint: 'Easy to tricky, with answers', icon: Navigation },
    { key: 'words', label: 'Word search', hint: 'Your own words, any size', icon: Search },
    { key: 'colour', label: 'Colouring', hint: 'Animals, festivals, vehicles', icon: Palette },
    { key: 'stickers', label: 'Name stickers', hint: 'For books and bottles', icon: Star },
    { key: 'party', label: 'Party kit', hint: 'Banners, tags, return gifts', icon: Gift, tag: 'New' },
    { key: 'chores', label: 'Reward chart', hint: 'Stars for chores and habits', icon: Trophy },
    { key: 'award', label: 'Kids award', hint: 'Star of the week, sports day', icon: Award },
    { key: 'kids', label: 'Kids corner', hint: 'Charts, flashcards and more', icon: Laugh },
  ],
  study: [
    { key: 'maths', label: 'Maths sheets', hint: 'Sums, tables, fractions', icon: Calculator, tag: 'Popular' },
    { key: 'paper', label: 'Ruled & graph', hint: 'Ruled, grid, dot, isometric', icon: NotebookPen },
    { key: 'qpaper', label: 'Question paper', hint: 'Sections, marks, school header', icon: CircleHelp, tag: 'New' },
    { key: 'omr', label: 'OMR sheet', hint: '50 to 200 questions', icon: CircleDot },
    { key: 'timetable', label: 'Timetable', hint: 'Week plan for class or exams', icon: Clock },
    { key: 'flash', label: 'Flashcards', hint: 'Front and back, cut lines', icon: Copy },
    { key: 'periodic', label: 'Periodic table', hint: 'Full A4, with mass numbers', icon: Atom },
    { key: 'hub', label: 'Study hub', hint: 'Everything for school', icon: School },
  ],
};

/* --------------------------------------------------------------- recents */

export type ThumbKind = 'bill' | 'list' | 'cards' | 'grid' | 'photo' | 'lines' | 'trace' | 'maze' | 'tags' | 'cert';

export interface Recent {
  id: string;
  title: string;
  kind: string;
  when: string;
  thumb: ThumbKind;
  status?: { label: string; tone: 'ok' | 'warn' | 'info' | 'muted' };
  pages?: number;
  device?: 'web' | 'phone';
}

export const RECENTS: Record<SpaceId, Recent[]> = {
  business: [
    { id: 'r1', title: 'ST/26-27/148 · Gupta Electricals', kind: 'Tax invoice', when: '12 min ago', thumb: 'bill', status: { label: 'Not paid', tone: 'warn' }, device: 'web' },
    { id: 'r2', title: 'ST/26-27/147 · Patel Hardware', kind: 'Tax invoice · IGST', when: 'Yesterday, 6:40 pm', thumb: 'bill', status: { label: 'Paid', tone: 'ok' }, device: 'phone' },
    { id: 'r3', title: 'Winter sale · Flat 20% off', kind: 'Offer poster', when: 'Yesterday', thumb: 'cert', pages: 2, device: 'web' },
    { id: 'r4', title: 'LED bulbs shelf, 24 tags', kind: 'Price tags', when: 'Mon, 21 Dec', thumb: 'tags', device: 'web' },
    { id: 'r5', title: 'EST/26-27/031 · Shree Ganesh Kirana', kind: 'Estimate', when: 'Mon, 21 Dec', thumb: 'bill', status: { label: 'Sent', tone: 'info' }, device: 'phone' },
  ],
  office: [
    { id: 'o1', title: 'Rent receipts Apr–Dec 2026', kind: 'Rent receipts · 9 months', when: 'Today, 10:15 am', thumb: 'list', pages: 3, device: 'web' },
    { id: 'o2', title: 'Salary slip · Nov 2026 · Ravi Pawar', kind: 'Salary slip', when: 'Sat, 19 Dec', thumb: 'list', device: 'web' },
    { id: 'o3', title: 'Rohit Sharma · Proprietor', kind: 'Visiting cards · 10 up', when: 'Thu, 17 Dec', thumb: 'cards', device: 'phone' },
    { id: 'o4', title: 'Shop lease · Laxmi Road', kind: 'Rent agreement', when: '12 Dec', thumb: 'lines', pages: 4, status: { label: 'Draft', tone: 'muted' }, device: 'web' },
  ],
  personal: [
    { id: 'p1', title: 'Ananya Sharma · Resume', kind: 'Resume · Modern', when: 'Yesterday', thumb: 'list', device: 'web' },
    { id: 'p2', title: 'Passport photos · 8 up', kind: 'ID & passport', when: 'Sun, 20 Dec', thumb: 'photo', device: 'phone' },
    { id: 'p3', title: 'Satyanarayan puja invite', kind: 'Cards & invites', when: '14 Dec', thumb: 'cert', device: 'web' },
    { id: 'p4', title: 'Aadhaar front + back', kind: 'Card copy', when: '9 Dec', thumb: 'photo', device: 'phone' },
  ],
  kids: [
    { id: 'k1', title: 'Hindi varnamala tracing', kind: 'Tracing · 5 pages', when: 'Today, 8:02 am', thumb: 'trace', pages: 5, device: 'phone' },
    { id: 'k2', title: 'Jungle maze, medium', kind: 'Maze', when: 'Yesterday', thumb: 'maze', device: 'web' },
    { id: 'k3', title: 'Aarav · Class 2-B', kind: 'Name stickers · 30', when: 'Fri, 18 Dec', thumb: 'tags', device: 'web' },
    { id: 'k4', title: 'Morning routine stars', kind: 'Reward chart', when: '11 Dec', thumb: 'grid', device: 'web' },
  ],
  study: [
    { id: 's1', title: 'Class 10 · Unit test, Science', kind: 'Question paper · 40 marks', when: 'Today, 9:30 am', thumb: 'lines', pages: 2, device: 'web' },
    { id: 's2', title: '100-question OMR', kind: 'OMR sheet', when: 'Yesterday', thumb: 'grid', device: 'web' },
    { id: 's3', title: '5 mm graph paper × 10', kind: 'Ruled & graph', when: 'Sat, 19 Dec', thumb: 'grid', pages: 10, device: 'phone' },
    { id: 's4', title: 'Tables 2 to 20', kind: 'Maths sheets', when: '15 Dec', thumb: 'list', device: 'web' },
  ],
};

export const HERO: Record<SpaceId, { line: string; stats: { k: string; v: string }[]; next: { t: string; m: string }[] }> = {
  business: { line: '2 bills waiting for payment and 1 estimate to follow up.', stats: [{ k: 'Billed this week', v: '₹1,84,620' }, { k: 'Bills in December', v: '41' }, { k: 'Not paid yet', v: '₹62,318' }], next: [{ t: 'Remind Gupta Electricals', m: '₹16,862 · due today' }, { t: 'Follow up Shree Ganesh Kirana', m: 'Estimate · ₹4,578' }] },
  office: { line: 'Rent receipts for January are due in 9 days.', stats: [{ k: 'Forms this month', v: '14' }, { k: 'Drafts', v: '1' }, { k: 'Saved formats', v: '23' }], next: [{ t: 'January rent receipt', m: 'Mr. Kulkarni · ₹18,000' }, { t: 'Finish shop lease', m: 'Draft · 4 pages' }] },
  personal: { line: 'Your resume was opened on your phone yesterday.', stats: [{ k: 'Documents', v: '18' }, { k: 'Photos printed', v: '64' }, { k: 'Shared to phone', v: '6' }], next: [{ t: 'Print resume for Ananya', m: 'Modern · 1 page' }, { t: 'Puja invites, 40 copies', m: 'Cards & invites' }] },
  kids: { line: 'Aarav finished 3 tracing sheets this week. Try mazes next.', stats: [{ k: 'Sheets this week', v: '11' }, { k: 'Stars earned', v: '27' }, { k: 'Kids', v: '2' }], next: [{ t: 'Next: Hindi tracing set 2', m: 'आ to औ · 5 pages' }, { t: 'Sunday party kit', m: 'Aarav turns 7' }] },
  study: { line: 'Science unit test is ready. 2 copies printed for practice.', stats: [{ k: 'Papers made', v: '9' }, { k: 'Sheets printed', v: '146' }, { k: 'Flashcard sets', v: '4' }], next: [{ t: 'Answer key for the unit test', m: 'Science · Class 10' }, { t: 'Board exam timetable', m: 'Feb–Mar 2027' }] },
};

/* ------------------------------------------------------------------ bills */

export const BUSINESS: BusinessProfile = {
  name: 'Sharma Traders',
  address: 'Shop 14, Laxmi Road, Sadashiv Peth, Pune 411030',
  state: '27',
  gstin: '27AAKFS4821M1Z6',
  phone: '+91 98220 41736',
  email: 'accounts@sharmatraders.in',
  upiId: 'sharmatraders@okhdfcbank',
  bankName: 'HDFC Bank, Laxmi Road',
  accountNo: '50200041827364',
  ifsc: 'HDFC0001234',
  terms: 'Goods once sold will not be taken back. Interest at 18% p.a. after 30 days. Subject to Pune jurisdiction.',
  prefix: 'ST',
  counters: { '26-27': 148 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

export const STATE_OPTIONS = [
  { code: '27', name: 'Maharashtra' },
  { code: '24', name: 'Gujarat' },
  { code: '29', name: 'Karnataka' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '07', name: 'Delhi' },
  { code: '33', name: 'Tamil Nadu' },
];

const T = Date.UTC(2026, 11, 22);
const mk = (b: Omit<Bill, 'createdAt' | 'updatedAt' | 'taxIncluded' | 'notes'> & { notes?: string }): Bill => ({ taxIncluded: false, notes: '', createdAt: T, updatedAt: T, ...b });

export const BILLS: Bill[] = [
  mk({
    id: 'b148', type: 'tax', number: 'ST/26-27/148', date: '2026-12-22', status: 'unpaid', paid: 0, placeOfSupply: '27',
    customer: { name: 'Gupta Electricals', phone: '+91 98500 22314', gstin: '27AAPFG7712K1Z3', address: '221, Bhavani Peth, Pune 411042', state: '27' },
    lines: [
      { name: 'FR copper wire 1.5 sq mm (90 m)', hsn: '8544', qty: 4, unit: 'box', rate: 1650, discount: 0, gstRate: 18 },
      { name: 'LED bulb 9W cool day', hsn: '8539', qty: 50, unit: 'pcs', rate: 72, discount: 5, gstRate: 18 },
      { name: 'Modular switch 6A', hsn: '8536', qty: 100, unit: 'pcs', rate: 28, discount: 0, gstRate: 18 },
      { name: 'MCB 32A double pole', hsn: '8536', qty: 6, unit: 'pcs', rate: 245, discount: 0, gstRate: 18 },
    ],
  }),
  mk({
    id: 'b147', type: 'tax', number: 'ST/26-27/147', date: '2026-12-21', status: 'paid', paid: 0, placeOfSupply: '24',
    customer: { name: 'Patel Hardware', phone: '+91 97250 66120', gstin: '24AAGFP3390D1Z8', address: 'Relief Road, Ahmedabad 380001', state: '24' },
    lines: [
      { name: 'PVC conduit pipe 25 mm (3 m)', hsn: '3917', qty: 120, unit: 'pcs', rate: 86, discount: 0, gstRate: 18 },
      { name: 'Ceiling fan 1200 mm', hsn: '8414', qty: 8, unit: 'pcs', rate: 1890, discount: 3, gstRate: 18 },
    ],
  }),
  mk({
    id: 'e031', type: 'estimate', number: 'EST/26-27/031', date: '2026-12-21', status: 'unpaid', paid: 0, placeOfSupply: '27',
    customer: { name: 'Shree Ganesh Kirana', phone: '+91 90110 45872', gstin: '', address: 'Kothrud, Pune 411038', state: '27' },
    lines: [
      { name: 'LED tube 20W', hsn: '8539', qty: 12, unit: 'pcs', rate: 210, discount: 0, gstRate: 18 },
      { name: 'Extension board 4+1', hsn: '8536', qty: 4, unit: 'pcs', rate: 340, discount: 0, gstRate: 18 },
    ],
  }),
  mk({
    id: 'b146', type: 'tax', number: 'ST/26-27/146', date: '2026-12-20', status: 'partial', paid: 10000, placeOfSupply: '27',
    customer: { name: 'Kumar Medical Stores', phone: '+91 94220 13098', gstin: '27AAHPK5521L1ZQ', address: 'Deccan Gymkhana, Pune 411004', state: '27' },
    lines: [
      { name: 'Inverter battery 150 Ah', hsn: '8507', qty: 1, unit: 'pcs', rate: 13400, discount: 0, gstRate: 18 },
      { name: 'Battery trolley', hsn: '7326', qty: 1, unit: 'pcs', rate: 950, discount: 0, gstRate: 18 },
    ],
  }),
  mk({
    id: 's012', type: 'supply', number: 'BOS/26-27/012', date: '2026-12-19', status: 'paid', paid: 0, placeOfSupply: '27',
    customer: { name: 'Joshi Stationers', phone: '+91 98811 70421', gstin: '', address: 'Appa Balwant Chowk, Pune 411002', state: '27' },
    lines: [{ name: 'Printed wiring guide books', hsn: '4901', qty: 40, unit: 'pcs', rate: 120, discount: 0, gstRate: 0 }],
  }),
  mk({
    id: 'b145', type: 'tax', number: 'ST/26-27/145', date: '2026-12-18', status: 'paid', paid: 0, placeOfSupply: '29',
    customer: { name: 'Mehta & Sons', phone: '+91 80412 77810', gstin: '29AACFM8812N1ZK', address: 'SP Road, Bengaluru 560002', state: '29' },
    lines: [
      { name: 'Armoured cable 4 core 6 sq mm', hsn: '8544', qty: 100, unit: 'm', rate: 238, discount: 2, gstRate: 18 },
      { name: 'Distribution board 8 way', hsn: '8537', qty: 3, unit: 'pcs', rate: 1480, discount: 0, gstRate: 18 },
    ],
  }),
  mk({
    id: 'e030', type: 'estimate', number: 'EST/26-27/030', date: '2026-12-17', status: 'unpaid', paid: 0, placeOfSupply: '27',
    customer: { name: 'Deshmukh Builders', phone: '+91 98230 99104', gstin: '27AAFFD6620C1Z2', address: 'Baner, Pune 411045', state: '27' },
    lines: [
      { name: 'FR copper wire 2.5 sq mm (90 m)', hsn: '8544', qty: 20, unit: 'box', rate: 2550, discount: 4, gstRate: 18 },
      { name: 'Modular switch 16A', hsn: '8536', qty: 240, unit: 'pcs', rate: 46, discount: 0, gstRate: 18 },
      { name: 'LED panel 15W', hsn: '9405', qty: 60, unit: 'pcs', rate: 410, discount: 5, gstRate: 18 },
    ],
  }),
  mk({
    id: 'b144', type: 'tax', number: 'ST/26-27/144', date: '2026-12-16', status: 'paid', paid: 0, placeOfSupply: '27',
    customer: { name: 'Hotel Sai Krupa', phone: '+91 92255 30876', gstin: '27AAKPS9102F1ZB', address: 'FC Road, Pune 411005', state: '27' },
    lines: [
      { name: 'Exhaust fan 300 mm', hsn: '8414', qty: 6, unit: 'pcs', rate: 1340, discount: 0, gstRate: 18 },
      { name: 'Sanitised gloves (pack of 100)', hsn: '4015', qty: 10, unit: 'pack', rate: 260, discount: 0, gstRate: 5 },
    ],
  }),
  mk({
    id: 'b143', type: 'tax', number: 'ST/26-27/143', date: '2026-12-15', status: 'unpaid', paid: 0, placeOfSupply: '23',
    customer: { name: 'Verma Electricals', phone: '+91 73140 22981', gstin: '23AAJFV4410H1Z7', address: 'Rajwada, Indore 452004', state: '23' },
    lines: [
      { name: 'LED street light 30W', hsn: '9405', qty: 25, unit: 'pcs', rate: 1120, discount: 6, gstRate: 18 },
    ],
  }),
];

export const BILL_STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'info' | 'muted' }> = {
  paid: { label: 'Paid', tone: 'ok' },
  unpaid: { label: 'Not paid', tone: 'warn' },
  partial: { label: 'Part paid', tone: 'info' },
};

export const TYPE_LABEL: Record<Bill['type'], string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };

/* --------------------------------------------------------------------- me */

export const USER = {
  name: 'Rohit Sharma',
  initials: 'RS',
  phone: '+91 98220 41736',
  email: 'rohit@sharmatraders.in',
  since: 'Member since March 2025',
};

export const STORAGE = {
  usedGb: 3.1,
  totalGb: 10,
  bySpace: [
    { id: 'business' as SpaceId, gb: 1.42 },
    { id: 'office' as SpaceId, gb: 0.48 },
    { id: 'personal' as SpaceId, gb: 0.86 },
    { id: 'kids' as SpaceId, gb: 0.21 },
    { id: 'study' as SpaceId, gb: 0.13 },
  ],
};

export const DEVICES = [
  { id: 'd1', name: 'Rohit’s Pixel 8', kind: 'phone' as const, detail: 'Phone app · prints from anywhere go here', seen: 'Online now', printer: 'A4 HD connected' },
  { id: 'd2', name: 'Chrome on Windows', kind: 'laptop' as const, detail: 'This browser · Pune', seen: 'This device', printer: 'Bluetooth' },
  { id: 'd3', name: 'Shop counter tablet', kind: 'tablet' as const, detail: 'Phone app · Android 15', seen: '2 days ago' },
];

export const AI_PROVIDERS = [
  { id: 'claude', name: 'Claude', mark: 'C', key: 'sk-ant-•••• 4f2a' },
  { id: 'gemini', name: 'Gemini', mark: 'G', key: '' },
  { id: 'chatgpt', name: 'ChatGPT', mark: 'O', key: '' },
];

export const CONNECTED_AIS = [
  { id: 'c1', name: 'Claude Desktop', detail: 'Create, edit and print bills', since: 'Connected 3 Dec' },
  { id: 'c2', name: 'Cursor', detail: 'Read bills and business profile', since: 'Connected 11 Nov' },
];
