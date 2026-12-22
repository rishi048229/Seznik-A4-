import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import Anthropic from '@anthropic-ai/sdk';
import { ApiError as GeminiApiError } from '@google/genai';
import OpenAI from 'openai';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { keyPreview, openKey, sealKey } from '../assistant/crypto';
import { MAX_TOOL_ROUNDS } from '../assistant/loop';
import { SYSTEM_PROMPT } from '../assistant/prompt';
import { mapAnthropicError } from '../assistant/providers/anthropic';
import { geminiSchema, mapGeminiError } from '../assistant/providers/gemini';
import { mapOpenAIError } from '../assistant/providers/openai';
import { ProviderError, type ProviderAdapter, type ToolResult, type TurnInput, type TurnResult } from '../assistant/providers/types';
import { TOOL_DEFS } from '../assistant/tools';
import { loadConfig } from '../config';
import { monthIndia } from '../routes/assistant';
import { Harness, type Session } from './helpers';

const SECRET = randomBytes(32).toString('base64');
const KEY = 'sk-ant-api03-test-key-not-real-abcd';

// ---------------------------------------------------------------------------------------------
// A scripted provider: each turn is a function the test writes. Native messages are simple objects.
// ---------------------------------------------------------------------------------------------
type Script = (t: TurnInput) => Promise<TurnResult> | TurnResult;
class FakeProvider implements ProviderAdapter {
  readonly id = 'anthropic' as const;
  script: Script[] = [];
  seen: { system: string; model: string; key: string; history: any[]; tools: string[] }[] = [];
  models = ['claude-haiku-5-5', 'claude-sonnet-5-5'];
  async listModels(key: string): Promise<string[]> {
    if (key.includes('rejected')) throw new ProviderError('key_invalid', 'no');
    if (key.includes('offline')) throw new ProviderError('provider_unreachable', 'no');
    return this.models;
  }
  defaultModel(models: string[]) {
    return models.includes('claude-haiku-5-5') ? 'claude-haiku-5-5' : models[0];
  }
  async turn(t: TurnInput): Promise<TurnResult> {
    this.seen.push({ system: t.system, model: t.model, key: t.key, history: JSON.parse(JSON.stringify(t.history)), tools: t.tools.map((x) => x.name) });
    const next = this.script.shift();
    if (!next) throw new Error('no scripted turn left');
    return next(t);
  }
  userMessage(text: string) {
    return { role: 'user', content: text };
  }
  assistantText(text: string) {
    return { role: 'assistant', content: text };
  }
  toolResults(results: ToolResult[]) {
    return [{ role: 'tool_results', results: results.map((r) => ({ id: r.call.id, content: r.content, isError: r.isError })) }];
  }
}

const usage = { input: 100, output: 20 };
const say = (text: string): Script => (t) => {
  for (const piece of text.match(/.{1,6}/gs) ?? []) t.onText(piece);
  return { message: { role: 'assistant', content: text }, calls: [], usage, stop: 'end' };
};
const call = (name: string, args: unknown, text = '', id = 'call_' + Math.random().toString(36).slice(2, 8), raw?: string): Script => (t) => {
  if (text) t.onText(text);
  return { message: { role: 'assistant', content: text, call: { id, name, args } }, calls: [{ id, name, args, raw: raw ?? JSON.stringify(args) }], usage, stop: 'tool_use' };
};

function events(body: string) {
  return body
    .split('\n\n')
    .filter((b) => b.startsWith('event: '))
    .map((b) => {
      const [e, d] = b.split('\n');
      return { event: e.slice(7), data: JSON.parse(d.slice(6)) };
    });
}

let h: Harness;
let fake: FakeProvider;
beforeAll(async () => {
  h = await Harness.create({ env: { ASSISTANT_KEY_SECRET: SECRET } });
});
afterAll(async () => {
  await h.close();
});
beforeEach(() => {
  fake = new FakeProvider();
  h.kit.deps.assistantProviders = { anthropic: fake };
});

async function chat(s: Session, body: Record<string, unknown>) {
  const r = await h.app.inject({ method: 'POST', url: '/v1/assistant/chat', headers: { authorization: `Bearer ${s.accessToken}`, 'content-type': 'application/json', 'x-forwarded-for': h.ip }, payload: JSON.stringify(body) });
  return { status: r.statusCode, headers: r.headers, body: r.body, json: r.headers['content-type']?.toString().startsWith('application/json') ? JSON.parse(r.body) : undefined, events: events(r.body) };
}

async function connected(email: string) {
  const s = await h.plusUser(email);
  const r = await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: KEY }, s.accessToken);
  expect(r.status).toBe(200);
  return s;
}

async function shopProfile(s: Session) {
  const r = await h.req(
    'POST',
    '/v1/sync/push',
    {
      deviceId: 'phone1',
      items: [{ collection: 'settings', id: 'shop-profile', updatedAt: 1000, data: { name: 'Sharma Stores', state: '27', gstin: '', prefix: 'SS', counters: { '26-27': 7 }, composition: false, signature: [] } }],
    },
    s.accessToken,
  );
  expect(r.json.results[0].status).toBe('ok');
}

const BILL_ARGS = { type: 'tax', date: '2026-12-19', customer: { name: 'Ramesh Traders' }, lines: [{ name: 'Rice 5kg', qty: 2, rate: 400, gstRate: 5 }] };

// ---------------------------------------------------------------------------------------------

describe('key encryption', () => {
  test('round trip; bound to user and provider; tamper-proof; preview only', () => {
    const secret = randomBytes(32);
    const s = sealKey(secret, 'u1', 'anthropic', KEY);
    expect(s.iv).toHaveLength(12);
    expect(s.tag).toHaveLength(16);
    expect(s.ciphertext.toString('utf8')).not.toContain('test-key');
    expect(openKey(secret, 'u1', 'anthropic', s)).toBe(KEY);
    expect(openKey(secret, 'u2', 'anthropic', s)).toBeNull();
    expect(openKey(secret, 'u1', 'openai', s)).toBeNull();
    expect(openKey(randomBytes(32), 'u1', 'anthropic', s)).toBeNull();
    const bad = { ...s, ciphertext: Buffer.from(s.ciphertext) };
    bad.ciphertext[0] ^= 1;
    expect(openKey(secret, 'u1', 'anthropic', bad)).toBeNull();
    expect(sealKey(secret, 'u1', 'anthropic', KEY).iv.equals(s.iv)).toBe(false);
    expect(keyPreview(KEY)).toBe('sk-ant-…abcd');
    expect(keyPreview('sk-proj-xyz1234')).toBe('sk-…1234');
    expect(keyPreview('AIzaSyB-whatever-9876')).toBe('AIza…9876');
  });

  test('ASSISTANT_KEY_SECRET must be base64 of 32 bytes; unset turns the assistant off', () => {
    expect(loadConfig({ NODE_ENV: 'test' }).assistantKeySecret).toBeUndefined();
    expect(loadConfig({ NODE_ENV: 'test', ASSISTANT_KEY_SECRET: SECRET }).assistantKeySecret).toHaveLength(32);
    expect(() => loadConfig({ NODE_ENV: 'test', ASSISTANT_KEY_SECRET: randomBytes(16).toString('base64') })).toThrow(/ASSISTANT_KEY_SECRET/);
    expect(() => loadConfig({ NODE_ENV: 'test', ASSISTANT_KEY_SECRET: 'CHANGE_ME' })).toThrow(/ASSISTANT_KEY_SECRET/);
  });

  test('the system prompt is stable (no date) and has no printing tool; tool schemas come from zod', () => {
    expect(SYSTEM_PROMPT).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(SYSTEM_PROMPT).toContain('Print button');
    expect(TOOL_DEFS.map((t) => t.name)).toEqual(['search_documents', 'get_document', 'list_customers', 'create_bill', 'update_bill']);
    const create = TOOL_DEFS.find((t) => t.name === 'create_bill')!.parameters as any;
    expect(create.$schema).toBeUndefined();
    expect(create.required).toEqual(['type', 'customer', 'lines']);
    expect(create.properties.lines.items.properties.qty.exclusiveMinimum).toBe(0);
    const g = geminiSchema(create) as any;
    expect(g.additionalProperties).toBeUndefined();
    expect(g.properties.lines.items.properties.qty).toMatchObject({ type: 'number', minimum: 0 });
    expect(g.properties.lines.items.properties.qty.exclusiveMinimum).toBeUndefined();
    expect(JSON.stringify(g)).not.toMatch(/"pattern"|"\$schema"|additionalProperties/);
  });
});

describe('provider error mapping (typed SDK errors)', () => {
  const H = () => new Headers();
  test('Anthropic', () => {
    expect(mapAnthropicError(Anthropic.APIError.generate(401, { error: { type: 'authentication_error', message: 'invalid x-api-key' } }, undefined, H())).code).toBe('key_invalid');
    expect(mapAnthropicError(Anthropic.APIError.generate(403, { error: { type: 'permission_error', message: 'no' } }, undefined, H())).code).toBe('key_invalid');
    expect(mapAnthropicError(Anthropic.APIError.generate(429, { error: { type: 'rate_limit_error', message: 'slow' } }, undefined, H())).code).toBe('provider_rate_limited');
    expect(mapAnthropicError(Anthropic.APIError.generate(402, { error: { type: 'billing_error', message: 'pay' } }, undefined, H())).code).toBe('provider_quota');
    expect(
      mapAnthropicError(Anthropic.APIError.generate(400, { error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' } }, undefined, H())).code,
    ).toBe('provider_quota');
    expect(mapAnthropicError(Anthropic.APIError.generate(400, { error: { type: 'invalid_request_error', message: 'bad field' } }, undefined, H())).code).toBe('provider_error');
    expect(mapAnthropicError(Anthropic.APIError.generate(529, { error: { type: 'overloaded_error', message: 'busy' } }, undefined, H())).code).toBe('provider_error');
    expect(mapAnthropicError(new Anthropic.APIConnectionError({ message: 'down' })).code).toBe('provider_unreachable');
    expect(mapAnthropicError(new Anthropic.APIUserAbortError()).code).toBe('aborted');
  });
  test('OpenAI', () => {
    expect(mapOpenAIError(OpenAI.APIError.generate(401, { error: { message: 'Incorrect API key', code: 'invalid_api_key' } }, undefined, H())).code).toBe('key_invalid');
    expect(mapOpenAIError(OpenAI.APIError.generate(429, { error: { message: 'slow', code: 'rate_limit_exceeded' } }, undefined, H())).code).toBe('provider_rate_limited');
    expect(mapOpenAIError(OpenAI.APIError.generate(429, { error: { message: 'You exceeded your current quota', code: 'insufficient_quota', type: 'insufficient_quota' } }, undefined, H())).code).toBe('provider_quota');
    expect(mapOpenAIError(OpenAI.APIError.generate(500, { error: { message: 'oops' } }, undefined, H())).code).toBe('provider_error');
    expect(mapOpenAIError(new OpenAI.APIConnectionError({ message: 'down' })).code).toBe('provider_unreachable');
  });
  test('Gemini', () => {
    expect(mapGeminiError(new GeminiApiError({ status: 400, message: 'API key not valid. Please pass a valid API key.' })).code).toBe('key_invalid');
    expect(mapGeminiError(new GeminiApiError({ status: 403, message: 'PERMISSION_DENIED' })).code).toBe('key_invalid');
    expect(mapGeminiError(new GeminiApiError({ status: 429, message: 'Resource has been exhausted (e.g. check quota).' })).code).toBe('provider_quota');
    expect(mapGeminiError(new GeminiApiError({ status: 429, message: 'Rate limit: too many requests per minute' })).code).toBe('provider_rate_limited');
    expect(mapGeminiError(new GeminiApiError({ status: 500, message: 'internal' })).code).toBe('provider_error');
    expect(mapGeminiError(new GeminiApiError({ status: 400, message: 'Invalid JSON payload' })).code).toBe('provider_error');
  });
});

describe('status and key', () => {
  test('free plan: not allowed, limit 0; writes need a plan', async () => {
    const s = await h.signup('as-free@example.com');
    const st = await h.req('GET', '/v1/assistant', undefined, s.accessToken);
    expect(st.status).toBe(200);
    expect(st.json).toMatchObject({ configured: true, plan: 'free', allowed: false, connection: null, usage: { month: monthIndia(h.ctx.now()), used: 0, limit: 0 } });
    expect(st.json.providers.map((p: any) => p.id)).toEqual(['anthropic', 'gemini', 'openai']);
    expect((await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: KEY }, s.accessToken)).json.error.code).toBe('plan_required');
    const c = await chat(s, { message: 'hi' });
    expect(c.status).toBe(402);
    expect(c.json.error.code).toBe('plan_required');
    expect((await h.req('GET', '/v1/assistant')).status).toBe(401);
  });

  test('connect, change model, remove; the key is stored encrypted and never returned', async () => {
    const s = await h.plusUser('as-key@example.com');
    const before = await h.req('GET', '/v1/assistant', undefined, s.accessToken);
    expect(before.json).toMatchObject({ plan: 'plus', allowed: true, connection: null, usage: { used: 0, limit: 200 } });

    expect((await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: 'sk-ant-rejected-0000' }, s.accessToken)).json.error.code).toBe('invalid_key');
    const down = await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: 'sk-ant-offline-0000' }, s.accessToken);
    expect(down.status).toBe(502);
    expect(down.json.error.code).toBe('provider_unreachable');
    expect((await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: KEY, model: 'gpt-nope' }, s.accessToken)).status).toBe(400);
    expect((await h.req('PUT', '/v1/assistant/key', { provider: 'mistral', key: KEY }, s.accessToken)).status).toBe(400);

    const put = await h.req('PUT', '/v1/assistant/key', { provider: 'anthropic', key: KEY }, s.accessToken);
    expect(put.status).toBe(200);
    expect(put.json.connection).toMatchObject({ provider: 'anthropic', keyPreview: 'sk-ant-…abcd', model: 'claude-haiku-5-5', models: ['claude-haiku-5-5', 'claude-sonnet-5-5'] });
    expect(typeof put.json.connection.connectedAt).toBe('number');
    expect(JSON.stringify(put.json)).not.toContain('test-key');
    const row = (await h.kit.deps.db.tx((q) => q.query('select * from assistant_keys where user_id = $1', [s.user.id]), { privileged: true })).rows[0];
    expect(Buffer.from(row.key_ciphertext).toString('utf8')).not.toContain('test-key');
    expect(JSON.stringify(row)).not.toContain('test-key');

    expect((await h.req('PATCH', '/v1/assistant', { model: 'claude-opus-9' }, s.accessToken)).status).toBe(400);
    const p = await h.req('PATCH', '/v1/assistant', { model: 'claude-sonnet-5-5' }, s.accessToken);
    expect(p.json.connection.model).toBe('claude-sonnet-5-5');

    expect((await h.req('DELETE', '/v1/assistant/key', undefined, s.accessToken)).status).toBe(204);
    expect((await h.req('GET', '/v1/assistant', undefined, s.accessToken)).json.connection).toBeNull();
    const nk = await h.req('PATCH', '/v1/assistant', { model: 'claude-sonnet-5-5' }, s.accessToken);
    expect(nk.status).toBe(409);
    expect(nk.json.error.code).toBe('no_key');
    const c = await chat(s, { message: 'hi' });
    expect(c.status).toBe(409);
    expect(c.json.error.code).toBe('no_key');
  });

  test('without ASSISTANT_KEY_SECRET the assistant is off: status says so, writes answer 503 assistant_off', async () => {
    const x = await Harness.create();
    x.kit.deps.assistantProviders = { anthropic: new FakeProvider() };
    const s = await x.plusUser('as-off@example.com');
    expect((await x.req('GET', '/v1/assistant', undefined, s.accessToken)).json).toMatchObject({ configured: false, allowed: true });
    for (const [m, url, body] of [
      ['PUT', '/v1/assistant/key', { provider: 'anthropic', key: KEY }],
      ['PATCH', '/v1/assistant', { model: 'x' }],
      ['POST', '/v1/assistant/chat', { message: 'hi' }],
    ] as const) {
      const r = await x.req(m, url, body, s.accessToken);
      expect(r.status).toBe(503);
      expect(r.json.error.code).toBe('assistant_off');
    }
    expect((await x.req('DELETE', '/v1/assistant/key', undefined, s.accessToken)).status).toBe(204);
    await x.close();
  });
});

describe('chat', () => {
  test('text + create_bill -> card -> done; thread and messages are saved; the bill syncs', async () => {
    const s = await connected('as-chat@example.com');
    await shopProfile(s);
    fake.script = [call('create_bill', BILL_ARGS, 'Making the bill.'), say('Done: SS/26-27/008, total ₹840.00.')];
    const r = await chat(s, { message: '  Bill for Ramesh Traders:\n2 bags rice 5kg at 400  ' });
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('text/event-stream');
    const kinds = r.events.map((e) => e.event);
    expect(kinds[0]).toBe('thread');
    expect(kinds.at(-1)).toBe('done');
    expect(kinds).toEqual(expect.arrayContaining(['text', 'tool', 'card']));
    const thread = r.events[0].data;
    expect(thread).toMatchObject({ title: 'Bill for Ramesh Traders: 2 bags rice 5kg at 400', provider: 'anthropic', model: 'claude-haiku-5-5' });
    const tools = r.events.filter((e) => e.event === 'tool').map((e) => e.data);
    expect(tools).toEqual([
      { id: expect.any(String), name: 'create_bill', label: 'Creating a bill', status: 'running' },
      { id: tools[0].id, name: 'create_bill', label: 'Created SS/26-27/008', status: 'done' },
    ]);
    const card = r.events.find((e) => e.event === 'card')!.data;
    expect(card.kind).toBe('bill');
    expect(card.document).toMatchObject({ id: expect.stringMatching(/^bill:/), kind: 'bill', bill: { number: 'SS/26-27/008', customer: { name: 'Ramesh Traders' } } });
    expect(card.totals.total).toBe(840);
    expect(card.profile.signature).toEqual([]);
    expect(card.links.studio).toContain('/bills?bill=');
    // card comes after the tool finished and before the closing text
    expect(kinds.indexOf('card')).toBeGreaterThan(kinds.lastIndexOf('tool'));
    const text = r.events.filter((e) => e.event === 'text').map((e) => e.data.delta).join('');
    expect(text).toBe('Making the bill.\n\nDone: SS/26-27/008, total ₹840.00.');
    expect(r.events.at(-1)!.data).toMatchObject({ messageId: expect.any(String), usage: { used: 1, limit: 200 } });

    // What the model saw: stable system prompt, the date in the user turn, the tool result in the second turn.
    expect(fake.seen[0].system).toBe(SYSTEM_PROMPT);
    expect(fake.seen[0].key).toBe(KEY);
    expect(fake.seen[0].tools).not.toContain('print_document');
    expect(fake.seen[0].history.at(-1).content).toMatch(/^\[Today: .*\]\nBill for Ramesh Traders/);
    const results = fake.seen[1].history.at(-1);
    expect(results.role).toBe('tool_results');
    expect(results.results[0]).toMatchObject({ isError: false, content: expect.stringContaining('SS/26-27/008') });

    // Thread list and stored messages.
    const list = await h.req('GET', '/v1/assistant/threads', undefined, s.accessToken);
    expect(list.json.threads).toEqual([expect.objectContaining({ id: thread.id, title: thread.title, provider: 'anthropic', model: 'claude-haiku-5-5' })]);
    const got = await h.req('GET', `/v1/assistant/threads/${thread.id}`, undefined, s.accessToken);
    expect(got.json.messages.map((m: any) => m.role)).toEqual(['user', 'assistant']);
    expect(got.json.messages[0]).toMatchObject({ text: 'Bill for Ramesh Traders:\n2 bags rice 5kg at 400', tools: [], cards: [] });
    expect(got.json.messages[1]).toMatchObject({ id: r.events.at(-1)!.data.messageId, text, tools: [{ name: 'create_bill', label: 'Created SS/26-27/008', ok: true }] });
    expect(got.json.messages[1].cards[0].document.bill.number).toBe('SS/26-27/008');

    // The bill is a normal synced item.
    const pulled = await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken);
    expect(pulled.json.items.some((i: any) => i.id === card.document.id)).toBe(true);

    // Usage counted, with tokens.
    const u = (await h.kit.deps.db.tx((q) => q.query('select * from assistant_usage where user_id = $1', [s.user.id]), { privileged: true })).rows[0];
    expect(u).toMatchObject({ messages: 1 });
    expect(Number(u.input_tokens)).toBe(200);
    expect(Number(u.output_tokens)).toBe(40);

    // The next message continues the thread with the whole native history.
    fake.script = [say('You are welcome.')];
    const r2 = await chat(s, { threadId: thread.id, message: 'thanks' });
    expect(r2.events.at(-1)!.event).toBe('done');
    expect(r2.events.at(-1)!.data.usage.used).toBe(2);
    const hist = fake.seen.at(-1)!.history;
    expect(hist.map((m: any) => m.role)).toEqual(['user', 'assistant', 'tool_results', 'assistant', 'user']);
    expect((await h.req('GET', `/v1/assistant/threads/${thread.id}`, undefined, s.accessToken)).json.messages).toHaveLength(4);

    // Another user cannot read or delete it.
    const other = await connected('as-chat-other@example.com');
    expect((await h.req('GET', `/v1/assistant/threads/${thread.id}`, undefined, other.accessToken)).status).toBe(404);
    expect((await h.req('DELETE', `/v1/assistant/threads/${thread.id}`, undefined, other.accessToken)).status).toBe(404);
    expect((await chat(other, { threadId: thread.id, message: 'x' })).status).toBe(404);

    // Changing the model ends the thread.
    await h.req('PATCH', '/v1/assistant', { model: 'claude-sonnet-5-5' }, s.accessToken);
    const changed = await chat(s, { threadId: thread.id, message: 'more' });
    expect(changed.status).toBe(409);
    expect(changed.json.error.code).toBe('thread_model_changed');

    expect((await h.req('DELETE', `/v1/assistant/threads/${thread.id}`, undefined, s.accessToken)).status).toBe(204);
    expect((await h.req('GET', `/v1/assistant/threads/${thread.id}`, undefined, s.accessToken)).status).toBe(404);
    expect((await h.req('GET', '/v1/assistant/threads/not-a-uuid', undefined, s.accessToken)).status).toBe(404);
  });

  test('invalid tool input is not run: the model gets an INVALID_JSON error result and recovers', async () => {
    const s = await connected('as-invalid@example.com');
    await shopProfile(s);
    const raw = '{"type":"tax","customer":{},"lines":[]}';
    fake.script = [call('create_bill', { type: 'tax', customer: {}, lines: [] }, '', 'call_bad', raw), call('create_bill', BILL_ARGS, '', 'call_good'), say('Fixed it.')];
    const r = await chat(s, { message: 'bill for ramesh' });
    const tools = r.events.filter((e) => e.event === 'tool').map((e) => e.data);
    expect(tools.map((t) => `${t.id}:${t.status}`)).toEqual(['call_bad:running', 'call_bad:error', 'call_good:running', 'call_good:done']);
    expect(tools[1].label).toBe('Could not create the bill');
    const bad = fake.seen[1].history.at(-1).results[0];
    expect(bad).toEqual({ id: 'call_bad', isError: true, content: JSON.stringify({ INVALID_JSON: raw }) });
    expect(r.events.filter((e) => e.event === 'card')).toHaveLength(1);
    expect(r.events.at(-1)!.event).toBe('done');
    // Only one bill was made.
    const bills = (await h.req('POST', '/v1/sync/pull', { cursor: null }, s.accessToken)).json.items.filter((i: any) => i.id.startsWith('bill:'));
    expect(bills).toHaveLength(1);
  });

  test('a provider error mid-stream ends with an error event; the streamed text is kept', async () => {
    const s = await connected('as-err@example.com');
    fake.script = [
      (t) => {
        t.onText('Let me check');
        throw new ProviderError('key_invalid', 'Your AI provider rejected the key. Connect it again.');
      },
    ];
    const r = await chat(s, { message: 'hello' });
    expect(r.status).toBe(200);
    expect(r.events.at(-1)).toEqual({ event: 'error', data: { code: 'key_invalid', message: 'Your AI provider rejected the key. Connect it again.' } });
    const id = r.events[0].data.id;
    const got = await h.req('GET', `/v1/assistant/threads/${id}`, undefined, s.accessToken);
    expect(got.json.messages.map((m: any) => [m.role, m.text])).toEqual([
      ['user', 'hello'],
      ['assistant', 'Let me check'],
    ]);
    const native = (await h.kit.deps.db.tx((q) => q.query(`select native from assistant_messages where thread_id = $1 and role = 'assistant'`, [id]), { privileged: true })).rows[0].native;
    expect(native).toEqual([{ role: 'assistant', content: 'Let me check' }]);
    // the message still counts
    expect((await h.req('GET', '/v1/assistant', undefined, s.accessToken)).json.usage.used).toBe(1);

    for (const code of ['provider_rate_limited', 'provider_quota', 'provider_error'] as const) {
      fake.script = [
        () => {
          throw new ProviderError(code, 'x');
        },
      ];
      expect((await chat(s, { message: 'again' })).events.at(-1)!.data.code).toBe(code);
    }
    fake.script = [() => { throw new Error('unexpected'); }];
    expect((await chat(s, { message: 'again' })).events.at(-1)!.data.code).toBe('provider_error');
  });

  test('refusal, a cut-off tool call and too many tool rounds end with errors; cut-off tools never run', async () => {
    const s = await connected('as-stop@example.com');
    fake.script = [(t) => (t.onText('No.'), { message: { role: 'assistant', content: 'No.' }, calls: [], usage, stop: 'refused' })];
    expect((await chat(s, { message: 'x' })).events.at(-1)!.data.code).toBe('refused');

    fake.script = [() => ({ message: {}, calls: [{ id: 'c1', name: 'create_bill', args: { type: 'tax' }, raw: '{"type":"tax"' }], usage, stop: 'max_tokens' })];
    const cut = await chat(s, { message: 'x' });
    expect(cut.events.at(-1)!.data.code).toBe('provider_error');
    expect(cut.events.some((e) => e.event === 'tool')).toBe(false);

    fake.script = Array.from({ length: MAX_TOOL_ROUNDS + 1 }, () => call('search_documents', { query: 'x' }));
    const loop = await chat(s, { message: 'x' });
    expect(loop.events.filter((e) => e.event === 'tool' && e.data.status === 'running')).toHaveLength(MAX_TOOL_ROUNDS);
    expect(loop.events.at(-1)!.data.code).toBe('provider_error');
    expect(fake.script).toHaveLength(0);
  });

  test('checks before the stream: bad body, unknown thread, monthly limit, per-minute limit', async () => {
    const s = await connected('as-limits@example.com');
    expect((await chat(s, {})).status).toBe(400);
    expect((await chat(s, { message: 'x'.repeat(4001) })).status).toBe(400);
    expect((await chat(s, { message: 'hi', extra: 1 })).status).toBe(400);
    expect((await chat(s, { message: 'hi', threadId: '7d1c4a52-1a7f-4b6e-9d61-3f1f2a9b0c11' })).status).toBe(404);

    fake.script = Array.from({ length: 10 }, () => say('ok'));
    for (let i = 0; i < 9; i++) expect((await chat(s, { message: `m${i}` })).status).toBe(200);
    const rl = await chat(s, { message: 'one too many' });
    expect(rl.status).toBe(429);
    expect(rl.json.error.code).toBe('rate_limited');

    const month = monthIndia(h.ctx.now());
    await h.kit.deps.db.tx((q) => q.query('update assistant_usage set messages = 200 where user_id = $1 and month = $2', [s.user.id, month]), { privileged: true });
    const lim = await chat(s, { message: 'more' });
    expect(lim.status).toBe(429);
    expect(lim.json.error.code).toBe('limit_reached');
    expect((await h.req('GET', '/v1/assistant', undefined, s.accessToken)).json.usage).toMatchObject({ used: 200, limit: 200 });
  });

  test('a thread that is too long answers too_long without counting the message', async () => {
    const s = await connected('as-long@example.com');
    fake.script = [say('hi')];
    const first = await chat(s, { message: 'start' });
    const id = first.events[0].data.id;
    await h.kit.deps.db.tx((q) => q.query('update assistant_threads set message_count = 59 where id = $1', [id]), { privileged: true });
    const r = await chat(s, { threadId: id, message: 'one more' });
    expect(r.events.map((e) => e.event)).toEqual(['thread', 'error']);
    expect(r.events[1].data.code).toBe('too_long');
    expect((await h.req('GET', '/v1/assistant', undefined, s.accessToken)).json.usage.used).toBe(1);
  });

  test('the loop stops when the client disconnects; partial text is saved', async () => {
    const s = await connected('as-gone@example.com');
    await h.app.listen({ host: '127.0.0.1', port: 0 });
    const base = `http://127.0.0.1:${(h.app.server.address() as AddressInfo).port}`;
    let sawAbort = false;
    fake.script = [
      async (t) => {
        t.onText('Working on it');
        await new Promise<void>((resolve) => (t.signal.aborted ? resolve() : t.signal.addEventListener('abort', () => resolve())));
        sawAbort = true;
        throw new ProviderError('aborted', 'Stopped.');
      },
    ];
    const ac = new AbortController();
    const res = await fetch(`${base}/v1/assistant/chat`, {
      method: 'POST',
      headers: { authorization: `Bearer ${s.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'make a big bill' }),
      signal: ac.signal,
    });
    expect(res.status).toBe(200);
    const reader = res.body!.getReader();
    let got = '';
    while (!got.includes('Working on it')) got += new TextDecoder().decode((await reader.read()).value);
    const threadId = events(got)[0].data.id;
    ac.abort();
    let rows: any[] = [];
    for (let i = 0; i < 100 && rows.length < 2; i++) {
      await new Promise((r) => setTimeout(r, 20));
      rows = (await h.kit.deps.db.tx((q) => q.query('select role, text from assistant_messages where thread_id = $1 order by seq', [threadId]), { privileged: true })).rows;
    }
    expect(sawAbort).toBe(true);
    expect(rows).toEqual([
      { role: 'user', text: 'make a big bill' },
      { role: 'assistant', text: 'Working on it' },
    ]);
  });
});
