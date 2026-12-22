import type { Bill, BillLine, BusinessProfile } from '@/lib/bills/types';

/** Sample data for the S10 mock-up: a Pune electrical shop on Seznik A4 Plus, with an A4 HD at the counter. */

export const USER = {
  name: 'Rohit Sharma',
  first: 'Rohit',
  initials: 'RS',
  phone: '+91 98220 41736',
  email: 'rohit@sharmatraders.in',
  renews: '14 Jan 2027',
};

export const PROFILE: BusinessProfile = {
  name: 'Sharma Traders',
  address: 'Shop 12, Laxmi Road, Budhwar Peth, Pune 411002',
  state: '27',
  gstin: '27AAPFS4821K1Z6',
  phone: '+91 98220 41736',
  email: 'billing@sharmatraders.in',
  upiId: 'sharmatraders@okaxis',
  bankName: 'HDFC Bank, Laxmi Road',
  accountNo: '50200041873321',
  ifsc: 'HDFC0000412',
  terms: 'Goods once sold will not be taken back. Interest at 18% p.a. on bills unpaid after 30 days. Subject to Pune jurisdiction.',
  prefix: 'ST',
  counters: { '26-27': 148 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

export const PRINTER = { name: 'A4 HD', serial: 'Y50-8M2D', link: 'USB cable', battery: 64, sheets: 52 };

export type BillRow = { id: string; number: string; type: Bill['type']; customer: string; date: string; amount: number; status: Bill['status'] };

export const BILLS: BillRow[] = [
  { id: 'b148', number: 'ST/26-27/148', type: 'tax', customer: 'Gupta Electricals', date: '22 Dec', amount: 18432, status: 'unpaid' },
  { id: 'b147', number: 'ST/26-27/147', type: 'tax', customer: 'Patil Hardware', date: '22 Dec', amount: 8732.0, status: 'paid' },
  { id: 'e031', number: 'EST/26-27/031', type: 'estimate', customer: 'Kulkarni Residency', date: '21 Dec', amount: 64250.0, status: 'unpaid' },
  { id: 'b146', number: 'ST/26-27/146', type: 'tax', customer: 'Shree Ganesh Builders', date: '21 Dec', amount: 41890.0, status: 'partial' },
  { id: 's019', number: 'BOS/26-27/019', type: 'supply', customer: 'Anand Kirana Stores', date: '20 Dec', amount: 2310.0, status: 'paid' },
  { id: 'b145', number: 'ST/26-27/145', type: 'tax', customer: 'Deshmukh & Sons', date: '19 Dec', amount: 12596.0, status: 'paid' },
  { id: 'b144', number: 'ST/26-27/144', type: 'tax', customer: 'Mehta Interiors', date: '18 Dec', amount: 33040.0, status: 'unpaid' },
  { id: 'e030', number: 'EST/26-27/030', type: 'estimate', customer: 'Joshi Clinic', date: '17 Dec', amount: 9820.0, status: 'unpaid' },
];

export const OPEN_LINES: BillLine[] = [
  { name: 'LED panel light 18W, round', hsn: '9405', qty: 12, unit: 'pcs', rate: 650, discount: 0, gstRate: 18 },
  { name: 'Copper wire 1.5 sq mm, 90 m', hsn: '8544', qty: 4, unit: 'box', rate: 1450, discount: 5, gstRate: 18 },
  { name: 'MCB 32A double pole', hsn: '8536', qty: 6, unit: 'pcs', rate: 385, discount: 0, gstRate: 18 },
];

export const CUSTOMERS = [
  { name: 'Gupta Electricals', gstin: '29AAKFG7310M1Z2', state: '29', address: '44, SP Road, Bengaluru 560002', phone: '+91 98450 22109' },
  { name: 'Patil Hardware', gstin: '27ABCPP9921Q1Z8', state: '27', address: 'Station Road, Hadapsar, Pune 411028', phone: '+91 94220 60117' },
  { name: 'Mehta Interiors', gstin: '24AAGFM5521R1Z4', state: '24', address: 'CG Road, Navrangpura, Ahmedabad 380009', phone: '+91 98250 77310' },
];

export const PLACES = [
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '24', name: 'Gujarat' },
  { code: '07', name: 'Delhi' },
];

export function makeBill(lines: BillLine[], customerIndex: number, placeOfSupply: string, type: Bill['type'] = 'tax'): Bill {
  const c = CUSTOMERS[customerIndex];
  return {
    id: 'b148',
    type,
    number: type === 'estimate' ? 'EST/26-27/032' : type === 'supply' ? 'BOS/26-27/020' : 'ST/26-27/148',
    date: '2026-12-22',
    customer: { name: c.name, phone: c.phone, gstin: c.gstin, address: c.address, state: c.state },
    placeOfSupply,
    lines,
    taxIncluded: false,
    notes: 'Delivered by tempo MH12 QW 4471.',
    status: 'unpaid',
    paid: 0,
    createdAt: 0,
    updatedAt: 0,
  };
}

export type DocKind = 'invoice' | 'tags' | 'rent' | 'tracing' | 'maths' | 'cards' | 'resume' | 'certificate' | 'graph' | 'labels' | 'standee' | 'agreement' | 'omr' | 'photos' | 'notes';

export const RECENT: { id: string; title: string; kind: DocKind; meta: string; when: string; pages: number }[] = [
  { id: 'd1', title: 'Tax invoice ST/26-27/148', kind: 'invoice', meta: 'Gupta Electricals · ₹18,432', when: 'Today, 12:10', pages: 1 },
  { id: 'd2', title: 'Price tags, festive offer', kind: 'tags', meta: 'Shop kit · 24 tags', when: 'Today, 10:15', pages: 2 },
  { id: 'd3', title: 'ABC tracing, capitals', kind: 'tracing', meta: 'Kids corner · for Aarav', when: 'Yesterday', pages: 1 },
  { id: 'd4', title: 'Rent receipts, Apr to Sep', kind: 'rent', meta: 'Office forms · 6 months', when: 'Yesterday', pages: 2 },
  { id: 'd5', title: 'Addition, 2 digits', kind: 'maths', meta: 'Study · 30 sums', when: 'Mon', pages: 1 },
  { id: 'd6', title: 'Visiting cards', kind: 'cards', meta: 'Office forms · 10 on a sheet', when: 'Sat', pages: 1 },
  { id: 'd7', title: 'UPI pay standee', kind: 'standee', meta: 'Shop kit · counter', when: '12 Dec', pages: 1 },
];

export const DEVICES = [
  { name: 'Pixel 8', kind: 'phone', detail: 'Seznik A4 app · next to the printer', when: 'Synced 2 min ago' },
  { name: 'This laptop', kind: 'laptop', detail: 'Chrome on Windows', when: 'Synced just now' },
  { name: 'Shop counter PC', kind: 'desktop', detail: 'Edge on Windows', when: '3 days ago' },
];

export const STORAGE = { used: 1.34, total: 5 };

export function inr(value: number, decimals = 0) {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}
