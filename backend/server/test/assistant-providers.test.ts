// The real provider adapters against a local server that speaks each provider's wire format (no real API, no real key).
// Proves the request shapes the SDKs send and that streamed answers, tool calls and usage are read back correctly.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { AnthropicAdapter } from '../assistant/providers/anthropic';
import { GeminiAdapter } from '../assistant/providers/gemini';
import { OpenAIAdapter } from '../assistant/providers/openai';
import { ProviderError } from '../assistant/providers/types';
import { TOOL_DEFS } from '../assistant/tools';

interface Seen { method: string; url: string; headers: IncomingMessage['headers']; body: any }
type Handler = (req: Seen, res: ServerResponse) => void;

let server: Server;
let base = '';
let seen: Seen[] = [];
let handler: Handler = (_r, res) => res.writeHead(404).end();
beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const s: Seen = { method: req.method!, url: req.url!, headers: req.headers, body: raw ? JSON.parse(raw) : undefined };
      seen.push(s);
      handler(s, res);
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise((r) => server.close(r));
});
beforeEach(() => {
  seen = [];
});

const json = (res: ServerResponse, status: number, body: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
const sse = (res: ServerResponse, frames: string[]) => {
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const f of frames) res.write(f);
  res.end();
};
const ev = (type: string, data: unknown) => `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
const data = (d: unknown) => `data: ${typeof d === 'string' ? d : JSON.stringify(d)}\n\n`;

const BILL = { type: 'tax', customer: { name: 'Ramesh' }, lines: [{ name: 'Rice', qty: 2, rate: 400 }] };
const BILL_JSON = JSON.stringify(BILL);
const turnInput = (adapterHistory: unknown[], model: string, deltas: string[]) => ({
  key: 'test-key-not-real-1234',
  model,
  system: 'SYSTEM',
  history: adapterHistory,
  tools: TOOL_DEFS,
  signal: new AbortController().signal,
  onText: (d: string) => deltas.push(d),
});

// SDK 1.24 sends an API key as a Bearer token; older versions used x-api-key. Either way it must be the user's key.
const sentKey = (r: Seen) => r.headers['x-api-key'] ?? r.headers.authorization?.replace(/^Bearer /, '');

describe('Anthropic adapter (Messages API wire format)', () => {
  const ad = () => new AnthropicAdapter({ baseURL: base });

  test('lists models with the key; keeps current chat models; default claude-haiku-5-5', async () => {
    handler = (r, res) =>
      json(res, 200, {
        data: [
          { type: 'model', id: 'claude-sonnet-5-5', display_name: 'Sonnet', created_at: '2026-10-01T00:00:00Z', lifecycle: 'active', max_tokens: 128000, capabilities: null },
          { type: 'model', id: 'claude-haiku-5-5', display_name: 'Haiku', created_at: '2026-09-01T00:00:00Z', lifecycle: 'active', max_tokens: 128000, capabilities: null },
          { type: 'model', id: 'claude-3-haiku-20240307', display_name: 'Old', created_at: '2024-03-07T00:00:00Z', lifecycle: 'active', max_tokens: 4096, capabilities: null },
          { type: 'model', id: 'claude-old-retired', display_name: 'Gone', created_at: '2024-01-01T00:00:00Z', lifecycle: 'retired', max_tokens: 64000, capabilities: null },
        ],
        has_more: false,
        first_id: 'claude-sonnet-5-5',
        last_id: 'claude-old-retired',
      });
    const models = await ad().listModels('test-key-not-real-1234');
    expect(models).toEqual(['claude-sonnet-5-5', 'claude-haiku-5-5']);
    expect(ad().defaultModel(models)).toBe('claude-haiku-5-5');
    expect(seen[0].method).toBe('GET');
    expect(seen[0].url).toMatch(/^\/v1\/models/);
    expect(sentKey(seen[0])).toBe('test-key-not-real-1234');

    handler = (_r, res) => json(res, 401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
    await expect(ad().listModels('wrong')).rejects.toMatchObject({ code: 'key_invalid' });
  });

  test('one streamed turn: request shape, text deltas, tool call, thinking kept unchanged, usage', async () => {
    handler = (_r, res) =>
      sse(res, [
        ev('message_start', { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 50, output_tokens: 1, cache_read_input_tokens: 30, cache_creation_input_tokens: 0 } } }),
        ev('content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }),
        ev('content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig-abc' } }),
        ev('content_block_stop', { type: 'content_block_stop', index: 0 }),
        ev('content_block_start', { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } }),
        ev('content_block_delta', { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'Making ' } }),
        ev('content_block_delta', { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'it.' } }),
        ev('content_block_stop', { type: 'content_block_stop', index: 1 }),
        ev('content_block_start', { type: 'content_block_start', index: 2, content_block: { type: 'tool_use', id: 'toolu_1', name: 'create_bill', input: {} } }),
        ev('content_block_delta', { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: BILL_JSON.slice(0, 20) } }),
        ev('content_block_delta', { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: BILL_JSON.slice(20) } }),
        ev('content_block_stop', { type: 'content_block_stop', index: 2 }),
        ev('message_delta', { type: 'message_delta', delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 42 } }),
        ev('message_stop', { type: 'message_stop' }),
      ]);
    const a = ad();
    const deltas: string[] = [];
    const out = await a.turn(turnInput([a.userMessage('[Today: x]\nbill for ramesh')], 'claude-haiku-5-5', deltas));

    const req = seen[0];
    expect(req.method).toBe('POST');
    expect(req.url).toBe('/v1/messages');
    expect(sentKey(req)).toBe('test-key-not-real-1234');
    expect(req.body).toMatchObject({ model: 'claude-haiku-5-5', stream: true, system: 'SYSTEM', cache_control: { type: 'ephemeral' }, output_config: { effort: 'medium' } });
    for (const k of ['thinking', 'temperature', 'top_p', 'top_k']) expect(req.body).not.toHaveProperty(k);
    expect(req.body.tools.map((t: any) => t.name)).toEqual(TOOL_DEFS.map((t) => t.name));
    expect(req.body.tools.every((t: any) => t.eager_input_streaming === true && t.input_schema.type === 'object')).toBe(true);
    expect(req.body.messages).toEqual([{ role: 'user', content: [{ type: 'text', text: '[Today: x]\nbill for ramesh' }] }]);

    expect(deltas.join('')).toBe('Making it.');
    expect(out.stop).toBe('tool_use');
    expect(out.calls).toEqual([{ id: 'toolu_1', name: 'create_bill', args: BILL, raw: BILL_JSON }]);
    expect(out.usage).toEqual({ input: 80, output: 42 });
    const msg = JSON.parse(JSON.stringify(out.message));
    expect(msg.role).toBe('assistant');
    expect(msg.content.map((b: any) => b.type)).toEqual(['thinking', 'text', 'tool_use']);
    expect(msg.content[0]).toMatchObject({ type: 'thinking', thinking: '', signature: 'sig-abc' });
    expect(msg.content[2]).toMatchObject({ id: 'toolu_1', input: BILL });

    expect(a.toolResults([{ call: out.calls[0], content: 'ok', isError: false }, { call: { ...out.calls[0], id: 'toolu_2' }, content: '{"INVALID_JSON":"x"}', isError: true }])).toEqual([
      {
        role: 'user',
        content: [
          { type: 'tool_result', tool_use_id: 'toolu_1', content: 'ok' },
          { type: 'tool_result', tool_use_id: 'toolu_2', content: '{"INVALID_JSON":"x"}', is_error: true },
        ],
      },
    ]);
  });

  test('refusal and quota errors map to their codes', async () => {
    handler = (_r, res) =>
      sse(res, [
        ev('message_start', { type: 'message_start', message: { id: 'msg_2', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 5, output_tokens: 0 } } }),
        ev('message_delta', { type: 'message_delta', delta: { stop_reason: 'refusal', stop_sequence: null }, usage: { output_tokens: 0 } }),
        ev('message_stop', { type: 'message_stop' }),
      ]);
    const a = ad();
    expect((await a.turn(turnInput([a.userMessage('x')], 'claude-haiku-5-5', []))).stop).toBe('refused');

    handler = (_r, res) => json(res, 400, { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' } });
    await expect(a.turn(turnInput([a.userMessage('x')], 'claude-haiku-5-5', []))).rejects.toMatchObject({ code: 'provider_quota' });
  });
});

describe('OpenAI adapter (Chat Completions wire format)', () => {
  const ad = () => new OpenAIAdapter({ baseURL: `${base}/v1` });

  test('lists chat models newest first; default is a mini model', async () => {
    handler = (_r, res) =>
      json(res, 200, {
        object: 'list',
        data: [
          { id: 'gpt-6', object: 'model', created: 300, owned_by: 'openai' },
          { id: 'gpt-6-mini', object: 'model', created: 200, owned_by: 'openai' },
          { id: 'gpt-6-nano', object: 'model', created: 250, owned_by: 'openai' },
          { id: 'text-embedding-3-small', object: 'model', created: 100, owned_by: 'openai' },
          { id: 'gpt-image-2', object: 'model', created: 400, owned_by: 'openai' },
          { id: 'gpt-6-realtime', object: 'model', created: 410, owned_by: 'openai' },
        ],
      });
    const models = await ad().listModels('test-key-not-real-1234');
    expect(models).toEqual(['gpt-6', 'gpt-6-nano', 'gpt-6-mini']);
    expect(ad().defaultModel(models)).toBe('gpt-6-mini');
    expect(seen[0].url).toBe('/v1/models');
    expect(seen[0].headers.authorization).toBe('Bearer test-key-not-real-1234');

    handler = (_r, res) => json(res, 401, { error: { message: 'Incorrect API key provided', type: 'invalid_request_error', code: 'invalid_api_key' } });
    await expect(ad().listModels('wrong')).rejects.toMatchObject({ code: 'key_invalid' });
  });

  test('one streamed turn: request shape, text deltas, tool call assembled from fragments, usage', async () => {
    const chunk = (delta: unknown, finish: string | null = null) => ({ id: 'c1', object: 'chat.completion.chunk', created: 1, model: 'gpt-6-mini', choices: [{ index: 0, delta, finish_reason: finish }] });
    handler = (_r, res) =>
      sse(res, [
        data(chunk({ role: 'assistant', content: 'Making ' })),
        data(chunk({ content: 'it.' })),
        data(chunk({ tool_calls: [{ index: 0, id: 'call_1', type: 'function', function: { name: 'create_bill', arguments: '' } }] })),
        data(chunk({ tool_calls: [{ index: 0, function: { arguments: BILL_JSON.slice(0, 15) } }] })),
        data(chunk({ tool_calls: [{ index: 0, function: { arguments: BILL_JSON.slice(15) } }] })),
        data(chunk({ tool_calls: [{ index: 1, id: 'call_2', type: 'function', function: { name: 'list_customers', arguments: '{"query": "ram' } }] })),
        data(chunk({}, 'tool_calls')),
        data({ id: 'c1', object: 'chat.completion.chunk', created: 1, model: 'gpt-6-mini', choices: [], usage: { prompt_tokens: 70, completion_tokens: 30, total_tokens: 100 } }),
        data('[DONE]'),
      ]);
    const a = ad();
    const deltas: string[] = [];
    const out = await a.turn(turnInput([a.userMessage('bill')], 'gpt-6-mini', deltas));
    const req = seen[0];
    expect(req.url).toBe('/v1/chat/completions');
    expect(req.body).toMatchObject({ model: 'gpt-6-mini', stream: true, stream_options: { include_usage: true }, max_completion_tokens: 16000 });
    expect(req.body.messages).toEqual([
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'bill' },
    ]);
    expect(req.body.tools[3]).toMatchObject({ type: 'function', function: { name: 'create_bill', parameters: { type: 'object' } } });
    expect(deltas.join('')).toBe('Making it.');
    expect(out.stop).toBe('tool_use');
    expect(out.usage).toEqual({ input: 70, output: 30 });
    expect(out.calls[0]).toEqual({ id: 'call_1', name: 'create_bill', args: BILL, raw: BILL_JSON });
    // Broken JSON arguments come back unparsed, so the loop answers them with INVALID_JSON.
    expect(out.calls[1]).toEqual({ id: 'call_2', name: 'list_customers', args: undefined, raw: '{"query": "ram' });
    expect(out.message).toEqual({
      role: 'assistant',
      content: 'Making it.',
      tool_calls: [
        { id: 'call_1', type: 'function', function: { name: 'create_bill', arguments: BILL_JSON } },
        { id: 'call_2', type: 'function', function: { name: 'list_customers', arguments: '{"query": "ram' } },
      ],
    });
    expect(a.toolResults([{ call: out.calls[0], content: 'ok', isError: false }])).toEqual([{ role: 'tool', tool_call_id: 'call_1', content: 'ok' }]);
  });

  test('out of quota maps to provider_quota', async () => {
    handler = (_r, res) => json(res, 429, { error: { message: 'You exceeded your current quota', type: 'insufficient_quota', code: 'insufficient_quota' } });
    const a = ad();
    await expect(a.turn(turnInput([a.userMessage('x')], 'gpt-6-mini', []))).rejects.toMatchObject({ code: 'provider_quota' });
  });
});

describe('Gemini adapter (generateContent wire format)', () => {
  const ad = () => new GeminiAdapter({ baseURL: base });

  test('lists Gemini chat models; default is a stable flash model', async () => {
    handler = (_r, res) =>
      json(res, 200, {
        models: [
          { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
          { name: 'models/gemini-3.8-flash-lite', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/gemini-3.9-pro-preview', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
          { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/imagen-5', supportedGenerationMethods: ['predict'] },
        ],
      });
    const models = await ad().listModels('test-key-not-real-1234');
    expect(models).toEqual(['gemini-3.9-pro-preview', 'gemini-3.8-flash-lite', 'gemini-3.8-flash']);
    expect(ad().defaultModel(models)).toBe('gemini-3.8-flash');
    expect(seen[0].method).toBe('GET');
    expect(seen[0].url).toMatch(/\/models(\?|$)/);
    expect(seen[0].headers['x-goog-api-key']).toBe('test-key-not-real-1234');

    handler = (_r, res) => json(res, 400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } });
    await expect(ad().listModels('wrong')).rejects.toMatchObject({ code: 'key_invalid' });
  });

  test('one streamed turn: request shape, text deltas, function call with thought signature kept, usage', async () => {
    handler = (_r, res) =>
      sse(res, [
        data({ candidates: [{ content: { role: 'model', parts: [{ text: 'Making ' }] }, index: 0 }] }),
        data({ candidates: [{ content: { role: 'model', parts: [{ text: 'it.' }] }, index: 0 }] }),
        data({
          candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'create_bill', args: BILL }, thoughtSignature: 'c2lnLTE=' }] }, finishReason: 'STOP', index: 0 }],
          usageMetadata: { promptTokenCount: 60, candidatesTokenCount: 20, thoughtsTokenCount: 5, totalTokenCount: 85 },
        }),
      ]);
    const a = ad();
    const deltas: string[] = [];
    const out = await a.turn(turnInput([a.userMessage('bill')], 'gemini-3.8-flash', deltas));
    const req = seen[0];
    expect(req.method).toBe('POST');
    expect(req.url).toMatch(/\/models\/gemini-3\.8-flash:streamGenerateContent\?alt=sse$/);
    expect(req.headers['x-goog-api-key']).toBe('test-key-not-real-1234');
    expect(req.body.contents).toEqual([{ role: 'user', parts: [{ text: 'bill' }] }]);
    expect(JSON.stringify(req.body.systemInstruction ?? req.body.system_instruction)).toContain('SYSTEM');
    const decls = (req.body.tools ?? [])[0]?.functionDeclarations ?? (req.body.tools ?? [])[0]?.function_declarations;
    expect(decls.map((d: any) => d.name)).toEqual(TOOL_DEFS.map((t) => t.name));
    const schema = JSON.stringify(decls.map((d: any) => d.parametersJsonSchema ?? d.parameters_json_schema));
    expect(schema).not.toMatch(/additionalProperties|exclusiveMinimum|\$schema|"pattern"/);
    expect(JSON.stringify(req.body)).toMatch(/"maxOutputTokens":16000/);

    expect(deltas.join('')).toBe('Making it.');
    expect(out.stop).toBe('tool_use');
    expect(out.usage).toEqual({ input: 60, output: 25 });
    expect(out.calls).toEqual([{ id: 'local_1', name: 'create_bill', args: BILL, raw: BILL_JSON }]);
    expect(out.message).toEqual({ role: 'model', parts: [{ text: 'Making it.' }, { functionCall: { name: 'create_bill', args: BILL }, thoughtSignature: 'c2lnLTE=' }] });
    expect(a.toolResults([{ call: out.calls[0], content: 'ok', isError: false }])).toEqual([{ role: 'user', parts: [{ functionResponse: { name: 'create_bill', response: { output: 'ok' } } }] }]);
  });

  test('a blocked answer is a refusal; a quota 429 is provider_quota', async () => {
    handler = (_r, res) => sse(res, [data({ candidates: [{ content: { role: 'model', parts: [] }, finishReason: 'SAFETY', index: 0 }] })]);
    const a = ad();
    expect((await a.turn(turnInput([a.userMessage('x')], 'gemini-3.8-flash', []))).stop).toBe('refused');
    handler = (_r, res) => json(res, 429, { error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details.', status: 'RESOURCE_EXHAUSTED' } });
    const err = await a.turn(turnInput([a.userMessage('x')], 'gemini-3.8-flash', [])).catch((e) => e);
    expect(err).toBeInstanceOf(ProviderError);
    expect(err.code).toBe('provider_quota');
  });
});
