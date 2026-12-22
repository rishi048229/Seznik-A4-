/**
 * S6 "Dark Pro": realistic sample data (a stationery and office-supplies shop in Pune, Maharashtra).
 * Mock-up only: nothing here is read from or written to the real stores.
 */
import {
  Atom,
  Brush,
  Calculator,
  Car,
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

export type SheetKind = 'invoice' | 'receipt' | 'worksheet' | 'resume' | 'pricetags' | 'certificate' | 'labels' | 'maths' | 'biodata' | 'upi' | 'salary' | 'graph';

export const USER = { name: 'Neha Kulkarni', initials: 'NK', phone: '+91 98220 57314', email: 'neha@kulkarnistationers.in', since: 'June 2025' };

export const BUSINESS: BusinessProfile = {
  name: 'Kulkarni Stationers',
  address: 'Shop 3, Laxmi Road, near Tulshibaug, Sadashiv Peth, Pune, Maharashtra 411030',
  state: '27',
  gstin: '27AAKPK7712E1ZB',
  phone: '98220 57314',
  email: 'accounts@kulkarnistationers.in',
  upiId: 'kulkarnistationers@okhdfc',
  bankName: 'HDFC Bank, Laxmi Road',
  accountNo: '50200041178823',
  ifsc: 'HDFC0000189',
  terms: 'Goods once sold will not be taken back or exchanged. Subject to Pune jurisdiction.',
  prefix: 'KS',
  counters: { '25-26': 87 },
  signature: [],
  composition: false,
  billTemplate: 'modern',
};

/* ------------------------------------------------------------------ items and bills */

const PAPER = { name: 'A4 copier paper, 75 gsm (ream of 500)', hsn: '4802', unit: 'ream', rate: 285, discount: 0, gstRate: 18 };
const ROLL = { name: 'Thermal A4 paper, pack of 100', hsn: '4811', unit: 'pack', rate: 549, discount: 0, gstRate: 18 };
const PENS = { name: 'Ball pens, blue (box of 50)', hsn: '9608', unit: 'box', rate: 240, discount: 0, gstRate: 18 };
const NOTE = { name: 'Long notebooks, 172 pages', hsn: '4820', unit: 'pcs', rate: 62, discount: 0, gstRate: 0 };
const FILES = { name: 'Box files, foolscap', hsn: '4820', unit: 'pcs', rate: 95, discount: 0, gstRate: 18 };
const MARKER = { name: 'Whiteboard markers (pack of 10)', hsn: '9608', unit: 'pack', rate: 310, discount: 0, gstRate: 18 };
const GEO = { name: 'Geometry box', hsn: '9017', unit: 'pcs', rate: 145, discount: 0, gstRate: 5 };
const PRINTER = { name: 'Seznik A4 Lite portable printer', hsn: '8443', unit: 'pcs', rate: 8990, discount: 0, gstRate: 18 };
const l = (item: Omit<BillLine, 'qty'>, qty: number, discount = 0): BillLine => ({ ...item, qty, discount });

export const CATALOGUE = [PAPER, ROLL, PENS, NOTE, FILES, MARKER, GEO, PRINTER];

export const CUSTOMERS = {
  deshpande: { name: 'Deshpande Book Depot', phone: '98230 44190', gstin: '27AAFPD4471K1ZS', address: 'Appa Balwant Chowk, Budhwar Peth, Pune 411002', state: '27' },
  shah: { name: 'Shah Office Supplies', phone: '98251 30772', gstin: '24ABBPS2290C1Z9', address: 'Ring Road, Surat, Gujarat 395002', state: '24' },
  vidya: { name: 'Vidya Bharati English School', phone: '0253 257 4410', gstin: '', address: 'College Road, Nashik 422005', state: '27' },
  patil: { name: 'Patil Xerox & Print Centre', phone: '97633 11845', gstin: '27BCDPP3108N1ZE', address: 'FC Road, Shivajinagar, Pune 411004', state: '27' },
  joshi: { name: 'Dr. Joshi Clinic', phone: '98904 66251', gstin: '', address: 'Karve Road, Kothrud, Pune 411038', state: '27' },
  shreyas: { name: 'Hotel Shreyas', phone: '0231 265 0011', gstin: '27AACFH8820L1ZQ', address: 'Station Road, Kolhapur 416001', state: '27' },
  goa: { name: 'Naik Traders', phone: '98221 70345', gstin: '30AAGFN5512H1Z4', address: 'Margao, Goa 403601', state: '30' },
  walkin: { name: 'Walk-in customer', phone: '', gstin: '', address: '', state: '27' },
};
export type CustomerKey = keyof typeof CUSTOMERS;

export type BillRow = { id: string; number: string; type: BillType; customer: CustomerKey; date: string; iso: string; status: BillStatus; lines: BillLine[]; amount: number; edited: string };

const ROWS: Omit<BillRow, 'amount'>[] = [
  { id: 'k087', number: 'KS/25-26/087', type: 'tax', customer: 'deshpande', date: '22 Dec', iso: '2025-12-22', status: 'unpaid', edited: '4 min ago', lines: [l(PAPER, 20), l(ROLL, 6), l(PENS, 4), l(NOTE, 60), l(MARKER, 3)] },
  { id: 'k086', number: 'KS/25-26/086', type: 'tax', customer: 'shah', date: '22 Dec', iso: '2025-12-22', status: 'paid', edited: '2 h ago', lines: [l(PRINTER, 2), l(ROLL, 10)] },
  { id: 'q014', number: 'QT/25-26/014', type: 'estimate', customer: 'vidya', date: '21 Dec', iso: '2025-12-21', status: 'unpaid', edited: 'Yesterday', lines: [l(NOTE, 400, 5), l(GEO, 120, 5), l(MARKER, 20), l(PAPER, 30)] },
  { id: 'k085', number: 'KS/25-26/085', type: 'tax', customer: 'patil', date: '20 Dec', iso: '2025-12-20', status: 'partial', edited: '20 Dec', lines: [l(PAPER, 50, 3), l(ROLL, 12)] },
  { id: 'b022', number: 'BS/25-26/022', type: 'supply', customer: 'walkin', date: '20 Dec', iso: '2025-12-20', status: 'paid', edited: '20 Dec', lines: [l(NOTE, 6), l(PENS, 1)] },
  { id: 'k084', number: 'KS/25-26/084', type: 'tax', customer: 'joshi', date: '19 Dec', iso: '2025-12-19', status: 'paid', edited: '19 Dec', lines: [l(FILES, 24), l(PAPER, 5)] },
  { id: 'k083', number: 'KS/25-26/083', type: 'tax', customer: 'goa', date: '18 Dec', iso: '2025-12-18', status: 'unpaid', edited: '18 Dec', lines: [l(PRINTER, 1), l(ROLL, 4), l(PAPER, 10)] },
  { id: 'k082', number: 'KS/25-26/082', type: 'tax', customer: 'shreyas', date: '17 Dec', iso: '2025-12-17', status: 'paid', edited: '17 Dec', lines: [l(PAPER, 15), l(FILES, 10), l(PENS, 2)] },
  { id: 'q013', number: 'QT/25-26/013', type: 'estimate', customer: 'patil', date: '16 Dec', iso: '2025-12-16', status: 'unpaid', edited: '16 Dec', lines: [l(PRINTER, 3), l(ROLL, 15)] },
  { id: 'b021', number: 'BS/25-26/021', type: 'supply', customer: 'walkin', date: '15 Dec', iso: '2025-12-15', status: 'paid', edited: '15 Dec', lines: [l(GEO, 2), l(NOTE, 4)] },
];

export const BILLS: BillRow[] = ROWS.map((row) => ({
  ...row,
  amount: billTotals({ lines: row.lines, taxIncluded: false, type: row.type, placeOfSupply: CUSTOMERS[row.customer].state }, BUSINESS.state).total,
}));

export const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };
export const STATUS_LABEL: Record<BillStatus, string> = { paid: 'Paid', unpaid: 'Due', partial: 'Part paid' };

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
    notes: row.id === 'k087' ? 'Delivery to shop by 6 pm. Thermal paper packs sealed.' : '',
    status: row.status,
    paid: row.status === 'partial' ? Math.round(row.amount / 2) : row.status === 'paid' ? row.amount : 0,
    createdAt: 0,
    updatedAt: 0,
  };
}

/* ------------------------------------------------------------------ files (home browser) */

export type Space = 'business' | 'office' | 'kids' | 'study' | 'personal';
export type FileItem = { id: string; kind: SheetKind; name: string; space: Space; tool: string; pages: number; size: string; edited: string; printed?: string; from: 'web' | 'phone'; pinned?: boolean };

export const FILES_LIST: FileItem[] = [
  { id: 'f1', kind: 'invoice', name: 'KS/25-26/087 · Deshpande Book Depot', space: 'business', tool: 'GST bill', pages: 1, size: '84 KB', edited: '4 min ago', from: 'web', pinned: true },
  { id: 'f2', kind: 'pricetags', name: 'Shelf tags, notebooks aisle', space: 'business', tool: 'Price tags', pages: 2, size: '212 KB', edited: '1 h ago', printed: 'Today, 11:20', from: 'web' },
  { id: 'f3', kind: 'worksheet', name: 'Cursive practice, Ishaan', space: 'kids', tool: 'ABC tracing', pages: 1, size: '96 KB', edited: 'Today, 8:10', printed: 'Today, 8:12', from: 'phone' },
  { id: 'f4', kind: 'maths', name: 'Class 4 multiplication, set 2', space: 'study', tool: 'Maths sheets', pages: 2, size: '118 KB', edited: 'Yesterday', from: 'phone' },
  { id: 'f5', kind: 'receipt', name: 'Shop rent receipts, Oct–Dec', space: 'office', tool: 'Rent receipts', pages: 1, size: '73 KB', edited: 'Yesterday', printed: 'Yesterday', from: 'web' },
  { id: 'f6', kind: 'upi', name: 'Counter UPI standee', space: 'business', tool: 'UPI standee', pages: 1, size: '41 KB', edited: 'Mon', printed: 'Mon', from: 'web', pinned: true },
  { id: 'f7', kind: 'resume', name: 'Resume, Aditi Kulkarni', space: 'personal', tool: 'Resume', pages: 1, size: '66 KB', edited: 'Sun', from: 'web' },
  { id: 'f8', kind: 'certificate', name: 'Employee of the month, Sunil', space: 'office', tool: 'Certificate', pages: 1, size: '58 KB', edited: 'Sat', printed: 'Sat', from: 'phone' },
  { id: 'f9', kind: 'labels', name: 'File labels, 2025 accounts', space: 'office', tool: 'Labels', pages: 1, size: '39 KB', edited: '18 Dec', from: 'web' },
  { id: 'f10', kind: 'salary', name: 'Salary slip, Nov · Sunil Pawar', space: 'office', tool: 'Salary slip', pages: 1, size: '52 KB', edited: '1 Dec', printed: '1 Dec', from: 'web' },
];

export const SPACES: { id: Space; label: string; count: number }[] = [
  { id: 'business', label: 'Business', count: 112 },
  { id: 'office', label: 'Office', count: 46 },
  { id: 'kids', label: 'Kids', count: 27 },
  { id: 'study', label: 'Study', count: 21 },
  { id: 'personal', label: 'Personal', count: 8 },
];

export const TEMPLATES = [
  { id: 't1', kind: 'invoice' as SheetKind, label: 'Tax invoice', key: 'B' },
  { id: 't2', kind: 'pricetags' as SheetKind, label: 'Price tags', key: 'T' },
  { id: 't3', kind: 'receipt' as SheetKind, label: 'Rent receipt', key: 'R' },
  { id: 't4', kind: 'worksheet' as SheetKind, label: 'Tracing sheet', key: 'K' },
  { id: 't5', kind: 'maths' as SheetKind, label: 'Maths sheet', key: 'M' },
  { id: 't6', kind: 'graph' as SheetKind, label: 'Blank canvas', key: 'N' },
];

/* ------------------------------------------------------------------ tools */

export type Tool = { key: string; label: string; hint: string; icon: LucideIcon; cat: string; kind: SheetKind; tag?: 'New'; uses?: number; about: string };

const T = (cat: string, key: string, label: string, hint: string, icon: LucideIcon, kind: SheetKind, about: string, extra: Partial<Tool> = {}): Tool => ({ key, label, hint, icon, cat, kind, about, ...extra });

export const TOOLS: Tool[] = [
  T('Business', 'bills', 'GST bills', 'Tax invoice, bill of supply, estimate', Receipt, 'invoice', 'CGST + SGST or IGST worked out from the place of supply, HSN summary, amount in words and a UPI QR the customer can scan to pay.', { uses: 87 }),
  T('Business', 'price-tags', 'Price tags', 'MRP, % off and barcode', Tags, 'pricetags', 'Shelf tags in 6 sizes with MRP, your price, % off and a barcode. Up to 24 on one A4.', { uses: 14 }),
  T('Business', 'signs', 'Shop signs', 'Open, closed, no credit', Store, 'upi', 'Bold counter and door signs in English, Hindi and Marathi.'),
  T('Business', 'offer', 'Offer poster', 'SALE, 50% OFF, Buy 1 Get 1', Megaphone, 'pricetags', 'Big offer posters that read from across the road.'),
  T('Business', 'upi', 'UPI pay standee', 'Your QR for the counter', QrCode, 'upi', 'A scan-to-pay standee with your UPI ID that any UPI app understands.', { uses: 3 }),
  T('Office', 'card', 'Visiting cards', '10 on one A4, crop marks', CreditCard, 'labels', '10 cards per A4 with crop marks, optional UPI QR on the back.'),
  T('Office', 'rent', 'Rent receipts', 'Monthly, for HRA', House, 'receipt', 'One receipt per month, 2 or 3 to a page, with revenue-stamp space for HRA claims.', { uses: 6 }),
  T('Office', 'salary', 'Salary slip', 'Net pay in words', Wallet, 'salary', 'Earnings, deductions and net pay in words.', { uses: 4 }),
  T('Office', 'cert', 'Certificate', 'Appreciation, completion', Ribbon, 'certificate', 'Appreciation, participation and completion certificates.'),
  T('Office', 'agreement', 'Rent agreement', 'Stamp-paper space', KeyRound, 'resume', 'Rent agreement in proper format with stamp-paper space, ready to sign.', { tag: 'New' }),
  T('Office', 'affidavit', 'Affidavit & NOC', 'Legal formats', FileLock, 'resume', 'General affidavits and NOCs for landlords, employers and banks.'),
  T('Office', 'vehicle', 'Vehicle sale', 'Buyer and seller details', Car, 'resume', 'Vehicle sale agreement with buyer, seller and vehicle details.'),
  T('Office', 'letters', 'Letters', 'Leave, resignation, authority', Mail, 'resume', 'Leave, resignation and authority letters.'),
  T('Personal', 'resume', 'Resume', 'One clean page, six designs', User, 'resume', 'A one-page resume in six designs.'),
  T('Personal', 'biodata', 'Marriage biodata', 'English, Hindi or both', Heart, 'biodata', 'Marriage biodata in English, Hindi or both, with photo.'),
  T('Personal', 'id', 'ID & passport photos', 'Photos and card copies', IdCard, 'labels', 'Passport photos and Aadhaar/PAN copies, front and back on one page.'),
  T('Personal', 'cards', 'Cards & invites', 'Birthday, puja, wedding', MailOpen, 'certificate', 'Invitations and greeting cards, folded or flat.'),
  T('Personal', 'collage', 'Collage', 'Up to 9 photos', Images, 'labels', 'Up to 9 photos on one page.'),
  T('Personal', 'poster', 'Big poster', 'Across A4 sheets', Expand, 'graph', 'A big poster across many A4 sheets, with overlap to tape.'),
  T('Personal', 'notes', 'Notes & QR', 'Text, QR, barcodes', Pencil, 'resume', 'Plain notes, QR codes and barcodes.'),
  T('Kids', 'trace', 'ABC tracing', 'Letters and numbers', Pencil, 'worksheet', 'Tracing sheets for letters, numbers and names.', { uses: 9 }),
  T('Kids', 'maze', 'Mazes', 'Easy to tricky', Navigation, 'graph', 'Fresh mazes every time, from easy to tricky.'),
  T('Kids', 'wordsearch', 'Word search', 'Your own words', Search, 'maths', 'Word search with your own word list.', { tag: 'New' }),
  T('Kids', 'colour', 'Colouring', 'Animals, festivals', Palette, 'certificate', 'Colouring pages for animals, festivals and more.'),
  T('Kids', 'stickers', 'Name stickers', 'Books and bottles', Star, 'labels', 'Name stickers for books, bottles and tiffin boxes.'),
  T('Kids', 'chores', 'Reward chart', 'Stars for the fridge', Trophy, 'graph', 'A weekly reward chart for the fridge.'),
  T('Kids', 'party', 'Party kit', 'Bunting, tags, cards', Gift, 'labels', 'Bunting, gift tags and thank-you cards.'),
  T('Kids', 'kcert', 'Kids award', 'Star of the week', Medal, 'certificate', 'Star of the week and other awards.'),
  T('Study', 'maths', 'Maths sheets', 'Any level, with answers', Calculator, 'maths', 'Practice sheets for any level, with an answer key.', { uses: 5 }),
  T('Study', 'qpaper', 'Question paper', 'Sections and marks', CircleHelp, 'resume', 'A question paper with sections, marks and a school header.', { tag: 'New' }),
  T('Study', 'omr', 'OMR sheet', 'Bubble answer sheets', CircleDot, 'maths', 'OMR bubble sheets for mock tests.'),
  T('Study', 'paper', 'Ruled & graph', 'Lines, grid, dots', NotebookPen, 'graph', 'Ruled, graph, dotted and music paper.'),
  T('Study', 'timetable', 'Timetable', 'Week at a glance', Clock, 'graph', 'A weekly timetable.'),
  T('Study', 'flash', 'Flashcards', 'Cut and study', Copy, 'labels', 'Flashcards to cut and study.'),
  T('Study', 'periodic', 'Periodic table', 'Wall chart', Atom, 'graph', 'A periodic table wall chart across sheets.'),
  T('Print & scan', 'pdf', 'PDF & docs', 'PDF, Word, photos', FileText, 'resume', 'Print PDFs, Word files and photos, with page ranges and 1, 2 or 4 per page.', { uses: 41 }),
  T('Print & scan', 'photo', 'Photo', 'From this computer', Image, 'labels', 'Photos, fitted or filled.'),
  T('Print & scan', 'scan', 'Scan & sign', 'Crop by hand, sign', ScanLine, 'resume', 'Scan with a camera or photos, crop by hand and sign.', { uses: 7 }),
  T('Print & scan', 'extract', 'Extract text', 'OCR from photo or PDF', Type, 'resume', 'Pull text out of a photo or PDF and edit it.'),
  T('Print & scan', 'web', 'Webpage', 'Paste a link', Globe, 'resume', 'Print a webpage without the ads.'),
  T('Print & scan', 'labels', 'Labels', 'Sticker sheets, 34 sizes', Tag, 'labels', 'Sticker sheets in 34 sizes.', { uses: 8 }),
  T('Make', 'canvas', 'Canvas', 'Lay out your own page', Brush, 'graph', 'A free canvas: text, shapes, images and QR codes.'),
  T('Make', 'templates', 'Templates', 'Start from a design', LayoutGrid, 'certificate', 'Start from a ready design.'),
  T('Make', 'tattoo', 'Tattoo stencils', '72 flash designs, mirrored', Sparkles, 'certificate', '72 flash designs that print mirrored for transfer paper.'),
  T('Make', 'plans', 'Site plans', 'To scale, across sheets', Map, 'graph', 'Floor plans to scale across A4 sheets.'),
  T('Make', 'store', 'Shop from us', 'Paper, rolls, printers', ShoppingBag, 'labels', 'Thermal paper, rolls and printers, delivered.'),
];

export const CATS = ['Business', 'Office', 'Personal', 'Kids', 'Study', 'Print & scan', 'Make'];

export const DEVICES = [
  { id: 'd1', name: 'Galaxy S24', detail: 'Seznik A4 app · Android 15', seen: 'Online', phone: true, printer: true },
  { id: 'd2', name: 'Edge on Windows', detail: 'This browser · Pune', seen: 'This device', phone: false },
  { id: 'd3', name: 'iPad (10th gen)', detail: 'Safari · counter', seen: '5 days ago', phone: false },
];

export const CONNECTED_AIS = [
  { id: 'c1', name: 'Claude desktop', scope: 'Bills: create, edit, print', last: 'Today, 10:42' },
  { id: 'c2', name: 'ChatGPT', scope: 'Bills: read only', last: '12 Dec' },
];
