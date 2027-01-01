// Tool inputs and the shared tool logic for bills, customers and products. The MCP server (mcp/tools.ts) and the
// in-app assistant (assistant/tools.ts) both use these, so an AI app and the assistant behave the same.
import { z } from 'zod';
import type { Ctx } from '../context';
import { ApiError } from '../errors';
import { billTotals, formatDate, rupees } from '../shared/bills/gst';
import {
  TYPE_LABEL,
  billPayload,
  billText,
  createBill,
  findDocument,
  listCustomers,
  loadProfile,
  normalizeBill,
  searchDocuments,
  updateBill,
  type DocKind,
  type Writer,
} from './documents';
import { DESIGN, designPayload, designText, findDesign, searchDesigns } from './designs';

/** What every Seznik AI needs to know. The MCP server adds its printing note; the in-app assistant has no print tool. */
export const BILLING_INSTRUCTIONS = `Seznik A4 is an Indian billing and printing app (GST bills, estimates, customers, products, A4 printing from a phone).
Amounts are Indian rupees. GST is split CGST+SGST inside the seller's state and IGST across states; the server computes all totals, never compute them yourself.
Bill types: "tax" (tax invoice), "supply" (bill of supply, no GST, used by composition dealers), "estimate" (quotation, separate EST numbering).
Use search_documents or list_customers before creating a bill for a customer the user names, and reuse the exact customer name.`;

export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'yyyy-mm-dd');
export const customerSchema = z.object({
  name: z.string().trim().min(1).max(120).describe('Customer or business name'),
  phone: z.string().trim().max(20).optional(),
  gstin: z.string().trim().max(15).optional().describe('15-character GSTIN, if the customer is GST registered'),
  address: z.string().trim().max(300).optional(),
  state: z.string().trim().max(40).optional().describe('GST state code ("27") or state name ("Maharashtra"); sets place of supply'),
});
export const lineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  qty: z.number().positive().max(1_000_000),
  unit: z.string().trim().max(12).optional().describe('pcs, kg, g, L, ml, m, box, pack, dozen, hr, job'),
  rate: z.number().min(0).max(100_000_000).describe('Price per unit in rupees'),
  gstRate: z.number().min(0).max(100).optional().describe('GST percent: 0, 5, 18 or 40. Defaults to the saved product rate, else 18'),
  hsn: z.string().trim().max(10).optional(),
  discount: z.number().min(0).max(100).optional().describe('Discount percent'),
});

export const searchDocumentsInput = z.object({
  query: z.string().trim().max(100).optional().describe('Words to look for; leave out to list the latest'),
  kind: z.enum(['bill', 'customer', 'product', 'design', 'any']).optional().describe('design = documents and pages (notices, letters, worksheets, canvas designs). Default any'),
  from: dateStr.optional().describe('Bills dated on or after (yyyy-mm-dd)'),
  to: dateStr.optional().describe('Bills dated on or before (yyyy-mm-dd)'),
  limit: z.number().int().min(1).max(50).optional().describe('Default 20, at most 50'),
});
export const getDocumentInput = z.object({ id: z.string().trim().min(1).max(120).describe('Item id (design:..., bill:..., customer:..., product:...) or a bill number') });
export const listCustomersInput = z.object({ query: z.string().trim().max(100).optional() });
export const createBillInput = z.object({
  type: z.enum(['tax', 'supply', 'estimate']).describe('tax = tax invoice, supply = bill of supply (no GST), estimate = quotation'),
  customer: customerSchema,
  lines: z.array(lineSchema).min(1).max(100),
  date: dateStr.optional().describe('Bill date (yyyy-mm-dd); default today in India'),
  notes: z.string().trim().max(1000).optional(),
  taxIncluded: z.boolean().optional().describe('true if the rates already include GST'),
});
export const updateBillInput = z.object({
  id: z.string().trim().min(1).max(120).describe('bill:... id or the bill number'),
  patch: z.object({
    customer: customerSchema.partial().optional(),
    lines: z.array(lineSchema).min(1).max(100).optional(),
    notes: z.string().trim().max(1000).optional(),
    date: dateStr.optional(),
    type: z.enum(['tax', 'supply', 'estimate']).optional(),
  }),
});

export const TOOL_TEXT = {
  search_documents: {
    title: 'Search documents, bills and customers',
    description:
      'Search the Seznik A4 account: documents and pages (notices, letters, worksheets, canvas designs, by name or by the words on them), bills (by number, customer, item or notes), customers and products. Dates filter bills by bill date.',
  },
  get_document: {
    title: 'Open a document',
    description: 'Get one item with everything in it: a document or page (design:..., returns its text), a bill (with computed GST totals), a customer or a product. Accepts an id from search_documents or a bill number like INV/25-26/004.',
  },
  list_customers: { title: 'List customers', description: 'Customers saved in Seznik A4 (name, phone, GSTIN, address, state), optionally filtered by a search word.' },
  create_bill: {
    title: 'Create a bill',
    description:
      'Create a GST tax invoice, bill of supply or estimate in Seznik A4. The server numbers it from the shop settings, computes GST and totals, saves it, and it appears at once on the phone and website.',
  },
  update_bill: {
    title: 'Edit a bill',
    description: 'Change a saved bill: customer details, the item lines (replaces all lines), notes, date or type. Totals are recomputed. Turning an estimate into a bill gives it a new invoice number.',
  },
} as const;

export type BillPayload = ReturnType<typeof billPayload>;
export type ToolOut = { text: string; structured?: Record<string, unknown>; summary: string; bill?: BillPayload };

export async function runSearchDocuments(ctx: Ctx, userId: string, args: z.infer<typeof searchDocumentsInput>): Promise<ToolOut & { count: number }> {
  const kinds: DocKind[] = !args.kind || args.kind === 'any' ? ['bill', 'customer', 'product'] : args.kind === 'design' ? [] : [args.kind];
  const wantDesigns = (!args.kind || args.kind === 'any' || args.kind === 'design') && !args.from && !args.to;
  const limit = args.limit ?? 20;
  const designs = wantDesigns ? await searchDesigns(ctx, userId, args.query, limit) : [];
  const rows = kinds.length ? await searchDocuments(ctx, userId, { query: args.query, kinds, from: args.from, to: args.to, limit }) : [];
  const { profile } = rows.some((r) => r.kind === 'bill') ? await loadProfile(ctx, userId) : { profile: null };
  const results = rows.map((r) => {
    if (r.kind === 'bill') {
      const b = normalizeBill(r.id, r.data);
      const t = billTotals(b, profile!.state);
      return { id: r.id, kind: 'bill', type: b.type, number: b.number, date: b.date, customer: b.customer.name, total: t.total, status: b.status, lines: b.lines.length };
    }
    if (r.kind === 'customer') return { id: r.id, kind: 'customer', name: r.data.name ?? '', phone: r.data.phone ?? '', gstin: r.data.gstin ?? '' };
    return { id: r.id, kind: 'product', name: r.data.name ?? '', price: Number(r.data.price) || 0, unit: r.data.unit ?? '', gstRate: Number(r.data.gstRate) || 0, hsn: r.data.hsn ?? '' };
  });
  results.unshift(...(designs as any[]));
  results.splice(limit);
  const text = results.length
    ? [
        `Found ${results.length} ${results.length === 1 ? 'match' : 'matches'}${args.query ? ` for "${args.query}"` : ''}:`,
        ...results.map((r: any, i) =>
          r.kind === 'design'
            ? `${i + 1}. Document "${r.name}" · ${r.pages} page${r.pages === 1 ? '' : 's'}${r.madeBy ? ` · made by ${r.madeBy}` : ''} (id ${r.id})`
            : r.kind === 'bill'
            ? `${i + 1}. ${TYPE_LABEL[r.type as keyof typeof TYPE_LABEL]} ${r.number} · ${formatDate(r.date)} · ${r.customer || 'no customer'} · ${rupees(r.total)} · ${r.status} (id ${r.id})`
            : r.kind === 'customer'
              ? `${i + 1}. Customer ${r.name}${r.phone ? ` · ${r.phone}` : ''}${r.gstin ? ` · GSTIN ${r.gstin}` : ''} (id ${r.id})`
              : `${i + 1}. Product ${r.name} · ${rupees(r.price)}${r.unit ? `/${r.unit}` : ''} · ${r.gstRate}% GST (id ${r.id})`,
        ),
      ].join('\n')
    : `Nothing found${args.query ? ` for "${args.query}"` : ''}.`;
  return { text, structured: { results }, summary: `searched ${[...(wantDesigns ? ['design'] : []), ...kinds].join('/')} (${results.length} found)`, count: results.length };
}

export async function runGetDocument(ctx: Ctx, userId: string, args: z.infer<typeof getDocumentInput>): Promise<ToolOut> {
  const d = args.id.trim().startsWith(DESIGN) ? null : await findDocument(ctx, userId, args.id);
  if (!d) {
    const design = await findDesign(ctx, userId, args.id);
    if (!design) throw new ApiError(404, 'not_found', `No document "${args.id}" in this account. Use search_documents to find it.`);
    const payload = designPayload(ctx, design.doc);
    const text = `Document "${design.doc.name}" (id ${payload.document.id}, ${design.doc.pages.length} page${design.doc.pages.length === 1 ? '' : 's'}${design.doc.createdBy ? `, made by ${design.doc.createdBy.name}` : ''}). Its text:\n${designText(design.doc).slice(0, 20_000)}\nOpen it: ${payload.links.studio}`;
    return { text, structured: { ...payload, text: designText(design.doc).slice(0, 20_000) }, summary: `opened design "${design.doc.name.slice(0, 60)}"` };
  }
  if (d.kind === 'bill') {
    const { profile } = await loadProfile(ctx, userId);
    const bill = normalizeBill(d.id, d.data);
    const payload = billPayload(ctx, bill, profile);
    return { text: billText(ctx, bill, profile, payload.totals, 'Bill'), structured: payload, summary: `opened bill ${bill.number}`, bill: payload };
  }
  const text = Object.entries(d.data)
    .filter(([k, v]) => k !== 'id' && v !== '' && v !== null && typeof v !== 'object')
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
  return { text: `${d.kind === 'customer' ? 'Customer' : 'Product'} (id ${d.id})\n${text}`, structured: { document: { id: d.id, kind: d.kind, data: d.data } }, summary: `opened ${d.kind}` };
}

export async function runListCustomers(ctx: Ctx, userId: string, args: z.infer<typeof listCustomersInput>): Promise<ToolOut & { count: number }> {
  const customers = await listCustomers(ctx, userId, args.query);
  const text = customers.length
    ? [`${customers.length} customer${customers.length === 1 ? '' : 's'}:`, ...customers.map((c) => `- ${c.name}${c.phone ? ` · ${c.phone}` : ''}${c.gstin ? ` · GSTIN ${c.gstin}` : ''}`)].join('\n')
    : 'No saved customers yet. Customers are saved automatically when a bill is made for them.';
  return { text, structured: { customers }, summary: `listed customers (${customers.length})`, count: customers.length };
}

export async function runCreateBill(ctx: Ctx, w: Writer, args: z.infer<typeof createBillInput>): Promise<ToolOut> {
  const { bill, profile, switchedToSupply } = await createBill(ctx, w, args);
  const payload = billPayload(ctx, bill, profile);
  const note = switchedToSupply ? '\nNote: this shop is set up as a composition dealer, so it was made as a bill of supply (no GST).' : '';
  return { text: `${billText(ctx, bill, profile, payload.totals, 'Saved')}${note}`, structured: payload, summary: `created ${bill.type} ${bill.number} (${rupees(payload.totals.total)})`, bill: payload };
}

export async function runUpdateBill(ctx: Ctx, w: Writer, args: z.infer<typeof updateBillInput>): Promise<ToolOut> {
  const { bill, profile, renumbered } = await updateBill(ctx, w, args.id, args.patch);
  const payload = billPayload(ctx, bill, profile);
  return { text: billText(ctx, bill, profile, payload.totals, renumbered ? 'Updated (new number)' : 'Updated'), structured: payload, summary: `updated ${bill.number}`, bill: payload };
}
