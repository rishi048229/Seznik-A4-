import { createSseParser, parseStreamEvent } from '@/lib/assistant/sse';
import type { AssistantErrorCode, ProviderId, Status, StreamEvent, Thread, ThreadDetail } from '@/lib/assistant/types';
import { errorParts } from '@/lib/sync/core/auth-client';
import { AuthError } from '@/lib/sync/core/errors';
import { mcpMockActive } from '~/lib/mcp/api';
import { readCloudConfig } from '~/lib/sync/config';
import { syncController } from '~/lib/sync/manager';

/**
 * The website's client for the Seznik Assistant (backend/ASSISTANT.md). Requests are signed with the same
 * session as cloud sync (one refresh at a time; a 401 asks for a fresh token once). The chat answer is a
 * server-sent event stream read with fetch + ReadableStream and parsed by the shared parser in
 * src/lib/assistant/sse.ts, so the phone app reads it the same way.
 *
 * In the dev server, `?mock=1` (the same switch as the MCP pages) swaps fetch for ./mock, which answers
 * with real Response objects and a real event stream, so the whole path including the parser is exercised.
 */

const TIMEOUT_MS = 30_000;

export class AssistantApiError extends Error {
  readonly status: number;
  readonly code: AssistantErrorCode;
  readonly retryAfterSec?: number;
  constructor(status: number, code: AssistantErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.name = 'AssistantApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

const KNOWN: readonly AssistantErrorCode[] = [
  'plan_required',
  'limit_reached',
  'rate_limited',
  'no_key',
  'thread_model_changed',
  'not_found',
  'bad_request',
  'assistant_off',
  'invalid_key',
  'provider_unreachable',
];

function codeFor(status: number, code: string): AssistantErrorCode {
  if ((KNOWN as readonly string[]).includes(code)) return code as AssistantErrorCode;
  if (status === 401) return 'unauthorized';
  if (status === 402) return 'plan_required';
  if (status === 404) return 'not_found';
  if (status === 429) return 'rate_limited';
  if (status === 400) return 'bad_request';
  if (status === 503) return 'assistant_off';
  return 'server';
}

async function errorFrom(res: Response): Promise<AssistantApiError> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  const parts = errorParts(payload);
  const raw = res.headers.get('retry-after');
  const wait = raw ? Number(raw) : NaN;
  return new AssistantApiError(res.status, codeFor(res.status, parts.code), parts.message ?? '', Number.isFinite(wait) && wait > 0 ? wait : undefined);
}

type Init = { body?: unknown; signal?: AbortSignal; accept?: string };

async function send(method: string, path: string, init: Init = {}): Promise<Response> {
  if (import.meta.env.DEV && mcpMockActive()) {
    const { mockFetch } = await import('./mock');
    return mockFetch(method, path, init.body, init.signal);
  }
  const config = readCloudConfig();
  if (!config) throw new AssistantApiError(503, 'assistant_off', 'Cloud is not set up on this site');
  const session = syncController().session;
  let forced = false;
  for (;;) {
    let token: string;
    try {
      token = await session.accessToken(forced);
    } catch (error) {
      if (error instanceof AuthError) throw new AssistantApiError(401, 'unauthorized', error.message);
      throw error;
    }
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: init.accept ?? 'application/json' };
    if (init.body !== undefined) headers['Content-Type'] = 'application/json';
    let res: Response;
    try {
      res = await fetch(`${config.apiUrl}${path}`, {
        method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: init.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch (error) {
      if (init.signal?.aborted) throw error;
      throw new AssistantApiError(0, 'network', 'Could not reach Seznik');
    }
    if (res.status === 401 && !forced) {
      forced = true;
      continue;
    }
    return res;
  }
}

async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await send(method, path, { body, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new AssistantApiError(0, 'network', 'The request timed out');
    throw error;
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw await errorFrom(res);
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch {
    throw new AssistantApiError(res.status, 'server', 'Unexpected reply from the server');
  }
}

/* ------------------------------------------------------------------ endpoints */

export const getStatus = () => json<Status>('GET', '/v1/assistant');

export const saveKey = (provider: ProviderId, key: string, model?: string) => json<Status>('PUT', '/v1/assistant/key', model ? { provider, key, model } : { provider, key });

export const setModel = (model: string) => json<Status>('PATCH', '/v1/assistant', { model });

export const removeKey = () => json<void>('DELETE', '/v1/assistant/key');

export async function listThreads(): Promise<Thread[]> {
  const r = await json<{ threads?: Thread[] }>('GET', '/v1/assistant/threads');
  return Array.isArray(r?.threads) ? r.threads : [];
}

export async function getThread(id: string): Promise<ThreadDetail> {
  const r = await json<ThreadDetail>('GET', `/v1/assistant/threads/${encodeURIComponent(id)}`);
  return { thread: r.thread, messages: Array.isArray(r.messages) ? r.messages.map((m) => ({ ...m, tools: m.tools ?? [], cards: m.cards ?? [], text: m.text ?? '' })) : [] };
}

export const deleteThread = (id: string) => json<void>('DELETE', `/v1/assistant/threads/${encodeURIComponent(id)}`);

/**
 * POST /v1/assistant/chat. Errors before the stream starts throw AssistantApiError (plan_required,
 * limit_reached, rate_limited, no_key, thread_model_changed, not_found, bad_request, assistant_off).
 * Every parsed event goes to onEvent; the promise settles when the stream ends. Aborting the signal stops
 * reading (the caller decides how a stopped answer looks).
 */
export async function chat(input: { threadId?: string; message: string }, opts: { signal?: AbortSignal; onEvent: (event: StreamEvent) => void }): Promise<void> {
  const body = input.threadId ? { threadId: input.threadId, message: input.message } : { message: input.message };
  const res = await send('POST', '/v1/assistant/chat', { body, signal: opts.signal, accept: 'text/event-stream' });
  if (!res.ok) throw await errorFrom(res);
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('text/event-stream') || !res.body) {
    // A 200 that is not a stream: treat a JSON error body like any other error.
    throw await errorFrom(res);
  }
  const parser = createSseParser((event, data) => {
    const parsed = parseStreamEvent(event, data);
    if (parsed) opts.onEvent(parsed);
  });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.end();
  } finally {
    reader.releaseLock();
  }
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException ? error.name === 'AbortError' : error instanceof Error && error.name === 'AbortError';
}
