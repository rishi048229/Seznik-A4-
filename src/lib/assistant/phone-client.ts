import { fetch as expoFetch } from 'expo/fetch';

import { createSseParser, parseStreamEvent } from '@/lib/assistant/sse';
import type { AssistantErrorCode, ProviderId, Status, StreamEvent, Thread, ThreadDetail } from '@/lib/assistant/types';
import { readCloudConfig } from '@/lib/sync/config';
import { errorParts } from '@/lib/sync/core/auth-client';
import { syncController } from '@/lib/sync/manager';

/**
 * The phone's client for backend/ASSISTANT.md. Same access token and refresh as the rest of the API
 * (the sync controller's session). Only in Cloud mode: in "This phone only" nothing is sent.
 *
 * The chat reply is a server-sent event stream. React Native's global fetch cannot stream a body, so
 * this uses `fetch` from 'expo/fetch' (Expo SDK 58: `response.body.getReader()`, AbortSignal supported).
 */

/** A refused or failed assistant request, with the server's code. */
export class AssistantError extends Error {
  readonly status: number;
  readonly code: AssistantErrorCode | (string & {});
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AssistantError';
    this.status = status;
    this.code = code;
  }
}

/** The code of any error from this client ('network' for anything else). */
export function errorCode(error: unknown): string {
  return error instanceof AssistantError ? error.code : 'network';
}

const TIMEOUT_MS = 30_000;
/** Saving a key lists the provider's models first: allow longer. */
const KEY_TIMEOUT_MS = 45_000;

function base(): string {
  const config = readCloudConfig();
  if (!config) throw new AssistantError(0, 'not_configured', 'Cloud is not set up in this build.');
  return config.apiUrl;
}

/** Signed in with Cloud on: the assistant can be reached. */
export function assistantReachable(): boolean {
  const c = syncController();
  return c.isConfigured() && c.getSnapshot().mode === 'cloud' && c.session.isSignedIn();
}

function requireCloud() {
  const c = syncController();
  if (!c.isConfigured()) throw new AssistantError(0, 'not_configured', 'Cloud is not set up in this build.');
  if (c.getSnapshot().mode !== 'cloud' || !c.session.isSignedIn()) throw new AssistantError(401, 'unauthorized', 'Sign in to use the assistant.');
}

async function token(force: boolean): Promise<string> {
  try {
    return await syncController().session.accessToken(force);
  } catch {
    throw new AssistantError(401, 'unauthorized', 'Sign in again to use the assistant.');
  }
}

function isAbort(error: unknown) {
  return !!error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError';
}

type Init = { method: string; body?: unknown; accept: string; signal?: AbortSignal; timeoutMs?: number };

/** One request with the bearer token; a 401 refreshes the token once and tries again. */
async function send(path: string, init: Init) {
  requireCloud();
  const url = `${base()}${path}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const auth = await token(attempt > 0);
    const headers: Record<string, string> = { Authorization: `Bearer ${auth}`, Accept: init.accept };
    if (init.body !== undefined) headers['Content-Type'] = 'application/json';
    // JSON calls get a timeout. A chat stream may run for minutes: it gets the caller's signal (Stop) as is,
    // so aborting it later also ends the body being read.
    const timer = init.timeoutMs ? new AbortController() : null;
    const timeout = timer ? setTimeout(() => timer.abort(), init.timeoutMs) : undefined;
    let res: Awaited<ReturnType<typeof expoFetch>>;
    try {
      res = await expoFetch(url, {
        method: init.method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: timer?.signal ?? init.signal,
      });
    } catch (error) {
      if (init.signal?.aborted) throw error;
      if (isAbort(error) || timer?.signal.aborted) throw new AssistantError(0, 'network', 'The server took too long to answer. Try again.');
      throw new AssistantError(0, 'network', 'No internet connection. Try again when you are online.');
    } finally {
      if (timeout) clearTimeout(timeout);
    }
    if (res.status === 401 && attempt === 0) continue;
    return res;
  }
  throw new AssistantError(401, 'unauthorized', 'Sign in again to use the assistant.');
}

async function failure(res: { status: number; json: () => Promise<unknown> }): Promise<AssistantError> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  const parts = errorParts(payload);
  const code = parts.code || statusCode(res.status);
  return new AssistantError(res.status, code, parts.message && parts.message.length < 300 ? parts.message : '');
}

function statusCode(status: number): string {
  if (status === 400) return 'bad_request';
  if (status === 401) return 'unauthorized';
  if (status === 402) return 'plan_required';
  if (status === 404) return 'not_found';
  if (status === 429) return 'rate_limited';
  if (status === 503) return 'assistant_off';
  return 'server';
}

async function json<T>(path: string, method = 'GET', body?: unknown, timeoutMs = TIMEOUT_MS): Promise<T> {
  const res = await send(path, { method, body, accept: 'application/json', timeoutMs });
  if (!res.ok) throw await failure(res);
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch {
    throw new AssistantError(502, 'server', 'Unexpected reply from the server.');
  }
}

// ---- endpoints ---------------------------------------------------------------------------------

export function getStatus(): Promise<Status> {
  return json<Status>('/v1/assistant');
}

export function saveKey(body: { provider: ProviderId; key: string; model?: string }): Promise<Status> {
  return json<Status>('/v1/assistant/key', 'PUT', body, KEY_TIMEOUT_MS);
}

export function setModel(model: string): Promise<Status> {
  return json<Status>('/v1/assistant', 'PATCH', { model });
}

export async function removeKey(): Promise<void> {
  await json<void>('/v1/assistant/key', 'DELETE');
}

export async function listThreads(): Promise<Thread[]> {
  const res = await json<{ threads?: Thread[] }>('/v1/assistant/threads');
  return Array.isArray(res?.threads) ? res.threads : [];
}

export function getThread(id: string): Promise<ThreadDetail> {
  return json<ThreadDetail>(`/v1/assistant/threads/${encodeURIComponent(id)}`);
}

export async function deleteThread(id: string): Promise<void> {
  await json<void>(`/v1/assistant/threads/${encodeURIComponent(id)}`, 'DELETE');
}

/**
 * Sends one message and calls `onEvent` for every stream event, in order. Resolves when the stream ends
 * (after `done` or `error`, or when the server closes it). Throws AssistantError when the request is refused
 * before the stream starts (plan_required, limit_reached, thread_model_changed, ...), an AbortError when
 * `signal` aborts, and AssistantError('network') when the connection breaks.
 */
export async function streamChat(input: { threadId?: string | null; message: string; signal: AbortSignal; onEvent: (event: StreamEvent) => void }): Promise<void> {
  const body = { ...(input.threadId ? { threadId: input.threadId } : {}), message: input.message };
  const res = await send('/v1/assistant/chat', { method: 'POST', body, accept: 'text/event-stream', signal: input.signal });
  if (!res.ok) throw await failure(res);
  const reader = res.body?.getReader();
  if (!reader) throw new AssistantError(502, 'server', 'The server did not stream an answer.');
  const decoder = new TextDecoder();
  const parser = createSseParser((name, data) => {
    const event = parseStreamEvent(name, data);
    if (event) input.onEvent(event);
  });
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.end();
  } catch (error) {
    if (input.signal.aborted || isAbort(error)) throw error;
    throw new AssistantError(0, 'network', 'The connection dropped while the answer was coming in.');
  } finally {
    reader.releaseLock?.();
  }
}
