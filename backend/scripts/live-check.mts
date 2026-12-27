/**
 * Live end-to-end check against the DEPLOYED API, Neon and Spaces (not the dev server).
 *   set -a; . ./.env; set +a; npx tsx scripts/live-check.mts https://<api> https://<website>
 *
 * Creates a throwaway Plus account straight in the database (owner connection, so no email or SMS is sent), then over
 * the public API: password sign-in on a "web" and a "phone" device, plan + quota, realtime socket, sync push -> nudge
 * -> pull, a photo upload to Spaces (with the website's CORS preflight) and download, and a full print-from-anywhere
 * job (queued -> received -> printing -> done). Ends by deleting the account through DELETE /v1/me and removing its
 * rows; the worker removes its stored files on its next run.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import { hash } from '@node-rs/argon2';
import pg from 'pg';
import WebSocket from 'ws';

const API = (process.argv[2] ?? '').replace(/\/+$/, '');
const WEB = (process.argv[3] ?? '').replace(/\/+$/, '');
if (!API.startsWith('https://') || !WEB.startsWith('https://')) throw new Error('usage: live-check.mts https://<api> https://<website>');
const DIRECT = process.env.DATABASE_URL_DIRECT;
if (!DIRECT) throw new Error('DATABASE_URL_DIRECT is required (source backend/.env)');

let failed = 0;
const check = (name: string, ok: boolean, info = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info && !ok ? `\n      ${info.slice(0, 300)}` : ''}`);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function call(method: string, path: string, body?: unknown, token?: string) {
  const res = await fetch(API + path, {
    method,
    headers: { origin: WEB, ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: any;
  try { json = text ? JSON.parse(text) : undefined; } catch { json = { raw: text.slice(0, 200) }; }
  return { status: res.status, json };
}

const db = new pg.Client({ connectionString: DIRECT });
await db.connect();
const stamp = Date.now();
const email = `live-check-${stamp}@seznik-a4.test`;
const password = `Lc!${randomBytes(12).toString('base64url')}`;
let userId = '';

try {
  // ---- database
  const mig = await db.query<{ version: string }>('select version from schema_migrations order by version');
  check(`Neon schema is pushed (${mig.rows.map((r) => r.version.replace(/\.sql$/, '')).join(', ')})`, mig.rows.length >= 4);
  const plus = await db.query<{ limits: { storage_bytes: number } }>(`select limits from plans where id = 'plus'`);
  check('Plus plan gives 200 MB', Number(plus.rows[0]?.limits?.storage_bytes) === 209715200);

  const u = await db.query<{ id: string }>(
    `insert into users (email, email_verified_at, password_hash, plan, storage_quota_bytes) values ($1, now(), $2, 'plus', 209715200) returning id`,
    [email, await hash(password)],
  );
  userId = u.rows[0].id;

  // ---- sign in on two devices
  const webId = `live_web_${stamp}`;
  const phoneId = `live_phone_${stamp}`;
  const a = await call('POST', '/v1/auth/login', { identifier: email, password, deviceId: webId, platform: 'web', deviceName: 'Live check (web)' });
  check('website signs in with email + password', a.status === 200 && !!a.json?.accessToken, JSON.stringify(a.json));
  const b = await call('POST', '/v1/auth/login', { identifier: email, password, deviceId: phoneId, platform: 'android', deviceName: 'Live check (phone)' });
  check('phone signs in to the same account', b.status === 200 && !!b.json?.accessToken, JSON.stringify(b.json));
  const bad = await call('POST', '/v1/auth/login', { identifier: email, password: password + 'x', deviceId: webId, platform: 'web' });
  check('wrong password is refused', bad.status === 401, JSON.stringify(bad.json));
  const A = a.json.accessToken as string;
  const B = b.json.accessToken as string;

  const me = await call('GET', '/v1/me', undefined, A);
  check('account is on Plus with 200 MB of cloud', me.json?.plan === 'plus' && Number(me.json?.usage?.quotaBytes) === 209715200, JSON.stringify(me.json));
  const r = await call('POST', '/v1/auth/refresh', { refreshToken: a.json.refreshToken, deviceId: webId });
  check('session refresh works', r.status === 200 && !!r.json?.accessToken, JSON.stringify(r.json));

  // ---- realtime socket on the phone
  const t = await call('POST', '/v1/stream-ticket', { deviceId: phoneId }, B);
  const msgs: any[] = [];
  const ws = new WebSocket(API.replace(/^http/, 'ws') + '/v1/stream', { headers: { origin: WEB } });
  ws.on('message', (m) => msgs.push(JSON.parse(m.toString())));
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); setTimeout(() => rej(new Error('socket timeout')), 10_000); });
  ws.send(JSON.stringify({ t: 'auth', ticket: t.json?.ticket }));
  const waitFor = async (pred: (m: any) => boolean, ms = 10_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { const m = msgs.find(pred); if (m) return m; await sleep(25); }
    return undefined;
  };
  check('phone realtime connection authenticates', !!(await waitFor((m) => m.t === 'ready')));

  // ---- sync: website saves a document, phone is nudged and pulls it
  const docId = `live_doc_${stamp}`;
  const t0 = Date.now();
  const push = await call('POST', '/v1/sync/push', { deviceId: webId, items: [{ collection: 'documents', id: docId, updatedAt: Date.now(), data: { kind: 'bill', title: 'Live check bill', total: 499 } }] }, A);
  check('website saves a document to the cloud', push.json?.results?.[0]?.status === 'ok', JSON.stringify(push.json));
  const nudge = await waitFor((m) => m.t === 'changed');
  check(`phone is told about it in real time (${Date.now() - t0} ms)`, !!nudge);
  const pull = await call('POST', '/v1/sync/pull', { cursor: null, deviceId: phoneId }, B);
  const got = pull.json?.items?.find((i: any) => i.id === docId);
  check('phone downloads the same document', got?.data?.title === 'Live check bill', JSON.stringify(pull.json).slice(0, 300));

  // ---- photo: upload to Spaces the way the website does, then download
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])) >>> 0);
    return Buffer.concat([len, Buffer.from(type), data, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(2, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.concat([Buffer.from([0]), randomBytes(6), Buffer.from([0]), randomBytes(6)]);
  const photo = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  const sha = createHash('sha256').update(photo).digest('hex');
  const up = await call('POST', '/v1/blobs/upload-url', { sha256: sha, size: photo.length, contentType: 'image/png' }, A);
  check('server hands out an upload link', up.status === 200 && (up.json?.exists || !!up.json?.url), JSON.stringify(up.json));
  if (up.json?.url) {
    const pre = await fetch(up.json.url, { method: 'OPTIONS', headers: { origin: WEB, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'content-type' } });
    check('photo bucket allows uploads from the live website (CORS)', pre.ok && pre.headers.get('access-control-allow-origin') !== null, `${pre.status} ${pre.headers.get('access-control-allow-origin')}`);
    const put = await fetch(up.json.url, { method: 'PUT', headers: { ...(up.json.headers ?? {}), origin: WEB }, body: photo });
    check('photo uploads to the Singapore bucket', put.ok, String(put.status));
  }
  const conf = await call('POST', '/v1/blobs/confirm', { key: up.json?.key }, A);
  check('server checks and accepts the photo', conf.status === 200 && conf.json?.exists === true, JSON.stringify(conf.json));
  const dl = await call('POST', '/v1/blobs/download-url', { key: up.json?.key }, B);
  const bytes = dl.json?.url ? Buffer.from(await (await fetch(dl.json.url, { headers: { origin: WEB } })).arrayBuffer()) : Buffer.alloc(0);
  check('phone downloads the identical photo', bytes.equals(photo));

  // ---- print from anywhere: website sends an A4 PDF, phone takes and prints it
  const pdf = Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF ${stamp}\n`);
  const psha = createHash('sha256').update(pdf).digest('hex');
  const pup = await call('POST', '/v1/blobs/upload-url', { sha256: psha, size: pdf.length, contentType: 'application/pdf' }, A);
  if (pup.json?.url) await fetch(pup.json.url, { method: 'PUT', headers: pup.json.headers ?? {}, body: pdf });
  const jobId = randomUUID();
  const t1 = Date.now();
  const job = await call('POST', '/v1/print-jobs', { id: jobId, deviceId: webId, deviceName: 'Live check (web)', title: 'Live check page', pageCount: 1, copies: 1, pdf: pup.json?.key }, A);
  check('website sends a page to print', (job.status === 200 || job.status === 201) && job.json?.status === 'queued', JSON.stringify(job.json));
  const pj = await waitFor((m) => m.t === 'print-job' && m.id === jobId);
  check(`phone hears about the print job in real time (${Date.now() - t1} ms)`, !!pj);
  const open = await call('GET', `/v1/print-jobs?status=open&forDevice=${phoneId}`, undefined, B);
  check('phone sees the job in its print inbox', JSON.stringify(open.json).includes(jobId), JSON.stringify(open.json).slice(0, 300));
  const jpdf = await call('POST', '/v1/blobs/download-url', { key: pup.json?.key }, B);
  const pbytes = jpdf.json?.url ? Buffer.from(await (await fetch(jpdf.json.url)).arrayBuffer()) : Buffer.alloc(0);
  check('phone downloads the page to print', pbytes.equals(pdf));
  for (const s of ['received', 'printing', 'done']) {
    const p = await call('PATCH', `/v1/print-jobs/${jobId}`, { deviceId: phoneId, status: s }, B);
    check(`phone reports "${s}"`, p.status === 200 && p.json?.status === s, JSON.stringify(p.json));
  }
  const seen = await call('GET', `/v1/print-jobs/${jobId}`, undefined, A);
  check('website sees the job as printed', seen.json?.status === 'done', JSON.stringify(seen.json));

  const me2 = await call('GET', '/v1/me', undefined, A);
  check(`cloud storage used is counted (${me2.json?.usage?.bytes} bytes of ${me2.json?.usage?.quotaBytes})`, Number(me2.json?.usage?.bytes) > 0, JSON.stringify(me2.json));
  ws.close();

  // ---- clean up through the app's own delete-account route
  const del = await call('DELETE', '/v1/me', { password }, A);
  check('account deletion works', del.status === 204, JSON.stringify(del.json));
  const after = await call('POST', '/v1/auth/login', { identifier: email, password, deviceId: webId, platform: 'web' });
  check('deleted account can no longer sign in', after.status === 401, JSON.stringify(after.json));
} finally {
  // DELETE /v1/me soft-deletes; the worker then removes rows and the files in Spaces. Only hard-delete if that failed.
  if (userId) await db.query('delete from users where id = $1 and deleted_at is null', [userId]).catch(() => {});
  await db.end();
}
console.log(failed ? `\n${failed} check(s) failed` : '\nall live checks passed');
process.exit(failed ? 1 : 0);
