import {
  Atom,
  Award,
  Brush,
  Calculator,
  CheckCheck,
  CircleDot,
  CircleHelp,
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

import { billTotals } from '@/lib/bills/gst';
import type { Bill, BusinessProfile } from '@/lib/bills/types';

/* Sample data for S4 · Business Dashboard. Sharma Traders, an electricals shop on Laxmi Road, Pune. */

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

export const billTotal = (b: Bill) => billTotals(b, BUSINESS.state).total;

/* ------------------------------------------------------------- dashboard */

/** December 2026 daily sales (₹, incl. GST). The shop closes early on Sundays. Today is Tue 22 Dec. */
const DEC = [28420, 31180, 26840, 35610, 52300, 6210, 24120, 29740, 33480, 27930, 41250, 61240, 5420, 30810, 36420, 28960, 44730, 39310, 57820, 7140, 42580, 38420];
const DEC_BILLS = [11, 12, 10, 14, 19, 3, 9, 12, 13, 11, 16, 22, 2, 12, 14, 11, 17, 15, 21, 3, 16, 9];
const WD = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];

export const DAYS = DEC.map((v, i) => ({ day: i + 1, label: `${WD[i % 7]}, ${i + 1} Dec`, short: WD[i % 7][0], value: v, bills: DEC_BILLS[i], sunday: i % 7 === 5 }));
export const DAYS_IN_MONTH = 31;
export const MONTH_TOTAL = DEC.reduce((a, b) => a + b, 0);
export const MONTH_BILLS = DEC_BILLS.reduce((a, b) => a + b, 0);
export const NOV_SAME_PERIOD = 673900;
export const TODAY = DAYS[DAYS.length - 1];
export const LAST_TUESDAY = DAYS[DAYS.length - 8];

/** Weekly totals for the sparkline on "This month" (last 10 weeks). */
export const WEEKS = [148200, 162400, 139800, 171300, 158900, 166200, 181600, 176300, 214600, 236400];

/** Output GST for December so far. Most lines are 18%; inter-state bills (IGST) are about a fifth. */
const TAX = Math.round((MONTH_TOTAL * 18) / 118);
const IGST = Math.round(TAX * 0.21);
export const GST = {
  taxable: MONTH_TOTAL - TAX,
  cgst: Math.round((TAX - IGST) / 2),
  sgst: Math.round((TAX - IGST) / 2),
  igst: IGST,
  total: TAX,
  itc: 61840,
};

export const DUE = [
  { id: 'u1', name: 'Sai Electric Works', ref: 'ST/26-27/118', amount: 48200, days: 32, phone: '+91 98904 11872' },
  { id: 'u2', name: 'Verma Electricals', ref: 'ST/26-27/143', amount: 31058, days: 7, phone: '+91 73140 22981' },
  { id: 'u3', name: 'Om Traders', ref: 'ST/26-27/131', amount: 22410, days: 18, phone: '+91 95520 30417' },
  { id: 'u4', name: 'Gupta Electricals', ref: 'ST/26-27/148', amount: 16862, days: 0, phone: '+91 98500 22314' },
  { id: 'u5', name: 'Kumar Medical Stores', ref: 'ST/26-27/146 · balance', amount: 6933, days: 2, phone: '+91 94220 13098' },
];

export const ESTIMATES = [
  { id: 'e1', name: 'Kulkarni Interiors', ref: 'EST/26-27/028', amount: 126540, age: 12, note: 'Valid 3 more days' },
  { id: 'e2', name: 'Deshmukh Builders', ref: 'EST/26-27/030', amount: 98377, age: 5, note: 'Asked for 5% more off' },
  { id: 'e3', name: 'Shree Ganesh Kirana', ref: 'EST/26-27/031', amount: 4578, age: 1, note: 'Sent on phone' },
];

export const TOP_CUSTOMERS = [
  { name: 'Deshmukh Builders', city: 'Baner, Pune', value: 184200, bills: 9 },
  { name: 'Mehta & Sons', city: 'Bengaluru', value: 112640, bills: 6 },
  { name: 'Patel Hardware', city: 'Ahmedabad', value: 96310, bills: 5 },
  { name: 'Gupta Electricals', city: 'Bhavani Peth, Pune', value: 74880, bills: 11 },
  { name: 'Hotel Sai Krupa', city: 'FC Road, Pune', value: 51260, bills: 4 },
];

/* ------------------------------------------------------------------ tools */

export type CatId = 'business' | 'office' | 'letters' | 'personal' | 'kids' | 'study' | 'files';

export const CATS: { id: CatId; name: string; blurb: string }[] = [
  { id: 'business', name: 'Billing & shop', blurb: 'Bills, estimates and everything for the counter' },
  { id: 'office', name: 'Office forms', blurb: 'Staff, rent and cards' },
  { id: 'letters', name: 'Agreements & letters', blurb: 'Legal formats, ready to sign' },
  { id: 'files', name: 'Print & scan', blurb: 'Files, photos, scans and text' },
  { id: 'personal', name: 'Personal', blurb: 'Life’s paperwork' },
  { id: 'kids', name: 'Kids', blurb: 'Play and learn' },
  { id: 'study', name: 'Study', blurb: 'School, exams, notes' },
];

export interface Tool {
  key: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  cat: CatId;
  /** Times used this month, for "most used". */
  uses?: number;
  last?: string;
  tag?: 'New' | 'Plus';
}

export const TOOLS: Tool[] = [
  { key: 'bill', label: 'GST bill', hint: 'Tax invoice with UPI QR, CGST/SGST or IGST worked out', icon: Receipt, cat: 'business', uses: 128, last: '12 min ago' },
  { key: 'estimate', label: 'Estimate / quotation', hint: 'From your bill book, turns into a bill in one tap', icon: FileText, cat: 'business', uses: 14, last: 'Yesterday' },
  { key: 'supply', label: 'Bill of supply', hint: 'For exempt goods or composition dealers', icon: Receipt, cat: 'business', uses: 3, last: '19 Dec' },
  { key: 'tags', label: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', icon: Tags, cat: 'business', uses: 9, last: 'Mon' },
  { key: 'offer', label: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1, across sheets', icon: Megaphone, cat: 'business', uses: 4, last: 'Yesterday' },
  { key: 'signs', label: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', icon: Store, cat: 'business' },
  { key: 'upi', label: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', icon: QrCode, cat: 'business', uses: 1, last: '2 Dec' },
  { key: 'labels', label: 'Labels', hint: 'Sticker sheets, 34 sizes, with barcodes', icon: Tag, cat: 'business', uses: 6, last: '18 Dec' },
  { key: 'templates', label: 'Templates', hint: 'Letterheads, delivery challans, forms', icon: LayoutGrid, cat: 'business' },
  { key: 'vcard', label: 'Visiting cards', hint: '10 on one A4 with crop marks and UPI QR', icon: CreditCard, cat: 'office', tag: 'New', uses: 2, last: '17 Dec' },
  { key: 'rent', label: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', icon: House, cat: 'office', uses: 1, last: 'Today' },
  { key: 'salary', label: 'Salary slip', hint: 'Earnings, deductions and net pay in words', icon: Wallet, cat: 'office', uses: 3, last: '19 Dec' },
  { key: 'cert', label: 'Certificate', hint: 'Appreciation, participation, completion', icon: Ribbon, cat: 'office' },
  { key: 'plans', label: 'Site plans', hint: 'Drawings to scale across A4 sheets', icon: Map, cat: 'office' },
  { key: 'rentagr', label: 'Rent agreement', hint: 'With stamp-paper space, 11 months', icon: KeyRound, cat: 'letters', tag: 'New', last: '12 Dec' },
  { key: 'affidavit', label: 'Affidavit', hint: 'General formats, ready to sign', icon: FileLock, cat: 'letters' },
  { key: 'noc', label: 'NOC', hint: 'Landlord, employer, housing society', icon: CheckCheck, cat: 'letters' },
  { key: 'leave', label: 'Letters', hint: 'Leave, resignation, authority letters', icon: Mail, cat: 'letters' },
  { key: 'pdf', label: 'PDF & documents', hint: 'PDF, Word, Excel, photos and text files', icon: FileText, cat: 'files', uses: 21, last: 'Today' },
  { key: 'scan', label: 'Scan & sign', hint: 'Camera or photo, crop by hand, add a signature', icon: ScanLine, cat: 'files', uses: 5, last: 'Sat' },
  { key: 'extract', label: 'Extract text', hint: 'Text from a photo or PDF (OCR), then edit', icon: Type, cat: 'files' },
  { key: 'photo', label: 'Photo', hint: 'True size, smooth greys', icon: Image, cat: 'files' },
  { key: 'poster', label: 'Big poster', hint: 'Across many A4 sheets', icon: Expand, cat: 'files' },
  { key: 'canvas', label: 'Canvas', hint: 'Lay out your own page', icon: Brush, cat: 'files' },
  { key: 'web', label: 'Webpage', hint: 'Paste text or open a link', icon: Globe, cat: 'files' },
  { key: 'notes', label: 'Notes & QR', hint: 'Text, QR codes and barcodes', icon: Pencil, cat: 'files' },
  { key: 'resume', label: 'Resume', hint: 'One clean page, six designs', icon: User, cat: 'personal', tag: 'New' },
  { key: 'biodata', label: 'Marriage biodata', hint: 'English, Hindi or both, with photo', icon: Heart, cat: 'personal' },
  { key: 'id', label: 'ID & passport', hint: 'Photo sheets and card copies', icon: IdCard, cat: 'personal', uses: 2, last: 'Sun' },
  { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen, cat: 'personal' },
  { key: 'collage', label: 'Collage', hint: 'Up to 9 photos on a page', icon: Images, cat: 'personal' },
  { key: 'tattoo', label: 'Tattoo studio', hint: 'Stencils and flash, printed mirrored', icon: Sparkles, cat: 'personal' },
  { key: 'trace', label: 'Tracing', hint: 'ABC, 123 and Hindi letters', icon: Pencil, cat: 'kids', uses: 5, last: 'Today' },
  { key: 'maze', label: 'Mazes', hint: 'Easy to tricky, with answers', icon: Navigation, cat: 'kids' },
  { key: 'words', label: 'Word search', hint: 'Your own words, any size', icon: Search, cat: 'kids' },
  { key: 'colour', label: 'Colouring', hint: 'Animals, festivals, vehicles', icon: Palette, cat: 'kids' },
  { key: 'stickers', label: 'Name stickers', hint: 'For books and bottles', icon: Star, cat: 'kids' },
  { key: 'party', label: 'Party kit', hint: 'Banners, tags, return gifts', icon: Gift, cat: 'kids', tag: 'New' },
  { key: 'chores', label: 'Reward chart', hint: 'Stars for chores and habits', icon: Trophy, cat: 'kids' },
  { key: 'award', label: 'Kids award', hint: 'Star of the week, sports day', icon: Award, cat: 'kids' },
  { key: 'kidscorner', label: 'Kids corner', hint: 'Charts, flashcards and more', icon: Laugh, cat: 'kids' },
  { key: 'maths', label: 'Maths sheets', hint: 'Sums, tables, fractions', icon: Calculator, cat: 'study' },
  { key: 'paper', label: 'Ruled & graph paper', hint: 'Ruled, grid, dot, isometric', icon: NotebookPen, cat: 'study', uses: 2, last: '19 Dec' },
  { key: 'qpaper', label: 'Question paper', hint: 'Sections, marks, school header', icon: CircleHelp, cat: 'study', tag: 'New' },
  { key: 'omr', label: 'OMR sheet', hint: '50 to 200 questions', icon: CircleDot, cat: 'study' },
  { key: 'flash', label: 'Flashcards', hint: 'Front and back, cut lines', icon: Copy, cat: 'study' },
  { key: 'periodic', label: 'Periodic table', hint: 'Full A4 with mass numbers', icon: Atom, cat: 'study' },
];

/* --------------------------------------------------------------------- me */

export const USER = { name: 'Rohit Sharma', initials: 'RS', phone: '+91 98220 41736', email: 'rohit@sharmatraders.in', role: 'Owner' };

export const DEVICES = [
  { id: 'd1', name: 'Rohit’s Pixel 8', kind: 'phone' as const, detail: 'Seznik A4 app 3.4 · Android 15 · connected to A4 HD', seen: 'Online now', main: true },
  { id: 'd2', name: 'Chrome on Windows', kind: 'laptop' as const, detail: 'This browser · Pune, Maharashtra', seen: 'This device' },
  { id: 'd3', name: 'Counter tablet', kind: 'tablet' as const, detail: 'Seznik A4 app 3.4 · Android 14', seen: '2 days ago' },
];
