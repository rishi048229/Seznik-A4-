/**
 * End-to-end check of PRINT FROM ANYWHERE against the real backend (backend/server on an in-process Postgres).
 *   npx tsx scripts/sync/print-e2e.ts
 *
 * Starts `backend/server/dev.ts` on a random port (and stops only that process). A "web" SyncController renders
 * nothing (a tiny PDF stands in for the page), sends it as a print job; a "phone" SyncController hears the
 * print-job nudge over its WebSocket, takes the job, downloads the PDF, "prints" and reports done; the web
 * client sees every status. Also: dismiss, failure + send again, and a free account being refused.
 */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';

import {
  type BlobPort,
  type Collection,
  type CollectionAdapter,
  type CryptoPort,
  type KeyValue,
  type SecureStorage,
  type SocketLike,
  printJobPlan,
  SyncController,
} from '../../src/lib/sync/core';

const require = createRequire(import.meta.url);
const backend = path.resolve(process.cwd(), 'backend');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;

let failed = 0;
let total = 0;
function check(name: string, ok: unknown, extra = '') {
  total += 1;
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `   ${extra}`}`);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(fn: () => boolean | Promise<boolean>, ms = 6000) {
  const end = Date.now() + ms;
  while (!(await fn())) {
    if (Date.now() > end) return false;
    await sleep(25);
  }
  return true;
}

// ---- a device: real network, in-memory storage ---------------------------------------------

class Mem implements KeyValue, SecureStorage {
  readonly map = new Map<string, string>();
  async get(k: string) {
    return this.map.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.map.set(k, v);
  }
  async remove(k: string) {
    this.map.delete(k);
  }
}
const crypto: CryptoPort = {
  randomBytes: (n) => new Uint8Array(randomBytes(n)),
  sha256: async (b) => new Uint8Array(createHash('sha256').update(b).digest()),
};
const noBlobs: BlobPort = { read: async () => null, cached: async () => null, save: async (k) => `file:///${k}` };

class Store implements CollectionAdapter {
  readonly data = new Map<string, unknown>();
  constructor(readonly collection: Collection) {}
  handles() {
    return true;
  }
  async list() {
    return [...this.data.keys()];
  }
  async read(id: string) {
    return this.data.has(id) ? JSON.parse(JSON.stringify(this.data.get(id))) : null;
  }
  async write(id: string, v: unknown) {
    this.data.set(id, v);
  }
  async remove(id: string) {
    this.data.delete(id);
  }
}

type Device = { c: SyncController; docs: Store; designs: Store; secure: Mem; skew: { ms: number }; requests: () => number };

async function device(name: string, config: { apiUrl: string } | null = { apiUrl: BASE }): Promise<Device> {
  const secure = new Mem();
  const docs = new Store('documents');
  const designs = new Store('designs');
  const settings = new Store('settings');
  const skew = { ms: 0 };
  let count = 0;
  const c = new SyncController({
    kv: new Mem(),
    secure,
    crypto,
    blobPort: noBlobs,
    fetch: (url, init) => {
      count += 1;
      return fetch(url, { method: init?.method, headers: init?.headers, body: init?.body as BodyInit | undefined }) as never;
    },
    adapters: [docs, designs, settings],
    config,
    platform: 'web',
    deviceName: () => name,
    socket: (url) => new WebSocket(url) as unknown as SocketLike,
    now: () => Date.now() + skew.ms,
  });
  await c.load();
  return { c, docs, designs, secure, skew, requests: () => count };
}

const api = async (method: string, p: string, body?: unknown, token?: string) => {
  const r = await fetch(BASE + p, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : undefined };
};

async function codeFor(email: string): Promise<string> {
  await until(async () => ((await api('GET', `/dev/outbox?to=${encodeURIComponent(email)}`)).json?.emails?.length ?? 0) > 0, 4000);
  const outbox = await api('GET', `/dev/outbox?to=${encodeURIComponent(email)}`);
  const text: string = outbox.json?.emails?.at(-1)?.text ?? '';
  return /\b(\d{6})\b/.exec(text)?.[1] ?? '';
}

// ---- run -----------------------------------------------------------------------------------

const child = spawn(process.execPath, [require.resolve('tsx/cli', { paths: [backend] }), 'server/dev.ts'], {
  cwd: backend,
  env: { ...process.env, PORT: String(PORT), NODE_ENV: 'development', DEV_AUTH: '1', ARGON2_MEMORY_KIB: '1024', GOOGLE_CLIENT_IDS: 'dev-client' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (d) => (serverLog += d));
child.stderr.on('data', (d) => (serverLog += d));


const PDF = new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Count 2 >> endobj\n3 0 obj << /Type /Page >> endobj\n4 0 obj << /Type /Page >> endobj\n%%EOF\n');

async function main() {
  let up = false;
  for (let i = 0; i < 200 && !up; i += 1) {
    try {
      up = (await fetch(`${BASE}/healthz`)).ok;
    } catch {
      await sleep(200);
    }
  }
  check('the real backend starts', up, serverLog.slice(-400));
  if (!up) return;

  // Offline mode: print from anywhere is hidden and sends nothing.
  const idle = await device('idle');
  check('offline: canPrintRemotely is false', !idle.c.canPrintRemotely());
  let offlineErr = '';
  try {
    await idle.c.sendPrintJob({ pdf: PDF, title: 'x' });
  } catch (e) {
    offlineErr = (e as Error).name;
  }
  check('offline: sending refuses without a request', idle.requests() === 0 && /Offline/i.test(offlineErr), offlineErr);

  const email = `pj${Date.now()}@example.com`;
  const password = 'correct horse battery';
  const web = await device('Chrome on Windows');
  await web.c.signUpEmail(email, password);
  await web.c.confirmCode(await codeFor(email));

  // Free plan: refused with plan_required.
  let freeCode = '';
  try {
    await web.c.sendPrintJob({ pdf: PDF, title: 'Bill' });
  } catch (e) {
    freeCode = (e as { code?: string }).code ?? String(e);
  }
  check('free plan: sending is refused (plan_required)', freeCode === 'plan_required', freeCode);

  await api('POST', '/dev/plan', { email, plan: 'plus' });
  await web.c.me();
  await web.c.syncNow();
  check('plus plan: web can print remotely', web.c.canPrintRemotely());

  const phone = await device('Galaxy S24');
  await phone.c.signIn(email, password);
  await phone.c.syncNow();
  const hints: { id?: string; status?: string }[] = [];
  phone.c.onPrintJob((h) => hints.push(h));
  const webHints: { id?: string; status?: string }[] = [];
  web.c.onPrintJob((h) => webHints.push(h));
  web.c.startRealtime();
  phone.c.startRealtime();
  check('both devices go Live', await until(() => web.c.isLive() && phone.c.isLive()));

  // 1. Send, phone hears it, takes it, downloads, prints, reports done.
  const t0 = Date.now();
  const job = await web.c.sendPrintJob({ pdf: PDF, title: 'GST bill #12' });
  check('web: job created as queued with the page count from the PDF', job.status === 'queued' && job.pageCount === 2 && job.sourceName === 'Chrome on Windows', JSON.stringify(job));
  check('web: a PDF job has no source and the phone plans a download', job.source === null && printJobPlan(job).kind === 'pdf', JSON.stringify(job.source));
  check('phone: print-job nudge arrives over the websocket', await until(() => hints.some((h) => h.id === job.id && h.status === 'queued'), 4000));
  console.log(`      (nudge in ${Date.now() - t0} ms)`);
  const incoming = await phone.c.incomingPrintJobs();
  check('phone: the job is in its incoming list', incoming.some((j) => j.id === job.id));
  check('web: its own job is not offered back to it', !(await web.c.incomingPrintJobs()).some((j) => j.id === job.id));
  const taken = await phone.c.setPrintJobStatus(job.id, 'received');
  check('phone: takes the job', taken.status === 'received' && taken.claimedBy === phone.c.deviceId());
  const bytes = await phone.c.printJobPdf(taken);
  check('phone: downloads exactly the PDF that was sent', bytes.length === PDF.length && Buffer.from(bytes).equals(Buffer.from(PDF)));
  let noPdf = '';
  try {
    await phone.c.printJobPdf({ pdf: null });
  } catch (e) {
    noPdf = (e as Error).message;
  }
  check('phone: a job without a PDF (rendered from a synced bill) is never downloaded', /no PDF/.test(noPdf), noPdf);
  await phone.c.setPrintJobStatus(job.id, 'printing');
  await phone.c.setPrintJobStatus(job.id, 'done');
  check('web: status nudges for received, printing, done', await until(() => ['received', 'printing', 'done'].every((s) => webHints.some((h) => h.id === job.id && h.status === s)), 4000), JSON.stringify(webHints));
  check('web: the job reads done', (await web.c.printJob(job.id)).status === 'done');

  // 2. Same PDF again: content addressed, no second upload; then the phone dismisses it.
  const again = await web.c.sendPrintJob({ pdf: PDF, title: 'GST bill #12 (again)' });
  check('sending the same PDF again makes a new job', again.id !== job.id && again.pdf === job.pdf);
  await phone.c.setPrintJobStatus(again.id, 'cancelled');
  check('web: sees "dismissed on the phone"', await until(async () => (await web.c.printJob(again.id)).status === 'cancelled'));

  // 3. Failure, then "send again", then another phone cannot steal it.
  const third = await web.c.sendPrintJob({ pdf: PDF, title: 'Rent receipt', copies: 2 });
  await phone.c.setPrintJobStatus(third.id, 'received');
  await phone.c.setPrintJobStatus(third.id, 'failed', 'Printer is out of paper');
  const failedJob = await web.c.printJob(third.id);
  check('web: sees the failure with the reason', failedJob.status === 'failed' && failedJob.error === 'Printer is out of paper' && failedJob.copies === 2);
  const requeued = await web.c.setPrintJobStatus(third.id, 'queued');
  check('web: send again puts it back in the queue', requeued.status === 'queued' && requeued.claimedBy === null);
  const other = await device('Old phone');
  await other.c.signIn(email, password);
  await phone.c.setPrintJobStatus(third.id, 'received');
  let stolen = '';
  try {
    await other.c.setPrintJobStatus(third.id, 'printing');
  } catch (e) {
    stolen = (e as { code?: string }).code ?? '';
  }
  check('another phone cannot move a job this phone took (taken)', stolen === 'taken', stolen);
  check('the other phone is not offered it', !(await other.c.incomingPrintJobs()).some((j) => j.id === third.id));

  web.c.stopRealtime();
  phone.c.stopRealtime();
}

main()
  .catch((e) => {
    failed += 1;
    console.error('crashed:', e);
  })
  .finally(() => {
    child.kill();
    console.log(`\n${total - failed}/${total} passed`);
    process.exit(failed ? 1 : 0);
  });
