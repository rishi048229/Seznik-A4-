// End-to-end check of the Seznik MCP the way an AI app uses it:
// discovery -> client registration -> authorize -> user approves on the website API -> token (PKCE)
// -> MCP tools over HTTP -> bill visible to sync -> print job for the phone -> refresh -> revoke.
//
//   npm run dev:server            (in another terminal)
//   npx tsx scripts/mcp-e2e.mts [api=http://127.0.0.1:8787] [userToken=dev-mcp-e2e]
//
// Against a real deployment pass a real signed-in user's access token as the second argument.
import { createHash, randomBytes } from 'node:crypto';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const API = (process.argv[2] ?? 'http://127.0.0.1:8787').replace(/\/$/, '');
const USER = process.argv[3] ?? 'dev-mcp-e2e';
const REDIRECT = 'http://localhost:6274/oauth/callback';

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail?: unknown) {
  if (ok) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name}`, detail ?? ''); }
}
async function json(res: Response) { const t = await res.text(); try { return JSON.parse(t); } catch { return t; } }
const b64url = (b: Buffer) => b.toString('base64url');
const asUser = (extra: Record<string, string> = {}) => ({ authorization: `Bearer ${USER}`, ...extra });

console.log(`Seznik MCP end-to-end against ${API}\n`);

// 1. Discovery (what Claude/ChatGPT read first)
const unauth = await fetch(`${API}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: '{}' });
const wwwAuth = unauth.headers.get('www-authenticate') ?? '';
check('/mcp without a token -> 401 with resource_metadata', unauth.status === 401 && wwwAuth.includes('resource_metadata='), wwwAuth);
const prm = await json(await fetch(`${API}/.well-known/oauth-protected-resource/mcp`));
check('protected-resource metadata', prm.resource?.endsWith('/mcp') && prm.authorization_servers?.length, prm);
const asMeta = await json(await fetch(`${API}/.well-known/oauth-authorization-server`));
check('authorization-server metadata (PKCE S256, registration)', asMeta.code_challenge_methods_supported?.includes('S256') && asMeta.registration_endpoint, asMeta);

// 2. Dynamic client registration
const reg = await json(await fetch(asMeta.registration_endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [REDIRECT], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }) }));
check('client registered', typeof reg.client_id === 'string', reg);

// 3. Authorize -> redirect to the website consent page
const verifier = b64url(randomBytes(32));
const challenge = b64url(createHash('sha256').update(verifier).digest());
const state = b64url(randomBytes(8));
const auth = new URL(asMeta.authorization_endpoint);
Object.entries({ response_type: 'code', client_id: reg.client_id, redirect_uri: REDIRECT, code_challenge: challenge, code_challenge_method: 'S256', state, scope: 'documents.read documents.write print', resource: prm.resource }).forEach(([k, v]) => auth.searchParams.set(k, v));
const authRes = await fetch(auth, { redirect: 'manual' });
const consentUrl = new URL(authRes.headers.get('location') ?? 'about:blank');
const requestId = consentUrl.searchParams.get('request');
check('authorize -> 302 to website /connect/authorize', authRes.status === 302 && consentUrl.pathname === '/connect/authorize' && requestId, authRes.headers.get('location'));
console.log(`       consent page: ${consentUrl.href}`);

// 4. The signed-in user sees the request and approves (what the consent page does)
const pending = await json(await fetch(`${API}/v1/oauth/requests/${requestId}`, { headers: asUser() }));
check('consent page reads the request (client name + scopes)', pending.client?.name === 'Claude' && pending.scopes?.includes('print'), pending);
const approved = await json(await fetch(`${API}/v1/oauth/requests/${requestId}/approve`, { method: 'POST', headers: asUser({ 'content-type': 'application/json' }), body: JSON.stringify({ scopes: ['documents.read', 'documents.write', 'print'] }) }));
const back = new URL(approved.redirect ?? 'about:blank');
const code = back.searchParams.get('code');
check('approve -> redirect back to the app with code + same state', code && back.searchParams.get('state') === state, approved);

// 5. Token exchange with PKCE (wrong verifier first)
const tokenReq = (body: Record<string, string>) => fetch(asMeta.token_endpoint, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
const bad = await tokenReq({ grant_type: 'authorization_code', code: code!, redirect_uri: REDIRECT, client_id: reg.client_id, code_verifier: b64url(randomBytes(32)) });
check('wrong PKCE verifier refused', bad.status === 400, await json(bad));
// A refused attempt may burn the code (allowed by OAuth); if so, run the flow again for a fresh one.
let tok = await json(await tokenReq({ grant_type: 'authorization_code', code: code!, redirect_uri: REDIRECT, client_id: reg.client_id, code_verifier: verifier }));
if (!tok.access_token) {
  const again = await fetch(auth, { redirect: 'manual' });
  const rid = new URL(again.headers.get('location')!).searchParams.get('request');
  const ap = await json(await fetch(`${API}/v1/oauth/requests/${rid}/approve`, { method: 'POST', headers: asUser({ 'content-type': 'application/json' }), body: JSON.stringify({ scopes: ['documents.read', 'documents.write', 'print'] }) }));
  tok = await json(await tokenReq({ grant_type: 'authorization_code', code: new URL(ap.redirect).searchParams.get('code')!, redirect_uri: REDIRECT, client_id: reg.client_id, code_verifier: verifier }));
}
check('token issued (access + refresh)', tok.access_token && tok.refresh_token && tok.token_type?.toLowerCase() === 'bearer', tok);

// 6. MCP over HTTP with the OAuth token
async function connect(token: string) {
  const c = new Client({ name: 'mcp-e2e', version: '1.0.0' });
  await c.connect(new StreamableHTTPClientTransport(new URL(`${API}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
  return c;
}
const client = await connect(tok.access_token);
const tools = (await client.listTools()).tools.map((t) => t.name).sort();
const TOOLS = ['cancel_print_job', 'create_bill', 'create_document', 'create_from_template', 'get_document', 'get_print_job', 'list_customers', 'list_templates', 'print_document', 'printer_status', 'search_documents', 'update_bill', 'update_document'];
check(`all ${TOOLS.length} tools listed`, JSON.stringify(tools) === JSON.stringify(TOOLS), tools);
const call = async (name: string, args: Record<string, unknown>): Promise<any> => client.callTool({ name, arguments: args });
const said = (r: any) => (r.content ?? []).map((c: any) => c.text).join('\n');

// A page: make it, find it by its words, change it, read it back, print it, stop it
const page = await call('create_document', { title: 'Water notice', kind: 'notice', markdown: '# NOTICE\n\nWater supply will stay closed on 24 December 2026.\n\n::: right\n**Executive Engineer**\n:::' });
const pageId = page.structuredContent?.document?.id;
check('create_document saves a page', /^design:/.test(pageId ?? ''), said(page));
check('search_documents finds it by the words on it', JSON.stringify((await call('search_documents', { query: 'stay closed' })).structuredContent ?? {}).includes(pageId));
const changed = await call('update_document', { id: pageId, replace: [{ find: '24 December', with: '27 December' }] });
check('update_document changes it in place', changed.structuredContent?.document?.id === pageId && /Changed 1 place/.test(said(changed)), said(changed));
const now = said(await call('get_document', { id: pageId }));
check('get_document reads the new words', now.includes('27 December') && !now.includes('24 December'), now);
check('words that are not there are a clear error', (await call('update_document', { id: pageId, replace: [{ find: 'no such words', with: 'x' }] })).isError === true);
const tpl = await call('list_templates', { query: 'certificate' });
const t0 = tpl.structuredContent?.templates?.[0];
check('list_templates finds certificates', !!t0?.id, said(tpl).slice(0, 200));
check('create_from_template makes one', /^design:/.test((await call('create_from_template', { templateId: t0.id, fields: {} })).structuredContent?.document?.id ?? ''));
const pagePrint = await call('print_document', { id: pageId });
const pageJob = pagePrint.structuredContent?.job;
check('print_document sends the page', pageJob?.status === 'queued' && pageJob.source?.collection === 'designs', said(pagePrint));
check('cancel_print_job stops it', (await call('cancel_print_job', { id: pageJob.id })).structuredContent?.job?.status === 'cancelled');
check('list_customers answers', !(await call('list_customers', {})).isError);
const res = await client.readResource({ uri: 'ui://seznik/workspace.html' });
const ui: any = res.contents[0];
check('workspace widget served (mcp-app html, inline + fullscreen)', ui?.mimeType?.includes('mcp-app') && String(ui.text).length > 100_000 && ui._meta?.ui?.availableDisplayModes?.includes('fullscreen'), { mime: ui?.mimeType, size: String(ui?.text ?? '').length, meta: ui?._meta });

const created: any = await client.callTool({ name: 'create_bill', arguments: { type: 'tax', customer: { name: 'Sharma Traders', state: 'Maharashtra' }, lines: [{ name: 'A4 paper ream', qty: 4, rate: 300, gstRate: 12 }, { name: 'Ink cartridge', qty: 1, rate: 900, gstRate: 18 }] } });
const doc = created.structuredContent?.document;
const totals = created.structuredContent?.totals;
check('create_bill -> bill with totals and Studio link', doc?.id?.startsWith('bill:') && totals && created.structuredContent?.links?.studio?.includes('/bills?bill='), created.structuredContent ?? created.content);
console.log(`       ${created.content?.[0]?.text?.split('\n')[0] ?? ''}`);
const toolMeta: any = (await client.listTools()).tools.find((t) => t.name === 'create_bill')?._meta;
check('create_bill opens the workspace widget', JSON.stringify(toolMeta ?? {}).includes('ui://seznik/workspace.html'), toolMeta);

const updated: any = await client.callTool({ name: 'update_bill', arguments: { id: doc.id, patch: { notes: 'Paid by UPI' } } });
check('update_bill saves', updated.structuredContent?.document?.bill?.notes === 'Paid by UPI', updated.content);
const found: any = await client.callTool({ name: 'search_documents', arguments: { query: 'sharma' } });
check('search_documents finds it', JSON.stringify(found.structuredContent ?? found.content).includes(doc.bill.number), found.content);

// The bill reaches the phone/website through normal sync
const pull = await json(await fetch(`${API}/v1/sync/pull`, { method: 'POST', headers: asUser({ 'content-type': 'application/json' }), body: JSON.stringify({ collections: ['documents'], limit: 200 }) }));
const items = pull.items ?? pull.changes ?? [];
check('bill is in /v1/sync/pull for the user', JSON.stringify(items).includes(doc.id), Object.keys(pull));

const printers: any = await client.callTool({ name: 'printer_status', arguments: {} });
check('printer_status answers', Array.isArray(printers.structuredContent?.devices), printers.content);
const printed: any = await client.callTool({ name: 'print_document', arguments: { id: doc.id, copies: 2 } });
const job = printed.structuredContent?.job;
check('print_document queues a job for the phone', job?.status === 'queued' && job?.source?.id === doc.id && job?.copies === 2, printed.structuredContent ?? printed.content);
const open = await json(await fetch(`${API}/v1/print-jobs?status=open`, { headers: asUser() }));
const phoneJob = (open.jobs ?? open.items ?? open).find?.((j: any) => j.id === job?.id);
check('phone inbox sees it: pdf null, source bill, sender "Claude"', phoneJob && phoneJob.pdf === null && phoneJob.source?.id === doc.id && phoneJob.sourceName === 'Claude', phoneJob);
const status: any = await client.callTool({ name: 'get_print_job', arguments: { id: job.id } });
check('get_print_job reports queued', status.structuredContent?.job?.status === 'queued', status.content);
await client.close();

// 7. Refresh, connections list, revoke
const ref = await json(await tokenReq({ grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id: reg.client_id }));
check('refresh token gives a new access token', ref.access_token && ref.access_token !== tok.access_token, ref);
const conns = await json(await fetch(`${API}/v1/mcp/connections`, { headers: asUser() }));
const conn = conns.connections?.find((c: any) => c.kind === 'oauth' && c.name === 'Claude');
check('Connected AIs lists "Claude" with last-used time', conn && conn.lastUsedAt, conns);
const acts = await json(await fetch(`${API}/v1/mcp/activity?limit=20`, { headers: asUser() }));
check('activity log has the tool calls', (acts.items ?? []).some((a: any) => a.tool === 'print_document'), acts);
const del = await fetch(`${API}/v1/mcp/connections/${conn?.id}`, { method: 'DELETE', headers: asUser() });
check('revoke connection -> 204', del.status === 204);
const after = await fetch(`${API}/mcp`, { method: 'POST', headers: { authorization: `Bearer ${ref.access_token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
check('revoked token refused (401)', after.status === 401, after.status);

// 8. A sign-in code used twice: refused, and what it gave is taken back (somebody else may have read the code)
{
  const again = await fetch(auth, { redirect: 'manual' });
  const rid = new URL(again.headers.get('location')!).searchParams.get('request');
  const ap = await json(await fetch(`${API}/v1/oauth/requests/${rid}/approve`, { method: 'POST', headers: asUser({ 'content-type': 'application/json' }), body: JSON.stringify({ scopes: ['documents.read'] }) }));
  const body = { grant_type: 'authorization_code', code: new URL(ap.redirect).searchParams.get('code')!, redirect_uri: REDIRECT, client_id: reg.client_id, code_verifier: verifier };
  const first = await json(await tokenReq(body));
  check('code cannot be used twice', first.access_token && (await tokenReq(body)).status === 400, first);
  const r = await fetch(`${API}/mcp`, { method: 'POST', headers: { authorization: `Bearer ${first.access_token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
  check('and its token stops working', r.status === 401, r.status);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
