import { Directory, File, Paths } from 'expo-file-system';

import { billNumber, financialYear, gstinState } from '@/lib/bills/gst';
import type { Bill, BusinessProfile, Customer, Product } from '@/lib/bills/types';
import { notifyLocalChange, notifyLocalDelete } from '@/lib/sync/hooks';

/*
 * The bill book lives in JSON files under documents/bills (not AsyncStorage,
 * whose Android rows cap at ~2 MB). Everything stays on the phone.
 */

type Collections = {
  profile: BusinessProfile;
  customers: Customer[];
  products: Product[];
  bills: Bill[];
};

export const EMPTY_PROFILE: BusinessProfile = {
  name: '',
  address: '',
  state: '',
  gstin: '',
  phone: '',
  email: '',
  upiId: '',
  bankName: '',
  accountNo: '',
  ifsc: '',
  terms: 'Goods once sold will not be taken back.',
  prefix: 'INV',
  counters: {},
  signature: [],
  composition: false,
};

const cache: Partial<Collections> = {};
const writes = new Map<keyof Collections, Promise<void>>();

function folder() {
  const dir = new Directory(Paths.document, 'bills');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

async function read<K extends keyof Collections>(key: K, fallback: Collections[K]): Promise<Collections[K]> {
  if (cache[key] !== undefined) return cache[key] as Collections[K];
  let value = fallback;
  const file = new File(folder(), `${key}.json`);
  // A file that cannot be read right now throws: carrying on with an empty list would overwrite it on the next save.
  const text = file.exists ? await file.text() : '';
  if (text.trim()) {
    try {
      value = JSON.parse(text) as Collections[K];
    } catch {
      // Damaged (the phone died while writing): keep a copy before anything is saved over it.
      const copy = new File(folder(), `${key}-damaged-${Date.now()}.json`);
      copy.create();
      await copy.write(text);
    }
  }
  if (cache[key] !== undefined) return cache[key] as Collections[K];
  cache[key] = value;
  return value;
}

async function write<K extends keyof Collections>(key: K, value: Collections[K]) {
  cache[key] = value;
  // Writes to one file run one after another.
  const previous = writes.get(key) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const file = new File(folder(), `${key}.json`);
      if (!file.exists) file.create();
      await file.write(JSON.stringify(value));
    });
  writes.set(key, next);
  return next;
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/* Business */

export async function loadBusiness(): Promise<BusinessProfile> {
  const saved = await read('profile', EMPTY_PROFILE);
  return { ...EMPTY_PROFILE, ...saved };
}

export async function saveBusiness(profile: BusinessProfile) {
  const state = profile.state || gstinState(profile.gstin);
  await write('profile', { ...profile, state });
  notifyLocalChange('settings', 'shop-profile');
}

export function isBusinessReady(profile: BusinessProfile) {
  return profile.name.trim().length > 0;
}

/** The next bill number for this financial year (not reserved until a bill is saved). */
export async function peekBillNumber(date: string) {
  const profile = await loadBusiness();
  const fy = financialYear(date);
  return billNumber(profile.prefix, fy, (profile.counters[fy] ?? 0) + 1);
}

/* Customers */

export async function loadCustomers() {
  const list = await read('customers', []);
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveCustomer(customer: Customer) {
  const list = await read('customers', []);
  const next = [customer, ...list.filter((item) => item.id !== customer.id)];
  await write('customers', next);
  notifyLocalChange('documents', `customer:${customer.id}`);
  return customer;
}

export async function deleteCustomer(id: string) {
  const list = await read('customers', []);
  await write('customers', list.filter((item) => item.id !== id));
  notifyLocalDelete('documents', `customer:${id}`);
}

/* Products */

export async function loadProducts() {
  const list = await read('products', []);
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveProduct(product: Product) {
  const list = await read('products', []);
  await write('products', [product, ...list.filter((item) => item.id !== product.id)]);
  notifyLocalChange('documents', `product:${product.id}`);
  return product;
}

export async function deleteProduct(id: string) {
  const list = await read('products', []);
  await write('products', list.filter((item) => item.id !== id));
  notifyLocalDelete('documents', `product:${id}`);
}

/* Bills */

export async function loadBills() {
  const list = await read('bills', []);
  return [...list].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)));
}

export async function getBill(id: string) {
  const list = await read('bills', []);
  return list.find((bill) => bill.id === id) ?? null;
}

/**
 * Saves a bill. A new bill also moves the year's counter on, and remembers
 * its customer and items for next time.
 */
export async function saveBill(bill: Bill, isNew: boolean) {
  const list = await read('bills', []);
  await write('bills', [bill, ...list.filter((item) => item.id !== bill.id)]);
  notifyLocalChange('documents', `bill:${bill.id}`);

  if (isNew && bill.type !== 'estimate') {
    const profile = await loadBusiness();
    const fy = financialYear(bill.date);
    const used = Number(bill.number.split('/').pop()) || 0;
    const counter = Math.max(profile.counters[fy] ?? 0, used || (profile.counters[fy] ?? 0) + 1);
    await saveBusiness({ ...profile, counters: { ...profile.counters, [fy]: counter } });
  }

  // Remember the customer.
  if (bill.customer.name.trim()) {
    const customers = await read('customers', []);
    const match = customers.find(
      (item) => item.id === bill.customer.id || item.name.trim().toLowerCase() === bill.customer.name.trim().toLowerCase()
    );
    await saveCustomer({ ...bill.customer, id: match?.id ?? bill.customer.id ?? newId('c') });
  }

  // Remember new items.
  const products = await read('products', []);
  const known = new Set(products.map((item) => item.name.trim().toLowerCase()));
  const fresh = bill.lines
    .filter((line) => line.name.trim() && !known.has(line.name.trim().toLowerCase()))
    .map<Product>((line) => ({
      id: newId('p'),
      name: line.name.trim(),
      hsn: line.hsn,
      unit: line.unit,
      price: line.rate,
      gstRate: line.gstRate,
      taxIncluded: bill.taxIncluded,
    }));
  if (fresh.length) {
    await write('products', [...fresh, ...products]);
    for (const product of fresh) notifyLocalChange('documents', `product:${product.id}`);
  }
  return bill;
}

export async function deleteBill(id: string) {
  const list = await read('bills', []);
  await write('bills', list.filter((bill) => bill.id !== id));
  notifyLocalDelete('documents', `bill:${id}`);
}

/** Estimates and drafts are numbered separately: EST/25-26/004. */
export async function nextEstimateNumber(date: string) {
  const list = await read('bills', []);
  const fy = financialYear(date);
  // From the highest number used, not the count: after a delete the count would hand out a number again.
  const used = list
    .filter((bill) => bill.type === 'estimate' && bill.number.includes(`/${fy}/`))
    .map((bill) => Number.parseInt(bill.number.split('/').pop() ?? '', 10) || 0);
  return billNumber('EST', fy, Math.max(0, ...used) + 1);
}

/*
 * Cloud sync applies records that came from another device through these. They write the same
 * files as the functions above but do NOT notify, so a record received from the cloud is not sent
 * straight back.
 */

export async function syncListIds(): Promise<{ bills: string[]; customers: string[]; products: string[] }> {
  const [bills, customers, products] = await Promise.all([read('bills', []), read('customers', []), read('products', [])]);
  return { bills: bills.map((b) => b.id), customers: customers.map((c) => c.id), products: products.map((p) => p.id) };
}

export async function syncGet(kind: 'bills' | 'customers' | 'products', id: string): Promise<Bill | Customer | Product | null> {
  const list = (await read(kind, [])) as { id: string }[];
  return (list.find((item) => item.id === id) as Bill | Customer | Product | undefined) ?? null;
}

export async function syncPut(kind: 'bills' | 'customers' | 'products', record: Bill | Customer | Product) {
  const list = (await read(kind, [])) as { id: string }[];
  await write(kind, [record, ...list.filter((item) => item.id !== record.id)] as never);
}

export async function syncRemove(kind: 'bills' | 'customers' | 'products', id: string) {
  const list = (await read(kind, [])) as { id: string }[];
  await write(kind, list.filter((item) => item.id !== id) as never);
}

export async function syncPutBusiness(profile: BusinessProfile) {
  await write('profile', { ...EMPTY_PROFILE, ...profile });
}
