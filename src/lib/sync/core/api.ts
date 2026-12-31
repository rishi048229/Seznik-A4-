import { errorParts, retryAfter } from './auth-client';
import { ApiError, type ApiErrorCode, NetworkError, OfflineModeError } from './errors';
import type { Clock, FetchLike, ResponseLike, Sleep } from './ports';
import type { AccountActivity, BillingInfo, BillingOrder, BillingPeriod, AuthSessionTokens, DeviceInfo, DevicePrinter, Item, MeResponse, OwnerProof, PullResponse, PushItem, PushResult, UploadUrlResponse } from './types';
import { parsePrintJob, parsePrintJobs, type PrintJob, type PrintJobStatus } from './print-jobs';
import { parseActivity, parseAuthSession, parseDevices, parseDownload, parseExport, parseMe, parsePull, parsePush, parseTicket, parseUpload } from './validate';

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

const CODES: ApiErrorCode[] = [
  'bad_request',
  'unauthorized',
  'forbidden',
  'not_found',
  'too_large',
  'quota',
  'rate_limited',
  'plan_required',
  'resync_required',
  'email_not_verified',
  'wrong_password',
  'conflict',
  'not_uploaded',
  'bad_transition',
  'taken',
  'expired',
  'sms_not_configured',
  'google_not_configured',
  'server',
];

/** A Retry-After up to this long is waited out inside one call; a longer one is handed to the caller. */
const SHORT_WAIT_SEC = 5;

const defaultSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reading an answer's body (a 16 MB PDF on a slow connection takes a while; a dead connection must still end). */
const BODY_TIMEOUT_MS = 5 * 60_000;
/** Uploads get extra time for their size, down to about 50 KB per second. */
const UPLOAD_BYTES_PER_MS = 50;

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

  pull(body: { cursor: string | null; collections?: string[]; limit?: number; deviceId?: string }): Promise<PullResponse> {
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

  // ---- print from anywhere (API.md "Print jobs") -----------------------------------------

  async confirmBlob(key: string): Promise<void> {
    await this.call('POST', '/v1/blobs/confirm', { key });
  }

  createPrintJob(body: { id?: string; deviceId: string; deviceName?: string; targetDevice?: string; title: string; pageCount: number; copies?: number; pdf: string }): Promise<PrintJob> {
    return this.call('POST', '/v1/print-jobs', body).then(parsePrintJob);
  }

  listPrintJobs(query: { status?: 'open' | 'recent'; forDevice?: string } = {}): Promise<PrintJob[]> {
    // Built by hand: React Native's URLSearchParams is incomplete.
    const tail = [query.status ? `status=${query.status}` : '', query.forDevice ? `forDevice=${encodeURIComponent(query.forDevice)}` : ''].filter(Boolean).join('&');
    return this.call('GET', `/v1/print-jobs${tail ? `?${tail}` : ''}`).then(parsePrintJobs);
  }

  getPrintJob(id: string): Promise<PrintJob> {
    return this.call('GET', `/v1/print-jobs/${encodeURIComponent(id)}`).then(parsePrintJob);
  }

  updatePrintJob(id: string, body: { deviceId: string; status: PrintJobStatus; error?: string }): Promise<PrintJob> {
    return this.call('PATCH', `/v1/print-jobs/${encodeURIComponent(id)}`, body).then(parsePrintJob);
  }

  /** A download URL for a print job's PDF. The local dev server hands out http URLs on its own host. */
  async printPdfUrl(key: string): Promise<string> {
    const value = (await this.call('POST', '/v1/blobs/download-url', { key })) as { url?: unknown };
    const url = typeof value?.url === 'string' ? value.url : '';
    const devHttp = /^http:\/\//i.test(this.base) && url.startsWith(this.base.replace(/\/v1.*$/, ''));
    if (!/^https:\/\//i.test(url) && !devHttp) throw new ApiError(502, 'invalid_response', 'Unexpected reply from the server (url)');
    return url;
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

  async deleteAccount(proof: OwnerProof): Promise<void> {
    await this.call('DELETE', '/v1/me', proof);
  }

  // ---- signed-in account calls ----------------------------------------------------------

  /** A short-lived, single-use ticket for the realtime socket. */
  streamTicket(deviceId: string): Promise<string> {
    return this.call('POST', '/v1/stream-ticket', { deviceId }).then(parseTicket);
  }

  /** Tells the server this install exists and how far it has read. Failures never matter to the caller. */
  async registerDevice(body: { deviceId: string; platform: string; name?: string; appVersion?: string; lastPulledSeq?: number }): Promise<void> {
    await this.call('PUT', '/v1/devices/me', body);
  }

  async reportPrinter(body: { deviceId: string; printer: DevicePrinter | null; auto: boolean }): Promise<void> {
    await this.call('PUT', '/v1/devices/me/printer', body);
  }

  /** The plan's end and the payments of this account. */
  billing(): Promise<BillingInfo> {
    return this.call('GET', '/v1/billing/me') as Promise<BillingInfo>;
  }

  /** Website only: the app sells Plus through Google Play. */
  billingOrder(period: BillingPeriod): Promise<BillingOrder> {
    return this.call('POST', '/v1/billing/subscribe', { period }) as Promise<BillingOrder>;
  }

  billingConfirm(body: { subscriptionId: string; paymentId: string; signature: string }): Promise<{ status: 'active' | 'pending' }> {
    return this.call('POST', '/v1/billing/confirm', body) as Promise<{ status: 'active' | 'pending' }>;
  }

  /** Stops autopay; the plan stays until the end of the paid time. */
  billingCancel(): Promise<{ until: number | null }> {
    return this.call('POST', '/v1/billing/cancel', {}) as Promise<{ until: number | null }>;
  }

  activity(): Promise<AccountActivity[]> {
    return this.call('GET', '/v1/auth/activity').then(parseActivity);
  }

  signOutOthers(body: { deviceId: string; platform: string; deviceName?: string }): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/devices/sign-out-others', body).then(parseAuthSession);
  }

  devices(): Promise<DeviceInfo[]> {
    return this.call('GET', '/v1/auth/devices').then(parseDevices);
  }

  async revokeDevice(deviceId: string): Promise<void> {
    await this.call('DELETE', `/v1/auth/devices/${encodeURIComponent(deviceId)}`);
  }

  /** Ends every session of this account at once (this device too). */
  async logoutAll(): Promise<void> {
    await this.call('POST', '/v1/auth/logout-all');
  }

  /** The server signs every other device out and returns a fresh session for this one. */
  /** Sends a code to the account's own email or phone. Returns where it went, masked ("r•••@gmail.com"). */
  async sendConfirmCode(): Promise<{ channel: 'email' | 'sms'; to: string }> {
    const value = (await this.call('POST', '/v1/auth/confirm/start')) as { channel?: unknown; to?: unknown };
    return { channel: value?.channel === 'sms' ? 'sms' : 'email', to: typeof value?.to === 'string' ? value.to : '' };
  }

  changePassword(body: { currentPassword?: string; code?: string; newPassword: string; deviceId: string; platform: string }): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/change-password', body).then(parseAuthSession);
  }

  /** PUT to a presigned storage URL (no Authorization header: the URL is the credential). */
  async putBlob(url: string, headers: Record<string, string>, bytes: Uint8Array): Promise<void> {
    const res = await this.raw(url, { method: 'PUT', headers, body: bytes });
    if (!res.ok) throw new ApiError(res.status, res.status >= 500 ? 'server' : 'bad_request', 'Could not upload the file');
  }

  async getBlob(url: string): Promise<Uint8Array> {
    const res = await this.raw(url, { method: 'GET' });
    if (!res.ok) throw new ApiError(res.status, res.status === 404 ? 'not_found' : 'server', 'Could not download the file');
    return new Uint8Array(await this.timed(() => res.arrayBuffer(), BODY_TIMEOUT_MS));
  }

  // ---- internals ------------------------------------------------------------------------

  private async raw(url: string, init: { method: string; headers?: Record<string, string>; body?: string | Uint8Array }) {
    let last: unknown;
    for (let attempt = 1; attempt <= this.attempts; attempt += 1) {
      try {
        const res = await this.withTimeout(url, init);
        if (res.status === 429) {
          const wait = retryAfter(res);
          last = new ApiError(429, 'rate_limited', 'The server is busy', wait);
          // A long wait is the caller's to schedule (the sync engine backs off); only a short one is worth sleeping through.
          if (wait !== undefined && wait > SHORT_WAIT_SEC) throw last;
          if (attempt < this.attempts && wait !== undefined) {
            await this.sleep(wait * 1000);
            continue;
          }
        } else if (res.status >= 500) {
          last = new ApiError(res.status, 'server', 'The server is busy');
        } else return res;
      } catch (error) {
        if (error instanceof OfflineModeError || error === last) throw error;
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
        payload = await this.timed(() => res.json(), this.config.timeoutMs ?? 30_000);
      } catch (error) {
        if (error instanceof NetworkError) throw error;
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
    const size = init.body instanceof Uint8Array ? init.body.length : 0;
    return this.timed(() => this.config.fetch(url, init), (this.config.timeoutMs ?? 30_000) + Math.ceil(size / UPLOAD_BYTES_PER_MS));
  }

  private async timed<T>(work: () => Promise<T>, timeoutMs: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new NetworkError('The request timed out')), timeoutMs);
    });
    try {
      return await Promise.race([work(), timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

function toApiError(res: ResponseLike, payload: unknown): ApiError {
  const err = errorParts(payload);
  const code = (CODES as string[]).includes(err.code) ? (err.code as ApiErrorCode) : statusToCode(res.status);
  const message = err.message && err.message.length < 200 ? err.message : defaultMessage(code);
  return new ApiError(res.status, code, message, retryAfter(res));
}

function statusToCode(status: number): ApiErrorCode {
  if (status === 400) return 'bad_request';
  if (status === 401) return 'unauthorized';
  if (status === 402) return 'plan_required';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 413) return 'too_large';
  if (status === 429) return 'rate_limited';
  if (status === 503) return 'server';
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
