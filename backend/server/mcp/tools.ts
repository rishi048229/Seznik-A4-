import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from '@modelcontextprotocol/ext-apps/server';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { Ctx } from '../context';
import { ApiError } from '../errors';
import { requireSync, writeLimit } from '../gate';
import { createSourceJob, getJob, recentJobs } from '../routes/print-jobs';
import { billTotals, formatDate, rupees } from '../shared/bills/gst';
import type { Scope, Principal } from './auth';
import { SCOPE_TEXT } from './auth';
import {
  BILL,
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
} from './documents';

export const WORKSPACE_URI = 'ui://seznik/workspace.html';

const PLACEHOLDER_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seznik A4</title>
<style>body{font:14px system-ui,sans-serif;margin:16px;color:#1d1d1f}h1{font-size:16px;margin:0 0 8px}</style></head>
<body><h1>Seznik A4</h1><p>The Seznik workspace view is not installed on this server yet. Your bill was saved: the reply above has its details and a link to open it in Seznik A4 Studio.</p></body></html>`;

let cachedHtml: string | undefined;
/** The MCP App widget the website build writes to backend/server/mcp-app/workspace.html (copied to dist by the build). */
export function workspaceHtml(): string {
  if (cachedHtml !== undefined) return cachedHtml;
  const candidates = [process.env.MCP_APP_HTML, join(__dirname, 'mcp-app', 'workspace.html'), join(__dirname, '..', 'mcp-app', 'workspace.html')].filter(Boolean) as string[];
  for (const file of candidates) {
    try {
      if (existsSync(file)) return (cachedHtml = readFileSync(file, 'utf8'));
    } catch {
      /* try the next one */
    }
  }
  return (cachedHtml = PLACEHOLDER_HTML);
}
/** Tests only. */
export const resetWorkspaceHtml = () => (cachedHtml = undefined);

const INSTRUCTIONS = `Seznik A4 is an Indian billing and printing app (GST bills, estimates, customers, products, A4 printing from a phone).
Amounts are Indian rupees. GST is split CGST+SGST inside the seller's state and IGST across states; the server computes all totals, never compute them yourself.
Bill types: "tax" (tax invoice), "supply" (bill of supply, no GST, used by composition dealers), "estimate" (quotation, separate EST numbering).
Use search_documents or list_customers before creating a bill for a customer the user names, and reuse the exact customer name.
Printing goes through the user's phone: print_document queues a job that the Seznik app (open on a phone connected to the printer) prints. Check printer_status if the user asks whether printing will work.`;

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'yyyy-mm-dd');
const customerSchema = z.object({
  name: z.string().trim().min(1).max(120).describe('Customer or business name'),
  phone: z.string().trim().max(20).optional(),
  gstin: z.string().trim().max(15).optional().describe('15-character GSTIN, if the customer is GST registered'),
  address: z.string().trim().max(300).optional(),
  state: z.string().trim().max(40).optional().describe('GST state code ("27") or state name ("Maharashtra"); sets place of supply'),
});
const lineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  qty: z.number().positive().max(1_000_000),
  unit: z.string().trim().max(12).optional().describe('pcs, kg, g, L, ml, m, box, pack, dozen, hr, job'),
  rate: z.number().min(0).max(100_000_000).describe('Price per unit in rupees'),
  gstRate: z.number().min(0).max(100).optional().describe('GST percent: 0, 5, 18 or 40. Defaults to the saved product rate, else 18'),
  hsn: z.string().trim().max(10).optional(),
  discount: z.number().min(0).max(100).optional().describe('Discount percent'),
});

type ToolOut = { text: string; structured?: Record<string, unknown>; summary: string };

/** One MCP server per request (stateless), bound to the caller's connection. */
export function buildMcpServer(ctx: Ctx, p: Principal): McpServer {
  const server = new McpServer({ name: 'seznik-a4', title: 'Seznik A4', version: '1.0.0', websiteUrl: ctx.cfg.websiteUrl } as any, { instructions: INSTRUCTIONS });

  /** Scope + plan + limits, run, log the activity row, and turn expected failures into readable tool errors. */
  const run = (tool: string, scope: Scope, mode: 'read' | 'write', fn: () => Promise<ToolOut>) => async (): Promise<CallToolResult> => {
    let summary = '';
    let ok = false;
    try {
      if (!p.scopes.includes(scope)) {
        summary = `refused: needs ${scope}`;
        return errorResult(
          `This AI connection is not allowed to ${SCOPE_TEXT[scope].toLowerCase()} (scope "${scope}"). Reconnect it and allow that, or manage it at ${ctx.cfg.websiteUrl}/account/ai.`,
        );
      }
      await ctx.db.tx((q) => requireSync(ctx, q, p.user, mode), { userId: p.user.id });
      if (mode === 'write') await writeLimit(ctx, p.user);
      const out = await fn();
      summary = out.summary;
      ok = true;
      return { content: [{ type: 'text', text: out.text }], ...(out.structured ? { structuredContent: out.structured } : {}) };
    } catch (e) {
      if (e instanceof ApiError) {
        summary = summary || `failed: ${e.code}`;
        if (e.code === 'plan_required') {
          return errorResult(`Seznik A4 AI connections need the Plus plan (it includes cloud sync). Upgrade at ${ctx.cfg.websiteUrl}/account, then try again.`);
        }
        return errorResult(e.message);
      }
      summary = 'failed: server error';
      ctx.logError(e, `mcp tool ${tool} failed`);
      return errorResult('Something went wrong in Seznik A4. Try again in a moment.');
    } finally {
      const row = [p.user.id, p.connection.id, p.connection.name.slice(0, 100), tool, summary.slice(0, 200), ok];
      ctx.defer(() =>
        ctx.db.tx((q) => q.query('insert into mcp_activity (user_id, connection_id, connection_name, tool, summary, ok) values ($1, $2, $3, $4, $5, $6)', row), { userId: p.user.id }),
      );
    }
  };

  const ui = { ui: { resourceUri: WORKSPACE_URI } };

  // ---- read ----------------------------------------------------------------------------------
  server.registerTool(
    'search_documents',
    {
      title: 'Search bills, customers and products',
      description:
        'Search the Seznik A4 account: bills (by number, customer, item or notes), customers and products. Dates filter bills by bill date. Returns number, date, customer and total for bills.',
      inputSchema: z.object({
        query: z.string().trim().max(100).optional().describe('Words to look for; leave out to list the latest'),
        kind: z.enum(['bill', 'customer', 'product', 'any']).optional().describe('Default any'),
        from: dateStr.optional().describe('Bills dated on or after (yyyy-mm-dd)'),
        to: dateStr.optional().describe('Bills dated on or before (yyyy-mm-dd)'),
        limit: z.number().int().min(1).max(50).optional().describe('Default 20, at most 50'),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      run('search_documents', 'documents.read', 'read', async () => {
        const kinds: DocKind[] = !args.kind || args.kind === 'any' ? ['bill', 'customer', 'product'] : [args.kind];
        const rows = await searchDocuments(ctx, p.user.id, { query: args.query, kinds, from: args.from, to: args.to, limit: args.limit ?? 20 });
        const { profile } = rows.some((r) => r.kind === 'bill') ? await loadProfile(ctx, p.user.id) : { profile: null };
        const results = rows.map((r) => {
          if (r.kind === 'bill') {
            const b = normalizeBill(r.id, r.data);
            const t = billTotals(b, profile!.state);
            return { id: r.id, kind: 'bill', type: b.type, number: b.number, date: b.date, customer: b.customer.name, total: t.total, status: b.status, lines: b.lines.length };
          }
          if (r.kind === 'customer') return { id: r.id, kind: 'customer', name: r.data.name ?? '', phone: r.data.phone ?? '', gstin: r.data.gstin ?? '' };
          return { id: r.id, kind: 'product', name: r.data.name ?? '', price: Number(r.data.price) || 0, unit: r.data.unit ?? '', gstRate: Number(r.data.gstRate) || 0, hsn: r.data.hsn ?? '' };
        });
        const text = results.length
          ? [
              `Found ${results.length} ${results.length === 1 ? 'match' : 'matches'}${args.query ? ` for "${args.query}"` : ''}:`,
              ...results.map((r: any, i) =>
                r.kind === 'bill'
                  ? `${i + 1}. ${TYPE_LABEL[r.type as keyof typeof TYPE_LABEL]} ${r.number} · ${formatDate(r.date)} · ${r.customer || 'no customer'} · ${rupees(r.total)} · ${r.status} (id ${r.id})`
                  : r.kind === 'customer'
                    ? `${i + 1}. Customer ${r.name}${r.phone ? ` · ${r.phone}` : ''}${r.gstin ? ` · GSTIN ${r.gstin}` : ''} (id ${r.id})`
                    : `${i + 1}. Product ${r.name} · ${rupees(r.price)}${r.unit ? `/${r.unit}` : ''} · ${r.gstRate}% GST (id ${r.id})`,
              ),
            ].join('\n')
          : `Nothing found${args.query ? ` for "${args.query}"` : ''}.`;
        return { text, structured: { results }, summary: `searched ${kinds.join('/')} (${results.length} found)` };
      })(),
  );

  registerAppTool(
    server,
    'get_document',
    {
      title: 'Open a bill',
      description: 'Get one document with everything in it: a bill (with computed GST totals), a customer or a product. Accepts an id from search_documents or a bill number like INV/25-26/004.',
      inputSchema: z.object({ id: z.string().trim().min(1).max(120).describe('Item id (bill:..., customer:..., product:...) or a bill number') }),
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: ui,
    },
    (args) =>
      run('get_document', 'documents.read', 'read', async () => {
        const d = await findDocument(ctx, p.user.id, args.id);
        if (!d) throw new ApiError(404, 'not_found', `No document "${args.id}" in this account. Use search_documents to find it.`);
        if (d.kind === 'bill') {
          const { profile } = await loadProfile(ctx, p.user.id);
          const bill = normalizeBill(d.id, d.data);
          const payload = billPayload(ctx, bill, profile);
          return { text: billText(ctx, bill, profile, payload.totals, 'Bill'), structured: payload, summary: `opened bill ${bill.number}` };
        }
        const text = Object.entries(d.data)
          .filter(([k, v]) => k !== 'id' && v !== '' && v !== null && typeof v !== 'object')
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n');
        return { text: `${d.kind === 'customer' ? 'Customer' : 'Product'} (id ${d.id})\n${text}`, structured: { document: { id: d.id, kind: d.kind, data: d.data } }, summary: `opened ${d.kind}` };
      })(),
  );

  server.registerTool(
    'list_customers',
    {
      title: 'List customers',
      description: 'Customers saved in Seznik A4 (name, phone, GSTIN, address, state), optionally filtered by a search word.',
      inputSchema: z.object({ query: z.string().trim().max(100).optional() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      run('list_customers', 'documents.read', 'read', async () => {
        const customers = await listCustomers(ctx, p.user.id, args.query);
        const text = customers.length
          ? [`${customers.length} customer${customers.length === 1 ? '' : 's'}:`, ...customers.map((c) => `- ${c.name}${c.phone ? ` · ${c.phone}` : ''}${c.gstin ? ` · GSTIN ${c.gstin}` : ''}`)].join('\n')
          : 'No saved customers yet. Customers are saved automatically when a bill is made for them.';
        return { text, structured: { customers }, summary: `listed customers (${customers.length})` };
      })(),
  );

  // ---- write ---------------------------------------------------------------------------------
  registerAppTool(
    server,
    'create_bill',
    {
      title: 'Create a bill',
      description:
        'Create a GST tax invoice, bill of supply or estimate in Seznik A4. The server numbers it from the shop settings, computes GST and totals, saves it, and it appears at once on the phone and website.',
      inputSchema: z.object({
        type: z.enum(['tax', 'supply', 'estimate']).describe('tax = tax invoice, supply = bill of supply (no GST), estimate = quotation'),
        customer: customerSchema,
        lines: z.array(lineSchema).min(1).max(100),
        date: dateStr.optional().describe('Bill date (yyyy-mm-dd); default today in India'),
        notes: z.string().trim().max(1000).optional(),
        taxIncluded: z.boolean().optional().describe('true if the rates already include GST'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      _meta: ui,
    },
    (args) =>
      run('create_bill', 'documents.write', 'write', async () => {
        const { bill, profile, switchedToSupply } = await createBill(ctx, p, args);
        const payload = billPayload(ctx, bill, profile);
        const note = switchedToSupply ? '\nNote: this shop is set up as a composition dealer, so it was made as a bill of supply (no GST).' : '';
        const text = `${billText(ctx, bill, profile, payload.totals, 'Saved')}${note}\nTo print it, ask me to print it (the Seznik app must be open on a phone connected to the printer).`;
        return { text, structured: payload, summary: `created ${bill.type} ${bill.number} (${rupees(payload.totals.total)})` };
      })(),
  );

  registerAppTool(
    server,
    'update_bill',
    {
      title: 'Edit a bill',
      description: 'Change a saved bill: customer details, the item lines (replaces all lines), notes, date or type. Totals are recomputed. Turning an estimate into a bill gives it a new invoice number.',
      inputSchema: z.object({
        id: z.string().trim().min(1).max(120).describe('bill:... id or the bill number'),
        patch: z.object({
          customer: customerSchema.partial().optional(),
          lines: z.array(lineSchema).min(1).max(100).optional(),
          notes: z.string().trim().max(1000).optional(),
          date: dateStr.optional(),
          type: z.enum(['tax', 'supply', 'estimate']).optional(),
        }),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      _meta: ui,
    },
    (args) =>
      run('update_bill', 'documents.write', 'write', async () => {
        const { bill, profile, renumbered } = await updateBill(ctx, p, args.id, args.patch);
        const payload = billPayload(ctx, bill, profile);
        const text = billText(ctx, bill, profile, payload.totals, renumbered ? 'Updated (new number)' : 'Updated');
        return { text, structured: payload, summary: `updated ${bill.number}` };
      })(),
  );

  // ---- printing ------------------------------------------------------------------------------
  server.registerTool(
    'printer_status',
    {
      title: 'Printer status',
      description: "Which of the user's phones are connected to Seznik A4 right now, and the latest print jobs. Printing works through a phone with the Seznik app open and connected to the printer.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () =>
      run('printer_status', 'print', 'read', async () => {
        const live = ctx.streams.deviceIds(p.user.id);
        const r = await ctx.db.tx(
          (q) => q.query(`select device_id, platform, name, last_seen_at, (now() - last_seen_at) < interval '2 minutes' as recent from devices where user_id = $1 order by last_seen_at desc limit 20`, [p.user.id]),
          { userId: p.user.id },
        );
        const now = ctx.now();
        const devices = r.rows.map((d: any) => {
          const lastSeenAt = new Date(d.last_seen_at).getTime();
          return { deviceId: d.device_id, name: d.name || (d.platform === 'web' ? 'Web browser' : 'Phone'), platform: d.platform, online: live.has(d.device_id) || !!d.recent, lastSeenAt };
        });
        const jobs = await recentJobs(ctx, p.user.id, 10);
        const phones = devices.filter((d) => d.platform !== 'web');
        const ago = (t: number) => {
          const m = Math.round((now - t) / 60_000);
          return m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
        };
        const text = [
          phones.length
            ? `Phones: ${phones.map((d) => `${d.name} (${d.platform}) ${d.online ? 'online now' : `last seen ${ago(d.lastSeenAt)}`}`).join('; ')}.`
            : 'No phone is signed in to this Seznik A4 account yet.',
          phones.some((d) => d.online)
            ? 'A print job will reach the online phone right away.'
            : 'No phone is online right now: a print job will wait (up to 24 hours) until the Seznik app is opened.',
          'Printing needs the Seznik app open on a phone that is connected to the Seznik printer (Bluetooth).',
          jobs.length ? `Recent print jobs: ${jobs.slice(0, 5).map((j) => `${j.title} - ${j.status}`).join('; ')}.` : 'No recent print jobs.',
        ].join('\n');
        return { text, structured: { devices, recentJobs: jobs }, summary: `printer status (${phones.filter((d) => d.online).length} phone online)` };
      })(),
  );

  server.registerTool(
    'print_document',
    {
      title: 'Print a bill',
      description:
        "Send a saved bill to the user's Seznik printer. The job goes to the Seznik app on their phone, which prints it (automatically if auto-print is on, otherwise the user taps Print in the app's print inbox).",
      inputSchema: z.object({
        id: z.string().trim().min(1).max(120).describe('bill:... id or the bill number'),
        copies: z.number().int().min(1).max(20).optional().describe('Default 1'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    (args) =>
      run('print_document', 'print', 'write', async () => {
        const d = await findDocument(ctx, p.user.id, args.id);
        if (!d || d.kind !== 'bill') throw new ApiError(404, 'not_found', `No bill "${args.id}" in this account. Only bills can be printed from here for now.`);
        const bill = normalizeBill(d.id, d.data);
        const copies = args.copies ?? 1;
        const title = `${TYPE_LABEL[bill.type]} ${bill.number}${bill.customer.name ? ` - ${bill.customer.name}` : ''}`;
        const job = await createSourceJob(ctx, p.user.id, {
          deviceId: p.deviceId,
          deviceName: p.connection.name,
          title,
          copies,
          source: { kind: 'document', collection: 'documents', id: BILL + bill.id },
        });
        const live = ctx.streams.deviceIds(p.user.id);
        const text = [
          `Sent ${bill.number} to the printer (${copies} ${copies === 1 ? 'copy' : 'copies'}). Job id ${job.id}, status ${job.status}.`,
          live.size
            ? 'Your phone has it now: the Seznik app prints it automatically if auto-print is on, otherwise tap Print in its print inbox.'
            : 'No phone is online right now. The job waits up to 24 hours: open the Seznik app on the phone connected to the printer and it will show up in the print inbox.',
          'Ask me for the print job status any time.',
        ].join('\n');
        return { text, structured: { job: jobView(job) }, summary: `print ${bill.number} x${copies}` };
      })(),
  );

  server.registerTool(
    'get_print_job',
    {
      title: 'Print job status',
      description: 'Status of a print job sent with print_document: queued (waiting for a phone), received, printing, done, failed or cancelled.',
      inputSchema: z.object({ id: z.string().trim().min(1).max(64) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      run('get_print_job', 'print', 'read', async () => {
        const job = await getJob(ctx, p.user.id, args.id);
        if (!job) throw new ApiError(404, 'not_found', 'No such print job (jobs are kept for 24 hours).');
        const meaning: Record<string, string> = {
          queued: 'waiting for a phone to pick it up (open the Seznik app on the phone connected to the printer)',
          received: 'a phone has it; it is waiting for the user to tap Print unless auto-print is on',
          printing: 'printing now',
          done: 'printed',
          failed: `failed${job.error ? `: ${job.error}` : ''}`,
          cancelled: 'cancelled on the phone',
        };
        return { text: `${job.title}: ${meaning[job.status] ?? job.status}.`, structured: { job: jobView(job) }, summary: `job ${job.status}` };
      })(),
  );

  registerAppResource(server, 'Seznik workspace', WORKSPACE_URI, { description: 'Bill workspace: view and edit a bill, see totals, print.' }, async () => ({
    contents: [{ uri: WORKSPACE_URI, mimeType: RESOURCE_MIME_TYPE, text: workspaceHtml(), _meta: { ui: { prefersBorder: true, availableDisplayModes: ['inline', 'fullscreen'] } } }],
  }));

  return server;
}

/** The job shape the workspace widget reads (structuredContent contract). */
function jobView(j: { id: string; status: string; copies: number; createdAt: number; updatedAt: number; source: unknown; title?: string; error?: string | null }) {
  return { id: j.id, status: j.status, copies: j.copies, createdAt: j.createdAt, updatedAt: j.updatedAt, source: j.source, title: j.title, error: j.error ?? null };
}

function errorResult(text: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text }] };
}
