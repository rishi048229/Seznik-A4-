/**
 * Tests for the cloud-sync core, run with:  npx tsx scripts/sync/check.ts
 * They talk to an in-memory fake of backend/API.md (sign-in, sync and the realtime channel), so no network is
 * used. The real server is exercised by scripts/sync/e2e.ts.
 */
import { createHash, randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import path from 'node:path';

import {
  ApiClient,
  ApiError,
  AuthError,
  StreamClient,
  authErrorFrom,
  buildGoogleRequest,
  getGoogleIdToken,
  jwtPayload,
  maskEmail,
  parseGoogleReturn,
  passwordProblem,
  streamUrl,
  type Scheduler,
  type SocketLike,
  type BlobPort,
  type CollectionAdapter,
  type CloudConfig,
  type Collection,
  type ConflictInfo,
  type CryptoPort,
  type FetchLike,
  type Item,
  type KeyValue,
  NetworkError,
  OfflineModeError,
  type ResponseLike,
  type SecureStorage,
  SyncController,
  base64ToBytes,
  bytesToBase64,
  bytesToBase64Url,
  kvKeyToItem,
  itemIdToKvKey,
  normalizeEmail,
  normalizePhone,
  parsePrintJob,
  parsePrintJobs,
  printJobPlan,
  UPDATE_APP_REASON,
  utf8Bytes,
  utf8Decode,
  nextGate,
  SIGNED_OUT_ROUTES,
} from '../../src/lib/sync/core';
import { SIGNED_IN_ROUTES } from '../../src/lib/app-routes';
import { rememberedDesign } from '../../src/lib/canvas/plan';
import { accountUsage, offlineUsage } from '../../src/lib/convert/usage';
import { UNLIMITED } from '../../src/lib/plan';

// ---- tiny test runner -------------------------------------------------------------------

let failures = 0;
let count = 0;
const tests: { name: string; run: () => Promise<void> }[] = [];
function test(name: string, run: () => Promise<void>) {
  tests.push({ name, run });
}
function ok(cond: unknown, message: string) {
  if (!cond) throw new Error(`assertion failed: ${message}`);
}
function eq<T>(actual: T, expected: T, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
async function rejects(promise: Promise<unknown>, type: new (...a: never[]) => Error, message: string) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof type) return;
    throw new Error(`${message}: threw ${(error as Error).name} instead of ${type.name}`);
  }
  throw new Error(`${message}: did not throw`);
}

// ---- fakes: storage, crypto, blobs --------------------------------------------------------

class MemKv implements KeyValue, SecureStorage {
  readonly map = new Map<string, string>();
  async get(key: string) {
    return this.map.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.map.set(key, value);
  }
  async remove(key: string) {
    this.map.delete(key);
  }
}

const crypto: CryptoPort = {
  randomBytes: (n) => new Uint8Array(randomBytes(n)),
  sha256: async (bytes) => new Uint8Array(createHash('sha256').update(bytes).digest()),
};

class MemBlobs implements BlobPort {
  readonly files = new Map<string, Uint8Array>();
  readonly cache = new Map<string, string>();
  async read(uri: string) {
    const bytes = this.files.get(uri);
    return bytes ? { bytes, contentType: 'image/png' } : null;
  }
  async cached(key: string) {
    return this.cache.get(key) ?? null;
  }
  async save(key: string, bytes: Uint8Array) {
    const uri = `file:///cache/${key.replace('/', '_')}.png`;
    this.files.set(uri, bytes);
    this.cache.set(key, uri);
    return uri;
  }
}

class MemAdapter implements CollectionAdapter {
  readonly data = new Map<string, unknown>();
  writes = 0;
  constructor(
    readonly collection: Collection,
    private readonly copy = false
  ) {}
  handles() {
    return true;
  }
  async list() {
    return [...this.data.keys()];
  }
  async read(id: string) {
    return this.data.has(id) ? JSON.parse(JSON.stringify(this.data.get(id))) : null;
  }
  async write(id: string, value: unknown) {
    this.writes += 1;
    this.data.set(id, value);
  }
  async remove(id: string) {
    this.data.delete(id);
  }
  copyForConflict(id: string, local: unknown) {
    if (!this.copy) return null;
    const v = local as { title?: string };
    return { id: `${id}-copy`, data: { ...v, title: `${v.title ?? ''} (copy from this device)` }, title: v.title };
  }
}

// ---- fake backend (the /v1/auth/* sign-in and the sync API) ---------------------------------

function jwt(payload: Record<string, unknown>) {
  const enc = (o: unknown) => bytesToBase64Url(utf8Bytes(JSON.stringify(o)));
  return `${enc({ alg: 'none' })}.${enc(payload)}.sig`;
}

type StoredItem = Item & { rev: number };
type Plan = 'free' | 'plus' | 'business';
type Account = { sub: string; email?: string; phone?: string; password?: string; verified: boolean; code: string };
type RefreshRecord = { sub: string; deviceId: string; family: string; used: boolean; revoked: boolean };

class FakeCloud {
  users = new Map<string, { items: Map<string, StoredItem>; seq: number; blobs: Map<string, Uint8Array> }>();
  tokens = new Map<string, { sub: string; exp: number }>();
  refresh = new Map<string, RefreshRecord>();
  accounts = new Map<string, Account>();
  plans = new Map<string, Plan>();
  lapsed = new Set<string>();
  devices = new Map<string, Map<string, { platform: string; name?: string; lastPulledSeq?: number }>>();
  now = 1_000_000;
  accessTtlSec = 3600;
  failNext = 0;
  log: string[] = [];
  bodies: { path: string; body: Record<string, unknown> }[] = [];
  refreshCalls = 0;
  uploads = 0;
  deleted: string[] = [];
  rejectOnce: string | null = null;
  poisonId: string | null = null;
  rateLimit = 0;
  /** Retry-After seconds sent with the next 429s. */
  retryAfter = 0;
  googleOn = true;
  smsOn = true;
  /** Pull with a cursor older than this answers 409 resync_required once. */
  resyncBelow = 0;
  /** Sign-in calls that answer 429. */
  authLimited = 0;
  tickets = new Set<string>();
  seq = 0;
  refreshDelayFail = 0;

  fetch: FetchLike = async (url, init) => {
    if (this.failNext > 0) {
      this.failNext -= 1;
      throw new Error('connection reset');
    }
    const method = init?.method ?? 'GET';
    this.log.push(`${method} ${url}`);
    if (url.startsWith('https://s3.fake/')) return this.s3(url, method, init?.body);
    return this.api(url, method, init);
  };

  private res(status: number, body: unknown, bytes?: Uint8Array, headers: Record<string, string> = {}): ResponseLike {
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
      json: async () => body,
      text: async () => JSON.stringify(body),
      arrayBuffer: async () => (bytes ?? new Uint8Array()).slice().buffer as ArrayBuffer,
    };
  }

  private err(status: number, code: string, message: string, headers?: Record<string, string>) {
    return this.res(status, { error: { code, message } }, undefined, headers);
  }

  addAccount(username: string, password: string | undefined, verified = true) {
    const sub = `sub-${this.accounts.size + 1}`;
    const isPhone = username.startsWith('+');
    this.accounts.set(username, { sub, email: isPhone ? undefined : username, phone: isPhone ? username : undefined, password, verified, code: '123456' });
    if (!this.plans.has(sub)) this.plans.set(sub, 'plus');
    return sub;
  }

  /** The plan of the (first) account with this email. */
  setPlan(email: string, plan: Plan) {
    this.plans.set(this.accounts.get(email)!.sub, plan);
  }

  private session(acct: Account, deviceId: string, family?: string) {
    const access = `acc_${acct.sub}_${this.tokens.size}`;
    this.tokens.set(access, { sub: acct.sub, exp: this.now + this.accessTtlSec * 1000 });
    const refresh = `ref_${acct.sub}_${this.refresh.size}`;
    this.refresh.set(refresh, { sub: acct.sub, deviceId, family: family ?? refresh, used: false, revoked: false });
    let list = this.devices.get(acct.sub);
    if (!list) this.devices.set(acct.sub, (list = new Map()));
    if (!list.has(deviceId)) list.set(deviceId, { platform: 'android' });
    return { accessToken: access, refreshToken: refresh, expiresIn: this.accessTtlSec, user: { id: acct.sub, email: acct.email ?? null, phone: acct.phone ?? null, plan: this.plans.get(acct.sub) ?? 'free', displayName: null } };
  }

  private auth(path: string, method: string, body: Record<string, unknown>, init: { headers?: Record<string, string> } | undefined): ResponseLike | null {
    if (!path.startsWith('/v1/auth/')) return null;
    if (this.authLimited > 0 && path !== '/v1/auth/config') {
      this.authLimited -= 1;
      return this.err(429, 'rate_limited', 'Too many requests, slow down', { 'retry-after': '120' });
    }
    const deviceId = String(body.deviceId ?? '');
    const bad = (message = 'Invalid request') => this.err(400, 'bad_request', message);
    switch (path) {
      case '/v1/auth/config':
        return this.res(200, { email: true, google: this.googleOn, phone: this.smsOn });
      case '/v1/auth/signup': {
        const email = String(body.email);
        if (String(body.password).length < 8) return bad('Use at least 8 characters for the password');
        if (!this.accounts.has(email)) this.addAccount(email, String(body.password), false);
        return this.res(202, { status: 'verify_required' });
      }
      case '/v1/auth/resend-verification':
        return this.res(202, { status: 'sent' });
      case '/v1/auth/verify-email': {
        const a = this.accounts.get(String(body.email));
        if (!a || a.code !== body.code || a.password !== body.password) return bad('That code is not right or has expired');
        a.verified = true;
        return this.res(200, this.session(a, deviceId));
      }
      case '/v1/auth/login': {
        const a = this.accounts.get(String(body.identifier));
        if (!a || a.password !== body.password) return this.err(401, 'unauthorized', 'Wrong email, phone number or password');
        if (!a.verified) return this.err(403, 'email_not_verified', 'Verify your email first. We can send the code again.');
        return this.res(200, this.session(a, deviceId));
      }
      case '/v1/auth/forgot-password':
        return this.res(202, { status: 'sent' });
      case '/v1/auth/reset-password': {
        const a = this.accounts.get(String(body.email));
        if (!a || a.code !== body.code) return bad('That code is not right or has expired');
        if (String(body.newPassword).length < 8) return bad('Use at least 8 characters for the password');
        a.password = String(body.newPassword);
        for (const r of this.refresh.values()) if (r.sub === a.sub) r.revoked = true;
        return this.res(204, null);
      }
      case '/v1/auth/google': {
        if (!this.googleOn) return this.err(503, 'google_not_configured', 'Google sign-in is not set up');
        const payload = jwtPayload(String(body.idToken));
        if (!payload || typeof payload.email !== 'string') return this.err(401, 'unauthorized', 'Google sign-in failed');
        const a = this.accounts.get(payload.email) ?? this.accounts.get((this.addAccount(payload.email, undefined), payload.email))!;
        return this.res(200, this.session(a, deviceId));
      }
      case '/v1/auth/phone/start':
        if (!this.smsOn) return this.err(503, 'sms_not_configured', 'Phone sign-in is not available right now');
        return this.res(202, { status: 'sent' });
      case '/v1/auth/phone/verify': {
        if (body.code !== '123456') return bad('That code is not right or has expired');
        const phone = String(body.phone);
        const a = this.accounts.get(phone) ?? this.accounts.get((this.addAccount(phone, undefined), phone))!;
        return this.res(200, this.session(a, deviceId));
      }
      case '/v1/auth/refresh': {
        this.refreshCalls += 1;
        if (this.refreshDelayFail > 0) {
          this.refreshDelayFail -= 1;
          return this.err(503, 'server', 'down');
        }
        const r = this.refresh.get(String(body.refreshToken));
        if (!r || r.revoked) return this.err(401, 'unauthorized', 'Your session ended. Sign in again.');
        if (r.used || r.deviceId !== deviceId) {
          // A used token coming back means a copy leaked: the whole chain is signed out.
          for (const x of this.refresh.values()) if (x.family === r.family) x.revoked = true;
          return this.err(401, 'unauthorized', 'Your session ended. Sign in again.');
        }
        r.used = true;
        const acct = [...this.accounts.values()].find((x) => x.sub === r.sub)!;
        return this.res(200, this.session(acct, r.deviceId, r.family));
      }
      case '/v1/auth/logout': {
        const r = this.refresh.get(String(body.refreshToken));
        if (r) r.revoked = true;
        return this.res(204, null);
      }
      default:
        break;
    }
    // Bearer routes
    const token = this.tokens.get((init?.headers?.Authorization ?? '').replace('Bearer ', ''));
    if (!token || token.exp < this.now) return this.err(401, 'unauthorized', 'no');
    if (path === '/v1/auth/logout-all') {
      for (const r of this.refresh.values()) if (r.sub === token.sub) r.revoked = true;
      for (const [k, t] of this.tokens) if (t.sub === token.sub) this.tokens.delete(k);
      return this.res(204, null);
    }
    if (path === '/v1/auth/change-password') {
      const a = [...this.accounts.values()].find((x) => x.sub === token.sub)!;
      if (a.password && a.password !== body.currentPassword) return this.err(403, 'wrong_password', 'Your current password is not right');
      a.password = String(body.newPassword);
      for (const r of this.refresh.values()) if (r.sub === a.sub) r.revoked = true;
      return this.res(200, this.session(a, deviceId));
    }
    if (path === '/v1/auth/devices' && method === 'GET') {
      const list = [...(this.devices.get(token.sub) ?? new Map()).entries()].map(([id, d]) => ({ deviceId: id, platform: d.platform, name: d.name ?? null, createdAt: 1, lastSeenAt: 2 }));
      return this.res(200, { devices: list });
    }
    const del = /^\/v1\/auth\/devices\/(.+)$/.exec(path);
    if (del && method === 'DELETE') {
      const id = decodeURIComponent(del[1]);
      this.devices.get(token.sub)?.delete(id);
      for (const r of this.refresh.values()) if (r.sub === token.sub && r.deviceId === id) r.revoked = true;
      return this.res(204, null);
    }
    return this.err(404, 'not_found', 'no');
  }

  private user(sub: string) {
    let u = this.users.get(sub);
    if (!u) {
      u = { items: new Map(), seq: 0, blobs: new Map() };
      this.users.set(sub, u);
    }
    return u;
  }

  private s3(url: string, method: string, body: unknown): ResponseLike {
    const m = /^https:\/\/s3\.fake\/(put|get)\/([^/]+)\/(.+)$/.exec(url);
    if (!m) return this.res(404, {});
    const u = this.user(m[2]);
    if (method === 'PUT') {
      this.uploads += 1;
      u.blobs.set(decodeURIComponent(m[3]), body as Uint8Array);
      return this.res(200, {});
    }
    const bytes = u.blobs.get(decodeURIComponent(m[3]));
    return bytes ? this.res(200, {}, bytes) : this.res(404, {});
  }

  private api(url: string, method: string, init: { headers?: Record<string, string>; body?: unknown } | undefined): ResponseLike {
    const path = url.replace('https://api.fake', '').split('?')[0];
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    this.bodies.push({ path, body });
    const authed = this.auth(path, method, body, init);
    if (authed) return authed;
    const auth = init?.headers?.Authorization ?? '';
    const token = this.tokens.get(auth.replace('Bearer ', ''));
    if (!token || token.exp < this.now) return this.err(401, 'unauthorized', 'no');
    const u = this.user(token.sub);
    const plan = this.plans.get(token.sub) ?? 'free';
    const open = path === '/v1/me' || path === '/v1/export';
    if (!open && plan === 'free') return this.err(402, 'plan_required', 'Cloud sync needs a paid plan');
    if (this.lapsed.has(token.sub) && (path === '/v1/sync/push' || path === '/v1/blobs/upload-url')) return this.err(402, 'plan_required', 'Your plan has ended');
    if (path === '/v1/stream-ticket') {
      const ticket = `tk_${this.tickets.size + 1}`;
      this.tickets.add(ticket);
      return this.res(200, { ticket, expiresIn: 60 });
    }
    if (path === '/v1/devices/me' && method === 'PUT') {
      const d = this.devices.get(token.sub)?.get(String(body.deviceId));
      if (d) d.lastPulledSeq = Number(body.lastPulledSeq);
      return this.res(200, { ok: true });
    }
    if (path === '/v1/me' && method === 'GET') {
      return this.res(200, { userId: token.sub, plan, planStatus: plan === 'free' ? (this.lapsed.has(token.sub) ? 'lapsed' : 'free') : this.lapsed.has(token.sub) ? 'lapsed' : 'active', usage: { items: u.items.size, bytes: 10, quotaBytes: 1000 } });
    }
    if (path === '/v1/me' && method === 'DELETE') {
      if (!body.password && !body.code) return this.err(403, 'confirm_required', 'Confirm it is you');
      this.users.delete(token.sub);
      this.deleted.push(token.sub);
      return this.res(204, null);
    }
    if (path === '/v1/export') {
      const after = Number(decodeURIComponent(/cursor=([^&]+)/.exec(url)?.[1] ?? '0'));
      const all = [...u.items.values()].filter((i) => i.seq > after).sort((a, b) => a.seq - b.seq);
      const page = all.slice(0, 2);
      return this.res(200, { items: page, cursor: String(page.length ? page[page.length - 1].seq : after), hasMore: all.length > 2 });
    }
    if (path === '/v1/sync/pull') {
      const after = body.cursor ? Number(body.cursor) : 0;
      if (this.resyncBelow > 0 && body.cursor && after < this.resyncBelow) {
        this.resyncBelow = 0;
        return this.err(409, 'resync_required', 'Your copy is too old; pull everything again');
      }
      const limit = Math.min(200, Number(body.limit ?? 100));
      const all = [...u.items.values()].filter((i) => i.seq > after).sort((a, b) => a.seq - b.seq);
      const page = all.slice(0, limit);
      return this.res(200, { items: page, cursor: String(page.length ? page[page.length - 1].seq : after), hasMore: all.length > limit });
    }
    if (path === '/v1/sync/push') {
      if (this.rateLimit > 0) {
        this.rateLimit -= 1;
        return this.err(429, 'rate_limited', 'slow down', this.retryAfter ? { 'retry-after': String(this.retryAfter) } : undefined);
      }
      if (this.rejectOnce) {
        const reason = this.rejectOnce;
        this.rejectOnce = null;
        const list = (body.items as { collection: Collection; id: string }[]).map((p) => ({ collection: p.collection, id: p.id, status: 'rejected', reason }));
        return this.res(200, { results: list });
      }
      const sent = body.items as { id: string }[];
      const badIndex = sent.findIndex((p) => !/^[A-Za-z0-9_:.-]{1,64}$/.test(p.id) || p.id === this.poisonId);
      if (badIndex >= 0) {
        return this.res(400, { error: { code: 'bad_request', message: `Invalid request (items.${badIndex}.id: invalid_format)` } });
      }
      const items = body.items as { collection: Collection; id: string; baseRev?: number; updatedAt: number; deleted?: boolean; data?: unknown; blobs?: string[] }[];
      const results = items.map((p) => {
        const k = `${p.collection}/${p.id}`;
        const cur = u.items.get(k);
        if (cur && (p.baseRev ?? 0) !== cur.rev && !(p.updatedAt > cur.updatedAt)) {
          return { collection: p.collection, id: p.id, status: 'conflict', serverItem: cur };
        }
        if (cur && cur.deviceId === body.deviceId && cur.updatedAt === p.updatedAt) {
          return { collection: p.collection, id: p.id, status: 'ok', rev: cur.rev, seq: cur.seq };
        }
        u.seq += 1;
        const next: StoredItem = {
          collection: p.collection,
          id: p.id,
          rev: (cur?.rev ?? 0) + 1,
          seq: u.seq,
          updatedAt: p.updatedAt,
          deleted: p.deleted === true,
          deviceId: body.deviceId as string,
          data: p.deleted ? undefined : p.data,
          blobs: p.blobs,
        };
        u.items.set(k, next);
        return { collection: p.collection, id: p.id, status: 'ok', rev: next.rev, seq: next.seq };
      });
      return this.res(200, { results });
    }
    if (path === '/v1/blobs/upload-url') {
      const key = `b/${body.sha256}`;
      if (u.blobs.has(key)) return this.res(200, { key, exists: true });
      return this.res(200, { key, exists: false, url: `https://s3.fake/put/${token.sub}/${encodeURIComponent(key)}`, headers: { 'Content-Type': String(body.contentType) } });
    }
    if (path === '/v1/blobs/download-url') {
      return this.res(200, { url: `https://s3.fake/get/${token.sub}/${encodeURIComponent(String(body.key))}` });
    }
    return this.err(404, 'not_found', 'no');
  }
}

// ---- a "device": storage, adapters and a controller ----------------------------------------

const CONFIG: CloudConfig = { apiUrl: 'https://api.fake' };

/** A manual clock for timers: nothing runs until the test advances it. */
class FakeTimers {
  now = 0;
  private list: { at: number; fn: () => void; id: number }[] = [];
  private next = 1;
  schedule: Scheduler = (ms, fn) => {
    const id = this.next++;
    this.list.push({ at: this.now + ms, fn, id });
    return () => {
      this.list = this.list.filter((t) => t.id !== id);
    };
  };
  pending() {
    return this.list.length;
  }
  /** Runs every timer due within `ms` (and ones they schedule), in order. */
  async advance(ms: number) {
    const until = this.now + ms;
    for (;;) {
      this.list.sort((a, b) => a.at - b.at);
      const first = this.list[0];
      if (!first || first.at > until) break;
      this.list.shift();
      this.now = first.at;
      first.fn();
      await settle();
    }
    this.now = until;
    await settle();
  }
}

/** A mutex like navigator.locks: callers run one at a time, in order. */
let lockChain: Promise<unknown> = Promise.resolve();
const sharedLock = <T,>(_name: string, fn: () => Promise<T>): Promise<T> => {
  const run = lockChain.then(fn, fn);
  lockChain = run.catch(() => undefined);
  return run;
};

async function settle() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
}

class FakeSocket implements SocketLike {
  onopen: SocketLike['onopen'] = null;
  onmessage: SocketLike['onmessage'] = null;
  onclose: SocketLike['onclose'] = null;
  onerror: SocketLike['onerror'] = null;
  sent: string[] = [];
  closed = false;
  constructor(readonly url: string) {}
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.closed = true;
  }
  open() {
    this.onopen?.();
  }
  say(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
  drop(code = 1006) {
    this.onclose?.({ code });
  }
}

type Device = {
  controller: SyncController;
  docs: MemAdapter;
  designs: MemAdapter;
  settings: MemAdapter;
  blobs: MemBlobs;
  kv: MemKv;
  secure: MemKv;
  conflicts: ConflictInfo[][];
  timers: FakeTimers;
  sockets: FakeSocket[];
};

async function device(cloud: FakeCloud, opts: { kv?: MemKv; secure?: MemKv; docs?: MemAdapter; designs?: MemAdapter; settings?: MemAdapter; blobs?: MemBlobs; config?: CloudConfig | null; lock?: boolean } = {}): Promise<Device> {
  const kv = opts.kv ?? new MemKv();
  const secure = opts.secure ?? new MemKv();
  const docs = opts.docs ?? new MemAdapter('documents', true);
  const designs = opts.designs ?? new MemAdapter('designs', true);
  const settings = opts.settings ?? new MemAdapter('settings');
  const blobs = opts.blobs ?? new MemBlobs();
  const conflicts: ConflictInfo[][] = [];
  const timers = new FakeTimers();
  const sockets: FakeSocket[] = [];
  const controller = new SyncController({
    kv,
    secure,
    crypto,
    blobPort: blobs,
    fetch: cloud.fetch,
    adapters: [docs, designs, settings],
    config: opts.config === undefined ? CONFIG : opts.config,
    platform: 'android',
    deviceName: () => 'Test phone',
    lock: opts.lock ? sharedLock : undefined,
    socket: (url) => {
      const socket = new FakeSocket(url);
      sockets.push(socket);
      return socket;
    },
    schedule: timers.schedule,
    now: () => cloud.now,
    random: () => 0.5,
    sleep: async () => undefined,
    onConflicts: (c) => conflicts.push(c),
  });
  await controller.load();
  return { controller, docs, designs, settings, blobs, kv, secure, conflicts, timers, sockets };
}

async function signedIn(cloud: FakeCloud, opts: Parameters<typeof device>[1] = {}, email = 'a@example.com') {
  if (!cloud.accounts.has(email)) cloud.addAccount(email, 'Passw0rd!');
  const d = await device(cloud, opts);
  const out = await d.controller.signIn(email, 'Passw0rd!');
  ok(out.next === 'done', 'sign in finishes');
  return d;
}

// ---- tests ---------------------------------------------------------------------------------

test('offline mode: zero network requests, whatever the app does', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  eq(d.controller.getSnapshot().mode, 'offline', 'starts offline');
  d.docs.data.set('bill:1', { title: 'x' });
  d.controller.localChanged('documents', 'bill:1');
  d.controller.localDeleted('documents', 'bill:2');
  await d.controller.syncNow();
  await d.controller.engine.sync();
  await d.controller.engine.enqueueAll();
  await d.controller.engine.sync({ manual: true });
  await rejects(d.controller.me(), OfflineModeError, 'api call is blocked');
  await rejects(d.controller.exportAll(), OfflineModeError, 'export is blocked');
  await rejects(d.controller.devices(), OfflineModeError, 'device list is blocked');
  await rejects(d.controller.signOutEverywhere(), OfflineModeError, 'sign out everywhere is blocked');
  d.controller.startRealtime();
  await settle();
  await d.timers.advance(10 * 60_000);
  eq(d.sockets.length, 0, 'no socket is opened');
  eq(d.timers.pending(), 0, 'no polling timers are running');
  eq(d.controller.isLive(), false, 'not live');
  eq(cloud.log.length, 0, 'nothing reached the network');
  eq(d.controller.requestStats().sent, 0, 'gate let nothing through');
  eq(d.controller.getSnapshot().sync.status, 'off', 'status off');
  eq(d.controller.getSnapshot().sync.pending, 0, 'no journal kept offline');
});

test('not configured: cloud is unavailable and nothing is sent', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud, { config: null });
  eq(d.controller.getSnapshot().configured, false, 'not configured');
  await rejects(d.controller.signIn('a@example.com', 'Passw0rd!'), AuthError, 'sign-in refused');
  eq(cloud.log.length, 0, 'no requests');
});

test('sign-in only reaches the auth service, not the backend, until signed in', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const d = await device(cloud);
  await d.controller.signIn('a@example.com', 'Passw0rd!');
  ok(cloud.log.every((l) => l.includes('/v1/auth/')), 'only sign-in calls during sign-in');
  eq(d.controller.getSnapshot().mode, 'cloud', 'cloud after sign-in');
  eq(d.controller.getSnapshot().user?.email, 'a@example.com', 'email shown');
});

test('wrong password and unknown user give friendly errors', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const d = await device(cloud);
  try {
    await d.controller.signIn('a@example.com', 'wrong-pass1');
    ok(false, 'should throw');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'invalid_credentials', 'invalid credentials');
  }
  await d.controller.cancelAuth();
  eq(d.controller.getSnapshot().mode, 'offline', 'back to offline after a failed sign in');
});

test('offline -> cloud uploads existing local data, a second device pulls it', async () => {
  const cloud = new FakeCloud();
  const a = await device(cloud);
  a.docs.data.set('bill:1', { title: 'Bill 1', total: 10 });
  a.designs.data.set('d1', { title: 'Poster' });
  a.settings.data.set('shop-profile', { name: 'My shop' });
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const out = await a.controller.signIn('a@example.com', 'Passw0rd!');
  ok(out.next === 'done' && out.localCount === 3, 'three local records offered for upload');
  await a.controller.uploadLocalAndSync();
  eq(a.controller.getSnapshot().sync.status, 'idle', 'synced');
  eq(a.controller.getSnapshot().sync.pending, 0, 'nothing pending');

  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq(b.docs.data.get('bill:1'), { title: 'Bill 1', total: 10 }, 'bill reached device B');
  eq(b.designs.data.get('d1'), { title: 'Poster' }, 'design reached device B');
  eq(b.settings.data.get('shop-profile'), { name: 'My shop' }, 'settings reached device B');
  eq(b.controller.getSnapshot().sync.pending, 0, 'pulled items are not re-sent');
  const pushesBefore = cloud.log.filter((l) => l.includes('/v1/sync/push')).length;
  await b.controller.syncNow();
  eq(cloud.log.filter((l) => l.includes('/v1/sync/push')).length, pushesBefore, 'no echo push of pulled items');
});

test('pull follows the cursor across many pages', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  for (let i = 0; i < 250; i += 1) a.docs.data.set(`bill:${i}`, { n: i });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq(b.docs.data.size, 250, 'all 250 pulled');
  ok(cloud.log.filter((l) => l.includes('/v1/sync/pull')).length >= 3, 'paged');
  const pushes = cloud.log.filter((l) => l.includes('/v1/sync/push')).length;
  ok(pushes >= 5, `pushed in batches of <= 50 (${pushes})`);
});

test('local edits made while signed in are pushed; the outbox survives a restart', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  await a.controller.syncNow();
  a.docs.data.set('bill:9', { title: 'Offline edit' });
  a.controller.localChanged('documents', 'bill:9');
  eq(a.controller.getSnapshot().sync.pending, 1, 'one pending');
  // The app is killed before it could sync, then restarted with the same storage.
  const again = await device(cloud, { kv: a.kv, secure: a.secure, docs: a.docs, designs: a.designs, settings: a.settings, blobs: a.blobs });
  eq(again.controller.getSnapshot().sync.pending, 1, 'still pending after restart');
  eq(again.controller.getSnapshot().mode, 'cloud', 'still in cloud mode after restart');
  await again.controller.syncNow();
  eq(again.controller.getSnapshot().sync.pending, 0, 'sent after restart');
  const sub = [...cloud.users.keys()][0];
  eq((cloud.users.get(sub)!.items.get('documents/bill:9')!.data as { title: string }).title, 'Offline edit', 'on the server');
});

test('network failure keeps the change queued and retries with backoff; nothing is lost or duplicated', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'T' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.failNext = 99;
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'waiting', 'waiting for network');
  eq(a.controller.getSnapshot().sync.pending, 1, 'still queued');
  ok(a.controller.getSnapshot().sync.nextRetryAt !== null, 'retry scheduled');
  await a.controller.syncNow({ manual: false });
  const triedWhileWaiting = cloud.log.length;
  await a.controller.syncNow({ manual: false });
  eq(cloud.log.length, triedWhileWaiting, 'automatic retries respect the backoff');
  cloud.failNext = 0;
  await a.controller.syncNow({ manual: true });
  eq(a.controller.getSnapshot().sync.status, 'idle', 'recovered');
  const sub = [...cloud.users.keys()][0];
  eq(cloud.users.get(sub)!.items.size, 1, 'exactly one item on the server');
});

test('a push that was sent but not acknowledged is safe to repeat', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'T' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  // Pretend the reply was lost: mark dirty again with the same timestamp and re-push.
  const state = a.controller.engine.debugState();
  state.meta['documents/bill:1'].dirty = true;
  await a.controller.syncNow();
  const sub = [...cloud.users.keys()][0];
  eq(cloud.users.get(sub)!.items.get('documents/bill:1')!.rev, 1, 'revision did not advance');
});

test('conflict on a document: the cloud version wins and the local one is kept as a copy', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'Original' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  // B edits later and syncs first.
  cloud.now += 5000;
  b.docs.data.set('bill:1', { title: 'B edit' });
  b.controller.localChanged('documents', 'bill:1');
  await b.controller.syncNow();
  // A edited earlier (older clock) without having seen B's change.
  cloud.now -= 3000;
  a.docs.data.set('bill:1', { title: 'A edit' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.now += 3000;
  // Make A's edit older than the server's.
  a.controller.engine.debugState().meta['documents/bill:1'].updatedAt = cloud.now - 4000;
  await a.controller.syncNow();
  eq(a.docs.data.get('bill:1'), { title: 'B edit' }, 'cloud version applied on A');
  eq(a.docs.data.get('bill:1-copy'), { title: 'A edit (copy from this device)' }, 'local version kept as a copy');
  eq(a.conflicts.length, 1, 'a conflict notice was raised');
  eq(a.conflicts[0][0].copyId, 'bill:1-copy', 'notice names the copy');
  await a.controller.syncNow();
  const sub = [...cloud.users.keys()][0];
  ok(cloud.users.get(sub)!.items.has('documents/bill:1-copy'), 'the copy itself syncs too');
});

test('conflict on a setting: the cloud value wins silently, no copy', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.settings.data.set('k:a4.print.settings', { paper: 'a4' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  cloud.now += 5000;
  b.settings.data.set('k:a4.print.settings', { paper: 'letter' });
  b.controller.localChanged('settings', 'k:a4.print.settings');
  await b.controller.syncNow();
  a.settings.data.set('k:a4.print.settings', { paper: 'square' });
  a.controller.localChanged('settings', 'k:a4.print.settings');
  a.controller.engine.debugState().meta['settings/k:a4.print.settings'].updatedAt = cloud.now - 4000;
  await a.controller.syncNow();
  eq(a.settings.data.get('k:a4.print.settings'), { paper: 'letter' }, 'cloud value on A');
  eq(a.settings.data.size, 1, 'no copy made for settings');
});

test('newer local edit wins over an older server version (last writer wins)', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'v1' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  cloud.now += 1000;
  b.docs.data.set('bill:1', { title: 'B' });
  b.controller.localChanged('documents', 'bill:1');
  await b.controller.syncNow();
  cloud.now += 5000;
  a.docs.data.set('bill:1', { title: 'A newer' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  eq(a.docs.data.get('bill:1'), { title: 'A newer' }, 'A keeps its newer edit');
  eq(a.conflicts.length, 0, 'no conflict raised');
  await b.controller.syncNow();
  eq(b.docs.data.get('bill:1'), { title: 'A newer' }, 'B receives it');
});

test('deleting on one device removes it on the other (tombstones)', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  ok(b.docs.data.has('bill:1'), 'B has it');
  cloud.now += 1000;
  a.docs.data.delete('bill:1');
  a.controller.localDeleted('documents', 'bill:1');
  await a.controller.syncNow();
  await b.controller.syncNow();
  ok(!b.docs.data.has('bill:1'), 'removed on B');
  eq(b.controller.getSnapshot().sync.pending, 0, 'tombstone is not pushed back');
});

test('expired access token is refreshed once and the request retried', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.now += 10 * 60_000; // far past expiry
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'idle', 'synced after refresh');
  eq(cloud.refreshCalls, 1, 'exactly one refresh');
});

test('a 401 with a still-"valid" token forces one refresh', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  // Revoke the server-side token while the client still thinks it is valid.
  for (const t of cloud.tokens.values()) t.exp = 0;
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'idle', 'recovered through refresh');
  eq(cloud.refreshCalls, 1, 'one refresh');
});

test('revoked refresh token: asks to sign in again, keeps local data and the queue', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.refresh.clear();
  cloud.now += 10 * 60_000;
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'signed-out', 'asks to sign in again');
  ok(a.docs.data.has('bill:1'), 'local data is untouched');
  eq(a.controller.needsSignIn(), true, 'UI can show the sign-in prompt');
});

test('images are uploaded once, deduplicated, and downloaded on the other device', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4, 5]);
  a.blobs.files.set('file:///photos/one.png', png);
  a.blobs.files.set('file:///photos/copy-of-one.png', png);
  a.designs.data.set('d1', { pages: [{ elements: [{ type: 'image', uri: 'file:///photos/one.png' }, { type: 'image', uri: 'file:///photos/copy-of-one.png' }, { type: 'image', uri: 'asset://flash/rose' }] }] });
  a.designs.data.set('d2', { pages: [{ elements: [{ type: 'image', uri: 'file:///photos/one.png' }] }] });
  await a.controller.uploadLocalAndSync();
  eq(cloud.uploads, 1, 'same bytes uploaded once');
  const sub = [...cloud.users.keys()][0];
  const stored = cloud.users.get(sub)!.items.get('designs/d1')!.data as { pages: { elements: { uri: string }[] }[] };
  ok(stored.pages[0].elements[0].uri.startsWith('sync-blob:b/'), 'local path replaced by a blob key');
  eq(stored.pages[0].elements[2].uri, 'asset://flash/rose', 'library images are untouched');

  const b = await signedIn(cloud);
  await b.controller.syncNow();
  const got = b.designs.data.get('d1') as { pages: { elements: { uri: string }[] }[] };
  ok(got.pages[0].elements[0].uri.startsWith('file:///cache/'), 'image cached locally on B');
  eq(await b.blobs.read(got.pages[0].elements[0].uri).then((f) => Array.from(f!.bytes)), Array.from(png), 'bytes match');
  eq(got.pages[0].elements[0].uri, got.pages[0].elements[1].uri, 'same cached file reused');
  // B edits the design: the cached images must not be uploaded again.
  b.controller.localChanged('designs', 'd1');
  await b.controller.syncNow();
  eq(cloud.uploads, 1, 'no re-upload from the second device');
});

test('an item larger than 256 KB is stored as a blob and restored whole', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const big = { title: 'Big', text: 'x'.repeat(300_000) };
  a.designs.data.set('big', big);
  await a.controller.uploadLocalAndSync();
  const sub = [...cloud.users.keys()][0];
  const wrapped = cloud.users.get(sub)!.items.get('designs/big')!;
  ok((wrapped.data as { $blob?: string }).$blob, 'wrapped in a blob');
  ok(JSON.stringify(wrapped).length < 4096, 'the item itself is small');
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq((b.designs.data.get('big') as { text: string }).text.length, 300_000, 'restored in full');
});

test('sign out keeps local data and stops all network use', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  await a.controller.uploadLocalAndSync();
  await a.controller.signOut();
  eq(a.controller.getSnapshot().mode, 'offline', 'offline');
  eq(a.controller.getSnapshot().user, null, 'no user');
  ok(a.docs.data.has('bill:1'), 'local copy kept');
  eq(a.secure.map.size, 0, 'tokens removed from secure storage');
  const sent = a.controller.requestStats().sent;
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  await rejects(a.controller.me(), OfflineModeError, 'api blocked again');
  eq(a.controller.requestStats().sent, sent, 'no requests after sign out');
  const reload = await device(cloud, { kv: a.kv, secure: a.secure, docs: a.docs, designs: a.designs, settings: a.settings });
  eq(reload.controller.getSnapshot().mode, 'offline', 'stays offline after restart');
  eq(reload.controller.getSnapshot().chosen, true, 'choice remembered, welcome not shown again');
});

test('sign out with "delete my cloud data" erases the account', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  await a.controller.uploadLocalAndSync();
  await a.controller.signOut({ deleteCloud: { password: 'Passw0rd!' } });
  eq(cloud.deleted.length, 1, 'DELETE /v1/me was called');
  eq(cloud.users.size, 0, 'server data gone');
  ok(a.docs.data.has('bill:1'), 'local copy kept');
  eq(a.controller.getSnapshot().mode, 'offline', 'offline');
});

test('switching accounts starts clean (no stale cursor)', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud, {}, 'one@example.com');
  a.docs.data.set('bill:1', { title: 'one' });
  await a.controller.uploadLocalAndSync();
  await a.controller.signOut();
  cloud.addAccount('two@example.com', 'Passw0rd!');
  await a.controller.signIn('two@example.com', 'Passw0rd!');
  eq(a.controller.engine.debugState().cursor, null, 'cursor reset');
  await a.controller.uploadLocalAndSync();
  const subs = [...cloud.users.keys()];
  eq(subs.length, 2, 'two separate accounts');
  ok(cloud.users.get(subs[1])!.items.has('documents/bill:1'), 'local data offered to the new account');
});

test('email sign-up: a code is emailed, then the code and the same password finish it', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  const first = await d.controller.signUpEmail('New@Example.com', 'Passw0rd!');
  eq(first.next, 'confirm', 'asks for the code');
  eq(d.controller.verifyNeedsPassword(), false, 'the password from sign-up is still remembered');
  await rejects(d.controller.confirmCode('000000'), AuthError, 'wrong code rejected');
  const done = await d.controller.confirmCode('123456');
  eq(done.next, 'done', 'signed in after confirming');
  eq(d.controller.getSnapshot().user?.email, 'new@example.com', 'email normalised');
  eq(d.controller.verifyNeedsPassword(), true, 'the password is forgotten once signed in');
});

test('email code screen asks for the password only when the flow lost it', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('late@example.com', 'Passw0rd!', false);
  const d = await device(cloud);
  await d.controller.beginVerify('late@example.com');
  eq(d.controller.verifyNeedsPassword(), true, 'asks for the password');
  await rejects(d.controller.confirmCode('123456'), AuthError, 'cannot finish without it');
  const done = await d.controller.confirmCode('123456', 'Passw0rd!');
  eq(done.next, 'done', 'finished with the password typed again');
});

test('signing in to a never-verified account sends a code and continues on the code screen', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('un@example.com', 'Passw0rd!', false);
  const d = await device(cloud);
  const out = await d.controller.signIn('un@example.com', 'Passw0rd!');
  eq(out.next, 'confirm', 'goes to the code screen');
  eq(d.controller.verifyNeedsPassword(), false, 'password kept for the code step');
  eq((await d.controller.confirmCode('123456')).next, 'done', 'signed in');
});

test('forgot password: emailed code, new password, signed in, other sessions ended', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const other = await signedIn(cloud, {}, 'a@example.com');
  const d = await device(cloud);
  const step = await d.controller.forgotPassword('a@example.com');
  eq(step.next, 'code', 'code sent');
  await rejects(d.controller.confirmReset('999999', 'NewPassw0rd!'), AuthError, 'wrong code');
  const done = await d.controller.confirmReset('123456', 'NewPassw0rd!');
  eq(done.next, 'done', 'signed in with the new password');
  eq(cloud.accounts.get('a@example.com')!.password, 'NewPassw0rd!', 'password changed');
  other.docs.data.set('bill:1', { title: 'x' });
  other.controller.localChanged('documents', 'bill:1');
  for (const t of cloud.tokens.values()) t.exp = 0;
  await other.controller.syncNow();
  eq(other.controller.getSnapshot().sync.status, 'signed-out', 'the old device was signed out by the reset');
});

test('phone number: a code by SMS signs in, creating the account on first use', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  const start = await d.controller.startPhone('98765 43210');
  eq(start.next, 'code', 'code sent');
  await rejects(d.controller.verifyPhoneCode('111111'), AuthError, 'wrong code');
  const done = await d.controller.verifyPhoneCode('123456');
  eq(done.next, 'done', 'signed in');
  eq(d.controller.getSnapshot().user?.phone, '+919876543210', 'phone shown');
  ok(cloud.accounts.has('+919876543210'), 'account created');
});

test('phone sign-in when the server has no SMS: friendly error, and the capability says so', async () => {
  const cloud = new FakeCloud();
  cloud.smsOn = false;
  const d = await device(cloud);
  eq((await d.controller.capabilities()).phone, false, 'phone hidden');
  try {
    await d.controller.startPhone('9876543210');
    ok(false, 'should throw');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'sms_not_configured', 'sms_not_configured');
    ok(/not available/i.test((e as Error).message), 'plain words');
  }
});

test('capabilities: Google and phone shown only when the server has them; falls back to email only', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  eq(await d.controller.capabilities(), { email: true, google: true, phone: true }, 'server says both');
  const off = new FakeCloud();
  off.googleOn = false;
  const d2 = await device(off);
  eq(await d2.controller.capabilities(), { email: true, google: false, phone: true }, 'google hidden');
  const dead = new FakeCloud();
  dead.failNext = 5;
  const d3 = await device(dead);
  eq(await d3.controller.capabilities(), { email: true, google: false, phone: false }, 'unreachable: email only');
});

test('Google: URL, state and nonce are checked, the ID token is sent to the backend', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  let seen = '';
  const done = await d.controller.signInWithGoogle(() =>
    getGoogleIdToken({ clientId: 'web-client', returnUrl: 'https://site.example/auth/google-return' }, crypto, 'app', async (url) => {
      seen = url;
      const state = decodeURIComponent(/[?&]state=([^&]+)/.exec(url)![1]);
      const nonce = decodeURIComponent(/[?&]nonce=([^&]+)/.exec(url)![1]);
      return `a4app://auth/callback?id_token=${jwt({ sub: 'g1', email: 'g@example.com', nonce })}&state=${encodeURIComponent(state)}`;
    })
  );
  eq(done.next, 'done', 'signed in');
  ok(seen.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'), 'google url');
  ok(seen.includes('response_type=id_token') && seen.includes('scope=openid%20email%20profile'), 'id_token + openid');
  ok(!seen.includes('secret'), 'no secret in the url');
  ok(/state=app\./.test(seen), 'state says where the result goes');
  eq(d.controller.getSnapshot().user?.email, 'g@example.com', 'account from the token');
  // A forged state, a wrong nonce, a cancel and a refusal.
  const host = { clientId: 'c', returnUrl: 'https://site.example/auth/google-return' };
  await rejects(getGoogleIdToken(host, crypto, 'web', async () => `https://x/?id_token=${jwt({ nonce: 'n' })}&state=forged`), AuthError, 'forged state refused');
  await rejects(
    getGoogleIdToken(host, crypto, 'web', async (url) => `https://x/#id_token=${jwt({ nonce: 'wrong' })}&state=${encodeURIComponent(/[?&]state=([^&]+)/.exec(url)![1])}`),
    AuthError,
    'wrong nonce refused'
  );
  eq(await getGoogleIdToken(host, crypto, 'web', async () => null), null, 'closing the window is a cancel');
  eq(await getGoogleIdToken(host, crypto, 'web', async () => 'https://x/#error=access_denied'), null, 'declining is a cancel');
  await rejects(d.controller.signInWithGoogle(async () => null), AuthError, 'cancel handled');
});

test('Google: when the server says it is not set up the error is friendly', async () => {
  const cloud = new FakeCloud();
  cloud.googleOn = false;
  const d = await device(cloud);
  try {
    await d.controller.signInWithGoogle(async () => jwt({ email: 'g@example.com' }));
    ok(false, 'should throw');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'google_not_configured', 'google_not_configured');
  }
});

test('tokens are only ever kept in secure storage', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  ok([...a.secure.map.keys()].every((k) => k.startsWith('a4.sync.auth.')), 'tokens in secure storage');
  const state = [...a.kv.map.values()].join('');
  const tokens = [...a.secure.map.values()].filter((v) => v.length > 8);
  ok(tokens.every((t) => !state.includes(t)), 'no token appears in the sync state');
});

test('malformed server replies are rejected, not stored', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const real = cloud.fetch;
  cloud.fetch = async (url, init) => {
    if (url.endsWith('/v1/sync/pull')) {
      return { ok: true, status: 200, json: async () => ({ items: 'nope' }), text: async () => '', arrayBuffer: async () => new ArrayBuffer(0) };
    }
    return real(url, init);
  };
  // The controller captured the original fetch, so call the client directly with a bad reply.
  const api = new ApiClient({ baseUrl: 'https://api.fake', fetch: cloud.fetch, getToken: async () => 'x' });
  try {
    await api.pull({ cursor: null });
    ok(false, 'should throw');
  } catch (e) {
    eq((e as Error).name, 'ApiError', 'invalid reply is an ApiError');
  }
  await a.controller.syncNow();
});

test('key map: only the right local keys are synced', async () => {
  eq(kvKeyToItem('a4.tool.v1.maths'), { collection: 'settings', id: 'k:a4.tool.v1.maths' }, 'tool options');
  eq(kvKeyToItem('a4.resume.v1'), { collection: 'documents', id: 'k:a4.resume.v1' }, 'resume draft');
  eq(kvKeyToItem('a4.agreement.rent-agreement.v1')?.collection, 'documents', 'agreement draft');
  eq(kvKeyToItem('a4.print.jobs'), null, 'print jobs stay on the device');
  eq(kvKeyToItem('a4.store.cart.v1'), null, 'cart stays on the device');
  eq(kvKeyToItem('a4.print.settings.v1.document')?.collection, 'settings', 'print settings');
  eq(itemIdToKvKey('k:a4.tool.v1.maths'), 'a4.tool.v1.maths', 'round trip');
  eq(itemIdToKvKey('k:a4.print.jobs'), null, 'device-only keys do not come back');
});

test('helpers: phone and email normalisation, base64, google return parsing', async () => {
  eq(normalizePhone('98765 43210'), '+919876543210', '10 digit');
  eq(normalizePhone('09876543210'), '+919876543210', 'leading zero');
  eq(normalizePhone('+1 (415) 555-0100'), '+14155550100', 'international');
  eq(normalizePhone('12345'), null, 'too short');
  eq(normalizeEmail(' A@B.com '), 'a@b.com', 'email');
  eq(normalizeEmail('nope'), null, 'bad email');
  eq(maskEmail('rohan@example.com'), 'r••••@example.com', 'masked');
  eq(passwordProblem('short'), 'Use at least 8 characters.', 'password length');
  eq(passwordProblem('long enough'), null, 'password ok');
  eq(utf8Decode(utf8Bytes('नमस्ते 😀')), 'नमस्ते 😀', 'utf8 round trip');
  eq(Array.from(base64ToBytes(bytesToBase64(new Uint8Array([0, 1, 2, 250, 251])))), [0, 1, 2, 250, 251], 'base64');
  eq(parseGoogleReturn('a4app://auth/callback?id_token=abc&state=x%20y').state, 'x y', 'query state decoded');
  eq(parseGoogleReturn('https://s/auth/google-return#id_token=tok&state=web.1').idToken, 'tok', 'fragment token');
  const r = buildGoogleRequest({ clientId: 'c', returnUrl: 'https://s/r' }, crypto, 'web');
  ok(r.state.startsWith('web.') && r.nonce.length >= 20, 'state and nonce');
  eq(streamUrl('https://api.example.com/'), 'wss://api.example.com/v1/stream', 'wss');
  eq(streamUrl('http://127.0.0.1:8787'), 'ws://127.0.0.1:8787/v1/stream', 'ws for the dev server');
});

test('offline-only user is never prompted into the cloud: chosen flag and mode persist', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  eq(d.controller.getSnapshot().chosen, false, 'welcome not yet answered');
  await d.controller.chooseOffline();
  const again = await device(cloud, { kv: d.kv, secure: d.secure });
  eq(again.controller.getSnapshot().chosen, true, 'answered');
  eq(again.controller.getSnapshot().mode, 'offline', 'offline');
  eq(cloud.log.length, 0, 'no requests at all');
});

test('network error type from a dead connection is a NetworkError', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  cloud.failNext = 5;
  cloud.addAccount('a@example.com', 'Passw0rd!');
  await rejects(d.controller.signIn('a@example.com', 'Passw0rd!'), NetworkError, 'offline sign in is a NetworkError');
});


test('"server busy, retry" is retried; "unknown blob" clears the photo cache and retries', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.rejectOnce = 'server busy, retry';
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.pending, 0, 'second round delivered it');
  eq(a.controller.getSnapshot().sync.rejected, 0, 'not marked as refused');

  const png = new Uint8Array([137, 80, 78, 71, 9, 9, 9]);
  a.blobs.files.set('file:///p.png', png);
  a.designs.data.set('d1', { img: 'file:///p.png' });
  a.controller.localChanged('designs', 'd1');
  await a.controller.syncNow();
  cloud.rejectOnce = 'unknown blob; upload it first';
  a.controller.localChanged('designs', 'd1');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.pending, 0, 'recovered after re-registering the blob');
  eq(a.controller.getSnapshot().sync.rejected, 0, 'not refused');
});

test('a permanent rejection (too large / quota) is remembered and not retried until edited', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.rejectOnce = 'storage quota exceeded';
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.rejected, 1, 'one refused item');
  eq(a.controller.getSnapshot().sync.pending, 0, 'not pending');
  const calls = cloud.log.length;
  await a.controller.syncNow();
  ok(cloud.log.filter((l) => l.includes('/v1/sync/push')).length === 1, 'not pushed again');
  void calls;
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.rejected, 0, 'accepted after an edit');
});

test('API rate limit: waits instead of failing', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.rateLimit = 99;
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'waiting', 'waiting, not error');
  eq(a.controller.getSnapshot().sync.pending, 1, 'still queued');
  cloud.rateLimit = 0;
  await a.controller.syncNow({ manual: true });
  eq(a.controller.getSnapshot().sync.pending, 0, 'sent later');
});

test('export follows the paging cursor', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  for (let i = 0; i < 5; i += 1) a.docs.data.set(`bill:${i}`, { n: i });
  await a.controller.uploadLocalAndSync();
  const all = await a.controller.exportAll();
  eq(all.length, 5, 'all items exported across pages (got ' + all.length + ', server has ' + cloud.log.length + ')');
});

test('development sign-in (local dev server only)', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud, { config: { ...CONFIG, devUser: 'alice' } });
  const out = await d.controller.signInDevelopment();
  eq(out.next, 'done', 'signed in');
  eq(d.controller.getSnapshot().user?.sub, 'dev-alice', 'dev user');
  eq(d.controller.getSnapshot().user?.plan, 'plus', 'dev users are on Professional');
  const plain = await device(cloud);
  await rejects(plain.controller.signInDevelopment(), AuthError, 'disabled without devUser');
});


const ODD_IDS = ['bill:INV/2025/001', 'name with spaces', 'नमस्ते-बिल', 'ünï:cödé 🚀', 'x'.repeat(80), '', 'x_616263', 'h_abc', 'a'.repeat(31) + '/'];

test('sync turned off on this device: nothing goes out or comes in until it is turned on again', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const b = await signedIn(cloud);
  await a.controller.setSyncOn(false);
  eq(a.controller.getSnapshot().syncOff, true, 'said in the snapshot');
  a.docs.data.set('mine', { label: 'made offline' });
  a.controller.localChanged('documents', 'mine');
  b.docs.data.set('theirs', { label: 'made on B' });
  b.controller.localChanged('documents', 'theirs');
  await b.controller.syncNow();
  await a.controller.syncNow({ manual: true });
  await b.controller.syncNow();
  eq([a.docs.data.has('theirs'), b.docs.data.has('mine')], [false, false], 'both keep their own work');
  await a.controller.setSyncOn(true);
  await b.controller.syncNow();
  eq([a.docs.data.get('theirs'), b.docs.data.get('mine')], [{ label: 'made on B' }, { label: 'made offline' }], 'both have everything');
});

test('odd local ids (spaces, slash, unicode, 80 chars, empty) round-trip between two devices', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  for (const id of ODD_IDS) {
    a.docs.data.set(id, { label: `data for ${id}` });
    a.controller.localChanged('documents', id);
  }
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.pending, 0, 'all sent');
  eq(a.controller.getSnapshot().sync.rejected, 0, 'none refused');
  eq(a.controller.getSnapshot().sync.error, null, 'no error');
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  for (const id of ODD_IDS) eq(b.docs.data.get(id), { label: `data for ${id}` }, `device B has ${JSON.stringify(id)}`);
  eq(b.controller.getSnapshot().sync.pending, 0, 'nothing echoed back');
  // The same record has the same cloud id on every device: B editing it updates, not duplicates.
  const before = [...cloud.users.values()][0].items.size;
  b.docs.data.set('name with spaces', { label: 'edited on B' });
  cloud.now += 10_000;
  b.controller.localChanged('documents', 'name with spaces');
  await b.controller.syncNow();
  eq([...cloud.users.values()][0].items.size, before, 'no duplicate item');
  await a.controller.syncNow();
  eq(a.docs.data.get('name with spaces'), { label: 'edited on B' }, 'edit reached A');
});

test('deleting records with odd ids (long hashed ids too) reaches the other device', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const long = 'L'.repeat(80);
  for (const id of [long, 'with space']) {
    a.docs.data.set(id, { n: 1 });
    a.controller.localChanged('documents', id);
  }
  await a.controller.syncNow();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq(b.docs.data.has(long) && b.docs.data.has('with space'), true, 'both arrived');
  cloud.now += 10_000;
  for (const id of [long, 'with space']) {
    a.docs.data.delete(id);
    a.controller.localDeleted('documents', id);
  }
  await a.controller.syncNow();
  await b.controller.syncNow();
  eq(b.docs.data.has(long) || b.docs.data.has('with space'), false, 'both removed on B');
});

test('one bad item never blocks the others (batch refused as malformed)', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  for (let i = 0; i < 6; i += 1) {
    a.docs.data.set(`bill:${i}`, { i });
    a.controller.localChanged('documents', `bill:${i}`);
  }
  cloud.poisonId = 'bill:3';
  await a.controller.syncNow();
  const snap = a.controller.getSnapshot().sync;
  eq(snap.rejected, 1, 'one item could not be synced');
  eq(snap.pending, 0, 'the rest went through');
  eq(snap.error, null, 'no scary error');
  eq(a.controller.failures().length, 1, 'listed in details');
  ok(!/items\.\d|invalid_format/.test(a.controller.failures()[0].reason), 'friendly reason');
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq([0, 1, 2, 4, 5].every((i) => b.docs.data.has(`bill:${i}`)), true, 'five reached B');
  eq(b.docs.data.has('bill:3'), false, 'the bad one did not');
  // Not retried until it changes.
  const pushes = cloud.log.filter((l) => l.includes('/v1/sync/push')).length;
  await a.controller.syncNow();
  eq(cloud.log.filter((l) => l.includes('/v1/sync/push')).length, pushes, 'no infinite retry');
  cloud.poisonId = null;
  cloud.now += 10_000;
  a.controller.localChanged('documents', 'bill:3');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.rejected, 0, 'accepted once edited');
});

test('a rejected item does not block the others and shows a friendly reason', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { n: 1 });
  a.docs.data.set('bill:2', { n: 2 });
  a.controller.localChanged('documents', 'bill:1');
  a.controller.localChanged('documents', 'bill:2');
  cloud.rejectOnce = 'item is larger than 256 KB; store the body as a blob';
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.rejected, 2, 'both refused by the fake (it refuses a whole batch once)');
  eq(a.controller.failures()[0].reason, 'Too big to sync', 'plain reason');
});

test('an item that cannot be read is skipped, the rest still sync', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:ok', { n: 1 });
  a.controller.localChanged('documents', 'bill:ok');
  a.controller.localChanged('documents', 'bill:broken');
  const read = a.docs.read.bind(a.docs);
  a.docs.read = async (id: string) => {
    if (id === 'bill:broken') throw new Error('corrupt');
    return read(id);
  };
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.rejected, 1, 'broken one listed');
  eq([...cloud.users.values()][0].items.has('documents/bill:ok'), true, 'good one uploaded');
});

// ---- sign-in sessions: rotation, reuse, errors -------------------------------------------------

test('refresh tokens rotate: the new one is saved before it is used, and one refresh serves concurrent requests', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud);
  const first = a.secure.map.get('a4.sync.auth.refresh');
  cloud.now += 10 * 60_000;
  const [t1, t2, t3] = await Promise.all([a.controller.session.accessToken(), a.controller.session.accessToken(), a.controller.session.accessToken()]);
  eq(cloud.refreshCalls, 1, 'three requests, one refresh');
  ok(t1 === t2 && t2 === t3, 'same token for everyone');
  const second = a.secure.map.get('a4.sync.auth.refresh');
  ok(first && second && first !== second, 'refresh token rotated in secure storage');
  eq(a.secure.map.get('a4.sync.auth.access'), t1, 'new access token saved');
  const used = [...cloud.refresh.values()].filter((r) => r.used).length;
  eq(used, 1, 'the old token is spent');
});

test('a spent refresh token coming back signs the whole chain out (reuse detected)', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud);
  const leaked = a.secure.map.get('a4.sync.auth.refresh')!;
  cloud.now += 10 * 60_000;
  await a.controller.session.accessToken(); // the real app rotates it
  // Someone replays the old token.
  const thief = new ApiClient({ baseUrl: 'https://api.fake', fetch: cloud.fetch, getToken: async () => 'x' });
  void thief;
  const res = await cloud.fetch('https://api.fake/v1/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: leaked, deviceId: a.controller.deviceId() }) });
  eq(res.status, 401, 'replay refused');
  // The device's own (newer) token is now dead too: it must ask for a new sign-in, never loop.
  cloud.now += 10 * 60_000;
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'signed-out', 'signed out');
  eq(a.controller.needsSignIn(), true, 'sign-in prompt');
  eq(a.secure.map.size, 0, 'tokens removed');
  ok(a.docs.data.has('bill:1'), 'local data kept');
  const before = cloud.refreshCalls;
  await a.controller.syncNow({ manual: true });
  eq(cloud.refreshCalls, before, 'does not hammer the server with a dead token');
});

test('a refresh that fails because the server is busy or unreachable does not sign anyone out', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.now += 10 * 60_000;
  cloud.refreshDelayFail = 2; // once for reading, once for sending: sending goes on when reading fails
  await a.controller.syncNow();
  ok(a.controller.getSnapshot().sync.status !== 'signed-out', 'not signed out by a 503');
  eq(a.controller.needsSignIn(), false, 'still signed in');
  eq(a.controller.getSnapshot().sync.pending, 1, 'change still queued');
  await a.controller.syncNow({ manual: true });
  eq(a.controller.getSnapshot().sync.pending, 0, 'synced once the server answered');
});

test('two browser tabs sharing one login spend a refresh token once (lock + re-read)', async () => {
  const cloud = new FakeCloud();
  cloud.accessTtlSec = 120;
  const a = await signedIn(cloud, { lock: true });
  const b = await device(cloud, { secure: a.secure, kv: new MemKv(), lock: true });
  cloud.now += 10 * 60_000;
  const [x, y] = await Promise.all([a.controller.session.accessToken(), b.controller.session.accessToken()]);
  eq(cloud.refreshCalls, 1, 'exactly one refresh across both tabs');
  eq(x, y, 'both tabs got the same access token');
  eq(b.controller.session.isSignedIn(), true, 'neither tab was signed out');
});

test('a sign-in left by the old (Cognito) version is dropped, not trusted', async () => {
  const cloud = new FakeCloud();
  const secure = new MemKv();
  secure.map.set('a4.sync.auth.refresh', 'old-cognito-refresh');
  secure.map.set('a4.sync.auth.id', 'old.id.token');
  const kv = new MemKv();
  kv.map.set('a4.sync.mode.v1', JSON.stringify({ mode: 'cloud', chosen: true }));
  const d = await device(cloud, { secure, kv });
  eq(d.controller.needsSignIn(), true, 'asks to sign in again');
  eq(d.controller.session.isSignedIn(), false, 'old session not used');
  ok(!secure.map.has('a4.sync.auth.refresh'), 'old token removed');
  eq(cloud.log.length, 0, 'nothing was sent');
});

test('error mapping: every server answer becomes plain words', async () => {
  const wait = authErrorFrom(429, 'rate_limited', 'Too many requests, slow down', 120);
  ok(wait.code === 'rate_limited' && wait.retryAfterSec === 120 && /2 minutes/.test(wait.message), 'rate limit says how long');
  ok(/40 seconds/.test(authErrorFrom(429, 'rate_limited', undefined, 40).message), 'seconds');
  eq(authErrorFrom(403, 'email_not_verified', 'x').code, 'not_confirmed', 'unverified email');
  eq(authErrorFrom(403, 'wrong_password', 'x').code, 'wrong_password', 'wrong current password');
  eq(authErrorFrom(401, 'unauthorized', 'Wrong email, phone number or password').code, 'invalid_credentials', 'bad login');
  eq(authErrorFrom(400, 'bad_request', 'That code is not right or has expired').code, 'bad_code', 'bad code');
  ok(/new one/i.test(authErrorFrom(400, 'bad_request', 'That code is not right or has expired').message), 'tells you to ask for a new code');
  eq(authErrorFrom(400, 'bad_request', 'That password is too common. Pick another one.').code, 'password_policy', 'weak password');
  eq(authErrorFrom(400, 'bad_request', 'That password is too common. Pick another one.').message, 'That password is too common. Pick another one.', 'server wording kept');
  eq(authErrorFrom(402, 'plan_required', 'x').code, 'plan_required', 'plan');
  eq(authErrorFrom(503, 'sms_not_configured', 'x').code, 'sms_not_configured', 'sms');
  eq(authErrorFrom(503, 'google_not_configured', 'x').code, 'google_not_configured', 'google');
  ok(/try again/i.test(authErrorFrom(500, 'server', 'boom').message), 'server problem');
  ok(!authErrorFrom(500, 'server', 'SELECT * FROM users').message.includes('SELECT'), 'server text is not leaked for 5xx');
});

test('sign-in endpoints: a rate limit is shown with the wait, a weak password with the reason', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const d = await device(cloud);
  cloud.authLimited = 1;
  try {
    await d.controller.signIn('a@example.com', 'Passw0rd!');
    ok(false, 'should throw');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'rate_limited' && /2 minutes/.test(e.message), 'rate limited with wait');
  }
  try {
    await d.controller.signUpEmail('weak@example.com', 'abc');
    ok(false, 'should throw');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'password_policy', 'weak password');
  }
  cloud.addAccount('lock@example.com', 'Passw0rd!');
  try {
    await d.controller.signIn('lock@example.com', 'nope-nope-1');
  } catch (e) {
    ok(e instanceof AuthError && e.code === 'invalid_credentials', 'wrong password is generic');
  }
});

test('change password, device list, revoking a device, signing out everywhere', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const b = await signedIn(cloud);
  const list = await a.controller.devices();
  eq(list.length, 2, 'both devices listed');
  ok(list.some((x) => x.deviceId === a.controller.deviceId()), 'this device is in the list');
  await a.controller.revokeDevice(b.controller.deviceId());
  eq((await a.controller.devices()).length, 1, 'device removed');
  await rejects(a.controller.changePassword('wrong-one-1', 'BrandNew-pass1'), AuthError, 'wrong current password refused');
  await a.controller.changePassword('Passw0rd!', 'BrandNew-pass1');
  eq(cloud.accounts.get('a@example.com')!.password, 'BrandNew-pass1', 'password changed');
  eq(a.controller.session.isSignedIn(), true, 'this device stays signed in with the new session');
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  await a.controller.syncNow();
  eq(a.controller.getSnapshot().sync.status, 'idle', 'syncs with the new session');
  await a.controller.signOutEverywhere();
  eq(a.controller.getSnapshot().mode, 'offline', 'offline after signing out everywhere');
  eq(a.secure.map.size, 0, 'tokens removed');
  ok(a.docs.data.has('bill:1'), 'local data kept');
  eq([...cloud.tokens.values()].length, 0, 'every access token ended on the server');
});

// ---- plans, resync, rate limits --------------------------------------------------------------

test('free plan: sign-in works, sync says "Plus feature" (not an error), local data and queue stay', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('free@example.com', 'Passw0rd!');
  cloud.setPlan('free@example.com', 'free');
  const d = await device(cloud);
  d.docs.data.set('bill:1', { title: 'mine' });
  const out = await d.controller.signIn('free@example.com', 'Passw0rd!');
  ok(out.next === 'done' && out.localCount === 0, 'no upload prompt for a free account');
  eq(d.controller.getSnapshot().sync.status, 'plan-required', 'the plan card shows right after sign-in');
  eq(cloud.log.filter((l) => l.includes('/v1/sync/')).length, 0, 'without a refused sync request first');
  d.controller.localChanged('documents', 'bill:1');
  await d.controller.syncNow();
  const snap = d.controller.getSnapshot();
  eq(snap.sync.status, 'plan-required', 'plan-required status');
  eq(snap.sync.error, null, 'not shown as an error');
  ok(snap.sync.nextRetryAt !== null && snap.sync.nextRetryAt > cloud.now + 30 * 60_000, 'does not hammer the server');
  eq(snap.sync.pending, 1, 'the change is kept');
  ok(d.docs.data.has('bill:1'), 'local data untouched');
  const pulls = cloud.log.filter((l) => l.includes('/v1/sync/')).length;
  await d.controller.syncNow({ manual: false }); // automatic run is skipped while waiting
  eq(cloud.log.filter((l) => l.includes('/v1/sync/')).length, pulls, 'automatic syncs stay quiet');
  d.controller.startRealtime();
  await settle();
  eq(d.sockets.length, 0, 'no socket for a free account');
  // The person upgrades: "check my plan again" notices and syncs right away.
  cloud.setPlan('free@example.com', 'plus');
  const me = await d.controller.me();
  eq(me.plan, 'plus', 'plan refreshed');
  await settle();
  eq(d.controller.getSnapshot().user?.plan, 'plus', 'saved plan updated');
  eq(d.controller.getSnapshot().sync.status, 'idle', 'syncing works now');
  eq(d.controller.getSnapshot().sync.pending, 0, 'queued change sent');
});

test('lapsed plan: reading still works, sending waits, a banner flag is set, renewal sends the queue', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const b = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'from A' });
  await a.controller.uploadLocalAndSync();
  const sub = [...cloud.users.keys()][0];
  cloud.lapsed.add(sub);
  b.docs.data.set('bill:2', { title: 'local on B' });
  b.controller.localChanged('documents', 'bill:2');
  await b.controller.syncNow();
  eq(b.docs.data.get('bill:1'), { title: 'from A' }, 'pull still worked');
  eq(b.controller.getSnapshot().sync.readOnly, true, 'read-only flag');
  eq(b.controller.getSnapshot().sync.status, 'idle', 'not an error');
  eq(b.controller.getSnapshot().sync.pending, 1, 'edit kept for later');
  eq(b.controller.getSnapshot().sync.error, null, 'no error text');
  cloud.lapsed.delete(sub);
  await b.controller.syncNow({ manual: true });
  eq(b.controller.getSnapshot().sync.readOnly, false, 'writable again');
  eq(b.controller.getSnapshot().sync.pending, 0, 'queue sent');
  ok([...cloud.users.get(sub)!.items.keys()].includes('documents/bill:2'), 'on the server');
});

test('409 resync_required: starts from scratch and removes what the server no longer has', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'keep' });
  a.docs.data.set('bill:2', { title: 'gone elsewhere' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  eq(b.docs.data.size, 2, 'B has both');
  // The server forgot bill:2's tombstone, and B has been away too long.
  const user = cloud.users.get([...cloud.users.keys()][0])!;
  user.items.delete('documents/bill:2');
  cloud.resyncBelow = 100_000;
  const before = cloud.bodies.filter((x) => x.path === '/v1/sync/pull').length;
  await b.controller.syncNow({ manual: true });
  const pulls = cloud.bodies.filter((x) => x.path === '/v1/sync/pull').slice(before);
  ok(pulls.length >= 2, 'tried the old cursor, then pulled again');
  eq(pulls[pulls.length - 1].body.cursor ?? null, null, 'the second pull starts from the beginning');
  eq([...b.docs.data.keys()], ['bill:1'], 'the missing record was removed locally');
  eq(b.controller.getSnapshot().sync.status, 'idle', 'no error shown');
  eq(b.controller.getSnapshot().sync.error, null, 'no error text');
});

test('429 with Retry-After: waits as long as asked, tries once, keeps the queue', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  a.controller.localChanged('documents', 'bill:1');
  cloud.rateLimit = 99;
  cloud.retryAfter = 120;
  await a.controller.syncNow();
  const pushes = cloud.log.filter((l) => l.includes('/v1/sync/push')).length;
  eq(pushes, 1, 'one attempt, not four');
  eq(a.controller.getSnapshot().sync.status, 'waiting', 'waiting');
  ok((a.controller.getSnapshot().sync.nextRetryAt ?? 0) >= cloud.now + 120_000, 'retry no sooner than the server said');
  eq(a.controller.getSnapshot().sync.pending, 1, 'still queued');
});

test('pull sends this device id and the device is registered with how far it has read', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'x' });
  await a.controller.uploadLocalAndSync();
  const b = await signedIn(cloud);
  await b.controller.syncNow();
  const pull = cloud.bodies.filter((x) => x.path === '/v1/sync/pull').pop()!;
  eq(pull.body.deviceId, b.controller.deviceId(), 'deviceId on pull');
  await settle();
  const put = cloud.bodies.filter((x) => x.path === '/v1/devices/me').pop();
  ok(put && put.body.deviceId === b.controller.deviceId() && Number(put.body.lastPulledSeq) >= 1, 'PUT /v1/devices/me with lastPulledSeq');
  eq(put!.body.platform, 'android', 'platform sent');
});

// ---- realtime ------------------------------------------------------------------------------

function streamHarness(over: Partial<ConstructorParameters<typeof StreamClient>[0]> = {}) {
  const timers = new FakeTimers();
  const sockets: FakeSocket[] = [];
  const events: string[] = [];
  let tickets = 0;
  const client = new StreamClient({
    getTicket: async () => `t${++tickets}`,
    url: 'wss://api.fake/v1/stream',
    socket: (url) => {
      const socket = new FakeSocket(url);
      sockets.push(socket);
      return socket;
    },
    deviceId: () => 'me',
    onChanged: () => events.push('changed'),
    onLive: (live) => events.push(live ? 'live' : 'down'),
    schedule: timers.schedule,
    random: () => 1,
    ...over,
  });
  return { client, timers, sockets, events, tickets: () => tickets };
}

test('stream: ticket, first-message auth, ready, nudges from other devices only, coalesced', async () => {
  const h = streamHarness();
  h.client.start();
  await settle();
  eq(h.sockets.length, 1, 'socket opened');
  eq(h.sockets[0].url, 'wss://api.fake/v1/stream', 'url');
  ok(!h.sockets[0].url.includes('t1'), 'the ticket is never in the URL');
  h.sockets[0].open();
  eq(JSON.parse(h.sockets[0].sent[0]), { t: 'auth', ticket: 't1' }, 'first message is the ticket');
  eq(h.client.isLive(), false, 'not live before ready');
  h.sockets[0].say({ t: 'ready' });
  eq(h.client.isLive(), true, 'live after ready');
  await h.timers.advance(300);
  eq(h.events.filter((e) => e === 'changed').length, 1, 'one catch-up pull when it connects');
  h.sockets[0].say({ t: 'changed', seq: 5, deviceId: 'me' });
  await h.timers.advance(1000);
  eq(h.events.filter((e) => e === 'changed').length, 1, 'own nudge ignored');
  h.sockets[0].say({ t: 'changed', seq: 6, deviceId: 'other' });
  h.sockets[0].say({ t: 'changed', seq: 7, deviceId: 'other' });
  h.sockets[0].say({ t: 'changed', seq: 8, deviceId: 'other2' });
  await h.timers.advance(1000);
  eq(h.events.filter((e) => e === 'changed').length, 2, 'three nudges, one pull');
  h.sockets[0].onmessage?.({ data: 'not json' });
  h.sockets[0].onmessage?.({ data: 12 });
  h.sockets[0].say({ t: 'surprise' });
  eq(h.client.isLive(), true, 'junk messages are ignored');
});

test('stream: reconnects with exponential backoff and a new ticket each time, resets after ready', async () => {
  const h = streamHarness();
  h.client.start();
  await settle();
  const waits: number[] = [];
  for (let i = 0; i < 7; i += 1) {
    const sock = h.sockets[h.sockets.length - 1];
    sock.open();
    const before = h.sockets.length;
    sock.drop();
    // Find how long until the next socket appears.
    let waited = 0;
    while (h.sockets.length === before && waited < 40_000) {
      await h.timers.advance(250);
      waited += 250;
    }
    waits.push(waited);
  }
  eq(waits, [1000, 2000, 4000, 8000, 16_000, 30_000, 30_000], 'backoff 1s, 2s, 4s ... capped at 30s');
  ok(h.tickets() >= 8, 'a new ticket every time');
  // After a good connection the delay starts over.
  const sock = h.sockets[h.sockets.length - 1];
  sock.open();
  sock.say({ t: 'ready' });
  eq(h.client.isLive(), true, 'live again');
  const n = h.sockets.length;
  sock.drop(4401);
  await h.timers.advance(1000);
  eq(h.sockets.length, n + 1, 'back to a 1 s delay after success');
  eq(h.client.backoffMs(1), 1000, 'formula');
  const jittered = streamHarness({ random: () => 0 }).client.backoffMs(3);
  eq(jittered, 2000, 'jitter takes it down to half');
});

test('stream: no retry loop for a free plan or a signed-out user; busy and network errors do retry', async () => {
  const noPlan = streamHarness({ getTicket: async () => { throw new ApiError(402, 'plan_required', 'x'); } });
  noPlan.client.start();
  await settle();
  await noPlan.timers.advance(120_000);
  eq(noPlan.sockets.length, 0, 'no socket');
  eq(noPlan.client.isRunning(), false, 'gave up (the owner restarts it after sign-in or upgrade)');
  const out = streamHarness({ getTicket: async () => { throw new AuthError('expired', 'x'); } });
  out.client.start();
  await settle();
  eq(out.client.isRunning(), false, 'signed out: stopped');
  let calls = 0;
  const flaky = streamHarness({ getTicket: async () => { calls += 1; if (calls < 3) throw new NetworkError(); return 't'; } });
  flaky.client.start();
  await settle();
  await flaky.timers.advance(5000);
  eq(flaky.sockets.length, 1, 'network errors are retried until it works');
  const full = streamHarness();
  full.client.start();
  await settle();
  full.sockets[0].open();
  full.sockets[0].drop(4429);
  await full.timers.advance(20_000);
  eq(full.sockets.length, 1, 'too many connections: waits a long time');
  await full.timers.advance(20_000);
  eq(full.sockets.length, 2, 'then tries again');
});

test('stream: stop() closes the socket and cancels every timer', async () => {
  const h = streamHarness();
  h.client.start();
  await settle();
  h.sockets[0].open();
  h.sockets[0].say({ t: 'ready' });
  h.sockets[0].say({ t: 'changed', deviceId: 'other' });
  h.client.stop();
  eq(h.sockets[0].closed, true, 'socket closed');
  await h.timers.advance(60_000);
  eq(h.events.filter((e) => e === 'changed').length, 0, 'the pending nudge was cancelled');
  eq(h.timers.pending(), 0, 'no timers left');
  eq(h.client.isRunning(), false, 'stopped');
  const silent = streamHarness();
  silent.client.start();
  await settle();
  silent.client.stop();
  await silent.timers.advance(60_000);
  eq(silent.sockets.length, 1, 'a stopped client does not reconnect');
});

test('stream: a socket that never answers is dropped and retried', async () => {
  const h = streamHarness();
  h.client.start();
  await settle();
  h.sockets[0].open();
  await h.timers.advance(11_000);
  eq(h.sockets[0].closed, true, 'closed after 10 s without "ready"');
  await h.timers.advance(5_000);
  ok(h.sockets.length >= 2, 'tried again');
});

test('realtime in the app: a nudge from another device pulls its change; our own does not; Live shows', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  const b = await signedIn(cloud);
  a.controller.startRealtime();
  await settle();
  eq(a.sockets.length, 1, 'socket opened');
  eq(a.sockets[0].url, 'wss://api.fake/v1/stream', 'wss url from the API url');
  a.sockets[0].open();
  a.sockets[0].say({ t: 'ready' });
  eq(a.controller.getSnapshot().live, true, 'Live');
  eq(a.controller.isLive(), true, 'isLive');
  await a.timers.advance(300);
  b.docs.data.set('bill:7', { title: 'from B' });
  await b.controller.uploadLocalAndSync();
  const pulls = () => cloud.bodies.filter((x) => x.path === '/v1/sync/pull').length;
  const before = pulls();
  a.sockets[0].say({ t: 'changed', seq: 1, deviceId: a.controller.deviceId() });
  await a.timers.advance(1000);
  eq(pulls(), before, 'own nudge does not pull');
  a.sockets[0].say({ t: 'changed', seq: 2, deviceId: b.controller.deviceId() });
  await a.timers.advance(1000);
  eq(a.docs.data.get('bill:7'), { title: 'from B' }, 'the change arrived without waiting for a timer');
  // Socket drops: Live goes away and polling covers it.
  a.sockets[0].drop();
  eq(a.controller.getSnapshot().live, false, 'not live after a drop');
  b.docs.data.set('bill:8', { title: 'while down' });
  await b.controller.uploadLocalAndSync();
  await a.timers.advance(45_000);
  eq(a.docs.data.get('bill:8'), { title: 'while down' }, 'the 45 s poll caught it');
  // Going to the background closes everything.
  const open = a.sockets[a.sockets.length - 1];
  a.controller.stopRealtime();
  eq(a.controller.getSnapshot().live, false, 'not live in the background');
  ok(open.closed || a.sockets.every((s) => s.closed), 'sockets closed');
  eq(a.timers.pending(), 0, 'no timers in the background');
  // Signing out also stops it, and nothing is sent afterwards.
  a.controller.startRealtime();
  await settle();
  await a.controller.signOut();
  const sent = a.controller.requestStats().sent;
  await a.timers.advance(5 * 60_000);
  eq(a.controller.requestStats().sent, sent, 'no requests after sign out');
  eq(a.timers.pending(), 0, 'no timers after sign out');
});

test('realtime fallback: while the socket is down it polls every 45 s, and slowly (5 min) while it is up', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.controller.startRealtime();
  await settle();
  const pulls = () => cloud.bodies.filter((x) => x.path === '/v1/sync/pull').length;
  const start = pulls();
  await a.timers.advance(44_000);
  eq(pulls(), start, 'not yet');
  await a.timers.advance(2_000);
  ok(pulls() > start, 'polled after 45 s with no socket');
  // A connection attempt that nobody answers is closed after 10 s; wait for the next one.
  let sock = a.sockets[a.sockets.length - 1];
  for (let i = 0; i < 400 && sock.closed; i += 1) {
    await a.timers.advance(250);
    sock = a.sockets[a.sockets.length - 1];
  }
  sock.open();
  sock.say({ t: 'ready' });
  await a.timers.advance(1_000);
  const live = pulls();
  await a.timers.advance(60_000);
  eq(pulls(), live, 'a live socket polls only rarely');
  await a.timers.advance(5 * 60_000);
  ok(pulls() > live, 'but still every 5 minutes as a safety net');
});

// ---- print jobs: PDF jobs and jobs that point at a synced bill ---------------------------------

const PDF_KEY = `b/${'a'.repeat(64)}`;
function rawJob(extra: Record<string, unknown> = {}) {
  return {
    id: '7d0f6a2e-1c1b-4a63-9a43-0d4c2b1e9f10',
    title: 'INV-0042 · Sharma Traders',
    pageCount: 1,
    copies: 2,
    pdf: PDF_KEY,
    pdfSize: 1234,
    status: 'queued',
    error: null,
    sourceDevice: 'mcp',
    sourceName: 'Claude',
    targetDevice: null,
    claimedBy: null,
    createdAt: 1,
    updatedAt: 1,
    expiresAt: 2,
    ...extra,
  };
}

test('print jobs: an ordinary PDF job parses as before (no source) and plans a download', async () => {
  const job = parsePrintJob(rawJob());
  eq(job.pdf, PDF_KEY, 'pdf key kept');
  eq(job.source, null, 'no source');
  eq(printJobPlan(job), { kind: 'pdf', pdf: PDF_KEY }, 'pdf plan');
  eq(parsePrintJob(rawJob({ source: null })).source, null, 'explicit null source');
});

test('print jobs: a bill job without a PDF parses and plans a render of bill:<id>', async () => {
  const job = parsePrintJob(rawJob({ pdf: null, pdfSize: null, source: { kind: 'document', collection: 'documents', id: 'bill:b-lx2k9-ab12c' } }));
  eq(job.pdf, null, 'pdf is null');
  eq(job.pdfSize, 0, 'no size without a pdf');
  eq(job.source, { kind: 'document', collection: 'documents', id: 'bill:b-lx2k9-ab12c' }, 'source kept');
  eq(printJobPlan(job), { kind: 'bill', billId: 'b-lx2k9-ab12c', itemId: 'bill:b-lx2k9-ab12c' }, 'bill plan');
  eq(job.sourceName, 'Claude', 'sender name for "From Claude"');
  // pdfSize may be left out entirely when there is no PDF.
  const { pdfSize: _size, ...noSize } = rawJob({ pdf: null, source: { kind: 'document', collection: 'documents', id: 'bill:x' } });
  eq(parsePrintJob(noSize).pdfSize, 0, 'missing pdfSize is fine without a pdf');
  // A PDF, when the server also sends one, wins over rendering.
  eq(printJobPlan(parsePrintJob(rawJob({ source: { kind: 'document', collection: 'documents', id: 'bill:x' } }))).kind, 'pdf', 'pdf wins');
});

test('print jobs: unknown source kinds parse and plan as unsupported with a clear reason (never throw)', async () => {
  const future = parsePrintJob(rawJob({ pdf: null, source: { kind: 'spreadsheet', collection: 'sheets', id: 'sheet:1' } }));
  eq(future.source?.kind, 'spreadsheet', 'unknown kind kept as sent');
  eq(printJobPlan(future), { kind: 'unsupported', reason: UPDATE_APP_REASON }, 'unknown kind is unsupported');
  const otherDoc = parsePrintJob(rawJob({ pdf: null, source: { kind: 'document', collection: 'documents', id: 'customer:c-1' } }));
  eq(printJobPlan(otherDoc).kind, 'unsupported', 'a document that is not a bill is unsupported');
  const badId = parsePrintJob(rawJob({ pdf: null, source: { kind: 'document', collection: 'documents', id: 'bill:' } }));
  eq(printJobPlan(badId).kind, 'unsupported', 'an empty bill id is unsupported');
  const odd = parsePrintJob(rawJob({ pdf: null, source: 'bill:1' }));
  eq(odd.source?.kind, 'invalid', 'a non-object source is kept as invalid');
  eq(printJobPlan(odd).kind, 'unsupported', 'and is unsupported');
  const empty = printJobPlan(parsePrintJob(rawJob({ pdf: null })));
  ok(empty.kind === 'unsupported' && /nothing to print/.test(empty.reason), 'no pdf and no source: nothing to print');
});

test('print jobs: a malformed job is skipped, the rest of the list still reads', async () => {
  const jobs = parsePrintJobs({ jobs: [rawJob(), rawJob({ pdf: 'not-a-key' }), rawJob({ id: 'x2', pdf: null, source: { kind: 'hologram' } })] });
  eq(jobs.map((j) => j.id), ['7d0f6a2e-1c1b-4a63-9a43-0d4c2b1e9f10', 'x2'], 'bad pdf key skipped, unknown source kept');
  let threw = false;
  try {
    parsePrintJob(rawJob({ pdf: 'not-a-key' }));
  } catch (error) {
    threw = error instanceof ApiError;
  }
  ok(threw, 'a malformed pdf key alone is still an error');
});

test('a different account on the same device is told the data here is not its own', async () => {
  const cloud = new FakeCloud();
  const a = await device(cloud);
  cloud.addAccount('a@example.com', 'Passw0rd!');
  cloud.addAccount('b@example.com', 'Passw0rd!');
  a.docs.data.set('bill:1', { title: 'Bill 1' });
  const first = await a.controller.signIn('a@example.com', 'Passw0rd!');
  ok(first.next === 'done' && !first.otherAccount, 'the first account is not "other"');
  eq(await a.controller.countUnsent(), 1, 'one document is not in the account yet');
  await a.controller.uploadLocalAndSync();
  eq(await a.controller.countUnsent(), 0, 'after the upload nothing is only here');
  await a.controller.signOut();
  const again = await a.controller.signIn('a@example.com', 'Passw0rd!');
  ok(again.next === 'done' && !again.otherAccount, 'the same account again is not "other"');
  await a.controller.signOut();
  const other = await a.controller.signIn('b@example.com', 'Passw0rd!');
  ok(other.next === 'done' && other.otherAccount === true, 'another account is');
  await a.controller.signOut();
  await a.controller.forgetLastAccount();
  const clean = await a.controller.signIn('a@example.com', 'Passw0rd!');
  ok(clean.next === 'done' && !clean.otherAccount, 'not after the data was removed');
});

// ---- login required, free plan on this device only ------------------------------------------------

test('login gate: loading keeps the splash, no account closes it, a finish delays only the opening', async () => {
  const g = (ready: boolean, signedIn: boolean, finishing = false) => ({ ready, signedIn, finishing });
  eq(nextGate('loading', g(false, false)), 'loading', 'nothing shows before the saved sign-in is read');
  eq(nextGate('loading', g(true, true)), 'open', 'a saved sign-in opens straight to Home');
  eq(nextGate('loading', g(true, false)), 'closed', 'no account: sign-in');
  eq(nextGate('closed', g(true, true, true)), 'closed', 'waits while the sign-in finish plays');
  eq(nextGate('closed', g(true, true)), 'open', 'then opens');
  eq(nextGate('open', g(true, true, true)), 'open', 'a busy account screen never closes it');
  eq(nextGate('open', g(true, false, true)), 'closed', 'signed out: closed at once');
});

test('login gate: every screen in src/app is either a sign-in screen or needs an account', async () => {
  const root = path.resolve(process.cwd(), 'src/app');
  const files = (readdirSync(root, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.tsx'));
  const names = new Set(files.filter((f) => !/(^|\/)_layout\.tsx$/.test(f) && f !== '+native-intent.tsx').map((f) => (f.startsWith('(tabs)/') ? '(tabs)' : f.replace(/\.tsx$/, ''))));
  eq([...SIGNED_IN_ROUTES, ...SIGNED_OUT_ROUTES].slice().sort(), [...names].sort(), 'route lists match the files');
});

test('signed in once: later starts work offline, an expired token locks nobody out, only a refusal does', async () => {
  const cloud = new FakeCloud();
  const first = await signedIn(cloud);
  const saved = { kv: first.kv, secure: first.secure, docs: first.docs };
  let answer: FetchLike = async () => {
    throw new TypeError('Network request failed');
  };
  cloud.fetch = (url, init) => answer(url, init);
  cloud.now += 40 * 24 * 3600_000;
  const offline = await device(cloud, saved);
  eq(offline.controller.getSnapshot().signedIn, true, 'open without internet, long after the access token expired');
  await offline.controller.syncNow();
  await offline.controller.me().catch(() => undefined);
  eq(offline.controller.getSnapshot().signedIn, true, 'a failed refresh without internet changes nothing');
  // A Wi-Fi login page answers 401/403 with a web page.
  answer = async () => ({ ok: false, status: 403, json: async () => Promise.reject(new Error('html')), arrayBuffer: async () => new ArrayBuffer(0) }) as unknown as ResponseLike;
  await offline.controller.syncNow();
  eq(offline.controller.getSnapshot().signedIn, true, 'a captive portal does not sign anyone out');
  answer = async () => ({ ok: false, status: 401, json: async () => ({ error: { code: 'unauthorized', message: 'no' } }), arrayBuffer: async () => new ArrayBuffer(0) }) as unknown as ResponseLike;
  await offline.controller.syncNow();
  eq(offline.controller.getSnapshot().signedIn, false, 'the server refusing the session does');
});

test('a saved sign-in counts even when saving the mode failed', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  await a.kv.remove('a4.sync.mode.v1');
  const b = await device(cloud, { kv: a.kv, secure: a.secure });
  eq([b.controller.getSnapshot().mode, b.controller.getSnapshot().signedIn], ['cloud', true], 'still signed in');
});

test('free plan: nothing is sent or read, also after a restart; Plus uploads what was already here', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('free@example.com', 'Passw0rd!');
  cloud.setPlan('free@example.com', 'free');
  const a = await device(cloud);
  a.docs.data.set('bill:old', { title: 'from before the account' });
  await a.controller.signIn('free@example.com', 'Passw0rd!');
  const b = await device(cloud, { kv: a.kv, secure: a.secure, docs: a.docs });
  eq(b.controller.getSnapshot().sync.status, 'plan-required', 'a restart does not look like syncing');
  b.docs.data.set('bill:new', { title: 'made on the free plan' });
  b.controller.localChanged('documents', 'bill:new');
  b.controller.startRealtime();
  await b.controller.syncNow({ manual: true });
  await b.controller.syncNow({ manual: false });
  eq(await b.controller.incomingPrintJobs(), [], 'no print jobs');
  await settle();
  const touched = cloud.log.filter((l) => /\/v1\/(sync|blobs|print-jobs|stream-ticket|devices)/.test(l));
  eq(touched, [], 'no document, photo, print job or socket request');
  eq(b.controller.getSnapshot().sync.error, null, 'and no error');
  cloud.setPlan('free@example.com', 'plus');
  await b.controller.me();
  await settle();
  const items = [...[...cloud.users.values()][0].items.keys()];
  ok(items.includes('documents/bill:old') && items.includes('documents/bill:new'), 'both documents reached the account');
});

test('Plus ends: /me says lapsed, the device goes on like Free, nothing is lost, renewal sends what was made since', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:1', { title: 'made on Plus' });
  await a.controller.uploadLocalAndSync();
  ok(a.controller.canPrintRemotely(), 'print from anywhere works on Plus');
  const [sub] = [...cloud.users.keys()];
  cloud.lapsed.add(sub);
  cloud.plans.set(sub, 'free'); // the real server: plan "free", planStatus "lapsed"
  eq((await a.controller.me()).planStatus, 'lapsed', 'the server says it ended');
  eq(a.controller.getSnapshot().user?.plan, 'free', 'saved plan is Free');
  eq(a.controller.getSnapshot().sync.status, 'plan-required', 'no syncing');
  eq(a.controller.getSnapshot().sync.error, null, 'and no error');
  eq(a.controller.canPrintRemotely(), false, 'print from anywhere is locked');
  a.docs.data.set('bill:2', { title: 'made after it ended' });
  a.controller.localChanged('documents', 'bill:2');
  const from = cloud.log.length;
  await a.controller.syncNow({ manual: true });
  eq(cloud.log.slice(from).filter((l) => /\/v1\/(sync|blobs|print-jobs|stream-ticket)/.test(l)), [], 'the cloud is left alone');
  eq([...a.docs.data.keys()].sort(), ['bill:1', 'bill:2'], 'both documents are still here');
  cloud.lapsed.delete(sub);
  cloud.plans.set(sub, 'plus');
  await a.controller.me();
  await settle();
  ok(cloud.users.get(sub)!.items.has('documents/bill:2'), 'renewed: the new one is sent');
  ok(a.controller.canPrintRemotely(), 'and printing from anywhere is back');
});

test('daily limits without a connection follow the saved plan', async () => {
  const now = Date.UTC(2026, 11, 20, 6);
  const free = offlineUsage(null, now);
  eq([free.plan, free.convert.limit, free.pdf_save.limit], ['free', 5, 5], 'Free');
  eq([accountUsage(null, 'plus', now).plan, accountUsage(null, 'plus', now).convert.limit], ['plus', 500], 'Professional stays Professional offline');
  const word = { ...accountUsage(null, 'plus', now), tool: 'word', convert: { used: 7, limit: 500, remaining: 493 } };
  eq([accountUsage(word, 'plus', now, 'word').convert.used, accountUsage(word, 'plus', now, 'merge').convert.used], [7, 0], 'each converter has its own count');
  eq(accountUsage(null, 'business', now).convert.limit, UNLIMITED, 'Business too');
  const used = offlineUsage({ day: free.day, convert: 9, pdf_save: 1 }, now);
  eq(accountUsage(used, 'free', now), used, 'the numbers of today are kept');
  const upgraded = accountUsage(used, 'plus', now);
  eq([upgraded.convert.used, upgraded.convert.remaining], [9, 491], 'an upgrade today keeps what was used');
  eq(accountUsage({ ...used, day: '2026-01-01' }, 'free', now).convert.used, 0, 'an old day does not count');
});

test('a remembered Plus design falls back without Plus, and comes back with it', async () => {
  const options = [{ value: 'classic' }, { value: 'royal', premium: true }];
  eq(rememberedDesign(options, 'royal', 'classic', 'free'), 'classic', 'Free');
  eq(rememberedDesign(options, 'royal', 'classic', undefined), 'classic', 'signed out');
  eq(rememberedDesign(options, 'royal', 'classic', 'plus'), 'royal', 'Plus');
});

test('Plus on a phone with two accounts: only the new account’s own work is uploaded until the rest is claimed', async () => {
  const cloud = new FakeCloud();
  const a = await signedIn(cloud);
  a.docs.data.set('bill:a', { title: 'of A' });
  await a.controller.signOut();
  cloud.addAccount('b@example.com', 'Passw0rd!');
  cloud.setPlan('b@example.com', 'free');
  await a.controller.signIn('b@example.com', 'Passw0rd!');
  eq(a.controller.getSnapshot().otherData, true, 'flagged');
  a.docs.data.set('bill:b', { title: 'of B' });
  a.controller.localChanged('documents', 'bill:b');
  cloud.setPlan('b@example.com', 'plus');
  await a.controller.me();
  await settle();
  const itemsOfB = () => [...(cloud.users.get(cloud.accounts.get('b@example.com')!.sub)?.items.keys() ?? [])];
  eq(itemsOfB().filter((k) => k.startsWith('documents/')), ['documents/bill:b'], 'A’s bill stays out');
  await a.controller.uploadLocalAndSync();
  ok(itemsOfB().includes('documents/bill:a'), 'claimed: uploaded');
  eq(a.controller.getSnapshot().otherData, false, 'flag gone');
});

// ---- run ---------------------------------------------------------------------------------

async function main() {
  for (const t of tests) {
    count += 1;
    try {
      await t.run();
      console.log(`ok   ${t.name}`);
    } catch (error) {
      failures += 1;
      console.log(`FAIL ${t.name}\n     ${(error as Error).message}`);
    }
  }
  console.log(`\n${count - failures}/${count} passed`);
  if (failures) process.exit(1);
}

void main();
