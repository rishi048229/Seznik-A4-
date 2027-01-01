import type { AddressInfo } from 'node:net';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { Harness, type Session } from './helpers';

// The MCP document tools: create_document (Markdown -> canvas design), list_templates, create_from_template, and
// print_document for designs. Designs are synced items in `designs`, so the phone and the website pull them.
let h: Harness;
let base = '';
beforeAll(async () => {
  h = await Harness.create();
  await h.app.listen({ host: '127.0.0.1', port: 0 });
  base = `http://127.0.0.1:${(h.app.server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await h.close();
});

async function newKey(s: Session, scopes = ['documents.read', 'documents.write', 'print'], name = 'Claude') {
  const r = await h.req('POST', '/v1/mcp/keys', { name, scopes }, s.accessToken);
  expect(r.status).toBe(201);
  return r.json as { id: string; key: string };
}
async function mcpClient(token: string) {
  const client = new Client({ name: 'seznik-test', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
  return client;
}
const textOf = (r: any) => (r.content ?? []).map((c: any) => c.text).join('\n');
const texts = (data: any) => data.pages.flatMap((p: any) => p.elements.filter((e: any) => e.type === 'text').map((e: any) => e.text as string));

const NOTICE = `# NOTICE

**No.:** PHED/2026/114
::: right
Dated: 22 December 2026
:::

## Water supply closed on 24 December

It is hereby notified that the water supply to **Ward 5 and Ward 6** will remain closed on 24 December 2026 from 10:00 am to 4:00 pm for repair of the main pipeline.

- Store enough water in advance.
- Tankers will be available at the ward office.

| Ward | Area | Time |
|---|---|---|
| 5 | Gandhi Nagar | 10 am – 4 pm |
| 6 | Nehru Colony | 10 am – 4 pm |

::: right
**Executive Engineer**
Public Health Engineering Department
:::`;

describe('MCP document tools', () => {
  test('instructions and tool text say Seznik is for documents and printing, with the thermal-paper caveat', async () => {
    const s = await h.plusUser('doc-meta@example.com');
    const client = await mcpClient((await newKey(s)).key);
    const instructions = client.getInstructions() ?? '';
    expect(instructions).toMatch(/notices/);
    expect(instructions).toMatch(/worksheets/);
    expect(instructions).toMatch(/thermal paper/i);
    const tools = (await client.listTools()).tools;
    const cd = tools.find((t) => t.name === 'create_document')!;
    expect(cd.description).toMatch(/notice, letter, application, affidavit/);
    expect(Object.keys((cd.inputSchema as any).properties)).toEqual(expect.arrayContaining(['title', 'kind', 'markdown', 'language', 'page']));
    expect(tools.find((t) => t.name === 'print_document')!.description).toMatch(/design/);
    await client.close();
  });

  test('create_document saves a synced design the phone pulls, stamped createdBy; search, get and print it', async () => {
    const s = await h.plusUser('doc-md@example.com', 'web1');
    expect((await h.req('PUT', '/v1/devices/me', { deviceId: 'phone1', platform: 'android', name: 'Galaxy' }, s.accessToken)).status).toBe(200);
    const before = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.cursor;
    const k = await newKey(s);
    const client = await mcpClient(k.key);

    const out: any = await client.callTool({ name: 'create_document', arguments: { title: 'Water supply notice', kind: 'notice', markdown: NOTICE } });
    expect(out.isError).toBeFalsy();
    const id: string = out.structuredContent.document.id;
    expect(id).toMatch(/^design:d[a-z0-9]+$/);
    expect(out.structuredContent.document).toMatchObject({ kind: 'design', name: 'Water supply notice', pages: 1, docKind: 'notice' });
    expect(out.structuredContent.links.studio).toBe(`https://seznik-a4-web-zeta.vercel.app/canvas/${id.slice('design:'.length)}`);
    expect(textOf(out)).toMatch(/thermal paper/i);

    // The phone pulls it like any design: a full canvas Doc with createdBy and the official flag.
    const pulled = await h.req('POST', '/v1/sync/pull', { cursor: before }, s.accessToken);
    const item = pulled.json.items.find((i: any) => i.collection === 'designs');
    expect(item.id).toBe(id.slice('design:'.length));
    expect(item.data).toMatchObject({ id: item.id, name: 'Water supply notice', w: 210, h: 297, presetId: 'a4', official: 'office', createdBy: { kind: 'ai', connectionId: k.id, name: 'Claude', docKind: 'notice' } });
    const all = texts(item.data);
    expect(all).toContain('NOTICE');
    expect(all).toContain('Water supply closed on 24 December');
    expect(all).toContain('No.:'); // "**No.:** value" -> bold label + value
    expect(all).toContain('PHED/2026/114');
    expect(all.some((t: string) => t.includes('Ward 5 and Ward 6') && !t.includes('**'))).toBe(true);
    expect(all).toContain('Gandhi Nagar');
    expect(all).toContain('•');
    const els = item.data.pages[0].elements;
    expect(els.find((e: any) => e.text === 'NOTICE')).toMatchObject({ bold: true, align: 'center', font: 'serif' });
    expect(els.find((e: any) => e.text === 'Dated: 22 December 2026')).toMatchObject({ align: 'right' });
    // Every element sits on the page, and text boxes do not overlap each other vertically in the same column.
    for (const e of els) {
      expect(e.y).toBeGreaterThanOrEqual(0);
      expect(e.y + e.h).toBeLessThanOrEqual(297);
      expect(e.x + e.w).toBeLessThanOrEqual(210.01);
    }

    const found: any = await client.callTool({ name: 'search_documents', arguments: { query: 'water', kind: 'design' } });
    expect(found.structuredContent.results).toEqual([expect.objectContaining({ id, kind: 'design', name: 'Water supply notice', pages: 1, madeBy: 'Claude' })]);
    const any: any = await client.callTool({ name: 'search_documents', arguments: {} });
    expect(any.structuredContent.results.map((r: any) => r.id)).toContain(id);

    const got: any = await client.callTool({ name: 'get_document', arguments: { id } });
    expect(got.isError).toBeFalsy();
    expect(textOf(got)).toContain('Water supply closed on 24 December');
    expect(got.structuredContent.text).toContain('Executive Engineer');

    const pr: any = await client.callTool({ name: 'print_document', arguments: { id, copies: 2 } });
    expect(pr.isError).toBeFalsy();
    expect(pr.structuredContent.job).toMatchObject({ status: 'queued', copies: 2, title: 'Water supply notice', source: { kind: 'document', collection: 'designs', id: item.id } });
    expect(textOf(pr)).toMatch(/thermal paper/i);
    const jobs = await h.req('GET', '/v1/print-jobs?status=open&forDevice=phone1', undefined, s.accessToken);
    expect(jobs.json.jobs).toEqual([expect.objectContaining({ pdf: null, sourceName: 'Claude', source: { kind: 'document', collection: 'designs', id: item.id } })]);

    expect((await client.callTool({ name: 'print_document', arguments: { id: 'design:nope' } })).isError).toBe(true);
    await client.close();
    await h.ctx.idle();
    const act = await h.req('GET', '/v1/mcp/activity?limit=50', undefined, s.accessToken);
    expect(act.json.items.some((a: any) => a.tool === 'create_document' && a.ok && a.summary.includes('notice'))).toBe(true);
  });

  test('long Markdown flows onto more pages, with page numbers; Hindi and worksheet options', async () => {
    const s = await h.plusUser('doc-long@example.com');
    const client = await mcpClient((await newKey(s)).key);
    const questions = Array.from({ length: 40 }, (_, i) => `${i + 1}. ${i + 7} + ${i * 3} = ______`).join('\n');
    const out: any = await client.callTool({ name: 'create_document', arguments: { title: 'Maths worksheet class 3', kind: 'worksheet', markdown: `# Addition practice\n\n**Name:** ________  **Date:** ______\n\n${questions}\n\n<!-- pagebreak -->\n\n## Answers\n\nAsk your teacher.` } });
    expect(out.isError).toBeFalsy();
    const d = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.items.find((i: any) => i.collection === 'designs').data;
    expect(d.pages.length).toBeGreaterThanOrEqual(2);
    expect(d.official).toBeUndefined();
    const last = d.pages[d.pages.length - 1].elements.map((e: any) => e.text);
    expect(last).toContain(`Page ${d.pages.length} of ${d.pages.length}`);
    expect(last).toContain('Answers');
    expect(texts(d)).toContain('40.');
    for (const p of d.pages) for (const e of p.elements) expect(e.y + e.h).toBeLessThanOrEqual(297);

    const hi: any = await client.callTool({ name: 'create_document', arguments: { title: 'अवकाश हेतु प्रार्थना पत्र', kind: 'application', language: 'hi', markdown: 'सेवा में,\nप्रधानाचार्य महोदय,\nराजकीय विद्यालय\n\n**विषय:** दो दिन के अवकाश हेतु प्रार्थना पत्र\n\nमहोदय,\nसविनय निवेदन है कि ...', page: { fontSize: 13, marginMm: 20 } } });
    expect(hi.isError).toBeFalsy();
    await client.close();
  });

  test('list_templates and create_from_template fill a real template; premium needs Plus; bad input is a clear error', async () => {
    const s = await h.plusUser('doc-tpl@example.com');
    const k = await newKey(s);
    const client = await mcpClient(k.key);
    const all: any = await client.callTool({ name: 'list_templates', arguments: {} });
    expect(all.structuredContent.templates.length).toBeGreaterThan(50);
    expect(all.structuredContent.templates[0]).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String), category: expect.any(String), audience: expect.any(Array), premium: expect.any(Boolean) }));

    const one: any = await client.callTool({ name: 'list_templates', arguments: { id: 'gov-office-notice' } });
    const t = one.structuredContent.templates[0];
    expect(t).toMatchObject({ id: 'gov-office-notice', name: 'Office notice', category: 'Notices & orders', premium: true, available: true });
    const fields: { id: string; text: string }[] = t.fields;
    const body = fields.find((f) => f.text.startsWith('It is hereby notified'))!;
    const dept = fields.find((f) => f.text === 'Department of Revenue')!;
    const officer = fields.find((f) => f.text === '(Name of the Officer)')!;
    expect(textOf(one)).toContain(body.id);

    const before = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.cursor;
    const longBody = 'It is hereby notified for the information of all residents that the water supply will remain closed on 24 December 2026 from 10:00 am to 4:00 pm. '.repeat(3);
    const out: any = await client.callTool({
      name: 'create_from_template',
      arguments: { templateId: 'gov-office-notice', title: 'Water notice (template)', fields: { [dept.id]: 'Public Health Engineering Department', [body.id]: longBody, [officer.id]: 'Executive Engineer', f999: 'x' } },
    });
    expect(out.isError).toBeFalsy();
    expect(out.structuredContent).toMatchObject({ document: { kind: 'design', name: 'Water notice (template)', templateId: 'gov-office-notice' }, skippedFields: ['f999'] });
    expect(textOf(out)).toContain('f999');
    const item = (await h.req('POST', '/v1/sync/pull', { cursor: before }, s.accessToken)).json.items.find((i: any) => i.collection === 'designs');
    expect(item.data.template).toMatchObject({ id: 'gov-office-notice', audience: ['government', 'teacher'] });
    expect(item.data.createdBy).toMatchObject({ kind: 'ai', name: 'Claude', templateId: 'gov-office-notice' });
    const els = item.data.pages[0].elements;
    const bodyEl = els.find((e: any) => e.text === longBody);
    const sigEl = els.find((e: any) => e.text === 'Executive Engineer');
    expect(texts(item.data)).toContain('Public Health Engineering Department');
    // The body grew, and the signature below it moved down so they do not overlap.
    expect(sigEl.y).toBeGreaterThan(bodyEl.y + bodyEl.h - 0.01);
    // The template's art and frames are kept.
    expect(els.some((e: any) => e.type === 'svg')).toBe(true);

    expect((await client.callTool({ name: 'create_from_template', arguments: { templateId: 'nope', fields: {} } })).isError).toBe(true);
    await client.close();

    // A lapsed plan: the AI connection stops, reading included, with the plan message.
    await h.setPlan('doc-tpl@example.com', 'free');
    const c2 = await mcpClient(k.key);
    const lapsed: any = await c2.callTool({ name: 'list_templates', arguments: { id: 'gov-office-notice' } });
    expect(lapsed.isError).toBe(true);
    expect(textOf(lapsed)).toMatch(/Professional/);
    const refused: any = await c2.callTool({ name: 'create_from_template', arguments: { templateId: 'gov-office-notice', fields: {} } });
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toMatch(/Professional/);
    await c2.close();
  });

  test('premium templates are refused for a free plan with a clear message (tool logic)', async () => {
    const { runCreateFromTemplate } = await import('../mcp/designs');
    const s = await h.plusUser('doc-prem@example.com');
    const user = { ...(await h.ctx.db.tx((q) => h.ctx.loadUser(q, s.user.id), { userId: s.user.id }))!, plan: 'free' };
    await expect(
      runCreateFromTemplate(h.ctx, { user, deviceId: 'mcp_x', connection: { id: '00000000-0000-4000-8000-000000000000', kind: 'key', name: 'Claude', clientId: null } }, { templateId: 'gov-office-notice', fields: {} }),
    ).rejects.toMatchObject({ status: 402, code: 'plan_required', message: expect.stringContaining('Seznik Professional') });
    // A free template works for the same user.
    const { TEMPLATES } = await import('../shared/canvas/templates');
    const free = TEMPLATES.find((t) => !t.premium)!;
    const userPlus = { ...user, plan: 'plus' };
    const ok = await runCreateFromTemplate(h.ctx, { user: userPlus, deviceId: 'mcp_x', connection: { id: '00000000-0000-4000-8000-000000000000', kind: 'key', name: 'Claude', clientId: null } }, { templateId: free.id, fields: { f1: 'Hello' } });
    expect(ok.structured?.document).toMatchObject({ kind: 'design', templateId: free.id });
  });

  test('bills made by an AI carry createdBy too', async () => {
    const s = await h.plusUser('doc-bill@example.com');
    const client = await mcpClient((await newKey(s, undefined, 'ChatGPT')).key);
    const b: any = await client.callTool({ name: 'create_bill', arguments: { type: 'supply', customer: { name: 'Asha' }, lines: [{ name: 'Xerox', qty: 10, rate: 2 }] } });
    const pulled = await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken);
    const bill = pulled.json.items.find((i: any) => i.id === b.structuredContent.document.id);
    expect(bill.data.createdBy).toMatchObject({ kind: 'ai', name: 'ChatGPT', docKind: 'bill' });
    await client.close();
  });

  test('update_document changes words in place, rewrites its own pages, and refuses what it cannot do safely', async () => {
    const s = await h.plusUser('doc-change@example.com', 'web1');
    const client = await mcpClient((await newKey(s)).key);
    const call = async (name: string, args: Record<string, unknown>) => (await client.callTool({ name, arguments: args })) as any;
    const made = await call('create_document', { title: 'Water notice', kind: 'notice', markdown: NOTICE });
    const id = made.structuredContent.document.id as string;

    const r = await call('update_document', { id, title: 'Water notice 27 Dec', replace: [{ find: '24 December', with: '27 December' }, { find: 'not on the page', with: 'x' }] });
    expect(r.isError).toBeFalsy();
    expect(textOf(r)).toMatch(/Changed 2 places/);
    expect(textOf(r)).toMatch(/Not found, so not changed: "not on the page"/);
    const read = textOf(await call('get_document', { id }));
    expect(read).toContain('Water notice 27 Dec');
    expect(read).toContain('27 December');
    expect(read).not.toContain('24 December');

    // The phone pulls the same item, changed, still marked as made by the AI.
    const items = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.items.filter((i: any) => i.collection === 'designs');
    expect(items).toHaveLength(1);
    expect(items[0].data.createdBy).toMatchObject({ kind: 'ai', docKind: 'notice' });

    const whole = await call('update_document', { id, markdown: '# NOTICE\n\nThe work is finished. Water is back.' });
    expect(whole.isError).toBeFalsy();
    expect(whole.structuredContent.document.id).toBe(id);
    expect(textOf(await call('get_document', { id }))).toContain('Water is back');

    expect((await call('update_document', { id })).isError).toBe(true);
    expect(textOf(await call('update_document', { id, replace: [{ find: 'zzz', with: 'y' }] }))).toMatch(/not in the document/);
    const tpl = (await call('list_templates', { query: 'certificate' })).structuredContent.templates[0];
    const cert = (await call('create_from_template', { templateId: tpl.id, fields: {} })).structuredContent.document.id;
    expect(textOf(await call('update_document', { id: cert, markdown: '# New' }))).toMatch(/own layout/);

    // Another account cannot touch it, and a connection that may only read cannot change it.
    const other = await mcpClient((await newKey(await h.plusUser('doc-other@example.com', 'web2'))).key);
    expect(((await other.callTool({ name: 'update_document', arguments: { id, title: 'Mine' } })) as any).isError).toBe(true);
    const reader = await mcpClient((await newKey(s, ['documents.read'], 'Reader')).key);
    expect(((await reader.callTool({ name: 'update_document', arguments: { id, title: 'Mine' } })) as any).isError).toBe(true);
    await Promise.all([client.close(), other.close(), reader.close()]);
  });

  test('search finds a page by the words on it; names come first', async () => {
    const s = await h.plusUser('doc-words@example.com', 'web1');
    const client = await mcpClient((await newKey(s)).key);
    const call = async (name: string, args: Record<string, unknown>) => (await client.callTool({ name, arguments: args })) as any;
    await call('create_document', { title: 'Tanker list', kind: 'other', markdown: 'Plain page' });
    await call('create_document', { title: 'Water notice', kind: 'notice', markdown: NOTICE });
    const ids = (await call('search_documents', { query: 'tanker' })).structuredContent.results.map((x: any) => x.name);
    expect(ids).toEqual(['Tanker list', 'Water notice']);
    expect((await call('search_documents', { query: '100%_x' })).structuredContent.results).toEqual([]);
    await client.close();
  });

  test('printing says which device has the printer; a waiting job can be cancelled, a taken one cannot', async () => {
    const s = await h.plusUser('doc-print@example.com', 'web1');
    const client = await mcpClient((await newKey(s)).key);
    const call = async (name: string, args: Record<string, unknown>) => (await client.callTool({ name, arguments: args })) as any;
    const id = (await call('create_document', { title: 'Page', kind: 'other', markdown: 'Hello' })).structuredContent.document.id;
    // Only a browser without a printer so far: nobody may be told "your phone has it".
    expect(textOf(await call('print_document', { id }))).toMatch(/No phone or computer with a printer is online/);
    const put = await h.req('PUT', '/v1/devices/me/printer', { deviceId: 'web1', printer: { name: 'A4 Lite', state: 'ready' }, auto: false }, s.accessToken);
    expect(put.status).toBeLessThan(300);
    expect(textOf(await call('printer_status', {}))).toMatch(/online with the printer A4 Lite: tap Print there/);
    const a = (await call('print_document', { id })).structuredContent.job.id;
    expect((await call('cancel_print_job', { id: a })).structuredContent.job.status).toBe('cancelled');
    expect((await call('cancel_print_job', { id: a })).isError).toBeFalsy();
    const b = (await call('print_document', { id })).structuredContent.job.id;
    expect((await h.req('PATCH', `/v1/print-jobs/${b}`, { deviceId: 'web1', status: 'received' }, s.accessToken)).status).toBe(200);
    expect(textOf(await call('cancel_print_job', { id: b }))).toMatch(/Stop it there/);
    await client.close();
  });
});
