import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from '@modelcontextprotocol/ext-apps/server';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { Ctx } from '../context';
import { ApiError } from '../errors';
import { requireFeature, writeLimit } from '../gate';
import { createSourceJob, getJob, recentJobs } from '../routes/print-jobs';
import type { Scope, Principal } from './auth';
import { SCOPE_TEXT } from './auth';
import { BILL, TYPE_LABEL, findDocument, normalizeBill } from './documents';
import {
  DESIGN,
  THERMAL_NOTE,
  createDocumentInput,
  createFromTemplateInput,
  findDesign,
  listTemplatesInput,
  runCreateDocument,
  runCreateFromTemplate,
  runListTemplates,
} from './designs';
import {
  BILLING_INSTRUCTIONS,
  TOOL_TEXT,
  createBillInput,
  getDocumentInput,
  listCustomersInput,
  runCreateBill,
  runGetDocument,
  runListCustomers,
  runSearchDocuments,
  runUpdateBill,
  searchDocumentsInput,
  updateBillInput,
  type ToolOut,
} from './schemas';

export const WORKSPACE_URI = 'ui://seznik/workspace.html';

const PLACEHOLDER_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seznik A4</title>
<style>body{font:14px system-ui,sans-serif;margin:16px;color:#1d1d1f}h1{font-size:16px;margin:0 0 8px}</style></head>
<body><h1>Seznik A4</h1><p>The Seznik workspace view is not installed on this server yet. Your bill was saved: the reply above has its details and a link to open it in Seznik A4 Workspace.</p></body></html>`;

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

const INSTRUCTIONS = `Seznik A4 is an Indian printing app with a portable A4 printer. People use it for official papers and study material: office notices, circulars and orders, letters and applications, affidavit drafts, certificates, minutes, worksheets and question papers, and also GST bills for shops.
Make a page with create_document (write the whole page in Markdown) or fill one of the app's ready designs with list_templates + create_from_template (official layouts: government notices, legal covers, certificates, school worksheets). Either way it is saved to the user's Seznik account and appears at once in the Seznik app and website, where it can be edited in the canvas and printed. Write in the language the user asks for (language "hi" for Hindi).
Do not invent names, numbers, dates or legal details: ask, or leave a blank (____) to fill by hand. Affidavits and legal papers you write are drafts: tell the user to have them checked (and notarised or stamped where required).
${THERMAL_NOTE}
${BILLING_INSTRUCTIONS}
Printing goes through the user's phone: print_document queues a job that the Seznik app (open on a phone connected to the printer) prints. Check printer_status if the user asks whether printing will work.`;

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
      requireFeature(p.user, 'connect_ai'); // reading too: a plan that ended has no AI connection
      if (mode === 'write') await writeLimit(ctx, p.user);
      const out = await fn();
      summary = out.summary;
      ok = true;
      return { content: [{ type: 'text', text: out.text }], ...(out.structured ? { structuredContent: out.structured } : {}) };
    } catch (e) {
      if (e instanceof ApiError) {
        summary = summary || `failed: ${e.code}`;
        if (e.code === 'plan_required') {
          return errorResult(`Seznik A4 AI connections need the Professional plan of the Seznik account. See ${ctx.cfg.websiteUrl}/account/plus.`);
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
    { ...TOOL_TEXT.search_documents, inputSchema: searchDocumentsInput, annotations: { readOnlyHint: true, openWorldHint: false } },
    (args) => run('search_documents', 'documents.read', 'read', () => runSearchDocuments(ctx, p.user.id, args))(),
  );

  registerAppTool(
    server,
    'get_document',
    { ...TOOL_TEXT.get_document, inputSchema: getDocumentInput, annotations: { readOnlyHint: true, openWorldHint: false }, _meta: ui },
    (args) => run('get_document', 'documents.read', 'read', () => runGetDocument(ctx, p.user.id, args))(),
  );

  server.registerTool(
    'list_customers',
    { ...TOOL_TEXT.list_customers, inputSchema: listCustomersInput, annotations: { readOnlyHint: true, openWorldHint: false } },
    (args) => run('list_customers', 'documents.read', 'read', () => runListCustomers(ctx, p.user.id, args))(),
  );

  // ---- write ---------------------------------------------------------------------------------
  registerAppTool(
    server,
    'create_bill',
    { ...TOOL_TEXT.create_bill, inputSchema: createBillInput, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }, _meta: ui },
    (args) =>
      run('create_bill', 'documents.write', 'write', async () => {
        const out = await runCreateBill(ctx, p, args);
        return { ...out, text: `${out.text}\nTo print it, ask me to print it (the Seznik app must be open on a phone connected to the printer).` };
      })(),
  );

  registerAppTool(
    server,
    'update_bill',
    { ...TOOL_TEXT.update_bill, inputSchema: updateBillInput, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }, _meta: ui },
    (args) => run('update_bill', 'documents.write', 'write', () => runUpdateBill(ctx, p, args))(),
  );

  // ---- documents (canvas designs) ------------------------------------------------------------
  server.registerTool(
    'create_document',
    {
      title: 'Make a document',
      description:
        'Make a printable A4 document in Seznik from Markdown: a notice, letter, application, affidavit draft, certificate, worksheet, minutes, circular, order or anything else. It is saved as an editable design that appears at once in the Seznik app and website, ready to print. Put the whole page in the markdown, heading included. For a ready-made official layout, use list_templates and create_from_template instead.',
      inputSchema: createDocumentInput,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => run('create_document', 'documents.write', 'write', () => runCreateDocument(ctx, p, args))(),
  );

  server.registerTool(
    'list_templates',
    {
      title: 'Browse templates',
      description:
        "Seznik's ready-made A4 designs: government notices, circulars and office orders, police and legal formats, affidavit and court covers, certificates, school worksheets and kids' sheets, posters and more. Returns id, name, category, audience and whether it is premium (Seznik Professional). With an id (or when few match) it also lists the template's text fields (f1, f2, ...) with their sample text, for create_from_template.",
      inputSchema: listTemplatesInput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) => run('list_templates', 'documents.read', 'read', () => runListTemplates(ctx, p, args))(),
  );

  server.registerTool(
    'create_from_template',
    {
      title: 'Fill a template',
      description:
        'Make a document from a Seznik template with your text in its fields (field ids from list_templates). The layout, frames and emblems stay; text boxes grow to fit. Saved as an editable design in the Seznik app and website, ready to print. Premium templates need Seznik Professional or Business.',
      inputSchema: createFromTemplateInput,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => run('create_from_template', 'documents.write', 'write', () => runCreateFromTemplate(ctx, p, args))(),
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
      title: 'Print a document',
      description:
        "Send a saved document (design:... from create_document / create_from_template) or a bill to the user's Seznik printer. The job goes to the Seznik app on their phone, which prints it (automatically if auto-print is on, otherwise the user taps Print in the app's print inbox).",
      inputSchema: z.object({
        id: z.string().trim().min(1).max(120).describe('design:... id, bill:... id or a bill number'),
        copies: z.number().int().min(1).max(20).optional().describe('Default 1'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    (args) =>
      run('print_document', 'print', 'write', async () => {
        const copies = args.copies ?? 1;
        const d = args.id.trim().startsWith(DESIGN) ? null : await findDocument(ctx, p.user.id, args.id);
        let title: string;
        let label: string;
        let source: { kind: 'document'; collection: 'documents' | 'designs'; id: string };
        let pageCount = 1;
        let official = false;
        if (d?.kind === 'bill') {
          const bill = normalizeBill(d.id, d.data);
          title = `${TYPE_LABEL[bill.type]} ${bill.number}${bill.customer.name ? ` - ${bill.customer.name}` : ''}`;
          label = bill.number;
          source = { kind: 'document', collection: 'documents', id: BILL + bill.id };
        } else {
          const design = d ? null : await findDesign(ctx, p.user.id, args.id);
          if (!design) throw new ApiError(404, 'not_found', `No document or bill "${args.id}" in this account. Use search_documents to find it.`);
          title = design.doc.name || 'Document';
          label = `"${title}"`;
          pageCount = Math.max(1, design.doc.pages.length);
          official = !!design.doc.official || !!design.doc.template?.audience?.some((a) => a === 'government' || a === 'advocate' || a === 'police');
          source = { kind: 'document', collection: 'designs', id: design.id };
        }
        const job = await createSourceJob(ctx, p.user.id, { deviceId: p.deviceId, deviceName: p.connection.name, title, copies, pageCount, source });
        const live = ctx.streams.deviceIds(p.user.id);
        const text = [
          `Sent ${label} to the printer (${copies} ${copies === 1 ? 'copy' : 'copies'}). Job id ${job.id}, status ${job.status}.`,
          live.size
            ? 'Your phone has it now: the Seznik app prints it automatically if auto-print is on, otherwise tap Print in its print inbox.'
            : 'No phone is online right now. The job waits up to 24 hours: open the Seznik app on the phone connected to the printer and it will show up in the print inbox.',
          ...(source.collection === 'designs' ? ['Documents print with an up-to-date Seznik app; an older app reports that it needs an update.'] : []),
          ...(official ? [THERMAL_NOTE] : []),
          'Ask me for the print job status any time.',
        ].join('\n');
        return { text, structured: { job: jobView(job) }, summary: `print ${label.slice(0, 80)} x${copies}` };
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
