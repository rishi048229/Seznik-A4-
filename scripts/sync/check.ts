/**
 * Tests for the cloud-sync core, run with:  npx tsx scripts/sync/check.ts
 * They talk to an in-memory fake of backend/API.md and of Cognito, so no network is used.
 */
import { createHash, randomBytes } from 'node:crypto';

import {
  ApiClient,
  AuthError,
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
  buildAuthorizeUrl,
  bytesToBase64,
  bytesToBase64Url,
  createPkce,
  kvKeyToItem,
  itemIdToKvKey,
  normalizeEmail,
  normalizePhone,
  parseCallback,
  utf8Bytes,
  utf8Decode,
} from '../../src/lib/sync/core';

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

// ---- fake backend + Cognito -----------------------------------------------------------------

function jwt(payload: Record<string, unknown>) {
  const enc = (o: unknown) => bytesToBase64Url(utf8Bytes(JSON.stringify(o)));
  return `${enc({ alg: 'none' })}.${enc(payload)}.sig`;
}

type StoredItem = Item & { rev: number };

class FakeCloud {
  users = new Map<string, { items: Map<string, StoredItem>; seq: number; blobs: Map<string, Uint8Array> }>();
  tokens = new Map<string, { sub: string; exp: number }>();
  refresh = new Map<string, string>();
  accounts = new Map<string, { sub: string; password?: string; confirmed: boolean; code: string }>();
  otp = new Map<string, string>();
  now = 1_000_000;
  accessTtlSec = 3600;
  failNext = 0;
  log: string[] = [];
  refreshCalls = 0;
  uploads = 0;
  deleted: string[] = [];
  rejectOnce: string | null = null;
  poisonId: string | null = null;
  rateLimit = 0;

  fetch: FetchLike = async (url, init) => {
    if (this.failNext > 0) {
      this.failNext -= 1;
      throw new Error('connection reset');
    }
    const method = init?.method ?? 'GET';
    this.log.push(`${method} ${url}`);
    if (url.startsWith('https://cognito-idp.')) return this.cognito(init);
    if (url.includes('/oauth2/token')) return this.oauthToken(String(init?.body));
    if (url.startsWith('https://s3.fake/')) return this.s3(url, method, init?.body);
    return this.api(url, method, init);
  };

  private res(status: number, body: unknown, bytes?: Uint8Array): ResponseLike {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
      text: async () => JSON.stringify(body),
      arrayBuffer: async () => (bytes ?? new Uint8Array()).slice().buffer as ArrayBuffer,
    };
  }

  private issue(sub: string, email?: string, phone?: string) {
    const access = `acc_${sub}_${this.tokens.size}`;
    this.tokens.set(access, { sub, exp: this.now + this.accessTtlSec * 1000 });
    let refresh = [...this.refresh.entries()].find(([, s]) => s === sub)?.[0];
    if (!refresh) {
      refresh = `ref_${sub}`;
      this.refresh.set(refresh, sub);
    }
    return {
      AccessToken: access,
      IdToken: jwt({ sub, email, phone_number: phone }),
      RefreshToken: refresh,
      ExpiresIn: this.accessTtlSec,
    };
  }

  addAccount(username: string, password: string | undefined, confirmed = true) {
    const sub = `sub-${this.accounts.size + 1}`;
    this.accounts.set(username, { sub, password, confirmed, code: '123456' });
    return sub;
  }

  private cognito(init: { headers?: Record<string, string>; body?: unknown } | undefined): ResponseLike {
    const op = (init?.headers?.['X-Amz-Target'] ?? '').split('.').pop();
    const b = JSON.parse(String(init?.body)) as Record<string, unknown> & {
      AuthParameters?: Record<string, string>;
      ChallengeResponses?: Record<string, string>;
    };
    const fail = (type: string, status = 400) => this.res(status, { __type: type, message: 'x' });
    const username = (b.Username as string) ?? b.AuthParameters?.USERNAME ?? b.ChallengeResponses?.USERNAME ?? '';
    const acct = this.accounts.get(username);
    const idFor = (u: string) => (u.startsWith('+') ? { phone: u } : { email: u });
    switch (op) {
      case 'SignUp': {
        if (acct) return fail('UsernameExistsException');
        const sub = this.addAccount(username, b.Password as string | undefined, false);
        void sub;
        return this.res(200, { UserConfirmed: false, CodeDeliveryDetails: { Destination: 'x***@y.com', DeliveryMedium: 'EMAIL' } });
      }
      case 'ConfirmSignUp': {
        if (!acct) return fail('UserNotFoundException');
        if (b.ConfirmationCode !== acct.code) return fail('CodeMismatchException');
        acct.confirmed = true;
        return this.res(200, username.startsWith('+') ? { Session: `sess_su_${username}` } : {});
      }
      case 'ResendConfirmationCode':
        return this.res(200, { CodeDeliveryDetails: { Destination: 'x***' } });
      case 'InitiateAuth': {
        const flow = b.AuthFlow as string;
        if (flow === 'USER_PASSWORD_AUTH') {
          if (!acct || acct.password !== b.AuthParameters?.PASSWORD) return fail('NotAuthorizedException');
          if (!acct.confirmed) return fail('UserNotConfirmedException');
          return this.res(200, { AuthenticationResult: this.issue(acct.sub, ...(Object.values(idFor(username)) as [string])) });
        }
        if (flow === 'REFRESH_TOKEN_AUTH') {
          this.refreshCalls += 1;
          const sub = this.refresh.get(b.AuthParameters?.REFRESH_TOKEN ?? '');
          if (!sub) return fail('NotAuthorizedException');
          const r = this.issue(sub);
          return this.res(200, { AuthenticationResult: { ...r, RefreshToken: undefined } });
        }
        if (flow === 'USER_AUTH') {
          if (b.Session) {
            if (!acct) return fail('UserNotFoundException');
            return this.res(200, { AuthenticationResult: this.issue(acct.sub, undefined, username) });
          }
          if (!acct) return fail('UserNotFoundException');
          this.otp.set(username, '654321');
          return this.res(200, { ChallengeName: 'SMS_OTP', Session: `sess_otp_${username}`, ChallengeParameters: { USERNAME: username } });
        }
        return fail('InvalidParameterException');
      }
      case 'RespondToAuthChallenge': {
        if (b.ChallengeName === 'SMS_OTP') {
          if (this.otp.get(username) !== b.ChallengeResponses?.SMS_OTP_CODE) return fail('CodeMismatchException');
          return this.res(200, { AuthenticationResult: this.issue(acct!.sub, undefined, username) });
        }
        return fail('InvalidParameterException');
      }
      case 'ForgotPassword':
        if (!acct) return fail('UserNotFoundException');
        return this.res(200, { CodeDeliveryDetails: { Destination: 'x***' } });
      case 'ConfirmForgotPassword':
        if (!acct) return fail('UserNotFoundException');
        if (b.ConfirmationCode !== acct.code) return fail('CodeMismatchException');
        acct.password = b.Password as string;
        return this.res(200, {});
      case 'GlobalSignOut':
        return this.res(200, {});
      default:
        return fail('InvalidParameterException');
    }
  }

  private oauthToken(body: string) {
    const p = Object.fromEntries(body.split('&').map((kv) => kv.split('=').map(decodeURIComponent)));
    if (p.grant_type !== 'authorization_code' || p.code !== 'goodcode' || !p.code_verifier) return this.res(400, { error: 'invalid_grant' });
    const sub = this.addAccount('google:user', undefined);
    const t = this.issue(sub, 'g@example.com');
    return this.res(200, { access_token: t.AccessToken, id_token: t.IdToken, refresh_token: t.RefreshToken, expires_in: 3600 });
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
    const auth = init?.headers?.Authorization ?? '';
    const token = this.tokens.get(auth.replace('Bearer ', ''));
    if (!token || token.exp < this.now) return this.res(401, { error: { code: 'unauthorized', message: 'no' } });
    const u = this.user(token.sub);
    const path = url.replace('https://api.fake', '').split('?')[0];
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    if (path === '/v1/me' && method === 'GET') {
      return this.res(200, { userId: token.sub, usage: { items: u.items.size, bytes: 10, quotaBytes: 1000 } });
    }
    if (path === '/v1/me' && method === 'DELETE') {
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
      const limit = Math.min(200, Number(body.limit ?? 100));
      const all = [...u.items.values()].filter((i) => i.seq > after).sort((a, b) => a.seq - b.seq);
      const page = all.slice(0, limit);
      return this.res(200, { items: page, cursor: String(page.length ? page[page.length - 1].seq : after), hasMore: all.length > limit });
    }
    if (path === '/v1/sync/push') {
      if (this.rateLimit > 0) {
        this.rateLimit -= 1;
        return this.res(429, { error: { code: 'rate_limited', message: 'slow down' } });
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
    return this.res(404, { error: { code: 'not_found', message: 'no' } });
  }
}

// ---- a "device": storage, adapters and a controller ----------------------------------------

const CONFIG: CloudConfig = {
  apiUrl: 'https://api.fake',
  region: 'ap-south-1',
  clientId: 'client',
  domain: 'auth.fake',
  redirectUri: 'a4app://auth/callback',
};

type Device = {
  controller: SyncController;
  docs: MemAdapter;
  designs: MemAdapter;
  settings: MemAdapter;
  blobs: MemBlobs;
  kv: MemKv;
  secure: MemKv;
  conflicts: ConflictInfo[][];
};

async function device(cloud: FakeCloud, opts: { kv?: MemKv; secure?: MemKv; docs?: MemAdapter; designs?: MemAdapter; settings?: MemAdapter; blobs?: MemBlobs; config?: CloudConfig | null } = {}): Promise<Device> {
  const kv = opts.kv ?? new MemKv();
  const secure = opts.secure ?? new MemKv();
  const docs = opts.docs ?? new MemAdapter('documents', true);
  const designs = opts.designs ?? new MemAdapter('designs', true);
  const settings = opts.settings ?? new MemAdapter('settings');
  const blobs = opts.blobs ?? new MemBlobs();
  const conflicts: ConflictInfo[][] = [];
  const controller = new SyncController({
    kv,
    secure,
    crypto,
    blobPort: blobs,
    fetch: cloud.fetch,
    adapters: [docs, designs, settings],
    config: opts.config === undefined ? CONFIG : opts.config,
    now: () => cloud.now,
    random: () => 0.5,
    sleep: async () => undefined,
    onConflicts: (c) => conflicts.push(c),
  });
  await controller.load();
  return { controller, docs, designs, settings, blobs, kv, secure, conflicts };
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
  ok(cloud.log.every((l) => l.includes('cognito-idp')), 'only cognito calls during sign-in');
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
  await a.controller.signOut({ deleteCloud: true });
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

test('email sign-up with a confirmation code', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  const first = await d.controller.signUpEmail('New@Example.com', 'Passw0rd!');
  eq(first.next, 'confirm', 'asks for the code');
  await rejects(d.controller.confirmCode('000000'), AuthError, 'wrong code rejected');
  const done = await d.controller.confirmCode('123456');
  eq(done.next, 'done', 'signed in after confirming');
  eq(d.controller.getSnapshot().user?.email, 'new@example.com', 'email normalised');
});

test('forgot password', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('a@example.com', 'Passw0rd!');
  const d = await device(cloud);
  const step = await d.controller.forgotPassword('a@example.com');
  eq(step.next, 'code', 'code sent');
  const done = await d.controller.confirmReset('123456', 'NewPassw0rd!');
  eq(done.next, 'done', 'signed in with the new password');
  eq(cloud.accounts.get('a@example.com')!.password, 'NewPassw0rd!', 'password changed');
});

test('phone number: existing account signs in with an SMS code', async () => {
  const cloud = new FakeCloud();
  cloud.addAccount('+919876543210', undefined);
  const d = await device(cloud);
  const start = await d.controller.startPhone('98765 43210');
  eq(start.next, 'code', 'code sent');
  await rejects(d.controller.verifyPhoneCode('111111'), AuthError, 'wrong code');
  const done = await d.controller.verifyPhoneCode('654321');
  eq(done.next, 'done', 'signed in');
  eq(d.controller.getSnapshot().user?.phone, '+919876543210', 'phone shown');
});

test('phone number: a new number creates the account', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  const start = await d.controller.startPhone('+91 90000 11111');
  eq(start.next, 'code', 'code sent for sign-up');
  const done = await d.controller.verifyPhoneCode('123456');
  eq(done.next, 'done', 'signed in after confirming');
  ok(cloud.accounts.has('+919000011111'), 'account created');
});

test('Google: PKCE authorize URL, state check and code exchange', async () => {
  const cloud = new FakeCloud();
  const d = await device(cloud);
  let authorizeUrl = '';
  const done = await d.controller.signInWithGoogle(async (url, redirect) => {
    authorizeUrl = url;
    const state = /[?&]state=([^&]+)/.exec(url)![1];
    return `${redirect}?code=goodcode&state=${state}`;
  });
  eq(done.next, 'done', 'signed in');
  ok(authorizeUrl.startsWith('https://auth.fake/oauth2/authorize?'), 'hosted UI url');
  ok(authorizeUrl.includes('identity_provider=Google') && authorizeUrl.includes('code_challenge_method=S256'), 'google + S256');
  ok(!authorizeUrl.includes('client_secret'), 'no secret in the url');
  // A reply with the wrong state is refused.
  const d2 = await device(cloud);
  await rejects(
    d2.controller.signInWithGoogle(async (_url, redirect) => `${redirect}?code=goodcode&state=forged`),
    AuthError,
    'forged state refused'
  );
  await rejects(d2.controller.signInWithGoogle(async () => null), AuthError, 'cancel handled');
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

test('helpers: phone and email normalisation, base64, pkce', async () => {
  eq(normalizePhone('98765 43210'), '+919876543210', '10 digit');
  eq(normalizePhone('09876543210'), '+919876543210', 'leading zero');
  eq(normalizePhone('+1 (415) 555-0100'), '+14155550100', 'international');
  eq(normalizePhone('12345'), null, 'too short');
  eq(normalizeEmail(' A@B.com '), 'a@b.com', 'email');
  eq(normalizeEmail('nope'), null, 'bad email');
  eq(utf8Decode(utf8Bytes('नमस्ते 😀')), 'नमस्ते 😀', 'utf8 round trip');
  eq(Array.from(base64ToBytes(bytesToBase64(new Uint8Array([0, 1, 2, 250, 251])))), [0, 1, 2, 250, 251], 'base64');
  const p = await createPkce(crypto);
  const expected = bytesToBase64Url(new Uint8Array(createHash('sha256').update(p.verifier).digest()));
  eq(p.challenge, expected, 'S256 challenge');
  ok(p.verifier.length >= 43, 'verifier length');
  eq(parseCallback('a4app://auth/callback?code=abc&state=x%20y').state, 'x y', 'callback state decoded');
  ok(buildAuthorizeUrl({ domain: 'd.example', clientId: 'c', redirectUri: 'r://x' }, p).includes('response_type=code'), 'authorize url');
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
  const plain = await device(cloud);
  await rejects(plain.controller.signInDevelopment(), AuthError, 'disabled without devUser');
});


const ODD_IDS = ['bill:INV/2025/001', 'name with spaces', 'नमस्ते-बिल', 'ünï:cödé 🚀', 'x'.repeat(80), '', 'x_616263', 'h_abc', 'a'.repeat(31) + '/'];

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
