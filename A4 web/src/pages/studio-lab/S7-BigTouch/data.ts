import {
  Atom,
  Briefcase,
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
  Laugh,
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

import type { Bill, BillLine, BusinessProfile } from '@/lib/bills/types';

/* Sample data for the Big Touch mock-up: a stationery and photocopy shop in Pune. */

export const OWNER = { first: 'Ramesh', name: 'Ramesh Kulkarni', phone: '+91 98220 41736', email: 'ramesh.kulkarni@gmail.com', initials: 'RK' };

export const BUSINESS: BusinessProfile = {
  name: 'Shree Ganesh Stationers',
  address: 'Shop 4, Laxmi Road, Sadashiv Peth, Pune 411030',
  state: '27',
  gstin: '27AAKPK4471M1Z8',
  phone: '98220 41736',
  email: 'shreeganesh.pune@gmail.com',
  upiId: 'shreeganesh@okaxis',
  bankName: 'Bank of Maharashtra',
  accountNo: '60192837465',
  ifsc: 'MAHB0000123',
  terms: 'Goods once sold will not be taken back. Subject to Pune jurisdiction.',
  prefix: 'SGS',
  counters: { '25-26': 241 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

export type Customer = { id: string; name: string; phone: string; gstin: string; city: string; state: string; stateName: string; bills: number };

export const CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Sharma Traders', phone: '98901 22314', gstin: '27AADFS8821L1ZQ', city: 'Kothrud, Pune', state: '27', stateName: 'Maharashtra', bills: 38 },
  { id: 'c2', name: 'Gupta Medical Stores', phone: '97654 10982', gstin: '27ABHPG3390C1Z2', city: 'Aundh, Pune', state: '27', stateName: 'Maharashtra', bills: 21 },
  { id: 'c3', name: 'Patel Agencies', phone: '98250 77120', gstin: '24AAGFP6612R1ZK', city: 'Navrangpura, Ahmedabad', state: '24', stateName: 'Gujarat', bills: 9 },
  { id: 'c4', name: 'Bright Future Coaching', phone: '90110 55432', gstin: '', city: 'Deccan, Pune', state: '27', stateName: 'Maharashtra', bills: 14 },
  { id: 'c5', name: 'Walk-in customer', phone: '', gstin: '', city: 'Cash sale', state: '27', stateName: 'Maharashtra', bills: 112 },
];

export type Product = { id: string; name: string; hsn: string; unit: string; rate: number; gst: number };

export const PRODUCTS: Product[] = [
  { id: 'p1', name: 'A4 copier paper, 75 GSM (ream)', hsn: '4802', unit: 'pcs', rate: 300, gst: 18 },
  { id: 'p2', name: 'Thermal A4 roll, 100 sheets', hsn: '4809', unit: 'pcs', rate: 450, gst: 18 },
  { id: 'p3', name: 'Ball pen, blue (box of 10)', hsn: '9608', unit: 'box', rate: 120, gst: 18 },
  { id: 'p4', name: 'Spiral binding, A4', hsn: '9988', unit: 'job', rate: 40, gst: 18 },
  { id: 'p5', name: 'Box file, foolscap', hsn: '4820', unit: 'pcs', rate: 85, gst: 18 },
  { id: 'p6', name: 'Long notebook, 200 pages', hsn: '4820', unit: 'pcs', rate: 65, gst: 5 },
];

export const DRAFT_LINES: BillLine[] = [
  { name: 'A4 copier paper, 75 GSM (ream)', hsn: '4802', qty: 4, unit: 'pcs', rate: 300, discount: 0, gstRate: 18 },
  { name: 'Ball pen, blue (box of 10)', hsn: '9608', qty: 2, unit: 'box', rate: 120, discount: 0, gstRate: 18 },
  { name: 'Box file, foolscap', hsn: '4820', qty: 6, unit: 'pcs', rate: 85, discount: 5, gstRate: 18 },
];

export function draftBill(customer: Customer, lines: BillLine[]): Bill {
  return {
    id: 's7-draft',
    type: 'tax',
    number: 'SGS/25-26/242',
    date: '2026-12-22',
    customer: { name: customer.name, phone: customer.phone, gstin: customer.gstin, address: customer.city, state: customer.state },
    placeOfSupply: customer.state,
    lines,
    taxIncluded: false,
    notes: 'Thank you for your business!',
    status: 'unpaid',
    paid: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export type BillKind = 'tax' | 'supply' | 'estimate';
export type BillState = 'paid' | 'unpaid' | 'partial' | 'draft';

export type SavedBill = { id: string; number: string; kind: BillKind; customer: string; date: string; total: number; status: BillState; items: number };

export const SAVED_BILLS: SavedBill[] = [
  { id: 'b0', number: 'SGS/25-26/242', kind: 'tax', customer: 'Sharma Traders', date: 'Today, 11:40', total: 2083.39, status: 'draft', items: 3 },
  { id: 'b1', number: 'SGS/25-26/241', kind: 'tax', customer: 'Gupta Medical Stores', date: 'Today, 10:05', total: 3186, status: 'paid', items: 5 },
  { id: 'b2', number: 'EST/25-26/019', kind: 'estimate', customer: 'Bright Future Coaching', date: 'Yesterday', total: 12980, status: 'unpaid', items: 7 },
  { id: 'b3', number: 'SGS/25-26/240', kind: 'tax', customer: 'Patel Agencies', date: 'Yesterday', total: 8968, status: 'partial', items: 4 },
  { id: 'b4', number: 'SGS/25-26/239', kind: 'tax', customer: 'Walk-in customer', date: '20 Dec', total: 354, status: 'paid', items: 2 },
  { id: 'b5', number: 'BOS/25-26/031', kind: 'supply', customer: 'Joshi Xerox Centre', date: '19 Dec', total: 1450, status: 'paid', items: 3 },
  { id: 'b6', number: 'SGS/25-26/238', kind: 'tax', customer: 'Sharma Traders', date: '18 Dec', total: 5664, status: 'unpaid', items: 6 },
  { id: 'b7', number: 'EST/25-26/018', kind: 'estimate', customer: 'Deshmukh Classes', date: '16 Dec', total: 4720, status: 'unpaid', items: 3 },
];

export const KIND_LABEL: Record<BillKind, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
export const STATUS_LABEL: Record<BillState, string> = { paid: 'Paid', unpaid: 'Not paid', partial: 'Part paid', draft: 'Draft' };

/* ------------------------------------------------------------------ tools */

export type ToolGroup = 'business' | 'office' | 'shop' | 'personal' | 'kids' | 'study' | 'print';

export type Tool = { key: string; label: string; hi: string; hint: string; icon: LucideIcon; group: ToolGroup; isNew?: boolean };

export const GROUPS: { key: ToolGroup; label: string; hi: string; tone: string }[] = [
  { key: 'business', label: 'Bills', hi: 'बिल', tone: 'saffron' },
  { key: 'shop', label: 'Shop kit', hi: 'दुकान', tone: 'rose' },
  { key: 'office', label: 'Office', hi: 'ऑफिस', tone: 'teal' },
  { key: 'personal', label: 'Personal', hi: 'निजी', tone: 'violet' },
  { key: 'kids', label: 'Kids', hi: 'बच्चे', tone: 'sun' },
  { key: 'study', label: 'Study', hi: 'पढ़ाई', tone: 'sky' },
  { key: 'print', label: 'Print & scan', hi: 'प्रिंट', tone: 'leaf' },
];

export const TOOLS: Tool[] = [
  { key: 'gst', label: 'GST bill', hi: 'जीएसटी बिल', hint: 'Tax invoice with UPI QR', icon: Receipt, group: 'business' },
  { key: 'estimate', label: 'Estimate', hi: 'कोटेशन', hint: 'Quotation for a customer', icon: FileText, group: 'business' },
  { key: 'bos', label: 'Bill of supply', hi: 'बिना जीएसटी', hint: 'For composition shops', icon: Wallet, group: 'business' },
  { key: 'tags', label: 'Price tags', hi: 'प्राइस टैग', hint: 'MRP, % off and barcode', icon: Tags, group: 'shop' },
  { key: 'offer', label: 'Offer poster', hi: 'ऑफर पोस्टर', hint: 'SALE, 50% OFF, Buy 1 Get 1', icon: Megaphone, group: 'shop' },
  { key: 'signs', label: 'Shop signs', hi: 'दुकान बोर्ड', hint: 'Open, closed, no credit', icon: Store, group: 'shop' },
  { key: 'upi', label: 'UPI standee', hi: 'यूपीआई QR', hint: 'Your QR for the counter', icon: QrCode, group: 'shop' },
  { key: 'card', label: 'Visiting cards', hi: 'विज़िटिंग कार्ड', hint: '10 on one A4 sheet', icon: CreditCard, group: 'office', isNew: true },
  { key: 'rent', label: 'Rent receipt', hi: 'किराया रसीद', hint: 'Monthly, for HRA', icon: House, group: 'office' },
  { key: 'salary', label: 'Salary slip', hi: 'वेतन पर्ची', hint: 'Net pay in words', icon: Wallet, group: 'office' },
  { key: 'cert', label: 'Certificate', hi: 'प्रमाण पत्र', hint: 'Appreciation, completion', icon: Ribbon, group: 'office' },
  { key: 'agree', label: 'Rent agreement', hi: 'किरायानामा', hint: 'Ready to sign', icon: KeyRound, group: 'office', isNew: true },
  { key: 'affidavit', label: 'Affidavit & NOC', hi: 'शपथ पत्र', hint: 'Legal formats', icon: FileLock, group: 'office' },
  { key: 'resume', label: 'Resume', hi: 'बायोडेटा (CV)', hint: 'One clean page', icon: User, group: 'personal' },
  { key: 'biodata', label: 'Marriage biodata', hi: 'शादी बायोडाटा', hint: 'Hindi, English or both', icon: Heart, group: 'personal', isNew: true },
  { key: 'id', label: 'ID & passport', hi: 'फ़ोटो, आधार', hint: 'Photos and card copies', icon: IdCard, group: 'personal' },
  { key: 'cards', label: 'Cards & invites', hi: 'निमंत्रण', hint: 'Birthday, puja, wedding', icon: MailOpen, group: 'personal' },
  { key: 'collage', label: 'Collage', hi: 'कोलाज', hint: 'Up to 9 photos', icon: Images, group: 'personal' },
  { key: 'poster', label: 'Big poster', hi: 'बड़ा पोस्टर', hint: 'Across many sheets', icon: Expand, group: 'personal' },
  { key: 'notes', label: 'Notes & QR', hi: 'नोट्स', hint: 'Text, QR, barcodes', icon: Pencil, group: 'personal' },
  { key: 'tattoo', label: 'Tattoo stencils', hi: 'टैटू', hint: 'Flash and stencils', icon: Sparkles, group: 'personal' },
  { key: 'trace', label: 'Tracing', hi: 'अक्षर लिखना', hint: 'ABC, 123, अ आ इ', icon: Pencil, group: 'kids', isNew: true },
  { key: 'maze', label: 'Mazes', hi: 'भूलभुलैया', hint: 'Easy to hard', icon: Navigation, group: 'kids' },
  { key: 'colour', label: 'Colouring', hi: 'रंग भरो', hint: 'Animals, festivals', icon: Palette, group: 'kids' },
  { key: 'stickers', label: 'Name stickers', hi: 'स्टिकर', hint: 'Books and bottles', icon: Star, group: 'kids' },
  { key: 'chores', label: 'Reward chart', hi: 'इनाम चार्ट', hint: 'Stars for good habits', icon: Trophy, group: 'kids' },
  { key: 'party', label: 'Party kit', hi: 'पार्टी', hint: 'Banners and tags', icon: Gift, group: 'kids' },
  { key: 'kcert', label: 'Kids award', hi: 'बच्चों का पुरस्कार', hint: 'Star of the week', icon: Medal, group: 'kids' },
  { key: 'maths', label: 'Maths sheets', hi: 'गणित', hint: 'Any class, any level', icon: Calculator, group: 'study', isNew: true },
  { key: 'qpaper', label: 'Question paper', hi: 'प्रश्न पत्र', hint: 'With answer key', icon: FileText, group: 'study' },
  { key: 'omr', label: 'OMR sheet', hi: 'ओएमआर', hint: 'For mock tests', icon: CircleDot, group: 'study' },
  { key: 'paper', label: 'Ruled & graph', hi: 'रूल्ड पेपर', hint: 'Lines, grid, dots', icon: NotebookPen, group: 'study' },
  { key: 'timetable', label: 'Timetable', hi: 'टाइम टेबल', hint: 'Week at a glance', icon: Clock, group: 'study' },
  { key: 'flash', label: 'Flashcards', hi: 'फ्लैशकार्ड', hint: 'Cut and learn', icon: Copy, group: 'study' },
  { key: 'periodic', label: 'Periodic table', hi: 'आवर्त सारणी', hint: 'Wall chart on A4', icon: Atom, group: 'study' },
  { key: 'pdf', label: 'PDF & docs', hi: 'फ़ाइल प्रिंट', hint: 'PDF, Word, photos', icon: FileText, group: 'print' },
  { key: 'photo', label: 'Photo', hi: 'फ़ोटो', hint: 'From this device', icon: Image, group: 'print' },
  { key: 'scan', label: 'Scan & sign', hi: 'स्कैन', hint: 'Camera or photos', icon: ScanLine, group: 'print' },
  { key: 'extract', label: 'Extract text', hi: 'टेक्स्ट निकालें', hint: 'From a photo or PDF', icon: Type, group: 'print' },
  { key: 'labels', label: 'Labels', hi: 'लेबल', hint: 'Sticker sheets, 34 sizes', icon: Tag, group: 'print' },
  { key: 'canvas', label: 'Canvas', hi: 'अपना डिज़ाइन', hint: 'Lay out your own page', icon: Brush, group: 'print' },
  { key: 'web', label: 'Webpage', hi: 'वेबपेज', hint: 'Paste a link', icon: Globe, group: 'print' },
  { key: 'plans', label: 'Site plans', hi: 'नक्शा', hint: 'Drawings to scale', icon: Map, group: 'print' },
];

export const POPULAR = ['gst', 'pdf', 'scan', 'tags', 'rent', 'trace', 'maths', 'id'];

export const SEARCH_ICON = Search;

/* ----------------------------------------------------------------- recent */

export type Recent = { id: string; title: string; kind: string; when: string; icon: LucideIcon; tone: string; pages: number; status: 'printed' | 'saved' | 'phone' };

export const RECENT: Recent[] = [
  { id: 'r1', title: 'Bill · Gupta Medical Stores', kind: 'Tax invoice · ₹3,186', when: '10:05 am', icon: Receipt, tone: 'saffron', pages: 2, status: 'printed' },
  { id: 'r2', title: 'Price tags · Diwali offer', kind: '24 tags · 2 sheets', when: '9:30 am', icon: Tags, tone: 'rose', pages: 2, status: 'printed' },
  { id: 'r3', title: 'Aadhaar copy · Meera', kind: 'ID copy · front and back', when: 'Yesterday', icon: IdCard, tone: 'violet', pages: 1, status: 'phone' },
  { id: 'r4', title: 'Class 3 maths, tables 2–9', kind: 'Worksheet · 4 pages', when: 'Yesterday', icon: Calculator, tone: 'sky', pages: 4, status: 'saved' },
];

export const TODAY = { bills: 6, amount: 18450, prints: 23, unpaid: 3, unpaidAmount: 27612 };

export const DEVICES = [
  { id: 'd1', name: 'Redmi Note 13 Pro', kind: 'Phone app', detail: 'Printer connected · prints jobs from anywhere', seen: 'Online now', icon: 'phone' as const },
  { id: 'd2', name: 'Shop laptop · Chrome', kind: 'This browser', detail: 'Windows 11 · Web Serial and Bluetooth', seen: 'This device', icon: 'laptop' as const },
  { id: 'd3', name: 'Samsung Galaxy Tab A9', kind: 'Phone app', detail: 'Last synced 2 days ago', seen: '2 days ago', icon: 'tablet' as const },
];

export const STORAGE = { used: 1.34, total: 5, parts: [
  { label: 'Bills & documents', value: 0.42, tone: 'saffron' },
  { label: 'Photos & scans', value: 0.71, tone: 'teal' },
  { label: 'Designs', value: 0.21, tone: 'violet' },
] };
