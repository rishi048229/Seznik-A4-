/**
 * S5 "A4 Desk": realistic sample data (a wholesale grocery business in Jaipur, Rajasthan).
 * Mock-up only: nothing here is read from or written to the real stores.
 */
import {
  Atom,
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
  LayoutGrid,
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
  School,
  Search,
  ShoppingBag,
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
import type { Bill, BillLine, BillStatus, BillType, BusinessProfile } from '@/lib/bills/types';

export const USER = {
  name: 'Rakesh Sharma',
  first: 'Rakesh',
  initials: 'RS',
  phone: '+91 98290 41736',
  email: 'rakesh@sharmatraders.in',
  since: 'March 2025',
};

export const BUSINESS: BusinessProfile = {
  name: 'Sharma Traders',
  address: '14, Kishanpole Bazar, Near Choti Chaupar, Jaipur, Rajasthan 302001',
  state: '08',
  gstin: '08ABCPS4821K1Z6',
  phone: '98290 41736',
  email: 'accounts@sharmatraders.in',
  upiId: 'sharmatraders@okicici',
  bankName: 'Bank of Baroda, Johari Bazar',
  accountNo: '29810200004417',
  ifsc: 'BARB0JOHARI',
  terms: 'Goods once sold will not be taken back. Subject to Jaipur jurisdiction.',
  prefix: 'ST',
  counters: { '25-26': 142 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

/* ------------------------------------------------------------------ desk sheets */

export type SheetKind = 'invoice' | 'receipt' | 'worksheet' | 'resume' | 'pricetags' | 'certificate' | 'labels' | 'maths' | 'biodata' | 'upi' | 'salary' | 'graph';

export type DeskSheet = {
  id: string;
  kind: SheetKind;
  title: string;
  meta: string;
  when: string;
  /** Where it came from: made here, or synced from the phone. */
  from: 'web' | 'phone';
  printed?: number;
  draft?: boolean;
  /** Scatter on the desk: rotation in degrees and a small nudge. */
  rot: number;
  dx: number;
  dy: number;
};

export const DESK: DeskSheet[] = [
  { id: 'd1', kind: 'invoice', title: 'ST/25-26/142', meta: 'Gupta Kirana Store · ₹18,538', when: '10 min ago', from: 'web', draft: true, rot: -3.2, dx: 0, dy: 6 },
  { id: 'd2', kind: 'pricetags', title: 'Diwali price tags', meta: '24 tags · 2 pages', when: '1 hr ago', from: 'web', printed: 2, rot: 2.4, dx: -6, dy: -4 },
  { id: 'd3', kind: 'worksheet', title: 'ABC tracing, Aarav', meta: 'Kids · capital letters', when: 'Today, 8:40 am', from: 'phone', printed: 1, rot: -1.4, dx: 4, dy: 12 },
  { id: 'd4', kind: 'receipt', title: 'Rent receipts Apr–Jun', meta: '3 per page · HRA', when: 'Yesterday', from: 'web', printed: 1, rot: 3.6, dx: -2, dy: 0 },
  { id: 'd5', kind: 'maths', title: 'Class 3 maths, addition', meta: 'Study · 40 sums', when: 'Yesterday', from: 'phone', rot: -2.6, dx: 8, dy: -2 },
  { id: 'd6', kind: 'resume', title: 'Resume, Priya Sharma', meta: 'One page · Clean', when: 'Mon', from: 'web', printed: 3, rot: 1.8, dx: -4, dy: 10 },
  { id: 'd7', kind: 'upi', title: 'UPI pay standee', meta: 'sharmatraders@okicici', when: 'Sun', from: 'web', printed: 1, rot: -0.8, dx: 2, dy: 4 },
  { id: 'd8', kind: 'certificate', title: 'Best Employee, Dec', meta: 'Certificate · Mohan Lal', when: 'Sat', from: 'phone', rot: 2.9, dx: -8, dy: -6 },
];

/* ------------------------------------------------------------------ bills */

const RICE = { name: 'Basmati rice, 25 kg bag', hsn: '1006', unit: 'bag', rate: 2150, discount: 0, gstRate: 5 };
const OIL = { name: 'Refined sunflower oil, 15 L tin', hsn: '1512', unit: 'tin', rate: 2280, discount: 0, gstRate: 5 };
const SUGAR = { name: 'Sugar, 50 kg bag', hsn: '1701', unit: 'bag', rate: 2125, discount: 0, gstRate: 5 };
const DAL = { name: 'Toor dal, 30 kg bag', hsn: '0713', unit: 'bag', rate: 3960, discount: 0, gstRate: 0 };
const ATTA = { name: 'Chakki atta, 50 kg bag', hsn: '1101', unit: 'bag', rate: 1840, discount: 0, gstRate: 0 };
const GHEE = { name: 'Desi ghee, 15 kg tin', hsn: '0405', unit: 'tin', rate: 8250, discount: 0, gstRate: 5 };
const TEA = { name: 'Assam CTC tea, 1 kg pack', hsn: '0902', unit: 'pack', rate: 420, discount: 0, gstRate: 5 };
const BOX = { name: 'Steel storage container, 10 L', hsn: '7323', unit: 'pcs', rate: 365, discount: 0, gstRate: 18 };
const MASALA = { name: 'Garam masala, 500 g', hsn: '0910', unit: 'pack', rate: 210, discount: 0, gstRate: 5 };
const l = (item: Omit<BillLine, 'qty'>, qty: number, discount = 0): BillLine => ({ ...item, qty, discount });

export const CUSTOMERS = {
  gupta: { name: 'Gupta Kirana Store', phone: '94140 22871', gstin: '08AAKPG3319M1ZQ', address: 'Shop 6, Raja Park Main Road, Jaipur 302004', state: '08' },
  mehta: { name: 'Mehta Provisions', phone: '98250 66104', gstin: '24AFHPM7720L1Z3', address: '22, Manek Chowk, Ahmedabad 380001', state: '24' },
  hotel: { name: 'Hotel Shree Palace', phone: '0294 242 1180', gstin: '08AADFH5521Q1ZK', address: 'Lake Pichola Road, Udaipur 313001', state: '08' },
  omsai: { name: 'Om Sai Medical & General', phone: '97842 10336', gstin: '', address: 'Malviya Nagar, Jaipur 302017', state: '08' },
  cash: { name: 'Cash customer', phone: '', gstin: '', address: '', state: '08' },
  agarwal: { name: 'Agarwal Sweets', phone: '94133 70214', gstin: '08AHGPA6402D1ZT', address: 'Naya Bazar, Ajmer 305001', state: '08' },
  patel: { name: 'Patel Hardware & Sons', phone: '98260 31879', gstin: '23AAPFP9013R1Z8', address: 'Siyaganj, Indore 452007', state: '23' },
  school: { name: 'Shri Ram Public School', phone: '0141 270 5544', gstin: '', address: 'Vaishali Nagar, Jaipur 302021', state: '08' },
  bansal: { name: 'Bansal Departmental Store', phone: '94140 88120', gstin: '08AAKFB2290H1ZP', address: 'Gumanpura, Kota 324007', state: '08' },
  tiffin: { name: 'Lakshmi Tiffin Centre', phone: '96490 12577', gstin: '', address: 'Sindhi Camp, Jaipur 302001', state: '08' },
};
export type CustomerKey = keyof typeof CUSTOMERS;

export type BillRow = {
  id: string;
  number: string;
  type: BillType;
  customer: CustomerKey;
  date: string;
  iso: string;
  status: BillStatus;
  lines: BillLine[];
  amount: number;
};

const ROWS: Omit<BillRow, 'amount'>[] = [
  { id: 'b142', number: 'ST/25-26/142', type: 'tax', customer: 'gupta', date: '22 Dec', iso: '2025-12-22', status: 'unpaid', lines: [l(RICE, 4), l(OIL, 2, 2), l(SUGAR, 1), l(BOX, 6)] },
  { id: 'b141', number: 'ST/25-26/141', type: 'tax', customer: 'mehta', date: '21 Dec', iso: '2025-12-21', status: 'paid', lines: [l(GHEE, 3), l(RICE, 8), l(TEA, 20), l(BOX, 12)] },
  { id: 'e019', number: 'EST/25-26/019', type: 'estimate', customer: 'hotel', date: '21 Dec', iso: '2025-12-21', status: 'unpaid', lines: [l(RICE, 12, 3), l(GHEE, 4, 3), l(DAL, 6), l(ATTA, 10), l(MASALA, 30)] },
  { id: 'b140', number: 'ST/25-26/140', type: 'tax', customer: 'omsai', date: '20 Dec', iso: '2025-12-20', status: 'partial', lines: [l(TEA, 6), l(SUGAR, 2), l(MASALA, 8)] },
  { id: 's031', number: 'BOS/25-26/031', type: 'supply', customer: 'cash', date: '20 Dec', iso: '2025-12-20', status: 'paid', lines: [l(ATTA, 1), l(TEA, 2)] },
  { id: 'b139', number: 'ST/25-26/139', type: 'tax', customer: 'agarwal', date: '19 Dec', iso: '2025-12-19', status: 'paid', lines: [l(GHEE, 2), l(SUGAR, 2), l(OIL, 1)] },
  { id: 'b138', number: 'ST/25-26/138', type: 'tax', customer: 'patel', date: '18 Dec', iso: '2025-12-18', status: 'unpaid', lines: [l(BOX, 24), l(TEA, 4)] },
  { id: 'e018', number: 'EST/25-26/018', type: 'estimate', customer: 'school', date: '17 Dec', iso: '2025-12-17', status: 'unpaid', lines: [l(RICE, 6), l(DAL, 4), l(ATTA, 6), l(OIL, 2)] },
  { id: 'b137', number: 'ST/25-26/137', type: 'tax', customer: 'bansal', date: '16 Dec', iso: '2025-12-16', status: 'paid', lines: [l(RICE, 6), l(OIL, 4), l(SUGAR, 3), l(TEA, 10)] },
  { id: 's030', number: 'BOS/25-26/030', type: 'supply', customer: 'tiffin', date: '15 Dec', iso: '2025-12-15', status: 'paid', lines: [l(ATTA, 1), l(DAL, 1)] },
];

export const BILLS: BillRow[] = ROWS.map((row) => ({
  ...row,
  amount: billTotals({ lines: row.lines, taxIncluded: false, type: row.type, placeOfSupply: CUSTOMERS[row.customer].state }, BUSINESS.state).total,
}));

export const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
export const STATUS_LABEL: Record<BillStatus, string> = { paid: 'Paid', unpaid: 'Due', partial: 'Part paid' };

export const CATALOGUE = [RICE, OIL, SUGAR, DAL, ATTA, GHEE, TEA, BOX, MASALA];

export function billFor(row: BillRow): Bill {
  return {
    id: row.id,
    type: row.type,
    number: row.number,
    date: row.iso,
    customer: CUSTOMERS[row.customer],
    placeOfSupply: CUSTOMERS[row.customer].state,
    lines: row.lines,
    taxIncluded: false,
    notes: row.id === 'b142' ? 'Delivery by tempo, Tuesday morning.' : '',
    status: row.status,
    paid: row.status === 'partial' ? Math.round(row.amount / 2) : row.status === 'paid' ? row.amount : 0,
    createdAt: 0,
    updatedAt: 0,
  };
}

/* ------------------------------------------------------------------ tools (the drawer) */

export type Tool = { key: string; label: string; hint: string; icon: LucideIcon; tag?: 'New' | 'Popular' };
export type Compartment = { id: string; title: string; caption: string; tone: 'manila' | 'mint' | 'peach' | 'sky' | 'lilac' | 'sun' | 'kraft'; tools: Tool[] };

export const DRAWER: Compartment[] = [
  {
    id: 'business',
    title: 'Business',
    caption: 'Bills and the shop counter',
    tone: 'manila',
    tools: [
      { key: 'bills', label: 'GST bills', hint: 'Tax invoice, bill of supply, estimate', icon: Receipt, tag: 'Popular' },
      { key: 'price-tags', label: 'Price tags', hint: 'MRP, % off and barcode', icon: Tags },
      { key: 'signs', label: 'Shop signs', hint: 'Open, closed, no credit', icon: Store },
      { key: 'offer', label: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', icon: Megaphone },
      { key: 'upi', label: 'UPI pay standee', hint: 'Your QR for the counter', icon: QrCode },
    ],
  },
  {
    id: 'office',
    title: 'Office',
    caption: 'Paperwork, filled in and printed',
    tone: 'kraft',
    tools: [
      { key: 'card', label: 'Visiting cards', hint: '10 on one A4, crop marks', icon: CreditCard },
      { key: 'rent', label: 'Rent receipts', hint: 'Monthly, for HRA', icon: House },
      { key: 'salary', label: 'Salary slip', hint: 'Net pay in words', icon: Wallet },
      { key: 'cert', label: 'Certificate', hint: 'Appreciation, completion', icon: Ribbon },
      { key: 'agreement', label: 'Rent agreement', hint: 'Stamp-paper space', icon: KeyRound, tag: 'New' },
      { key: 'affidavit', label: 'Affidavit & NOC', hint: 'Legal formats', icon: FileLock },
      { key: 'vehicle', label: 'Vehicle sale', hint: 'Buyer and seller details', icon: Car },
      { key: 'leave', label: 'Letters', hint: 'Leave, resignation, authority', icon: Mail },
    ],
  },
  {
    id: 'personal',
    title: 'Personal',
    caption: 'Life’s paperwork',
    tone: 'peach',
    tools: [
      { key: 'resume', label: 'Resume', hint: 'One clean page, six designs', icon: User },
      { key: 'biodata', label: 'Marriage biodata', hint: 'English, Hindi or both', icon: Heart },
      { key: 'id', label: 'ID & passport photos', hint: 'Photos and card copies', icon: IdCard },
      { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: MailOpen },
      { key: 'collage', label: 'Collage', hint: 'Up to 9 photos', icon: Images },
      { key: 'poster', label: 'Big poster', hint: 'Across A4 sheets', icon: Expand },
      { key: 'notes', label: 'Notes & QR', hint: 'Text, QR, barcodes', icon: Pencil },
    ],
  },
  {
    id: 'kids',
    title: 'Kids',
    caption: 'Play and learn',
    tone: 'sun',
    tools: [
      { key: 'trace', label: 'ABC tracing', hint: 'Letters and numbers', icon: Pencil, tag: 'Popular' },
      { key: 'maze', label: 'Mazes', hint: 'Easy to tricky', icon: Navigation },
      { key: 'wordsearch', label: 'Word search', hint: 'Your own words', icon: Search },
      { key: 'colour', label: 'Colouring', hint: 'Animals, festivals', icon: Palette },
      { key: 'stickers', label: 'Name stickers', hint: 'Books and bottles', icon: Star },
      { key: 'chores', label: 'Reward chart', hint: 'Stars for the fridge', icon: Trophy },
      { key: 'party', label: 'Party kit', hint: 'Bunting, tags, cards', icon: Gift },
      { key: 'kcert', label: 'Kids award', hint: 'Star of the week', icon: Medal },
    ],
  },
  {
    id: 'study',
    title: 'Study',
    caption: 'School, exams, notes',
    tone: 'sky',
    tools: [
      { key: 'maths', label: 'Maths sheets', hint: 'Any level, with answers', icon: Calculator },
      { key: 'qpaper', label: 'Question paper', hint: 'Sections and marks', icon: CircleHelp, tag: 'New' },
      { key: 'omr', label: 'OMR sheet', hint: 'Bubble answer sheets', icon: CircleDot },
      { key: 'paper', label: 'Ruled & graph', hint: 'Lines, grid, dots', icon: NotebookPen },
      { key: 'timetable', label: 'Timetable', hint: 'Week at a glance', icon: Clock },
      { key: 'flash', label: 'Flashcards', hint: 'Cut and study', icon: Copy },
      { key: 'periodic', label: 'Periodic table', hint: 'Wall chart', icon: Atom },
    ],
  },
  {
    id: 'print',
    title: 'Print & scan',
    caption: 'Files, photos, the web',
    tone: 'mint',
    tools: [
      { key: 'pdf', label: 'PDF & docs', hint: 'PDF, Word, photos', icon: FileText, tag: 'Popular' },
      { key: 'photo', label: 'Photo', hint: 'From this computer', icon: Image },
      { key: 'scan', label: 'Scan & sign', hint: 'Crop by hand, sign', icon: ScanLine },
      { key: 'extract', label: 'Extract text', hint: 'OCR from photo or PDF', icon: Type },
      { key: 'web', label: 'Webpage', hint: 'Paste a link', icon: Globe },
      { key: 'labels', label: 'Labels', hint: 'Sticker sheets, 34 sizes', icon: Tag },
    ],
  },
  {
    id: 'make',
    title: 'Make your own',
    caption: 'Free layout and fun',
    tone: 'lilac',
    tools: [
      { key: 'canvas', label: 'Canvas', hint: 'Lay out your own page', icon: Brush },
      { key: 'templates', label: 'Templates', hint: 'Start from a design', icon: LayoutGrid },
      { key: 'tattoo', label: 'Tattoo stencils', hint: '72 flash designs, mirrored', icon: Sparkles },
      { key: 'plans', label: 'Site plans', hint: 'To scale, across sheets', icon: Map },
      { key: 'store', label: 'Shop from us', hint: 'Paper, rolls, printers', icon: ShoppingBag },
    ],
  },
];

/** The pen cup on the desk: the six tools used most. */
export const PEN_CUP = [
  { key: 'bills', label: 'GST bill', icon: Receipt, tone: 'green' },
  { key: 'pdf', label: 'PDF', icon: FileText, tone: 'ink' },
  { key: 'scan', label: 'Scan', icon: ScanLine, tone: 'red' },
  { key: 'labels', label: 'Labels', icon: Tag, tone: 'yellow' },
  { key: 'trace', label: 'Kids', icon: Pencil, tone: 'blue' },
  { key: 'canvas', label: 'Canvas', icon: Brush, tone: 'lilac' },
] as const;

export const FOLDERS = [
  {
    id: 'business',
    title: 'Business',
    tone: 'manila' as const,
    stat: '14 bills this month',
    statB: '₹1,84,250 billed · ₹36,281 due',
    items: [
      { label: 'GST bills', icon: Receipt },
      { label: 'Shop kit', icon: Store },
      { label: 'Office forms', icon: Briefcase },
      { label: 'Agreements', icon: CheckCheck },
    ],
  },
  {
    id: 'kids',
    title: 'Kids',
    tone: 'sun' as const,
    stat: 'Aarav, age 5',
    statB: '6 sheets printed this week',
    items: [
      { label: 'ABC tracing', icon: Pencil },
      { label: 'Mazes', icon: Navigation },
      { label: 'Colouring', icon: Palette },
      { label: 'Reward chart', icon: Trophy },
    ],
  },
  {
    id: 'study',
    title: 'Study',
    tone: 'sky' as const,
    stat: 'Class 3 and Class 9',
    statB: 'Unit test on Friday',
    items: [
      { label: 'Maths sheets', icon: Calculator },
      { label: 'Question paper', icon: CircleHelp },
      { label: 'OMR sheet', icon: CircleDot },
      { label: 'Flashcards', icon: Copy },
    ],
  },
];

export const QUEUE_SEED = [
  { id: 'q1', title: 'Rent receipts Apr–Jun', pages: 1, state: 'done' as const, via: 'This computer', when: '9:12 am' },
  { id: 'q2', title: 'Diwali price tags', pages: 2, state: 'done' as const, via: 'Phone · print from anywhere', when: '8:55 am' },
];

export const DEVICES = [
  { id: 'dv1', name: 'Pixel 8', detail: 'Seznik A4 app · Android 15', seen: 'Active now', kind: 'phone' as const, primary: true },
  { id: 'dv2', name: 'Chrome on Windows', detail: 'This browser · Jaipur', seen: 'This device', kind: 'laptop' as const },
  { id: 'dv3', name: 'Redmi Note 13', detail: 'Seznik A4 app · shop counter', seen: '3 days ago', kind: 'phone' as const },
];

export const CONNECTED_AIS = [
  { id: 'c1', name: 'Claude desktop', scope: 'Make, edit and print bills', since: 'Connected 3 Dec', last: 'Used today' },
  { id: 'c2', name: 'Cursor', scope: 'Read bills and customers', since: 'Connected 28 Nov', last: 'Used 6 days ago' },
];

export const AI_PROVIDERS = [
  { id: 'claude', name: 'Claude', by: 'Anthropic', key: 'sk-ant-…4f2a' },
  { id: 'gemini', name: 'Gemini', by: 'Google', key: '' },
  { id: 'chatgpt', name: 'ChatGPT', by: 'OpenAI', key: '' },
] as const;
