import { createHash, randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { Harness, type Session } from './helpers';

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

const API = 'http://127.0.0.1:8787'; // PUBLIC_API_URL in the test kit
const b64url = (b: Buffer) => b.toString('base64url');
const pkce = () => {
  const verifier = b64url(randomBytes(32));
  return { verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) };
};
const form = (url: string, body: Record<string, string>) =>
  h.app.inject({ method: 'POST', url, headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: new URLSearchParams(body).toString() });

async function register(redirect = 'https://claude.ai/api/mcp/auth_callback', name = 'Claude') {
  const r = await h.req('POST', '/oauth/register', { client_name: name, redirect_uris: [redirect], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' });
  expect(r.status).toBe(201);
  return r.json.client_id as string;
}

/** authorize -> website approve -> code. */
async function authorize(s: Session, clientId: string, o: { redirect?: string; scope?: string; challenge: string; state?: string }) {
  const redirect = o.redirect ?? 'https://claude.ai/api/mcp/auth_callback';
  const qs = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect, code_challenge: o.challenge, code_challenge_method: 'S256', state: o.state ?? 'st-1', scope: o.scope ?? 'documents.read documents.write print', resource: `${API}/mcp` });
  const a = await h.app.inject({ method: 'GET', url: `/oauth/authorize?${qs}` });
  expect(a.statusCode).toBe(302);
  const loc = new URL(a.headers.location as string);
  expect(loc.origin + loc.pathname).toBe('https://seznik-a4-web-zeta.vercel.app/connect/authorize');
  const requestId = loc.searchParams.get('request')!;
  const info = await h.req('GET', `/v1/oauth/requests/${requestId}`, undefined, s.accessToken);
  expect(info.status).toBe(200);
  const ap = await h.req('POST', `/v1/oauth/requests/${requestId}/approve`, { scopes: info.json.scopes }, s.accessToken);
  return { requestId, info: info.json, approve: ap };
}

async function exchange(clientId: string, code: string, verifier: string, redirect = 'https://claude.ai/api/mcp/auth_callback') {
  return form('/oauth/token', { grant_type: 'authorization_code', code, code_verifier: verifier, client_id: clientId, redirect_uri: redirect, resource: `${API}/mcp` });
}

async function newKey(s: Session, scopes = ['documents.read', 'documents.write', 'print'], name = 'Cursor') {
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

describe('discovery', () => {
  test('protected resource and authorization server metadata', async () => {
    for (const path of ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp']) {
      const r = await h.req('GET', path);
      expect(r.status).toBe(200);
      expect(r.json).toMatchObject({ resource: `${API}/mcp`, authorization_servers: [API] });
      expect(r.json.scopes_supported).toEqual(['documents.read', 'documents.write', 'print']);
    }
    const m = await h.req('GET', '/.well-known/oauth-authorization-server');
    expect(m.json).toMatchObject({
      issuer: API,
      authorization_endpoint: `${API}/oauth/authorize`,
      token_endpoint: `${API}/oauth/token`,
      registration_endpoint: `${API}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
    });
  });

  test('browser AI clients may read discovery from any origin; other routes stay strict', async () => {
    const r = await h.req('GET', '/.well-known/oauth-authorization-server', undefined, undefined, { origin: 'http://localhost:6274' });
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:6274');
    const strict = await h.req('GET', '/v1/me', undefined, undefined, { origin: 'http://localhost:6274' });
    expect(strict.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('dynamic client registration', () => {
  test('https, loopback and app schemes are accepted; bad redirect URIs are refused', async () => {
    const r = await h.req('POST', '/oauth/register', { client_name: 'Claude Code', redirect_uris: ['http://localhost:53682/callback'] });
    expect(r.status).toBe(201);
    expect(r.json).toMatchObject({ client_name: 'Claude Code', token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'] });
    expect(r.json.client_id).toMatch(/^szc_/);
    expect((await h.req('POST', '/oauth/register', { redirect_uris: ['cursor://anysphere.cursor-retrieval/oauth/callback'] })).status).toBe(201);
    for (const bad of ['http://evil.example/cb', 'javascript:alert(1)', 'https://x.example/cb#frag', 'not a url']) {
      const b = await h.req('POST', '/oauth/register', { redirect_uris: [bad] });
      expect(b.status).toBe(400);
      expect(b.json.error).toBe('invalid_redirect_uri');
    }
    expect((await h.req('POST', '/oauth/register', {})).json.error).toBe('invalid_redirect_uri');
  });

  test('authorize refuses unknown clients and unregistered redirect URIs without redirecting', async () => {
    const id = await register();
    const { challenge } = pkce();
    const bad = await h.app.inject({ method: 'GET', url: `/oauth/authorize?response_type=code&client_id=szc_nope_nope_nope_nope&code_challenge=${challenge}&code_challenge_method=S256` });
    expect(bad.statusCode).toBe(400);
    const wrong = await h.app.inject({ method: 'GET', url: `/oauth/authorize?response_type=code&client_id=${id}&redirect_uri=${encodeURIComponent('https://evil.example/cb')}&code_challenge=${challenge}&code_challenge_method=S256` });
    expect(wrong.statusCode).toBe(400);
    expect(wrong.headers.location).toBeUndefined();
    // Known redirect but no PKCE: the error goes back to the app.
    const noPkce = await h.app.inject({ method: 'GET', url: `/oauth/authorize?response_type=code&client_id=${id}&state=abc` });
    expect(noPkce.statusCode).toBe(302);
    const loc = new URL(noPkce.headers.location as string);
    expect(loc.searchParams.get('error')).toBe('invalid_request');
    expect(loc.searchParams.get('state')).toBe('abc');
  });
});

describe('OAuth flow', () => {
  test('authorize -> approve -> token -> /mcp -> refresh rotation', async () => {
    const s = await h.plusUser('oauth-flow@example.com');
    const clientId = await register();
    const { verifier, challenge } = pkce();
    const { info, approve } = await authorize(s, clientId, { challenge, state: 'xyz' });
    expect(info).toMatchObject({ client: { name: 'Claude', redirectHost: 'claude.ai' }, scopes: ['documents.read', 'documents.write', 'print'] });
    expect(approve.status).toBe(200);
    const back = new URL(approve.json.redirect);
    expect(back.origin + back.pathname).toBe('https://claude.ai/api/mcp/auth_callback');
    expect(back.searchParams.get('state')).toBe('xyz');
    expect(back.searchParams.get('iss')).toBe(API);
    const code = back.searchParams.get('code')!;

    const t = await exchange(clientId, code, verifier);
    expect(t.statusCode).toBe(200);
    const tok = t.json();
    expect(tok).toMatchObject({ token_type: 'Bearer', expires_in: 3600, scope: 'documents.read documents.write print' });
    expect(tok.access_token).toMatch(/^sza_/);
    expect(tok.refresh_token).toMatch(/^szr_/);

    const client = await mcpClient(tok.access_token);
    expect((await client.listTools()).tools.length).toBeGreaterThan(5);
    await client.close();

    // The connection shows up on the website.
    const list = await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken);
    expect(list.json.serverUrl).toBe(`${API}/mcp`);
    expect(list.json.connections).toEqual([expect.objectContaining({ kind: 'oauth', name: 'Claude', scopes: ['documents.read', 'documents.write', 'print'] })]);

    // Refresh rotates; the old refresh token then kills the whole connection's tokens (theft detection).
    const r1 = await form('/oauth/token', { grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id: clientId });
    expect(r1.statusCode).toBe(200);
    const tok2 = r1.json();
    h.kit.clock.advance(61_000); // past the lost-reply minute
    expect(tok2.refresh_token).not.toBe(tok.refresh_token);
    expect((await h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, tok2.access_token, { accept: 'application/json, text/event-stream' })).status).not.toBe(401);
    const reuse = await form('/oauth/token', { grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id: clientId });
    expect(reuse.json().error).toBe('invalid_grant');
    expect((await h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, tok2.access_token)).status).toBe(401);

    // Approving the same app again reuses its connection instead of adding a second one.
    const p2 = pkce();
    await authorize(s, clientId, { challenge: p2.challenge });
    expect((await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken)).json.connections).toHaveLength(1);
  });

  test('wrong verifier, wrong redirect, wrong client and expired codes are refused', async () => {
    const s = await h.plusUser('oauth-bad@example.com');
    const clientId = await register();
    const other = await register();
    const { verifier, challenge } = pkce();
    const code = () => authorize(s, clientId, { challenge }).then((a) => new URL(a.approve.json.redirect).searchParams.get('code')!);

    const c1 = await code();
    expect((await exchange(clientId, c1, pkce().verifier)).json()).toMatchObject({ error: 'invalid_grant' });
    const c2 = await code();
    expect((await exchange(clientId, c2, verifier, 'https://claude.ai/other')).json().error).toBe('invalid_grant');
    const c3 = await code();
    expect((await exchange(other, c3, verifier)).json().error).toBe('invalid_grant');
    const c4 = await code();
    h.kit.clock.advance(6 * 60 * 1000);
    expect((await exchange(clientId, c4, verifier)).json().error).toBe('invalid_grant');
    expect((await form('/oauth/token', { grant_type: 'password' })).json().error).toBe('unsupported_grant_type');
  });

  test('deny sends access_denied back; free accounts cannot approve; scopes must be a subset', async () => {
    const s = await h.plusUser('oauth-deny@example.com');
    const clientId = await register();
    const { challenge } = pkce();
    const qs = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: 'https://claude.ai/api/mcp/auth_callback', code_challenge: challenge, code_challenge_method: 'S256', state: 's9', scope: 'documents.read' });
    const id = new URL((await h.app.inject({ method: 'GET', url: `/oauth/authorize?${qs}` })).headers.location as string).searchParams.get('request')!;
    expect((await h.req('POST', `/v1/oauth/requests/${id}/approve`, { scopes: ['documents.read', 'print'] }, s.accessToken)).status).toBe(400);
    const d = await h.req('POST', `/v1/oauth/requests/${id}/deny`, undefined, s.accessToken);
    const u = new URL(d.json.redirect);
    expect(u.searchParams.get('error')).toBe('access_denied');
    expect(u.searchParams.get('state')).toBe('s9');
    expect((await h.req('GET', `/v1/oauth/requests/${id}`, undefined, s.accessToken)).status).toBe(404);

    const free = await h.signup('oauth-free@example.com');
    const id2 = new URL((await h.app.inject({ method: 'GET', url: `/oauth/authorize?${qs}` })).headers.location as string).searchParams.get('request')!;
    const ap = await h.req('POST', `/v1/oauth/requests/${id2}/approve`, { scopes: ['documents.read'] }, free.accessToken);
    expect(ap.status).toBe(402);
    expect(ap.json.error.code).toBe('plan_required');
  });
});

describe('personal keys and /mcp auth', () => {
  test('401 with a resource_metadata challenge without a token, with a bad token and after revoking', async () => {
    const none = await h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(none.status).toBe(401);
    expect(none.headers['www-authenticate']).toContain(`resource_metadata="${API}/.well-known/oauth-protected-resource"`);
    expect((await h.req('POST', '/mcp', {}, 'sz_live_nope')).status).toBe(401);

    const s = await h.plusUser('mcp-keys@example.com');
    // A website session token is not an MCP token.
    expect((await h.req('POST', '/mcp', {}, s.accessToken)).status).toBe(401);
    const k = await newKey(s);
    expect(k.key).toMatch(/^sz_live_/);
    const list = await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken);
    expect(list.json.connections).toEqual([expect.objectContaining({ id: k.id, kind: 'key', name: 'Cursor', keyPreview: `sz_live_…${k.key.slice(-4)}` })]);
    expect(JSON.stringify(list.json)).not.toContain(k.key);

    const client = await mcpClient(k.key);
    const names = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(names).toEqual(['cancel_print_job', 'create_bill', 'create_document', 'create_from_template', 'get_document', 'get_print_job', 'list_customers', 'list_templates', 'print_document', 'printer_status', 'search_documents', 'update_bill', 'update_document']);
    const create = (await client.listTools()).tools.find((t) => t.name === 'create_bill')!;
    expect((create._meta as any)?.ui?.resourceUri).toBe('ui://seznik/workspace.html');
    const res = await client.readResource({ uri: 'ui://seznik/workspace.html' });
    expect(res.contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app' });
    await client.close();

    expect((await h.req('DELETE', `/v1/mcp/connections/${k.id}`, undefined, s.accessToken)).status).toBe(204);
    expect((await h.req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, k.key)).status).toBe(401);
    expect((await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken)).json.connections).toEqual([]);
    expect((await h.req('DELETE', `/v1/mcp/connections/${k.id}`, undefined, s.accessToken)).status).toBe(404);
  });

  test('free accounts cannot make keys; a lapsed plan gets a clear tool error', async () => {
    const free = await h.signup('mcp-free@example.com');
    const r = await h.req('POST', '/v1/mcp/keys', { name: 'x', scopes: ['documents.read'] }, free.accessToken);
    expect(r.status).toBe(402);
    expect((await h.req('POST', '/v1/mcp/keys', { name: 'x', scopes: ['admin'] }, free.accessToken)).status).toBe(400);

    const s = await h.plusUser('mcp-lapsed@example.com');
    const k = await newKey(s);
    await h.setPlan('mcp-lapsed@example.com', 'free');
    const client = await mcpClient(k.key);
    const out = await client.callTool({ name: 'create_bill', arguments: { type: 'tax', customer: { name: 'A' }, lines: [{ name: 'x', qty: 1, rate: 10 }] } });
    expect(out.isError).toBe(true);
    expect(textOf(out)).toContain('Professional plan');
    await client.close();
  });
});

describe('tools', () => {
  test('create_bill writes a synced bill the phone pulls; search, get, update; activity is logged', async () => {
    const s = await h.plusUser('mcp-bill@example.com', 'phone1');
    // The phone already synced a shop profile (Maharashtra) and a product.
    const push = await h.req(
      'POST',
      '/v1/sync/push',
      {
        deviceId: 'phone1',
        items: [
          { collection: 'settings', id: 'shop-profile', updatedAt: 1000, data: { name: 'Sharma Stores', state: '27', gstin: '', prefix: 'SS', counters: { '26-27': 7 }, composition: false, signature: ['M0 0'] } },
          { collection: 'documents', id: 'product:p-1', updatedAt: 1000, data: { id: 'p-1', name: 'Rice 5kg', hsn: '1006', unit: 'bag', price: 400, gstRate: 5, taxIncluded: false } },
        ],
      },
      s.accessToken,
    );
    expect(push.json.results.every((r: any) => r.status === 'ok')).toBe(true);
    const before = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.cursor;

    const k = await newKey(s);
    const client = await mcpClient(k.key);
    const out: any = await client.callTool({
      name: 'create_bill',
      arguments: { type: 'tax', date: '2026-12-19', customer: { name: 'Ramesh Traders', state: 'Karnataka' }, lines: [{ name: 'Rice 5kg', qty: 2, rate: 400 }, { name: 'Oil 1L', qty: 1, rate: 150, gstRate: 18 }] },
    });
    expect(out.isError).toBeFalsy();
    const sc = out.structuredContent;
    expect(sc.document.kind).toBe('bill');
    expect(sc.document.id).toBe(`bill:${sc.document.bill.id}`);
    expect(sc.document.bill).toMatchObject({ type: 'tax', number: 'SS/26-27/008', placeOfSupply: '29', customer: { name: 'Ramesh Traders', state: '29' } });
    // Catalog fills in HSN, unit and GST rate. Inter-state: IGST.
    expect(sc.document.bill.lines[0]).toMatchObject({ hsn: '1006', unit: 'bag', gstRate: 5 });
    expect(sc.totals).toMatchObject({ interState: true, taxable: 950, igst: 67, total: 1017 });
    expect(sc.profile.name).toBe('Sharma Stores');
    expect(sc.links.studio).toContain('https://seznik-a4-web-zeta.vercel.app/bills');
    expect(textOf(out)).toContain('SS/26-27/008');
    expect(textOf(out)).toContain('₹1,017.00');

    // The phone pulls the bill, the new customer, the new product and the moved counter.
    const pulled = await h.req('POST', '/v1/sync/pull', { cursor: before }, s.accessToken);
    const ids = pulled.json.items.map((i: any) => i.id);
    expect(ids).toContain(sc.document.id);
    expect(ids).toContain('shop-profile');
    expect(ids.some((i: string) => i.startsWith('customer:'))).toBe(true);
    expect(ids.some((i: string) => i.startsWith('product:') && i !== 'product:p-1')).toBe(true);
    expect(Number(pulled.json.cursor.slice(1))).toBeGreaterThan(Number(before.slice(1)));
    const profile = pulled.json.items.find((i: any) => i.id === 'shop-profile');
    expect(profile.data.counters['26-27']).toBe(8);
    expect(profile.data.signature).toEqual(['M0 0']); // fields the server does not touch survive

    // Second bill: next number; estimate: its own series.
    const b2: any = await client.callTool({ name: 'create_bill', arguments: { type: 'tax', date: '2026-12-19', customer: { name: 'ramesh traders' }, lines: [{ name: 'Rice 5kg', qty: 1, rate: 400 }] } });
    expect(b2.structuredContent.document.bill.number).toBe('SS/26-27/009');
    expect(b2.structuredContent.document.bill.customer.state).toBe('29'); // known customer reused
    const est: any = await client.callTool({ name: 'create_bill', arguments: { type: 'estimate', date: '2026-12-19', customer: { name: 'Walk-in' }, lines: [{ name: 'Rice 5kg', qty: 1, rate: 400 }] } });
    expect(est.structuredContent.document.bill.number).toBe('EST/26-27/001');

    const found: any = await client.callTool({ name: 'search_documents', arguments: { query: 'ramesh', kind: 'bill' } });
    expect(found.structuredContent.results.map((r: any) => r.number).sort()).toEqual(['SS/26-27/008', 'SS/26-27/009']);
    const custs: any = await client.callTool({ name: 'list_customers', arguments: {} });
    expect(custs.structuredContent.customers.map((c: any) => c.name)).toEqual(['Ramesh Traders', 'Walk-in']);

    const got: any = await client.callTool({ name: 'get_document', arguments: { id: 'SS/26-27/008' } });
    expect(got.structuredContent.totals.total).toBe(1017);

    const upd: any = await client.callTool({ name: 'update_bill', arguments: { id: sc.document.id, patch: { lines: [{ name: 'Rice 5kg', qty: 3, rate: 400 }], notes: 'Paid by UPI' } } });
    expect(upd.isError).toBeFalsy();
    expect(upd.structuredContent.document.bill).toMatchObject({ number: 'SS/26-27/008', notes: 'Paid by UPI' });
    expect(upd.structuredContent.totals.total).toBe(1260);
    const conv: any = await client.callTool({ name: 'update_bill', arguments: { id: est.structuredContent.document.id, patch: { type: 'tax' } } });
    expect(conv.structuredContent.document.bill.number).toBe('SS/26-27/010');

    expect((await client.callTool({ name: 'get_document', arguments: { id: 'bill:nope' } })).isError).toBe(true);
    await client.close();
    await h.ctx.idle();
    const act = await h.req('GET', '/v1/mcp/activity?limit=50', undefined, s.accessToken);
    expect(act.json.items.length).toBeGreaterThanOrEqual(8);
    expect(act.json.items[0]).toMatchObject({ connectionName: 'Cursor', tool: 'get_document', ok: false });
    expect(act.json.items.some((a: any) => a.tool === 'create_bill' && a.ok && a.summary.includes('SS/26-27/008'))).toBe(true);
  });

  test('print_document queues a document job (no PDF) the phone sees; printer_status; scopes are enforced', async () => {
    const s = await h.plusUser('mcp-print@example.com', 'web1');
    expect((await h.req('PUT', '/v1/devices/me', { deviceId: 'phone1', platform: 'android', name: 'Galaxy' }, s.accessToken)).status).toBe(200);
    const k = await newKey(s, ['documents.read', 'documents.write', 'print'], 'Claude');
    const client = await mcpClient(k.key);
    const bill: any = await client.callTool({ name: 'create_bill', arguments: { type: 'supply', customer: { name: 'Asha' }, lines: [{ name: 'Xerox', qty: 10, rate: 2 }] } });
    const billId = bill.structuredContent.document.id;

    const pr: any = await client.callTool({ name: 'print_document', arguments: { id: billId, copies: 2 } });
    expect(pr.isError).toBeFalsy();
    expect(pr.structuredContent.job).toMatchObject({ status: 'queued', copies: 2, source: { kind: 'document', collection: 'documents', id: billId } });
    const jobs = await h.req('GET', '/v1/print-jobs?status=open&forDevice=phone1', undefined, s.accessToken);
    expect(jobs.json.jobs).toEqual([expect.objectContaining({ id: pr.structuredContent.job.id, pdf: null, pdfSize: null, sourceName: 'Claude', source: { kind: 'document', collection: 'documents', id: billId } })]);
    // The phone takes and prints it with the normal status flow.
    expect((await h.req('PATCH', `/v1/print-jobs/${pr.structuredContent.job.id}`, { deviceId: 'phone1', status: 'received' }, s.accessToken)).status).toBe(200);
    const st: any = await client.callTool({ name: 'get_print_job', arguments: { id: pr.structuredContent.job.id } });
    expect(st.structuredContent.job.status).toBe('received');

    const ps: any = await client.callTool({ name: 'printer_status', arguments: {} });
    expect(ps.structuredContent.devices.find((d: any) => d.deviceId === 'phone1')).toMatchObject({ name: 'Galaxy', platform: 'android', online: true });
    expect(ps.structuredContent.recentJobs).toHaveLength(1);
    expect(textOf(ps)).toContain('has not said that a printer is connected');
    await client.close();

    // A read-only key cannot print or write.
    const ro = await newKey(s, ['documents.read'], 'Gemini');
    const c2 = await mcpClient(ro.key);
    const no: any = await c2.callTool({ name: 'print_document', arguments: { id: billId } });
    expect(no.isError).toBe(true);
    expect(textOf(no)).toContain('"print"');
    expect((await c2.callTool({ name: 'create_bill', arguments: { type: 'tax', customer: { name: 'A' }, lines: [{ name: 'x', qty: 1, rate: 1 }] } })).isError).toBe(true);
    expect((await c2.callTool({ name: 'search_documents', arguments: {} })).isError).toBeFalsy();
    await c2.close();
  });

  test('PDF print jobs still work and report source: null', async () => {
    const s = await h.plusUser('mcp-pdf@example.com', 'web1');
    const bytes = Buffer.from('%PDF-1.4\n% x\n%%EOF');
    const sha = createHash('sha256').update(bytes).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'application/pdf' }, s.accessToken);
    h.kit.store.put(`${s.user.id}/b/${sha}`, bytes, 'application/pdf');
    const r = await h.req('POST', '/v1/print-jobs', { deviceId: 'web1', title: 'x', pageCount: 1, pdf: `b/${sha}` }, s.accessToken);
    expect(r.status).toBe(201);
    expect(r.json).toMatchObject({ pdf: `b/${sha}`, pdfSize: bytes.length, source: null });
  });
});
