import type { Bill, BillLine, BusinessProfile } from '@/lib/bills/types';

/** Sample data for the S9 mock-up: a Pune electrical shop on Seznik A4 Plus. */

export const USER = {
  name: 'Rohit Sharma',
  first: 'Rohit',
  initials: 'RS',
  phone: '+91 98220 41736',
  email: 'rohit@sharmatraders.in',
  plan: 'Plus' as const,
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

export const PRINTER = { name: 'A4 Lite', serial: 'A80-2Q7K', link: 'Bluetooth', battery: 82, paper: 'Thermal A4 · 36 sheets left', density: 7 };

export type BillRow = {
  id: string;
  number: string;
  type: Bill['type'];
  customer: string;
  city: string;
  date: string;
  amount: number;
  status: Bill['status'];
};

export const BILLS: BillRow[] = [
  { id: 'b148', number: 'ST/26-27/148', type: 'tax', customer: 'Gupta Electricals', city: 'Bengaluru', date: '22 Dec', amount: 19895, status: 'unpaid' },
  { id: 'b147', number: 'ST/26-27/147', type: 'tax', customer: 'Patil Hardware', city: 'Pune', date: '22 Dec', amount: 8732.0, status: 'paid' },
  { id: 'e031', number: 'EST/26-27/031', type: 'estimate', customer: 'Kulkarni Residency', city: 'Pune', date: '21 Dec', amount: 64250.0, status: 'unpaid' },
  { id: 'b146', number: 'ST/26-27/146', type: 'tax', customer: 'Shree Ganesh Builders', city: 'Pimpri', date: '21 Dec', amount: 41890.0, status: 'partial' },
  { id: 's019', number: 'BOS/26-27/019', type: 'supply', customer: 'Anand Kirana Stores', city: 'Hadapsar', date: '20 Dec', amount: 2310.0, status: 'paid' },
  { id: 'b145', number: 'ST/26-27/145', type: 'tax', customer: 'Deshmukh & Sons', city: 'Nashik', date: '19 Dec', amount: 12596.0, status: 'paid' },
  { id: 'b144', number: 'ST/26-27/144', type: 'tax', customer: 'Mehta Interiors', city: 'Ahmedabad', date: '18 Dec', amount: 33040.0, status: 'unpaid' },
  { id: 'e030', number: 'EST/26-27/030', type: 'estimate', customer: 'Joshi Clinic', city: 'Kothrud', date: '17 Dec', amount: 9820.0, status: 'unpaid' },
];

export const OPEN_LINES: BillLine[] = [
  { name: 'LED panel light 18W, round', hsn: '9405', qty: 12, unit: 'pcs', rate: 650, discount: 0, gstRate: 18 },
  { name: 'Copper wire 1.5 sq mm, 90 m', hsn: '8544', qty: 4, unit: 'box', rate: 1450, discount: 5, gstRate: 18 },
  { name: 'MCB 32A double pole', hsn: '8536', qty: 6, unit: 'pcs', rate: 385, discount: 0, gstRate: 18 },
  { name: 'PVC conduit pipe 20 mm', hsn: '3917', qty: 20, unit: 'pcs', rate: 62, discount: 0, gstRate: 18 },
];

export const CUSTOMERS = [
  { name: 'Gupta Electricals', gstin: '29AAKFG7310M1Z2', state: '29', address: '44, SP Road, Bengaluru 560002', phone: '+91 98450 22109' },
  { name: 'Patil Hardware', gstin: '27ABCPP9921Q1Z8', state: '27', address: 'Station Road, Hadapsar, Pune 411028', phone: '+91 94220 60117' },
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

export const RECENT = [
  { id: 'r1', title: 'Tax invoice ST/26-27/147', kind: 'bill', meta: 'Patil Hardware · ₹8,732', when: '11:42', where: 'Printed here', ok: true },
  { id: 'r2', title: 'Price tags, 24 per sheet', kind: 'tags', meta: 'Shop kit · 2 pages', when: '10:15', where: 'Sent to Pixel 8', ok: true },
  { id: 'r3', title: 'ABC tracing, capitals', kind: 'kids', meta: 'Kids corner · Aarav', when: 'Yesterday', where: 'Printed here', ok: true },
  { id: 'r4', title: 'Rent receipts, Apr to Sep', kind: 'office', meta: 'Office forms · 2 pages', when: 'Yesterday', where: 'Waiting for phone', ok: false },
  { id: 'r5', title: 'Maths sheet: 2-digit addition', kind: 'study', meta: 'Study · 30 sums', when: 'Mon', where: 'Printed here', ok: true },
];

/** Sales by day this week, Monday first; the last is today. */
export const WEEK = [
  { d: 'Tue', v: 14200 },
  { d: 'Wed', v: 9800 },
  { d: 'Thu', v: 16750 },
  { d: 'Fri', v: 21300 },
  { d: 'Sat', v: 26900 },
  { d: 'Sun', v: 7400 },
  { d: 'Today', v: 18450 },
];

export const DEVICES = [
  { name: 'Pixel 8', kind: 'phone', detail: 'Seznik A4 app · connected to the printer', when: 'Synced 2 min ago', online: true },
  { name: 'This laptop', kind: 'laptop', detail: 'Chrome on Windows', when: 'Synced just now', online: true },
  { name: 'Shop counter PC', kind: 'desktop', detail: 'Edge on Windows', when: 'Last seen 3 days ago', online: false },
];

export const CONNECTED_AIS = [
  { name: 'Claude', detail: 'Desktop app · made 4 bills this week', when: 'Used today' },
  { name: 'Cursor', detail: 'Editor · read your price list', when: 'Used 6 Dec' },
];

export const STORAGE = { used: 1.34, total: 5, docs: 412, bills: 148 };

export function inr(value: number, decimals = 0) {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}
