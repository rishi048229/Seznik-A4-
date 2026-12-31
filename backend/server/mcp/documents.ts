// Bills, customers and products as the apps sync them (collection `documents`, ids bill:/customer:/product:<id>;
// the shop profile is `settings/shop-profile`). Reads go straight to Postgres; writes go through pushItems(), the
// same path as POST /v1/sync/push, so phones and the website pick them up like any other device's change.
import { randomBytes } from 'node:crypto';
import type { Ctx } from '../context';
import { E } from '../errors';
import { pushItems, type PushInput } from '../routes/sync';
import { STATES, billNumber, billTotals, financialYear, formatDate, gstinState, rupees, stateName } from '../shared/bills/gst';
import type { Bill, BillLine, BillTotals, BillType, BusinessProfile, Customer, Product } from '../shared/bills/types';
import type { Principal } from './auth';

/**
 * Who writes: the user and the device id the items are pushed as (an AI connection or the in-app assistant).
 * An AI connection also stamps what it makes with `createdBy`, so the apps can list "Made by your AI".
 */
export type Writer = Pick<Principal, 'user' | 'deviceId'> & { connection?: Principal['connection'] };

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

export const SHOP_PROFILE_ID = 'shop-profile';
export const BILL = 'bill:';
export const CUSTOMER = 'customer:';
export const PRODUCT = 'product:';

/** Same shape as the app's newId(): b-<time36>-<rand5>. */
export function newId(prefix: string, now: number) {
  return `${prefix}-${now.toString(36)}-${randomBytes(4).readUInt32BE(0).toString(36).padStart(5, '0').slice(0, 5)}`;
}

/** yyyy-mm-dd in India (the server runs on UTC). */
export function todayIndia(now: number) {
  return new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

/** "27", "Maharashtra" or "maharashtra" -> "27"; anything else -> "". */
export function stateCode(v: string | undefined | null): string {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d{1,2}$/.test(s)) {
    const code = s.padStart(2, '0');
    return STATES.some((x) => x.code === code) ? code : '';
  }
  return STATES.find((x) => x.name.toLowerCase() === s.toLowerCase())?.code ?? '';
}

export const TYPE_LABEL: Record<BillType, string> = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' };

interface ItemRow { id: string; rev: number; updatedAt: number; data: any }

export async function readItem(ctx: Ctx, userId: string, collection: 'documents' | 'settings', id: string): Promise<ItemRow | null> {
  const r = await ctx.db.tx(
    (q) => q.query(`select id, rev, client_updated_at, data from items where user_id = $1 and collection = $2 and id = $3 and not deleted`, [userId, collection, id]),
    { userId },
  );
  const row = r.rows[0];
  if (!row || !row.data || typeof row.data !== 'object') return null;
  return { id: row.id, rev: Number(row.rev), updatedAt: Number(row.client_updated_at), data: row.data };
}

export async function loadProfile(ctx: Ctx, userId: string): Promise<{ profile: BusinessProfile; item: ItemRow | null }> {
  const item = await readItem(ctx, userId, 'settings', SHOP_PROFILE_ID);
  const saved = item?.data ?? {};
  const profile: BusinessProfile = { ...EMPTY_PROFILE, ...saved, counters: { ...(saved.counters ?? {}) } };
  if (!profile.state) profile.state = gstinState(profile.gstin);
  return { profile, item };
}

/** A bill as stored, with defaults for fields older app versions may not have written. */
export function normalizeBill(id: string, data: any): Bill {
  const d = data ?? {};
  const c = d.customer ?? {};
  return {
    id: typeof d.id === 'string' ? d.id : id.slice(BILL.length),
    type: d.type === 'supply' || d.type === 'estimate' ? d.type : 'tax',
    number: String(d.number ?? ''),
    date: String(d.date ?? ''),
    customer: { name: String(c.name ?? ''), phone: String(c.phone ?? ''), gstin: String(c.gstin ?? ''), address: String(c.address ?? ''), state: String(c.state ?? ''), ...(c.id ? { id: String(c.id) } : {}) },
    placeOfSupply: String(d.placeOfSupply ?? ''),
    lines: Array.isArray(d.lines)
      ? d.lines.map((l: any) => ({
          name: String(l?.name ?? ''),
          hsn: String(l?.hsn ?? ''),
          qty: Number(l?.qty) || 0,
          unit: String(l?.unit ?? 'pcs'),
          rate: Number(l?.rate) || 0,
          discount: Number(l?.discount) || 0,
          gstRate: Number(l?.gstRate) || 0,
        }))
      : [],
    taxIncluded: !!d.taxIncluded,
    notes: String(d.notes ?? ''),
    status: d.status === 'paid' || d.status === 'partial' ? d.status : 'unpaid',
    paid: Number(d.paid) || 0,
    createdAt: Number(d.createdAt) || 0,
    updatedAt: Number(d.updatedAt) || 0,
  };
}

/** The workspace widget and text-only clients both get this (structuredContent contract, keep in step with the widget). */
export function billPayload(ctx: Ctx, bill: Bill, profile: BusinessProfile) {
  const totals = billTotals(bill, profile.state);
  return {
    document: { id: BILL + bill.id, kind: 'bill' as const, bill },
    // Signature strokes can be large and are not needed to show a bill in chat.
    profile: { ...profile, signature: [] as string[] },
    totals,
    links: { studio: studioLink(ctx, bill.id) },
  };
}

export const studioLink = (ctx: Ctx, billId?: string) => `${ctx.cfg.websiteUrl}/bills${billId ? `?bill=${encodeURIComponent(billId)}` : ''}`;

export function billText(ctx: Ctx, bill: Bill, profile: BusinessProfile, totals: BillTotals, heading: string) {
  const lines = bill.lines.map((l, i) => {
    const t = totals.lines[i];
    const tax = bill.type === 'supply' ? '' : ` (${l.gstRate}% GST${bill.taxIncluded ? ' incl.' : ''})`;
    const disc = l.discount ? `, ${l.discount}% off` : '';
    return `- ${l.qty} ${l.unit} ${l.name} @ ${rupees(l.rate)}${disc}${tax} = ${rupees(t?.amount ?? 0)}`;
  });
  const tax =
    bill.type === 'supply'
      ? []
      : totals.interState
        ? [`IGST ${rupees(totals.igst)}`]
        : [`CGST ${rupees(totals.cgst)}`, `SGST ${rupees(totals.sgst)}`];
  const who = bill.customer.name ? ` for ${bill.customer.name}` : '';
  const pos = bill.placeOfSupply ? ` Place of supply: ${stateName(bill.placeOfSupply) || bill.placeOfSupply}.` : '';
  return [
    `${heading}: ${TYPE_LABEL[bill.type]} ${bill.number}${who}, dated ${formatDate(bill.date)}.${pos}`,
    ...lines,
    `Taxable value ${rupees(totals.taxable)}${tax.length ? ', ' + tax.join(', ') : ''}${totals.roundOff ? `, round off ${rupees(totals.roundOff)}` : ''}.`,
    `Total: ${rupees(totals.total)} (${bill.status}).`,
    profile.name ? `Seller: ${profile.name}${profile.gstin ? ` (GSTIN ${profile.gstin})` : ''}.` : 'Tip: add your shop name and GSTIN in Seznik A4 > Bills > Business so they print on bills.',
    `Open it in Seznik A4 Workspace: ${studioLink(ctx, bill.id)}`,
  ].join('\n');
}

// ---------------------------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------------------------

export type DocKind = 'bill' | 'customer' | 'product';
const PREFIX: Record<DocKind, string> = { bill: BILL, customer: CUSTOMER, product: PRODUCT };
export const kindOf = (id: string): DocKind | null => (id.startsWith(BILL) ? 'bill' : id.startsWith(CUSTOMER) ? 'customer' : id.startsWith(PRODUCT) ? 'product' : null);

const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => '\\' + c);

export async function searchDocuments(
  ctx: Ctx,
  userId: string,
  o: { query?: string; kinds: DocKind[]; from?: string; to?: string; limit: number },
): Promise<{ id: string; kind: DocKind; data: any; updatedAt: number }[]> {
  const kinds = o.from || o.to ? o.kinds.filter((k) => k === 'bill') : o.kinds;
  if (!kinds.length) return [];
  const params: unknown[] = [userId, kinds.map((k) => PREFIX[k] + '%')];
  let where = `user_id = $1 and collection = 'documents' and not deleted and data is not null and id like any($2::text[])`;
  const q = o.query?.trim();
  if (q) {
    params.push('%' + likeEscape(q) + '%');
    const p = `$${params.length}`;
    where += ` and (case when id like 'bill:%' then concat_ws(' ', data->>'number', data->'customer'->>'name', data->'customer'->>'phone', data->'customer'->>'gstin', data->>'notes',
                       (select string_agg(l->>'name', ' ') from jsonb_array_elements(case when jsonb_typeof(data->'lines') = 'array' then data->'lines' else '[]'::jsonb end) l))
                     else concat_ws(' ', data->>'name', data->>'phone', data->>'gstin', data->>'hsn', data->>'address') end) ilike ${p}`;
  }
  if (o.from) {
    params.push(o.from);
    where += ` and data->>'date' >= $${params.length}`;
  }
  if (o.to) {
    params.push(o.to);
    where += ` and data->>'date' <= $${params.length}`;
  }
  params.push(o.limit);
  const r = await ctx.db.tx(
    (tx) =>
      tx.query(
        `select id, client_updated_at, data from items where ${where}
          order by case when id like 'bill:%' then 0 else 1 end, coalesce(data->>'date', '') desc, client_updated_at desc
          limit $${params.length}`,
        params,
      ),
    { userId },
  );
  return r.rows.map((row: any) => ({ id: row.id, kind: kindOf(row.id)!, data: row.data, updatedAt: Number(row.client_updated_at) }));
}

/** Finds a document by item id ("bill:b-..."), bare bill id ("b-...") or bill number ("INV/25-26/004"). */
export async function findDocument(ctx: Ctx, userId: string, ref: string): Promise<{ id: string; kind: DocKind; rev: number; updatedAt: number; data: any } | null> {
  const id = ref.trim();
  if (!id || id.length > 120) return null;
  const tries = kindOf(id) ? [id] : [BILL + id, CUSTOMER + id, PRODUCT + id];
  for (const t of tries) {
    if (!/^[A-Za-z0-9_:.-]{1,64}$/.test(t)) continue;
    const it = await readItem(ctx, userId, 'documents', t);
    if (it) return { ...it, kind: kindOf(t)! };
  }
  const r = await ctx.db.tx(
    (q) =>
      q.query(
        `select id, rev, client_updated_at, data from items where user_id = $1 and collection = 'documents' and not deleted and id like 'bill:%' and lower(data->>'number') = lower($2)
          order by client_updated_at desc limit 1`,
        [userId, id],
      ),
    { userId },
  );
  const row = r.rows[0];
  return row ? { id: row.id, kind: 'bill', rev: Number(row.rev), updatedAt: Number(row.client_updated_at), data: row.data } : null;
}

export async function listCustomers(ctx: Ctx, userId: string, query?: string, limit = 50): Promise<Customer[]> {
  const rows = await searchDocuments(ctx, userId, { query, kinds: ['customer'], limit: 200 });
  return rows
    .map((r) => ({
      id: String(r.data.id ?? r.id.slice(CUSTOMER.length)),
      name: String(r.data.name ?? ''),
      phone: String(r.data.phone ?? ''),
      gstin: String(r.data.gstin ?? ''),
      address: String(r.data.address ?? ''),
      state: String(r.data.state ?? ''),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, limit);
}

async function catalog(ctx: Ctx, userId: string): Promise<Product[]> {
  const rows = await searchDocuments(ctx, userId, { kinds: ['product'], limit: 2000 });
  return rows.map((r) => ({ ...r.data, id: String(r.data.id ?? r.id.slice(PRODUCT.length)) }) as Product);
}

// ---------------------------------------------------------------------------------------------
// Writing bills
// ---------------------------------------------------------------------------------------------

/** One bill write at a time per user on this instance, so two quick create_bill calls never share a number. */
const userLocks = new Map<string, Promise<unknown>>();
async function serial<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const prev = userLocks.get(userId) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  userLocks.set(userId, next);
  try {
    return await next;
  } finally {
    if (userLocks.get(userId) === next) userLocks.delete(userId);
  }
}

/** Next number for the bill's financial year: the larger of the shop's counter and the highest number in use, plus one. */
async function nextNumber(ctx: Ctx, userId: string, profile: BusinessProfile, type: BillType, date: string): Promise<{ number: string; seq: number; fy: string }> {
  const fy = financialYear(date);
  const head = type === 'estimate' ? 'EST' : profile.prefix.trim() || 'INV';
  const r = await ctx.db.tx(
    (q) =>
      q.query<{ number: string | null; type: string | null }>(
        `select data->>'number' as number, data->>'type' as type from items
          where user_id = $1 and collection = 'documents' and id like 'bill:%' and not deleted and data->>'number' like $2`,
        [userId, `%/${fy}/%`],
      ),
    { userId },
  );
  let max = 0;
  let estimates = 0;
  for (const row of r.rows) {
    if (row.type === 'estimate') estimates++;
    const n = String(row.number ?? '');
    if (!n.startsWith(`${head}/${fy}/`)) continue;
    const seq = Number(n.slice(`${head}/${fy}/`.length));
    if (Number.isFinite(seq)) max = Math.max(max, seq);
  }
  const seq = type === 'estimate' ? Math.max(estimates, max) + 1 : Math.max(profile.counters[fy] ?? 0, max) + 1;
  return { number: billNumber(head, fy, seq), seq, fy };
}

export interface CustomerInput { name: string; phone?: string; gstin?: string; address?: string; state?: string }
export interface LineInput { name: string; qty: number; unit?: string; rate: number; gstRate?: number; hsn?: string; discount?: number }

function toLines(input: LineInput[], products: Product[], type: BillType, composition: boolean): BillLine[] {
  const byName = new Map(products.map((p) => [String(p.name ?? '').trim().toLowerCase(), p]));
  return input.map((l) => {
    const known = byName.get(l.name.trim().toLowerCase());
    const noTax = type === 'supply' || composition;
    return {
      name: l.name.trim(),
      hsn: (l.hsn ?? known?.hsn ?? '').trim(),
      qty: l.qty,
      unit: (l.unit ?? known?.unit ?? 'pcs').trim() || 'pcs',
      rate: l.rate,
      discount: l.discount ?? 0,
      gstRate: noTax ? 0 : (l.gstRate ?? (typeof known?.gstRate === 'number' ? known.gstRate : 18)),
    };
  });
}

function mergeCustomer(base: Bill['customer'], patch: CustomerInput | undefined, known?: Customer): Bill['customer'] {
  const pick = (k: 'phone' | 'gstin' | 'address') => (patch?.[k]?.trim() ? patch[k]!.trim() : base[k] || known?.[k] || '');
  const gstin = pick('gstin').toUpperCase();
  const state = (patch?.state !== undefined ? stateCode(patch.state) : '') || base.state || known?.state || gstinState(gstin);
  return {
    name: patch?.name?.trim() || base.name,
    phone: pick('phone'),
    gstin,
    address: pick('address'),
    state,
    ...(known?.id ? { id: known.id } : base.id ? { id: base.id } : {}),
  };
}

function checkPush(results: { status: string; reason?: string }[]) {
  const r = results[0];
  if (r?.status === 'ok') return;
  if (r?.status === 'conflict') throw E.conflict('This bill was changed on another device just now. Fetch it again and retry.', 'conflict');
  throw E.conflict(r?.reason === 'storage quota exceeded' ? 'Your Seznik cloud storage is full.' : `The bill could not be saved (${r?.reason ?? 'unknown reason'}).`, 'rejected');
}

export async function createBill(
  ctx: Ctx,
  p: Writer,
  input: { type: BillType; customer: CustomerInput; lines: LineInput[]; date?: string; notes?: string; taxIncluded?: boolean },
): Promise<{ bill: Bill; profile: BusinessProfile; switchedToSupply: boolean }> {
  const userId = p.user.id;
  return serial(userId, async () => {
    const now = ctx.now();
    const { profile, item: profileItem } = await loadProfile(ctx, userId);
    let type = input.type;
    const switchedToSupply = type === 'tax' && profile.composition;
    if (switchedToSupply) type = 'supply';
    const date = input.date ?? todayIndia(now);
    const [customers, products] = await Promise.all([listCustomers(ctx, userId, input.customer.name, 200), catalog(ctx, userId)]);
    const known = customers.find((c) => c.name.trim().toLowerCase() === input.customer.name.trim().toLowerCase());
    const customer = mergeCustomer({ name: input.customer.name.trim(), phone: '', gstin: '', address: '', state: '' }, input.customer, known);
    const { number, seq, fy } = await nextNumber(ctx, userId, profile, type, date);
    const bill: Bill = {
      id: newId('b', now),
      type,
      number,
      date,
      customer,
      placeOfSupply: customer.state || profile.state,
      lines: toLines(input.lines, products, type, profile.composition),
      taxIncluded: !!input.taxIncluded,
      notes: (input.notes ?? '').trim(),
      status: 'unpaid',
      paid: 0,
      createdAt: now,
      updatedAt: now,
    };

    const createdBy = p.connection ? { createdBy: { kind: 'ai', connectionId: p.connection.id, name: p.connection.name.slice(0, 60), at: now, docKind: 'bill' } } : {};
    const items: PushInput[] = [{ collection: 'documents', id: BILL + bill.id, updatedAt: now, data: { ...bill, ...createdBy } as unknown as Record<string, unknown> }];
    // Like the app's saveBill(): move the year's counter on (only when the shop profile exists in the cloud), and
    // remember a new customer and new items for next time.
    if (type !== 'estimate' && profileItem) {
      const counters = { ...profile.counters, [fy]: Math.max(profile.counters[fy] ?? 0, seq) };
      items.push({ collection: 'settings', id: SHOP_PROFILE_ID, baseRev: profileItem.rev, updatedAt: Math.max(now, profileItem.updatedAt + 1), data: { ...profileItem.data, counters } });
      profile.counters = counters;
    }
    if (!known && customer.name) {
      const cid = newId('c', now);
      bill.customer.id = cid;
      const c: Customer = { id: cid, name: customer.name, phone: customer.phone, gstin: customer.gstin, address: customer.address, state: customer.state };
      items.push({ collection: 'documents', id: CUSTOMER + cid, updatedAt: now, data: c as unknown as Record<string, unknown> });
    }
    const knownNames = new Set(products.map((x) => String(x.name ?? '').trim().toLowerCase()));
    for (const l of bill.lines) {
      const key = l.name.trim().toLowerCase();
      if (!key || knownNames.has(key) || items.length >= 45) continue;
      knownNames.add(key);
      const pid = newId('p', now + items.length);
      const prod: Product = { id: pid, name: l.name, hsn: l.hsn, unit: l.unit, price: l.rate, gstRate: l.gstRate, taxIncluded: bill.taxIncluded };
      items.push({ collection: 'documents', id: PRODUCT + pid, updatedAt: now, data: prod as unknown as Record<string, unknown> });
    }
    const out = await pushItems(ctx, p.user, p.deviceId, items);
    checkPush(out.results);
    return { bill, profile, switchedToSupply };
  });
}

export async function updateBill(
  ctx: Ctx,
  p: Writer,
  ref: string,
  patch: { customer?: Partial<CustomerInput>; lines?: LineInput[]; notes?: string; date?: string; type?: BillType },
): Promise<{ bill: Bill; profile: BusinessProfile; renumbered: boolean }> {
  const userId = p.user.id;
  return serial(userId, async () => {
    const found = await findDocument(ctx, userId, ref);
    if (!found || found.kind !== 'bill') throw E.notFound(`No bill "${ref}" in this account. Use search_documents to find it.`);
    const now = ctx.now();
    const { profile, item: profileItem } = await loadProfile(ctx, userId);
    const old = normalizeBill(found.id, found.data);
    const bill: Bill = { ...old };
    if (patch.date) bill.date = patch.date;
    if (patch.notes !== undefined) bill.notes = patch.notes.trim();
    if (patch.customer) {
      bill.customer = mergeCustomer(old.customer, { name: old.customer.name, ...patch.customer } as CustomerInput);
      if (patch.customer.state !== undefined || patch.customer.gstin !== undefined) bill.placeOfSupply = bill.customer.state || profile.state;
    }
    if (patch.type) bill.type = patch.type === 'tax' && profile.composition ? 'supply' : patch.type;
    if (patch.lines) bill.lines = toLines(patch.lines, await catalog(ctx, userId), bill.type, profile.composition);
    else if (bill.type === 'supply' && old.type !== 'supply') bill.lines = bill.lines.map((l) => ({ ...l, gstRate: 0 }));

    const items: PushInput[] = [];
    // An estimate turned into a bill (or back) gets a number from the other series.
    const renumbered = (old.type === 'estimate') !== (bill.type === 'estimate');
    if (renumbered) {
      const { number, seq, fy } = await nextNumber(ctx, userId, profile, bill.type, bill.date);
      bill.number = number;
      if (bill.type !== 'estimate' && profileItem) {
        const counters = { ...profile.counters, [fy]: Math.max(profile.counters[fy] ?? 0, seq) };
        items.push({ collection: 'settings', id: SHOP_PROFILE_ID, baseRev: profileItem.rev, updatedAt: Math.max(now, profileItem.updatedAt + 1), data: { ...profileItem.data, counters } });
        profile.counters = counters;
      }
    }
    bill.updatedAt = Math.max(now, old.updatedAt + 1, found.updatedAt + 1);
    // Keep fields this server does not know about (newer app versions) and replace the ones it does.
    items.unshift({ collection: 'documents', id: found.id, baseRev: found.rev, updatedAt: bill.updatedAt, data: { ...found.data, ...bill } });
    const out = await pushItems(ctx, p.user, p.deviceId, items);
    checkPush(out.results);
    return { bill, profile, renumbered };
  });
}
