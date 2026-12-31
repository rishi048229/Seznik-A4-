import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { ChangeNote } from '../ports';
import { runJobs } from '../worker';
import { Harness, type Session } from './helpers';

let h: Harness;
beforeAll(async () => { h = await Harness.create(); });
afterAll(async () => { await h.close(); });
const priv = (fn: (q: any) => Promise<any>): Promise<any> => h.kit.deps.db.tx(fn, { privileged: true });

const PDF = (text: string) => Buffer.from(`%PDF-1.4\n% ${text}\n%%EOF`);

/** Uploads a PDF as the website would: announce, PUT to the presigned URL, then reference it from a job. */
async function uploadPdf(s: Session, text = 'page') {
  const bytes = PDF(text);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const r = await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'application/pdf' }, s.accessToken);
  expect(r.status).toBe(200);
  h.kit.store.put(`${s.user.id}/b/${sha}`, bytes, 'application/pdf');
  return `b/${sha}`;
}

async function registerPhone(s: Session, deviceId: string) {
  const r = await h.req('PUT', '/v1/devices/me', { deviceId, platform: 'android', name: 'Galaxy' }, s.accessToken);
  expect(r.status).toBeLessThan(300);
}

const create = (s: Session, body: Record<string, unknown>) => h.req('POST', '/v1/print-jobs', { deviceId: 'web1', deviceName: 'Chrome on Windows', title: 'GST bill', pageCount: 2, ...body }, s.accessToken);
const patch = (s: Session, id: string, deviceId: string, status: string, error?: string) =>
  h.req('PATCH', `/v1/print-jobs/${id}`, { deviceId, status, ...(error ? { error } : {}) }, s.accessToken);

describe('print jobs', () => {
  test('free accounts cannot send print jobs', async () => {
    const s = await h.signup('pj-free@example.com');
    const r = await create(s, { pdf: 'b/' + 'a'.repeat(64) });
    expect(r.status).toBe(402);
    expect(r.json.error.code).toBe('plan_required');
  });

  test('a job needs an uploaded PDF', async () => {
    const s = await h.plusUser('pj-upload@example.com', 'web1');
    expect((await create(s, { pdf: 'b/' + 'b'.repeat(64) })).json.error.code).toBe('not_uploaded');
    // Announced but never PUT: still not uploaded.
    const bytes = PDF('never');
    const sha = createHash('sha256').update(bytes).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: bytes.length, contentType: 'application/pdf' }, s.accessToken);
    expect((await create(s, { pdf: 'b/' + sha })).json.error.code).toBe('not_uploaded');
    // An image is not a print file.
    const png = Buffer.from('png bytes');
    const psha = createHash('sha256').update(png).digest('hex');
    await h.req('POST', '/v1/blobs/upload-url', { sha256: psha, size: png.length, contentType: 'image/png' }, s.accessToken);
    h.kit.store.put(`${s.user.id}/b/${psha}`, png, 'image/png');
    expect((await create(s, { pdf: 'b/' + psha })).status).toBe(400);
  });

  test('PDFs may be up to 16 MB, images still 8 MB', async () => {
    const s = await h.plusUser('pj-size@example.com', 'web1');
    const big = { sha256: 'c'.repeat(64), size: 12 * 1024 * 1024 };
    expect((await h.req('POST', '/v1/blobs/upload-url', { ...big, contentType: 'application/pdf' }, s.accessToken)).status).toBe(200);
    expect((await h.req('POST', '/v1/blobs/upload-url', { ...big, sha256: 'd'.repeat(64), contentType: 'image/png' }, s.accessToken)).status).toBe(400);
    expect((await h.req('POST', '/v1/blobs/upload-url', { ...big, sha256: 'e'.repeat(64), size: 17 * 1024 * 1024, contentType: 'application/pdf' }, s.accessToken)).status).toBe(400);
  });

  test('create, phone sees it, full status flow, sender sees each step; nudges go to the other devices', async () => {
    const s = await h.plusUser('pj-flow@example.com', 'web1');
    await registerPhone(s, 'phone1');
    const notes: ChangeNote[] = [];
    const off = h.kit.hub.subscribe(s.user.id, (n) => notes.push(n));
    const pdf = await uploadPdf(s, 'flow');

    const c = await create(s, { pdf, copies: 2 });
    expect(c.status).toBe(201);
    const job = c.json;
    expect(job).toMatchObject({ title: 'GST bill', pageCount: 2, copies: 2, status: 'queued', pdf, sourceDevice: 'web1', sourceName: 'Chrome on Windows', claimedBy: null });
    expect(job.expiresAt - job.createdAt).toBe(24 * 3600 * 1000);

    // The phone asks "anything for me?"; the sender does not see its own job in that view.
    expect((await h.req('GET', '/v1/print-jobs?status=open&forDevice=phone1', undefined, s.accessToken)).json.jobs.map((j: any) => j.id)).toEqual([job.id]);
    expect((await h.req('GET', '/v1/print-jobs?status=open&forDevice=web1', undefined, s.accessToken)).json.jobs).toEqual([]);

    // The phone can download the PDF.
    expect((await h.req('POST', '/v1/blobs/download-url', { key: pdf }, s.accessToken)).status).toBe(200);

    expect((await patch(s, job.id, 'phone1', 'received')).json).toMatchObject({ status: 'received', claimedBy: 'phone1' });
    expect((await patch(s, job.id, 'phone1', 'printing')).json.status).toBe('printing');
    expect((await patch(s, job.id, 'phone1', 'done')).json.status).toBe('done');

    const seen = (await h.req('GET', `/v1/print-jobs/${job.id}`, undefined, s.accessToken)).json;
    expect(seen.status).toBe('done');
    // done jobs leave the open list but stay in "recent" for the sender's status view
    expect((await h.req('GET', '/v1/print-jobs', undefined, s.accessToken)).json.jobs).toEqual([]);
    expect((await h.req('GET', '/v1/print-jobs?status=recent', undefined, s.accessToken)).json.jobs[0].status).toBe('done');

    off();
    const pj = notes.filter((n) => n.kind === 'print-job');
    expect(pj.map((n) => [n.deviceId, n.status])).toEqual([
      ['web1', 'queued'],
      ['phone1', 'received'],
      ['phone1', 'printing'],
      ['phone1', 'done'],
    ]);
    expect(pj.every((n) => n.jobId === job.id)).toBe(true);
  });

  test('transitions are validated: only the phone that took a job moves it on; done is final', async () => {
    const s = await h.plusUser('pj-rules@example.com', 'web1');
    await registerPhone(s, 'phoneA');
    await registerPhone(s, 'phoneB');
    const pdf = await uploadPdf(s, 'rules');
    const job = (await create(s, { pdf })).json;

    expect((await patch(s, job.id, 'phoneA', 'printing')).json.error.code).toBe('bad_transition'); // must take it first
    expect((await patch(s, job.id, 'phoneA', 'received')).status).toBe(200);
    expect((await patch(s, job.id, 'phoneA', 'received')).status).toBe(200); // retried request: harmless
    const taken = await patch(s, job.id, 'phoneB', 'received');
    expect(taken.status).toBe(409);
    expect(taken.json.error.code).toBe('taken');
    expect((await patch(s, job.id, 'phoneB', 'printing')).json.error.code).toBe('taken');
    // phoneB no longer sees the job phoneA holds
    expect((await h.req('GET', '/v1/print-jobs?forDevice=phoneB', undefined, s.accessToken)).json.jobs).toEqual([]);

    // Hand it back, phoneB takes it, it fails, the sender queues it again.
    expect((await patch(s, job.id, 'phoneA', 'queued')).json).toMatchObject({ status: 'queued', claimedBy: null });
    expect((await patch(s, job.id, 'phoneB', 'received')).json.claimedBy).toBe('phoneB');
    expect((await patch(s, job.id, 'phoneB', 'printing')).status).toBe(200);
    expect((await patch(s, job.id, 'phoneB', 'failed', 'Printer is out of paper')).json).toMatchObject({ status: 'failed', error: 'Printer is out of paper' });
    expect((await patch(s, job.id, 'web1', 'queued')).json).toMatchObject({ status: 'queued', error: null, claimedBy: null });
    expect((await patch(s, job.id, 'web1', 'cancelled')).json.status).toBe('cancelled');
    expect((await patch(s, job.id, 'phoneA', 'received')).json.error.code).toBe('bad_transition');
    expect((await patch(s, job.id, 'phoneA', 'bogus')).status).toBe(400);
  });

  test('a job sent to one phone is only offered to that phone', async () => {
    const s = await h.plusUser('pj-target@example.com', 'web1');
    await registerPhone(s, 'phoneA');
    await registerPhone(s, 'phoneB');
    const pdf = await uploadPdf(s, 'target');
    expect((await create(s, { pdf, targetDevice: 'nope' })).status).toBe(400);
    const job = (await create(s, { pdf, targetDevice: 'phoneA' })).json;
    expect((await h.req('GET', '/v1/print-jobs?forDevice=phoneB', undefined, s.accessToken)).json.jobs).toEqual([]);
    expect((await patch(s, job.id, 'phoneB', 'received')).json.error.code).toBe('taken');
    expect((await patch(s, job.id, 'phoneA', 'received')).status).toBe(200);
  });

  test('the same client id twice gives the same job (safe retries)', async () => {
    const s = await h.plusUser('pj-idem@example.com', 'web1');
    const pdf = await uploadPdf(s, 'idem');
    const id = '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
    const a = await create(s, { pdf, id });
    const b = await create(s, { pdf, id, title: 'Different' });
    expect(a.json.id).toBe(id);
    expect(b.json).toMatchObject({ id, title: 'GST bill' });
    expect((await h.req('GET', '/v1/print-jobs?status=recent', undefined, s.accessToken)).json.jobs).toHaveLength(1);
  });

  test("one user cannot see or move another user's jobs (RLS + routes)", async () => {
    const a = await h.plusUser('pj-a@example.com', 'webA');
    const b = await h.plusUser('pj-b@example.com', 'webB');
    const pdf = await uploadPdf(a, 'private');
    const job = (await create(a, { pdf, deviceId: 'webA' })).json;
    expect((await h.req('GET', `/v1/print-jobs/${job.id}`, undefined, b.accessToken)).status).toBe(404);
    expect((await h.req('GET', '/v1/print-jobs?status=recent', undefined, b.accessToken)).json.jobs).toEqual([]);
    expect((await patch(b, job.id, 'webB', 'cancelled')).status).toBe(404);
    // b cannot reference a's PDF either: it is not b's blob
    expect((await create(b, { pdf, deviceId: 'webB' })).json.error.code).toBe('not_uploaded');
    // Straight SQL as user b under RLS sees nothing.
    const rows = await h.kit.deps.db.tx((q) => q.query('select id from print_jobs'), { userId: b.user.id });
    expect(rows.rows).toEqual([]);
  });

  test('jobs expire after 24 hours, then the worker removes them and later their PDF', async () => {
    const s = await h.plusUser('pj-exp@example.com', 'web1');
    await registerPhone(s, 'phone1');
    const pdf = await uploadPdf(s, 'expiring');
    const job = (await create(s, { pdf })).json;
    // Within the day the PDF is kept even though no synced item references it.
    await priv((q) => q.query(`update blobs set created_at = now() - interval '2 days' where user_id = $1`, [s.user.id]));
    const before = await runJobs(h.ctx);
    expect(before.printJobs).toBe(0);
    expect(h.kit.store.objects.has(`${s.user.id}/b/${pdf.slice(2)}`)).toBe(true);

    // A day later (moved in the database: advancing the clock would also expire the access token).
    await priv((q) => q.query('update print_jobs set expires_at = $2 where user_id = $1', [s.user.id, new Date(h.ctx.now() - 1000)]));
    expect((await h.req('GET', `/v1/print-jobs/${job.id}`, undefined, s.accessToken)).status).toBe(404);
    expect((await patch(s, job.id, 'phone1', 'received')).json.error.code).toBe('expired');
    expect((await h.req('GET', '/v1/print-jobs?forDevice=phone1', undefined, s.accessToken)).json.jobs).toEqual([]);

    const after = await runJobs(h.ctx);
    expect(after.printJobs).toBeGreaterThanOrEqual(1);
    expect((await priv((q) => q.query('select count(*)::int n from print_jobs where user_id = $1', [s.user.id]))).rows[0].n).toBe(0);
    await runJobs(h.ctx); // the blob is now unreferenced and old: collected
    expect(h.kit.store.objects.has(`${s.user.id}/b/${pdf.slice(2)}`)).toBe(false);
  });

  test('Professional: 3,000 far prints a month; the same job counts once; the next month starts again', async () => {
    const s = await h.plusUser('pj-month@example.com', 'web1');
    const pdf = await uploadPdf(s, 'month');
    const far = async () => (await h.req('GET', '/v1/me', undefined, s.accessToken)).json.farPrints;
    expect(await far()).toMatchObject({ used: 0, limit: 3000 });
    expect((await create(s, { pdf, id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c51' })).status).toBe(201);
    await create(s, { pdf, id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c51' });
    expect((await far()).used).toBe(1);
    await h.kit.deps.db.tx((q) => q.query('update far_print_usage set jobs = 3000'), { privileged: true });
    const over = await create(s, { pdf, id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c52' });
    expect([over.status, over.json.error.code]).toEqual([429, 'far_print_limit']);
    await h.kit.deps.db.tx((q) => q.query("update far_print_usage set month = '2020-01'"), { privileged: true });
    expect((await create(s, { pdf, id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c53' })).status).toBe(201);
    expect((await far()).used).toBe(1);
  });

  test('at most 50 open jobs per account', async () => {
    const s = await h.plusUser('pj-cap@example.com', 'web1');
    const pdf = await uploadPdf(s, 'cap');
    await priv(async (q) => {
      for (let i = 0; i < 50; i++) {
        await q.query(
          `insert into print_jobs (user_id, id, source_device, title, page_count, pdf_sha256, pdf_size, expires_at) values ($1, gen_random_uuid(), 'web1', 't', 1, $2, 10, now() + interval '1 day')`,
          [s.user.id, pdf.slice(2)],
        );
      }
    });
    const r = await create(s, { pdf });
    expect(r.status).toBe(413);
    expect(r.json.error.code).toBe('quota');
  });

  test('the realtime socket forwards print-job notes as t=print-job (and not to the writer)', async () => {
    const { StreamRegistry } = await import('../streams');
    const s = await h.plusUser('pj-ws@example.com', 'web1');
    const sent: any[] = [];
    const listeners: Record<string, Function[]> = {};
    const fake = (deviceId: string) => ({
      OPEN: 1,
      readyState: 1,
      bufferedAmount: 0,
      send: (m: string) => sent.push({ to: deviceId, m: JSON.parse(m) }),
      on: (ev: string, fn: Function) => ((listeners[deviceId + ev] ??= []).push(fn)),
      ping() {},
      terminate() {},
      close() {},
    });
    const reg = new StreamRegistry(h.ctx);
    reg.add(s.user.id, fake('phone1') as any, 'phone1');
    reg.add(s.user.id, fake('web1') as any, 'web1');
    const pdf = await uploadPdf(s, 'ws');
    const job = (await create(s, { pdf })).json;
    await new Promise((r) => setTimeout(r, 20));
    for (const k of Object.keys(listeners)) if (k.endsWith('close')) listeners[k].forEach((f) => f());
    // Devices coming and going are told too (far-print.test.ts).
    expect(sent.filter((x) => x.m.t !== 'devices')).toEqual([{ to: 'phone1', m: { t: 'print-job', id: job.id, status: 'queued', deviceId: 'web1' } }]);
  });
});
