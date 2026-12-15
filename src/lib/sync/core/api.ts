import { ApiError, type ApiErrorCode, NetworkError, OfflineModeError } from './errors';
import type { Clock, FetchLike, ResponseLike, Sleep } from './ports';
import type { Item, MeResponse, PullResponse, PushItem, PushResult, UploadUrlResponse } from './types';
import { parseDownload, parseExport, parseMe, parsePull, parsePush, parseUpload } from './validate';

export type ApiConfig = {
  baseUrl: string;
  /** Gated fetch (see gate.ts). */
  fetch: FetchLike;
  /** The access token; `force` asks for a fresh one after a 401. */
  getToken: (force?: boolean) => Promise<string>;
  sleep?: Sleep;
  random?: () => number;
  now?: Clock;
  maxAttempts?: number;
  timeoutMs?: number;
};

const CODES: ApiErrorCode[] = ['bad_request', 'unauthorized', 'forbidden', 'not_found', 'too_large', 'quota', 'rate_limited', 'server'];

const defaultSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Typed client for backend/API.md. Retries network errors, 429 and 5xx; refreshes a 401 once. */
export class ApiClient {
  private readonly base: string;
  private readonly sleep: Sleep;
  private readonly random: () => number;
  private readonly attempts: number;

  constructor(private readonly config: ApiConfig) {
    this.base = config.baseUrl.replace(/\/+$/, '');
    this.sleep = config.sleep ?? defaultSleep;
    this.random = config.random ?? Math.random;
    this.attempts = config.maxAttempts ?? 4;
  }

  me(): Promise<MeResponse> {
    return this.call('GET', '/v1/me').then(parseMe);
  }

  pull(body: { cursor: string | null; collections?: string[]; limit?: number }): Promise<PullResponse> {
    return this.call('POST', '/v1/sync/pull', body).then(parsePull);
  }

  push(body: { deviceId: string; items: PushItem[] }): Promise<PushResult[]> {
    return this.call('POST', '/v1/sync/push', body).then((value) => parsePush(value, body.items.length));
  }

  uploadUrl(body: { sha256: string; size: number; contentType: string }): Promise<UploadUrlResponse> {
    return this.call('POST', '/v1/blobs/upload-url', body).then(parseUpload);
  }

  downloadUrl(key: string): Promise<string> {
    return this.call('POST', '/v1/blobs/download-url', { key }).then(parseDownload);
  }

  /** Everything the account holds, oldest change first (follows the export cursor to the end). */
  async exportAll(): Promise<Item[]> {
    const all: Item[] = [];
    let cursor = '';
    for (let page = 0; page < 1000; page += 1) {
      const path = cursor ? `/v1/export?cursor=${encodeURIComponent(cursor)}` : '/v1/export';
      const res = parseExport(await this.call('GET', path));
      all.push(...res.items);
      if (!res.hasMore || !res.cursor || res.cursor === cursor) break;
      cursor = res.cursor;
    }
    return all;
  }

  async deleteAccount(): Promise<void> {
    await this.call('DELETE', '/v1/me');
  }

  /** PUT to a presigned storage URL (no Authorization header: the URL is the credential). */
  async putBlob(url: string, headers: Record<string, string>, bytes: Uint8Array): Promise<void> {
    const res = await this.raw(url, { method: 'PUT', headers, body: bytes });
    if (!res.ok) throw new ApiError(res.status, res.status >= 500 ? 'server' : 'bad_request', 'Could not upload the file');
  }

  async getBlob(url: string): Promise<Uint8Array> {
    const res = await this.raw(url, { method: 'GET' });
    if (!res.ok) throw new ApiError(res.status, res.status === 404 ? 'not_found' : 'server', 'Could not download the file');
    return new Uint8Array(await res.arrayBuffer());
  }

  // ---- internals ------------------------------------------------------------------------

  private async raw(url: string, init: { method: string; headers?: Record<string, string>; body?: string | Uint8Array }) {
    let last: unknown;
    for (let attempt = 1; attempt <= this.attempts; attempt += 1) {
      try {
        const res = await this.withTimeout(url, init);
        if (res.status >= 500 || res.status === 429) {
          last = new ApiError(res.status, res.status === 429 ? 'rate_limited' : 'server', 'The server is busy');
        } else return res;
      } catch (error) {
        if (error instanceof OfflineModeError) throw error;
        last = error instanceof NetworkError ? error : new NetworkError();
      }
      if (attempt < this.attempts) await this.sleep(this.backoff(attempt));
    }
    throw last;
  }

  private async call(method: string, path: string, body?: unknown): Promise<unknown> {
    let forced = false;
    for (;;) {
      const token = await this.config.getToken(forced);
      const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await this.raw(`${this.base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.status === 401 && !forced) {
        forced = true;
        continue;
      }
      if (res.status === 204) return {};
      let payload: unknown = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }
      if (res.ok) return payload ?? {};
      throw toApiError(res, payload);
    }
  }

  private backoff(attempt: number) {
    const base = Math.min(8000, 500 * 2 ** (attempt - 1));
    return Math.round(base * (0.5 + this.random() * 0.5));
  }

  private async withTimeout(url: string, init: { method: string; headers?: Record<string, string>; body?: string | Uint8Array }) {
    const timeoutMs = this.config.timeoutMs ?? 30_000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new NetworkError('The request timed out')), timeoutMs);
    });
    try {
      return await Promise.race([this.config.fetch(url, init), timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

function toApiError(res: ResponseLike, payload: unknown): ApiError {
  const err = payload && typeof payload === 'object' ? (payload as { error?: { code?: unknown; message?: unknown } }).error : undefined;
  const code = typeof err?.code === 'string' && (CODES as string[]).includes(err.code) ? (err.code as ApiErrorCode) : statusToCode(res.status);
  const message = typeof err?.message === 'string' && err.message.length < 200 ? err.message : defaultMessage(code);
  return new ApiError(res.status, code, message);
}

function statusToCode(status: number): ApiErrorCode {
  if (status === 400) return 'bad_request';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 413) return 'too_large';
  if (status === 429) return 'rate_limited';
  return 'server';
}

function defaultMessage(code: ApiErrorCode) {
  switch (code) {
    case 'unauthorized':
      return 'Please sign in again';
    case 'quota':
      return 'Your cloud storage is full';
    case 'too_large':
      return 'That item is too large to store';
    case 'rate_limited':
      return 'Too many requests, try again in a moment';
    default:
      return 'Something went wrong on the server';
  }
}
