import {
  Atom,
  Banknote,
  Briefcase,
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
  Mail,
  MailOpen,
  Map,
  Medal,
  Megaphone,
  Navigation,
  NotebookPen,
  Palette,
  Pencil,
  QrCode,
  Receipt,
  Ribbon,
  ScanLine,
  Search,
  Sparkles,
  Stamp,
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

import type { Bill, BillLine, BillStatus, BillType, BusinessProfile } from '@/lib/bills/types';

import type { StudioPage } from '../types';

/* Sample data for the S2 "Dock & Canvas" mock-up. A hardware shop in Jaipur, Rajasthan (GST state 08). */

export const USER = {
  name: 'Rohit Gupta',
  first: 'Rohit',
  initials: 'RG',
  email: 'rohit@guptahardware.in',
  phone: '+91 98290 41275',
  joined: 'March 2025',
};

export const PROFILE: BusinessProfile = {
  name: 'Gupta Hardware & Sanitary',
  address: 'Shop 14, Sanganeri Gate Market, Johari Bazar, Jaipur 302003',
  state: '08',
  gstin: '08AEXPG4812K1Z6',
  phone: '98290 41275',
  email: 'billing@guptahardware.in',
  upiId: 'guptahardware@okaxis',
  bankName: 'State Bank of India, Johari Bazar',
  accountNo: '38201245567',
  ifsc: 'SBIN0031254',
  terms: 'Goods once sold will not be taken back. Interest @18% p.a. on bills unpaid after 30 days. Subject to Jaipur jurisdiction.',
  prefix: 'GHS',
  counters: { '25-26': 142 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

/* ------------------------------------------------------------------ tools */

export type GroupId = 'business' | 'office' | 'personal' | 'kids' | 'study' | 'print' | 'fun';

export const GROUPS: { id: GroupId; label: string; caption: string; hue: string }[] = [
  { id: 'business', label: 'Business', caption: 'Bills and your counter', hue: '#0f9d58' },
  { id: 'office', label: 'Office', caption: 'Forms, letters, agreements', hue: '#3b6fd8' },
  { id: 'personal', label: 'Personal', caption: 'Life’s paperwork', hue: '#8a55d6' },
  { id: 'kids', label: 'Kids', caption: 'Play and learn', hue: '#e0702f' },
  { id: 'study', label: 'Study', caption: 'School, exams, notes', hue: '#1d8fb0' },
  { id: 'print', label: 'Print & scan', caption: 'Files, photos, text', hue: '#5d6470' },
  { id: 'fun', label: 'Tattoos', caption: 'Flash and stencils', hue: '#c2417b' },
];

export type Tool = { key: string; label: string; hint: string; icon: LucideIcon; group: GroupId; tag?: 'New' | 'Plus'; target?: StudioPage; uses?: number };

export const TOOLS: Tool[] = [
  { key: 'invoice', label: 'GST tax invoice', hint: 'CGST + SGST or IGST, UPI QR', icon: Receipt, group: 'business', target: 'bills', uses: 98 },
  { key: 'estimate', label: 'Estimate / quotation', hint: 'Turns into a bill later', icon: FileText, group: 'business', target: 'bills', uses: 31 },
  { key: 'supply', label: 'Bill of supply', hint: 'Composition, no GST', icon: Receipt, group: 'business', target: 'bills' },
  { key: 'price-tags', label: 'Price tags', hint: 'MRP, % off and barcode', icon: Tags, group: 'business', uses: 44 },
  { key: 'offer', label: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', icon: Megaphone, group: 'business' },
  { key: 'signs', label: 'Shop signs', hint: 'Open, closed, no credit', icon: Store, group: 'business' },
  { key: 'upi', label: 'UPI pay standee', hint: 'Your QR for the counter', icon: QrCode, group: 'business' },
  { key: 'labels', label: 'Labels', hint: 'Address, jar, file labels', icon: Tag, group: 'business', uses: 12 },

  { key: 'visiting', label: 'Visiting cards', hint: '10 on one A4, crop marks', icon: CreditCard, group: 'office', tag: 'New', uses: 9 },
  { key: 'rent', label: 'Rent receipts', hint: 'One per month, for HRA', icon: House, group: 'office', uses: 14 },
  { key: 'salary', label: 'Salary slip', hint: 'Earnings, deductions, net pay', icon: Wallet, group: 'office' },
  { key: 'certificate', label: 'Certificate', hint: 'Appreciation, completion', icon: Ribbon, group: 'office' },
  { key: 'rent-agreement', label: 'Rent agreement', hint: '11-month leave and licence', icon: KeyRound, group: 'office', tag: 'New' },
  { key: 'affidavit', label: 'Affidavit', hint: 'General format, ready to sign', icon: FileLock, group: 'office' },
  { key: 'noc', label: 'NOC', hint: 'From landlord or employer', icon: CheckCheck, group: 'office' },
  { key: 'vehicle', label: 'Vehicle sale letter', hint: 'Buyer, seller, RC details', icon: Car, group: 'office' },
  { key: 'loan', label: 'Loan / pro-note', hint: 'Amount, interest, witnesses', icon: Banknote, group: 'office' },
  { key: 'money-receipt', label: 'Money receipt', hint: 'Cash or advance received', icon: Stamp, group: 'office' },
  { key: 'leave', label: 'Leave letter', hint: 'School or office', icon: Mail, group: 'office' },
  { key: 'site', label: 'Site plans', hint: 'Plot and house maps to scale', icon: Map, group: 'office' },

  { key: 'resume', label: 'Resume', hint: 'One clean page, six designs', icon: User, group: 'personal', tag: 'New' },
  { key: 'biodata', label: 'Marriage biodata', hint: 'English, Hindi or both', icon: Heart, group: 'personal', tag: 'New' },
  { key: 'id', label: 'ID & passport photos', hint: 'Photos and card copies', icon: IdCard, group: 'personal', uses: 7 },
  { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen, group: 'personal' },
  { key: 'collage', label: 'Collage', hint: 'Up to 9 photos', icon: Images, group: 'personal' },
  { key: 'poster', label: 'Big poster', hint: 'Across many sheets', icon: Expand, group: 'personal' },
  { key: 'notes', label: 'Notes & QR', hint: 'Text, QR codes, barcodes', icon: Pencil, group: 'personal' },

  { key: 'kids', label: 'Kids corner', hint: 'Everything for little ones', icon: Laugh, group: 'kids', tag: 'New' },
  { key: 'trace', label: 'ABC tracing', hint: 'Letters, numbers, Hindi', icon: Pencil, group: 'kids', uses: 6 },
  { key: 'maze', label: 'Mazes', hint: 'Easy to tricky', icon: Navigation, group: 'kids' },
  { key: 'wordsearch', label: 'Word search', hint: 'Your own words', icon: Search, group: 'kids' },
  { key: 'colour', label: 'Colouring pages', hint: 'Animals, festivals, vehicles', icon: Palette, group: 'kids' },
  { key: 'stickers', label: 'Stickers', hint: 'Name labels, stars', icon: Star, group: 'kids' },
  { key: 'party', label: 'Party kit', hint: 'Banner, cups, tags', icon: Gift, group: 'kids' },
  { key: 'chores', label: 'Reward chart', hint: 'Chores and stars', icon: Trophy, group: 'kids' },
  { key: 'kids-award', label: 'Kids award', hint: 'Star of the week', icon: Medal, group: 'kids' },

  { key: 'maths', label: 'Maths sheets', hint: 'Sums, tables, fractions', icon: Calculator, group: 'study', tag: 'New' },
  { key: 'paper', label: 'Ruled & graph paper', hint: 'Four-line, grid, dotted', icon: NotebookPen, group: 'study', uses: 5 },
  { key: 'qpaper', label: 'Question paper', hint: 'Sections, marks, school name', icon: CircleHelp, group: 'study' },
  { key: 'omr', label: 'OMR sheet', hint: '50 to 200 questions', icon: CircleDot, group: 'study' },
  { key: 'timetable', label: 'Timetable', hint: 'School or study plan', icon: Clock, group: 'study' },
  { key: 'flash', label: 'Flashcards', hint: 'Cut-out cards, two sides', icon: Copy, group: 'study' },
  { key: 'periodic', label: 'Periodic table', hint: 'Full colour-free chart', icon: Atom, group: 'study' },

  { key: 'pdf', label: 'PDF & documents', hint: 'PDF, Word, photos, text', icon: FileText, group: 'print', uses: 61 },
  { key: 'photo', label: 'Photo', hint: 'From this device', icon: Image, group: 'print' },
  { key: 'scan', label: 'Scan & sign', hint: 'Crop, clean up, sign', icon: ScanLine, group: 'print', uses: 18 },
  { key: 'extract', label: 'Extract text', hint: 'OCR from a photo or PDF', icon: Type, group: 'print' },
  { key: 'web', label: 'Webpage', hint: 'Print any link, clean', icon: Globe, group: 'print' },
  { key: 'canvas', label: 'Canvas design', hint: 'Lay out your own page', icon: Brush, group: 'print' },

  { key: 'tattoo', label: 'Tattoo studio', hint: '72 flash designs', icon: Sparkles, group: 'fun' },
  { key: 'stencil', label: 'Stencil maker', hint: 'Any photo to a stencil', icon: Brush, group: 'fun', tag: 'New' },
];

export const PINNED = ['invoice', 'price-tags', 'rent', 'visiting', 'trace'];

export const toolByKey = (key: string) => TOOLS.find((tool) => tool.key === key)!;

/* ------------------------------------------------------------------ bills */

export const STATES: Record<string, string> = {
  '08': 'Rajasthan',
  '24': 'Gujarat',
  '07': 'Delhi',
  '27': 'Maharashtra',
  '06': 'Haryana',
  '09': 'Uttar Pradesh',
};

const L = (name: string, hsn: string, qty: number, unit: string, rate: number, gstRate = 18, discount = 0): BillLine => ({ name, hsn, qty, unit, rate, gstRate, discount });

function mk(
  id: string,
  type: BillType,
  number: string,
  date: string,
  customer: { name: string; phone: string; gstin: string; address: string; state: string },
  lines: BillLine[],
  status: BillStatus,
  paid = 0,
): Bill {
  return { id, type, number, date, customer, placeOfSupply: customer.state, lines, taxIncluded: false, notes: '', status, paid, createdAt: 0, updatedAt: 0 };
}

export const BILLS: Bill[] = [
  mk(
    'b143',
    'tax',
    'GHS/25-26/143',
    '2026-12-22',
    { name: 'Sharma Traders', phone: '94141 22780', gstin: '08AAKFS7321M1ZQ', address: 'B-27, Vishwakarma Industrial Area, Jaipur 302013', state: '08' },
    [L('CPVC pipe 1" (3 m length)', '3917', 24, 'pcs', 385), L('Brass ball valve ½"', '8481', 12, 'pcs', 240), L('Wall putty 20 kg', '3214', 10, 'bag', 720), L('PTFE thread seal tape', '3919', 30, 'pcs', 18)],
    'unpaid',
  ),
  mk(
    'b142',
    'tax',
    'GHS/25-26/142',
    '2026-12-21',
    { name: 'Mehta Electricals', phone: '98250 66134', gstin: '24AAGFM5590D1Z3', address: '12, Relief Road, Ahmedabad 380001', state: '24' },
    [L('PVC wire 1.5 sq mm (90 m)', '8544', 8, 'box', 1450), L('Modular switch 6A', '8536', 60, 'pcs', 42), L('MCB 32A double pole', '8536', 6, 'pcs', 610)],
    'paid',
  ),
  mk(
    'b141',
    'tax',
    'GHS/25-26/141',
    '2026-12-20',
    { name: 'Shree Balaji Constructions', phone: '99280 14522', gstin: '08ABDFS2210H1Z9', address: 'Plot 88, Mansarovar, Jaipur 302020', state: '08' },
    [L('GI pipe 1½" (6 m)', '7306', 20, 'pcs', 1180), L('Wash basin 20 × 16"', '6910', 6, 'pcs', 1650), L('Floor trap 4"', '3922', 18, 'pcs', 145)],
    'partial',
    15000,
  ),
  mk(
    'e031',
    'estimate',
    'EST/25-26/031',
    '2026-12-19',
    { name: 'Agarwal Sweets', phone: '97830 55210', gstin: '', address: 'MI Road, Jaipur 302001', state: '08' },
    [L('Stainless steel sink 24"', '7324', 2, 'pcs', 4850), L('Pillar cock, chrome', '8481', 4, 'pcs', 690), L('Geyser 25 L', '8516', 1, 'pcs', 8900)],
    'unpaid',
  ),
  mk(
    'b140',
    'tax',
    'GHS/25-26/140',
    '2026-12-18',
    { name: 'Krishna Medical Store', phone: '94606 31877', gstin: '08AJKPK6612B1ZD', address: 'Station Road, Ajmer 305001', state: '08' },
    [L('Exhaust fan 9"', '8414', 2, 'pcs', 1350), L('LED batten 20 W', '9405', 6, 'pcs', 310)],
    'paid',
  ),
  mk(
    's018',
    'supply',
    'BOS/25-26/018',
    '2026-12-17',
    { name: 'Verma Paints', phone: '98291 70345', gstin: '', address: 'Gumanpura, Kota 324007', state: '08' },
    [L('Sandpaper sheet 120', '6805', 100, 'pcs', 12, 0), L('Putty knife 4"', '8205', 12, 'pcs', 85, 0)],
    'paid',
  ),
  mk(
    'b139',
    'tax',
    'GHS/25-26/139',
    '2026-12-16',
    { name: 'Singh Builders', phone: '98110 42361', gstin: '07AAPFS9087Q1ZK', address: 'A-41, Okhla Phase II, New Delhi 110020', state: '07' },
    [L('CPVC elbow 1"', '3917', 200, 'pcs', 28), L('Solvent cement 237 ml', '3506', 24, 'pcs', 265), L('Water tank 1000 L', '3925', 2, 'pcs', 6450)],
    'unpaid',
  ),
  mk(
    'e030',
    'estimate',
    'EST/25-26/030',
    '2026-12-15',
    { name: 'Joshi Enterprises', phone: '94140 88213', gstin: '08AAEFJ1123L1Z2', address: 'Hiran Magri, Udaipur 313002', state: '08' },
    [L('Submersible pump 1 HP', '8413', 1, 'pcs', 11800), L('HDPE pipe 1¼" (100 m)', '3917', 1, 'pcs', 6400)],
    'unpaid',
  ),
  mk(
    'b138',
    'tax',
    'GHS/25-26/138',
    '2026-12-14',
    { name: 'Patel Agencies', phone: '98795 20114', gstin: '24ABCFP4471E1Z7', address: 'Ring Road, Surat 395002', state: '24' },
    [L('Angle valve ½"', '8481', 40, 'pcs', 210), L('Health faucet set', '8481', 15, 'pcs', 540)],
    'paid',
  ),
  mk(
    'b137',
    'tax',
    'GHS/25-26/137',
    '2026-12-12',
    { name: 'Rathore Tent House', phone: '99500 12873', gstin: '', address: 'Sodala, Jaipur 302006', state: '08' },
    [L('Extension board 4-way', '8536', 10, 'pcs', 360), L('LED bulb 12 W', '8539', 40, 'pcs', 95)],
    'partial',
    3000,
  ),
];

export const CUSTOMER_STATES = Object.keys(STATES);

/* --------------------------------------------------------------- activity */

export type Doc = { name: string; kind: string; group: GroupId; when: string; pages: number; where: 'cloud' | 'local'; printed?: string };

export const RECENT_DOCS: Doc[] = [
  { name: 'GHS/25-26/143 · Sharma Traders', kind: 'Tax invoice', group: 'business', when: '12 min ago', pages: 1, where: 'cloud', printed: 'A4 HD' },
  { name: 'Diwali offer, 20% off on CPVC', kind: 'Offer poster', group: 'business', when: '1 h ago', pages: 2, where: 'cloud' },
  { name: 'Shelf price tags, fittings aisle', kind: 'Price tags', group: 'business', when: 'Today, 10:40', pages: 3, where: 'cloud', printed: 'A4 HD' },
  { name: 'Rent receipts Apr to Dec 2026', kind: 'Rent receipt', group: 'office', when: 'Yesterday', pages: 3, where: 'cloud', printed: 'Pixel 8' },
  { name: 'Aarav, Hindi varnamala tracing', kind: 'Kids worksheet', group: 'kids', when: 'Yesterday', pages: 4, where: 'local', printed: 'A4 HD' },
  { name: 'Class 6 maths, fractions test', kind: 'Question paper', group: 'study', when: 'Sat, 19 Dec', pages: 2, where: 'cloud' },
  { name: 'Visiting card, Rohit Gupta', kind: 'Visiting cards', group: 'office', when: 'Fri, 18 Dec', pages: 1, where: 'cloud', printed: 'A4 HD' },
];

export type Job = { title: string; via: string; status: 'printing' | 'queued' | 'done' | 'phone'; pages: number; done?: number; when: string };

export const JOBS: Job[] = [
  { title: 'GHS/25-26/143 · 2 copies', via: 'A4 HD · Bluetooth', status: 'printing', pages: 2, done: 1, when: 'now' },
  { title: 'Hindi varnamala tracing', via: 'Sent to Pixel 8 → A4 Lite', status: 'phone', pages: 4, when: '2 min' },
  { title: 'Shelf price tags', via: 'A4 HD · Bluetooth', status: 'done', pages: 3, when: '10:41' },
];

export const STATS = [
  { label: 'Billed in December', value: 284560, delta: '+12.4%', up: true, spark: [12, 18, 14, 22, 19, 26, 24, 31, 28, 36, 33, 41] },
  { label: 'GST collected', value: 43412, delta: '+9.1%', up: true, spark: [8, 9, 7, 12, 10, 13, 12, 15, 14, 17, 16, 19] },
  { label: 'Unpaid · 4 bills', value: 36900, delta: '2 overdue', up: false, spark: [6, 5, 7, 6, 8, 7, 9, 8, 7, 9, 10, 9] },
  { label: 'Pages printed', value: 312, delta: '+48 this week', up: true, spark: [4, 6, 5, 8, 7, 9, 11, 10, 13, 12, 15, 17], plain: true },
];

export const DEVICES = [
  { name: 'Chrome on Windows', detail: 'This browser · Jaipur', icon: 'laptop' as const, seen: 'Active now', current: true },
  { name: 'Pixel 8 · Seznik app', detail: 'Connected to A4 Lite · prints jobs sent from here', icon: 'phone' as const, seen: '2 min ago' },
  { name: 'iPad Air · Safari', detail: 'Shop counter', icon: 'tablet' as const, seen: '3 days ago' },
];

export const CONNECTED_AIS = [
  { name: 'Claude Desktop', detail: 'Create, edit and print bills', since: 'Connected 3 Dec', on: true },
  { name: 'Cursor', detail: 'Read bills and customers', since: 'Connected 11 Dec', on: true },
  { name: 'ChatGPT', detail: 'Not connected', since: '', on: false },
];

export const STORAGE = { used: 1.42, total: 10, parts: [{ label: 'Bills', gb: 0.38 }, { label: 'Documents', gb: 0.71 }, { label: 'Photos & scans', gb: 0.33 }] };
