// Free / Plus / lapsed on every paid endpoint, and the shared plan table (src/lib/plan.ts, copied to server/shared/plan.ts).
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { toolLimit } from '../routes/tools-usage';
import { asPlan, FEATURE_ORDER, CLOUD_MB, FAR_PRINTS_PER_MONTH, isPaid, PLAN_FEATURES, PLAN_NAMES, planAllows, PLANS, priceOf, rupeesOf, TOOL_LIMITS } from '../shared/plan';
import { Harness, type Session } from './helpers';

let h: Harness;
beforeAll(async () => {
  h = await Harness.create({ env: { ASSISTANT_KEY_SECRET: randomBytes(32).toString('base64') } });
});
afterAll(async () => {
  await h.close();
});

const SHA = 'a'.repeat(64);
const JOB = '00000000-0000-4000-8000-000000000001';
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';

/** Every paid endpoint. `lapsed`: what an account whose plan has ended gets ('open' = its own data stays readable). */
const PAID: { name: string; method: Method; url: string; body?: unknown; lapsed: 'refused' | 'open' }[] = [
  { name: 'sync push', method: 'POST', url: '/v1/sync/push', body: { deviceId: 'dev1', items: [] }, lapsed: 'refused' },
  { name: 'sync pull', method: 'POST', url: '/v1/sync/pull', body: { cursor: null }, lapsed: 'open' },
  { name: 'upload a file', method: 'POST', url: '/v1/blobs/upload-url', body: { sha256: SHA, size: 1, contentType: 'image/png' }, lapsed: 'refused' },
  { name: 'confirm a file', method: 'POST', url: '/v1/blobs/confirm', body: { key: `b/${SHA}` }, lapsed: 'refused' },
  { name: 'download a file', method: 'POST', url: '/v1/blobs/download-url', body: { key: `b/${SHA}` }, lapsed: 'open' },
  { name: 'live updates', method: 'POST', url: '/v1/stream-ticket', body: { deviceId: 'dev1' }, lapsed: 'refused' },
  { name: 'send a print job', method: 'POST', url: '/v1/print-jobs', body: { deviceId: 'dev1', title: 'T', pageCount: 1, pdf: `b/${SHA}` }, lapsed: 'refused' },
  { name: 'list print jobs', method: 'GET', url: '/v1/print-jobs', lapsed: 'refused' },
  { name: 'one print job', method: 'GET', url: `/v1/print-jobs/${JOB}`, lapsed: 'open' },
  { name: 'take a print job', method: 'PATCH', url: `/v1/print-jobs/${JOB}`, body: { deviceId: 'dev1', status: 'received' }, lapsed: 'refused' },
  { name: 'make an AI key', method: 'POST', url: '/v1/mcp/keys', body: { name: 'Cursor', scopes: ['documents.read'] }, lapsed: 'refused' },
  { name: 'renew an AI key', method: 'POST', url: `/v1/mcp/keys/${JOB}/rotate`, body: {}, lapsed: 'refused' },
  { name: 'connect an AI app', method: 'POST', url: '/v1/oauth/requests/nope/approve', body: { scopes: ['documents.read'] }, lapsed: 'refused' },
  { name: 'assistant key', method: 'PUT', url: '/v1/assistant/key', body: { provider: 'anthropic', key: 'short' }, lapsed: 'refused' },
  { name: 'assistant chat', method: 'POST', url: '/v1/assistant/chat', body: { message: 'hi' }, lapsed: 'refused' },
];

describe('paid endpoints', () => {
  let free: Session;
  let plus: Session;
  let lapsed: Session;
  beforeAll(async () => {
    free = await h.signup('plan-free@example.com');
    plus = await h.plusUser('plan-plus@example.com');
    lapsed = await h.plusUser('plan-lapsed@example.com');
    const pushed = await h.req('POST', '/v1/sync/push', { deviceId: 'dev1', items: [{ collection: 'documents', id: 'd', updatedAt: h.kit.clock.now(), data: { title: 'kept' } }] }, lapsed.accessToken);
    expect(pushed.status).toBe(200);
    await h.setPlan('plan-lapsed@example.com', 'plus', new Date(h.kit.clock.now() - 1000));
  });
  const call = (s: Session, e: (typeof PAID)[number]) => h.req(e.method, e.url, e.body, s.accessToken);

  test.each(PAID)('$name: Free is refused, Plus is not, an ended plan: $lapsed', async (e) => {
    const f = await call(free, e);
    expect([f.status, f.json?.error?.code]).toEqual([402, 'plan_required']);
    // Plus gets past the plan check (some of these then fail for another reason, e.g. no such job).
    const p = await call(plus, e);
    expect(p.status).not.toBe(402);
    expect(p.status).toBeLessThan(500);
    const l = await call(lapsed, e);
    if (e.lapsed === 'refused') expect([l.status, l.json?.error?.code]).toEqual([402, 'plan_required']);
    else expect(l.status).not.toBe(402);
  });

  test('an ended plan loses nothing: the data is still there, and everything works again after renewal', async () => {
    const mine = await h.req('GET', '/v1/export', undefined, lapsed.accessToken);
    expect(mine.json.items.map((i: any) => i.id)).toEqual(['d']);
    expect((await h.req('GET', '/v1/me', undefined, lapsed.accessToken)).json).toMatchObject({ plan: 'free', planStatus: 'lapsed' });
    const s = await h.plusUser('plan-renew@example.com');
    await h.setPlan('plan-renew@example.com', 'plus', new Date(h.kit.clock.now() - 1000));
    expect((await h.req('GET', '/v1/print-jobs', undefined, s.accessToken)).status).toBe(402);
    await h.setPlan('plan-renew@example.com', 'business');
    expect((await h.req('GET', '/v1/print-jobs', undefined, s.accessToken)).status).toBe(200);
  });

  test('every AI tool stops when the plan ends, reading too', async () => {
    const s = await h.plusUser('plan-ai@example.com');
    const k = (await h.req('POST', '/v1/mcp/keys', { name: 'Cursor', scopes: ['documents.read', 'documents.write', 'print'] }, s.accessToken)).json.key as string;
    const tool = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await h.app.inject({
        method: 'POST',
        url: '/mcp',
        headers: { authorization: `Bearer ${k}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
        payload: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
      });
      const data = res.body.split('\n').find((l) => l.startsWith('data:'))?.slice(5) ?? res.body;
      return JSON.parse(data).result as { isError?: boolean; content: { text: string }[] };
    };
    const calls: [string, Record<string, unknown>][] = [
      ['search_documents', {}],
      ['list_customers', {}],
      ['list_templates', { query: 'notice' }],
      ['printer_status', {}],
      ['create_document', { title: 'T', kind: 'notice', markdown: '# Hi' }],
    ];
    for (const [name, args] of calls) expect((await tool(name, args)).isError, name).toBeFalsy();
    await h.setPlan('plan-ai@example.com', 'plus', new Date(h.kit.clock.now() - 1000));
    for (const [name, args] of calls) {
      const out = await tool(name, args);
      expect(out.isError, name).toBe(true);
      expect(out.content[0].text).toContain('Professional plan');
    }
    // The person can still see and remove the connection.
    const list = await h.req('GET', '/v1/mcp/connections', undefined, s.accessToken);
    expect(list.json.connections).toHaveLength(1);
    expect((await h.req('DELETE', `/v1/mcp/connections/${list.json.connections[0].id}`, undefined, s.accessToken)).status).toBe(204);
  });
});

describe('the shared plan table', () => {
  test('unknown plans are Free; Plus and Business are paid', () => {
    expect([undefined, null, '', 'gold', 1, 'free'].map(asPlan)).toEqual(Array(6).fill('free'));
    expect(PLANS.map(isPaid)).toEqual([false, true, true]);
    expect(isPaid(undefined)).toBe(false);
    expect(Object.keys(PLAN_NAMES)).toEqual([...PLANS]);
  });

  test('every feature is explained, locked on Free and open on Plus and Business', () => {
    expect([...FEATURE_ORDER].sort()).toEqual(Object.keys(PLAN_FEATURES).sort());
    for (const f of FEATURE_ORDER) {
      expect(PLANS.map((p) => planAllows(p, f)), f).toEqual([false, true, true]);
      expect(PLAN_FEATURES[f].text.length).toBeGreaterThan(10);
    }
  });

  test('prices: 18% GST on top, to the paisa', () => {
    expect(priceOf('month')).toEqual({ base: 19900, gst: 3582, total: 23482 });
    expect(priceOf('year')).toEqual({ base: 99900, gst: 17982, total: 117882 });
    expect([19900, 23482, 117882, 12345600, 5, 100].map(rupeesOf)).toEqual(['₹199', '₹234.82', '₹1,178.82', '₹1,23,456', '₹0.05', '₹1']);
  });

  test('the plans table in the database says the same', async () => {
    const plans = await h.ctx.plans();
    expect([...plans.keys()].sort()).toEqual([...PLANS].sort());
    for (const plan of PLANS) {
      const limits = plans.get(plan)!;
      expect(limits.sync, plan).toBe(planAllows(plan, 'cloud_sync'));
      expect({ convert: toolLimit({ plan, limits }, 'convert'), pdf_save: toolLimit({ plan, limits }, 'pdf_save') }, plan).toEqual(TOOL_LIMITS[plan]);
      expect(limits.far_prints_per_month ?? 0, plan).toBe(FAR_PRINTS_PER_MONTH[plan]);
      expect(Number(limits.storage_bytes), plan).toBe(CLOUD_MB[plan] * 1024 * 1024);
    }
  });
});
