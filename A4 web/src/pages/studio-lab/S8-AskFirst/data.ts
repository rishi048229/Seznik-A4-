import {
  Atom,
  Brush,
  Calculator,
  CircleDot,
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
  Map,
  MailOpen,
  Megaphone,
  Navigation,
  NotebookPen,
  Palette,
  Pencil,
  QrCode,
  Receipt,
  Ribbon,
  ScanLine,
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

import type { Bill, BillLine, BillType, BusinessProfile } from '@/lib/bills/types';

/* Sample data for the Ask First mock-up: a hardware and electricals shop in Jaipur. */

export const OWNER = { first: 'Ankit', name: 'Ankit Sharma', phone: '+91 94140 52871', email: 'ankit@sharmaelectricals.in', initials: 'AS' };

export const BUSINESS: BusinessProfile = {
  name: 'Sharma Electricals & Hardware',
  address: '12, Johari Bazar, near Hawa Mahal, Jaipur 302003',
  state: '08',
  gstin: '08ABCPS7712F1Z3',
  phone: '94140 52871',
  email: 'ankit@sharmaelectricals.in',
  upiId: 'sharmaelectricals@okhdfcbank',
  bankName: 'HDFC Bank',
  accountNo: '50200041177290',
  ifsc: 'HDFC0000312',
  terms: 'Goods once sold will not be taken back. Warranty as per manufacturer. Subject to Jaipur jurisdiction.',
  prefix: 'SEH',
  counters: { '25-26': 318 },
  signature: [],
  composition: false,
  billTemplate: 'modern',
};

export type Customer = { id: string; name: string; phone: string; gstin: string; address: string; state: string; stateName: string };

export const CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Sharma Traders', phone: '98290 11423', gstin: '08AAJFS4410K1ZB', address: 'MI Road, Jaipur', state: '08', stateName: 'Rajasthan' },
  { id: 'c2', name: 'Agarwal Constructions', phone: '94133 70016', gstin: '08AAKFA2288M1Z6', address: 'Malviya Nagar, Jaipur', state: '08', stateName: 'Rajasthan' },
  { id: 'c3', name: 'Mehta Builders', phone: '98250 31187', gstin: '24AAGFM9910P1ZT', address: 'SG Highway, Ahmedabad', state: '24', stateName: 'Gujarat' },
  { id: 'c4', name: 'Hotel Pink Palace', phone: '0141 256 7788', gstin: '08AACFH6620C1Z1', address: 'C-Scheme, Jaipur', state: '08', stateName: 'Rajasthan' },
  { id: 'c5', name: 'Cash customer', phone: '', gstin: '', address: 'Jaipur', state: '08', stateName: 'Rajasthan' },
];

export type Product = { name: string; hsn: string; unit: string; rate: number; gst: number; keys: string[] };

export const PRODUCTS: Product[] = [
  { name: 'A4 copier paper, 75 GSM (ream)', hsn: '4802', unit: 'pcs', rate: 300, gst: 18, keys: ['ream', 'paper', 'a4'] },
  { name: 'LED bulb 9W, cool day light', hsn: '8539', unit: 'pcs', rate: 95, gst: 18, keys: ['bulb', 'led'] },
  { name: 'Modular switch 6A', hsn: '8536', unit: 'pcs', rate: 42, gst: 18, keys: ['switch'] },
  { name: 'FR copper wire 1.5 sq mm (90 m)', hsn: '8544', unit: 'box', rate: 1450, gst: 18, keys: ['wire', 'copper'] },
  { name: 'MCB 32A double pole', hsn: '8536', unit: 'pcs', rate: 520, gst: 18, keys: ['mcb'] },
  { name: 'Ball pen, blue (box of 10)', hsn: '9608', unit: 'box', rate: 120, gst: 18, keys: ['pen', 'pens'] },
];

export const lineOf = (p: Product, qty: number): BillLine => ({ name: p.name, hsn: p.hsn, qty, unit: p.unit, rate: p.rate, discount: 0, gstRate: p.gst });

export type SavedBill = { id: string; number: string; type: BillType; customerId: string; date: string; status: 'paid' | 'unpaid' | 'partial' | 'draft'; lines: BillLine[] };

const P = PRODUCTS;
export const SAVED: SavedBill[] = [
  { id: 'b0', number: 'SEH/25-26/319', type: 'tax', customerId: 'c1', date: 'Today', status: 'draft', lines: [lineOf(P[0], 4)] },
  { id: 'b1', number: 'SEH/25-26/318', type: 'tax', customerId: 'c2', date: 'Today', status: 'paid', lines: [lineOf(P[3], 3), lineOf(P[4], 4), lineOf(P[2], 24)] },
  { id: 'b2', number: 'SEH/25-26/317', type: 'tax', customerId: 'c3', date: 'Yesterday', status: 'unpaid', lines: [lineOf(P[3], 10), lineOf(P[4], 6)] },
  { id: 'b3', number: 'EST/25-26/044', type: 'estimate', customerId: 'c4', date: 'Yesterday', status: 'unpaid', lines: [lineOf(P[1], 120), lineOf(P[2], 80)] },
  { id: 'b4', number: 'SEH/25-26/316', type: 'tax', customerId: 'c5', date: '20 Dec', status: 'paid', lines: [lineOf(P[1], 6), lineOf(P[2], 4)] },
  { id: 'b5', number: 'BOS/25-26/012', type: 'supply', customerId: 'c5', date: '19 Dec', status: 'paid', lines: [lineOf(P[5], 3)] },
  { id: 'b6', number: 'SEH/25-26/315', type: 'tax', customerId: 'c2', date: '18 Dec', status: 'partial', lines: [lineOf(P[3], 6), lineOf(P[1], 40)] },
];

export function toBill(s: SavedBill, lines: BillLine[], customer: Customer, type: BillType): Bill {
  return {
    id: s.id,
    type,
    number: s.number,
    date: '2026-12-22',
    customer: { name: customer.name, phone: customer.phone, gstin: customer.gstin, address: customer.address, state: customer.state },
    placeOfSupply: customer.state,
    lines,
    taxIncluded: false,
    notes: 'Thank you! Pay by UPI using the QR.',
    status: s.status === 'draft' ? 'unpaid' : s.status,
    paid: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
export const STATUS_LABEL = { paid: 'Paid', unpaid: 'Unpaid', partial: 'Part paid', draft: 'Draft' } as const;

/* ------------------------------------------------------------------ tools */

export type Cat = 'Bills & shop' | 'Office' | 'Personal' | 'Kids' | 'Study' | 'Print & scan';
export type Tool = { key: string; label: string; hint: string; icon: LucideIcon; cat: Cat; words?: string };

export const CATS: { id: Cat; tone: string }[] = [
  { id: 'Bills & shop', tone: 'peach' },
  { id: 'Office', tone: 'indigo' },
  { id: 'Personal', tone: 'rose' },
  { id: 'Kids', tone: 'sun' },
  { id: 'Study', tone: 'sky' },
  { id: 'Print & scan', tone: 'mint' },
];

export const TOOLS: Tool[] = [
  { key: 'gst', label: 'GST bill', hint: 'Tax invoice with CGST/SGST or IGST and UPI QR', icon: Receipt, cat: 'Bills & shop', words: 'invoice gst bill tax' },
  { key: 'estimate', label: 'Estimate / quotation', hint: 'Uses your bill book and business details', icon: FileText, cat: 'Bills & shop', words: 'quote quotation estimate' },
  { key: 'bos', label: 'Bill of supply', hint: 'For composition dealers, no GST', icon: Wallet, cat: 'Bills & shop', words: 'bill supply composition' },
  { key: 'tags', label: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', icon: Tags, cat: 'Bills & shop', words: 'price tag mrp barcode label' },
  { key: 'offer', label: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', icon: Megaphone, cat: 'Bills & shop', words: 'sale offer poster discount' },
  { key: 'signs', label: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', icon: Store, cat: 'Bills & shop', words: 'sign board shop' },
  { key: 'upi', label: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', icon: QrCode, cat: 'Bills & shop', words: 'upi qr pay standee' },
  { key: 'card', label: 'Visiting cards', hint: '10 cards on one A4, with crop marks and UPI QR', icon: CreditCard, cat: 'Office', words: 'business card visiting' },
  { key: 'rent', label: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', icon: House, cat: 'Office', words: 'rent receipt hra landlord' },
  { key: 'salary', label: 'Salary slip', hint: 'Earnings, deductions and net pay in words', icon: Wallet, cat: 'Office', words: 'salary payslip' },
  { key: 'cert', label: 'Certificate', hint: 'Appreciation, participation, completion', icon: Ribbon, cat: 'Office', words: 'certificate award' },
  { key: 'agree', label: 'Rent agreement', hint: 'With stamp-paper space, ready to sign', icon: KeyRound, cat: 'Office', words: 'agreement rent lease' },
  { key: 'legal', label: 'Affidavit, NOC & letters', hint: 'Legal formats and leave letters', icon: FileLock, cat: 'Office', words: 'affidavit noc letter legal' },
  { key: 'resume', label: 'Resume', hint: 'One clean page, six designs', icon: User, cat: 'Personal', words: 'cv resume job' },
  { key: 'biodata', label: 'Marriage biodata', hint: 'English, Hindi or both, with photo', icon: Heart, cat: 'Personal', words: 'biodata marriage shaadi' },
  { key: 'id', label: 'ID & passport photos', hint: 'Passport photos and Aadhaar or PAN copies', icon: IdCard, cat: 'Personal', words: 'aadhaar pan passport photo id' },
  { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen, cat: 'Personal', words: 'invite invitation card birthday' },
  { key: 'collage', label: 'Collage', hint: 'Up to 9 photos on a page', icon: Images, cat: 'Personal', words: 'collage photos' },
  { key: 'poster', label: 'Big poster', hint: 'Printed big, across several sheets', icon: Expand, cat: 'Personal', words: 'poster big banner' },
  { key: 'tattoo', label: 'Tattoo stencils', hint: 'Flash designs and photo to stencil', icon: Sparkles, cat: 'Personal', words: 'tattoo stencil' },
  { key: 'trace', label: 'Tracing sheets', hint: 'ABC, 123 and Hindi letters', icon: Pencil, cat: 'Kids', words: 'tracing letters abc' },
  { key: 'maze', label: 'Mazes & word search', hint: 'Easy to hard puzzles', icon: Navigation, cat: 'Kids', words: 'maze puzzle word search' },
  { key: 'colour', label: 'Colouring pages', hint: 'Animals, festivals, vehicles', icon: Palette, cat: 'Kids', words: 'colouring coloring drawing' },
  { key: 'stickers', label: 'Name stickers', hint: 'For books, bottles and tiffins', icon: Star, cat: 'Kids', words: 'sticker name label' },
  { key: 'chores', label: 'Reward chart', hint: 'Stars for good habits', icon: Trophy, cat: 'Kids', words: 'chart reward chores' },
  { key: 'party', label: 'Party kit', hint: 'Banners, tags and games', icon: Gift, cat: 'Kids', words: 'party birthday banner' },
  { key: 'maths', label: 'Maths worksheets', hint: 'Any class, any level, with answers', icon: Calculator, cat: 'Study', words: 'maths math worksheet sums tables' },
  { key: 'qpaper', label: 'Question paper', hint: 'Sections, marks and answer key', icon: FileText, cat: 'Study', words: 'question paper exam test' },
  { key: 'omr', label: 'OMR sheet', hint: 'For mock tests', icon: CircleDot, cat: 'Study', words: 'omr exam' },
  { key: 'paper', label: 'Ruled & graph paper', hint: 'Lines, grid, dots', icon: NotebookPen, cat: 'Study', words: 'ruled graph paper' },
  { key: 'timetable', label: 'Timetable', hint: 'Week at a glance', icon: Clock, cat: 'Study', words: 'timetable schedule' },
  { key: 'flash', label: 'Flashcards', hint: 'Cut and learn', icon: Copy, cat: 'Study', words: 'flashcards' },
  { key: 'periodic', label: 'Periodic table', hint: 'Wall chart on A4', icon: Atom, cat: 'Study', words: 'periodic chemistry' },
  { key: 'pdf', label: 'PDF & documents', hint: 'PDF, photos, text files', icon: FileText, cat: 'Print & scan', words: 'pdf file document print word' },
  { key: 'photo', label: 'Photo', hint: 'From this device', icon: Image, cat: 'Print & scan', words: 'photo picture image' },
  { key: 'scan', label: 'Scan & sign', hint: 'Camera or photos, crop by hand', icon: ScanLine, cat: 'Print & scan', words: 'scan sign' },
  { key: 'extract', label: 'Extract text', hint: 'Text from a photo or PDF', icon: Type, cat: 'Print & scan', words: 'ocr extract text' },
  { key: 'labels', label: 'Labels', hint: 'Sticker sheets, 34 sizes', icon: Tag, cat: 'Print & scan', words: 'labels sticker address' },
  { key: 'canvas', label: 'Canvas', hint: 'Lay out your own page', icon: Brush, cat: 'Print & scan', words: 'canvas design' },
  { key: 'web', label: 'Webpage', hint: 'Paste text or open a link', icon: Globe, cat: 'Print & scan', words: 'web page link url' },
  { key: 'plans', label: 'Site plans', hint: 'Construction drawings to scale', icon: Map, cat: 'Print & scan', words: 'site plan map construction' },
];

/* ---------------------------------------------------------------- documents */

export type Doc = { id: string; title: string; meta: string; when: string; icon: LucideIcon; tone: string; status: 'Printed' | 'Saved' | 'On phone'; words: string };

export const DOCS: Doc[] = [
  { id: 'd1', title: 'Tax invoice · Agarwal Constructions', meta: 'SEH/25-26/318 · ₹14,868', when: '11:20 am', icon: Receipt, tone: 'peach', status: 'Printed', words: 'bill invoice agarwal' },
  { id: 'd2', title: 'Estimate · Hotel Pink Palace', meta: 'EST/25-26/044 · 200 items', when: 'Yesterday', icon: FileText, tone: 'indigo', status: 'Saved', words: 'estimate hotel quotation' },
  { id: 'd3', title: 'Price tags · LED bulbs', meta: '24 tags · 2 sheets', when: 'Yesterday', icon: Tags, tone: 'rose', status: 'Printed', words: 'price tags led bulb' },
  { id: 'd4', title: 'Rent receipt · November', meta: 'Shop 12 · ₹18,000', when: '1 Dec', icon: House, tone: 'mint', status: 'On phone', words: 'rent receipt november' },
  { id: 'd5', title: 'Class 4 maths · fractions', meta: 'Worksheet · 3 pages', when: '28 Nov', icon: Calculator, tone: 'sky', status: 'Saved', words: 'maths worksheet fractions' },
  { id: 'd6', title: 'Tax invoice · Sharma Traders', meta: 'SEH/25-26/302 · ₹5,664', when: '24 Nov', icon: Receipt, tone: 'peach', status: 'Printed', words: 'sharma traders bill invoice' },
];

export const DEVICES = [
  { id: 'v1', name: 'OnePlus Nord 4', detail: 'Phone app · printer connected · takes print-from-anywhere jobs', state: 'Online' },
  { id: 'v2', name: 'Shop PC · Edge', detail: 'This browser · Windows 11', state: 'This device' },
  { id: 'v3', name: 'MacBook Air · Chrome', detail: 'Last seen 4 days ago', state: '4 days ago' },
];

export const STORAGE = { used: 2.1, total: 5, parts: [
  { label: 'Bills', value: 0.38, color: '#f08a5d' },
  { label: 'Documents & PDFs', value: 0.86, color: '#5b5bf0' },
  { label: 'Photos & scans', value: 0.86, color: '#16a37f' },
] };
