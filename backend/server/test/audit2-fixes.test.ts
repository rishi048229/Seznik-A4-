// Regression tests for the second production audit (2026-12): database drops, storage, print jobs, sockets, worker.
import { createHash } from 'node:crypto';
import net from 'node:net';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { PgHub } from '../adapters/hub';
import { createPgDb } from '../db';
import { classifyRedirect, impersonationProblem } from '../mcp/known-apps';
import { StreamRegistry } from '../streams';
import { accountWhere } from '../util';
import { runJobs } from '../worker';
import { Harness, type Session } from './helpers';

let h: Harness;
beforeAll(async () => {
  h = await Harness.create();
});
afterAll(async () => {
  await h.close();
});
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const priv = (fn: (q: any) => Promise<any>): Promise<any> => h.kit.deps.db.tx(fn, { privileged: true });
const uploadUrl = (s: Session, bytes: Buffer, contentType: string) => h.req('POST', '/v1/blobs/upload-url', { sha256: sha(bytes), size: bytes.length, contentType }, s.accessToken);

test('a database connection dropped inside a transaction rejects that request only, and the next one gets a fresh connection', async () => {
  const msg = (t: string, b: Buffer) => {
    const head = Buffer.alloc(5);
    head.write(t, 0);
    head.writeInt32BE(b.length + 4, 1);
    return Buffer.concat([head, b]);
  };
  const socks: net.Socket[] = [];
  const server = net.createServer((c) => {
    socks.push(c);
    c.on('error', () => {});
    let first = true;
    c.on('data', () => {
      if (first) c.write(Buffer.concat([msg('R', Buffer.from([0, 0, 0, 0])), msg('Z', Buffer.from('I'))]));
      else c.write(Buffer.concat([msg('C', Buffer.from('BEGIN\0')), msg('Z', Buffer.from('T'))]));
      first = false;
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const db = await createPgDb(`postgres://u:p@127.0.0.1:${(server.address() as net.AddressInfo).port}/x`);
  await expect(
    db.tx(async (q) => {
      socks[0].destroy(); // like a Neon restart; without a listener this 'error' ended the whole process
      await new Promise((r) => setTimeout(r, 100));
      return q.query('select 1');
    }),
  ).rejects.toThrow();
  await expect(db.tx(async () => 'fine')).resolves.toBe('fine');
  expect(socks.length).toBe(2);
  await db.close();
  for (const s of socks) s.destroy();
  await new Promise<void>((r) => server.close(() => r()));
});

describe('uploads', () => {
  test('GIF photos are accepted (they used to block every other change on the device)', async () => {
    const s = await h.plusUser('a2-gif@example.com', 'web1');
    const gif = Buffer.from('GIF89a picture');
    expect((await uploadUrl(s, gif, 'image/gif')).status).toBe(200);
    h.kit.store.put(`${s.user.id}/b/${sha(gif)}`, gif, 'image/gif');
    expect((await h.req('POST', '/v1/blobs/confirm', { key: `b/${sha(gif)}` }, s.accessToken)).status).toBe(200);
  });

  test('the same bytes announced with another type are the same file; another size is still refused', async () => {
    const s = await h.plusUser('a2-type@example.com', 'web1');
    const pic = Buffer.from('some picture');
    expect((await uploadUrl(s, pic, 'image/png')).status).toBe(200);
    const again = await uploadUrl(s, pic, 'image/jpeg');
    expect(again.status).toBe(200);
    expect(again.json.headers['Content-Type'] ?? again.json.headers['content-type']).toBe('image/png');
    expect((await h.req('POST', '/v1/blobs/upload-url', { sha256: sha(pic), size: 5, contentType: 'image/png' }, s.accessToken)).status).toBe(400);
  });

  test('a retried delete leaves a photo alone when it was added again since', async () => {
    const s = await h.plusUser('a2-readd@example.com', 'web1');
    const pic = Buffer.from('deleted, then added again');
    const key = `${s.user.id}/b/${sha(pic)}`;
    const orphan = `${s.user.id}/b/${'f'.repeat(64)}`;
    await uploadUrl(s, pic, 'image/png');
    h.kit.store.put(key, pic, 'image/png');
    h.kit.store.put(orphan, pic, 'image/png');
    expect((await h.req('POST', '/v1/blobs/confirm', { key: `b/${sha(pic)}` }, s.accessToken)).status).toBe(200);
    await priv((q) => q.query('insert into blob_deletions (key, next_at) values ($1, $3), ($2, $3)', [key, orphan, new Date(h.ctx.now() - 1000)]));
    await runJobs(h.ctx);
    expect(await h.kit.store.stat(key)).toBeTruthy();
    expect(await h.kit.store.stat(orphan)).toBeFalsy();
    expect((await priv((q) => q.query('select 1 from blob_deletions where key = any($1)', [[key, orphan]]))).rows).toEqual([]);
  });
});

test('one failing worker step does not stop the later ones, and the run still ends as failed', async () => {
  const s = await h.plusUser('a2-worker@example.com', 'web1');
  await priv((q) =>
    q.query(
      `insert into print_jobs (user_id, id, source_device, title, page_count, source, created_at, updated_at, expires_at)
       values ($1, gen_random_uuid(), 'web1', 'old', 1, '{"kind":"document","collection":"documents","id":"bill:x"}', $2, $2, $2)`,
      [s.user.id, new Date(h.ctx.now() - 1000)],
    ),
  );
  const real = h.ctx.db.tx.bind(h.ctx.db);
  let first = true;
  const spy = vi.spyOn(h.ctx.db, 'tx').mockImplementation(((fn: any, c: any) => {
    if (first) {
      first = false;
      return Promise.reject(new Error('step 1 broke'));
    }
    return real(fn, c);
  }) as any);
  await expect(runJobs(h.ctx)).rejects.toThrow('step 1 broke');
  spy.mockRestore();
  expect((await priv((q) => q.query('select 1 from print_jobs where user_id = $1', [s.user.id]))).rows).toEqual([]);
});

describe('print jobs whose phone went away', () => {
  async function printing(email: string) {
    const s = await h.plusUser(email, 'web1');
    const pdf = Buffer.from(`%PDF-1.4 ${email}`);
    await uploadUrl(s, pdf, 'application/pdf');
    h.kit.store.put(`${s.user.id}/b/${sha(pdf)}`, pdf, 'application/pdf');
    const job = (await h.req('POST', '/v1/print-jobs', { deviceId: 'web1', title: 'Bill', pageCount: 1, pdf: `b/${sha(pdf)}` }, s.accessToken)).json;
    const move = (deviceId: string, status: string) => h.req('PATCH', `/v1/print-jobs/${job.id}`, { deviceId, status }, s.accessToken);
    expect((await move('phone1', 'received')).status).toBe(200);
    expect((await move('phone1', 'printing')).status).toBe(200);
    return { s, move };
  }

  test('the app was closed while printing: the same phone can take the job again', async () => {
    const { move } = await printing('a2-pj1@example.com');
    expect((await move('phone1', 'received')).json).toMatchObject({ status: 'received', claimedBy: 'phone1' });
    expect((await move('phone1', 'printing')).status).toBe(200);
    expect((await move('phone1', 'done')).json.status).toBe('done');
  });

  test('another device may cancel or resend only after 30 minutes without a report', async () => {
    const { move } = await printing('a2-pj2@example.com');
    expect((await move('web1', 'queued')).json.error.code).toBe('taken');
    h.kit.clock.advance(31 * 60_000);
    const fresh = await h.req('POST', '/v1/auth/login', { identifier: 'a2-pj2@example.com', password: 'correct horse battery', deviceId: 'web1', platform: 'web' });
    const token = fresh.json.accessToken;
    const jobs = (await h.req('GET', '/v1/print-jobs', undefined, token)).json.jobs;
    const patch = (status: string) => h.req('PATCH', `/v1/print-jobs/${jobs[0].id}`, { deviceId: 'web1', status }, token);
    expect((await patch('done')).json.error.code).toBe('taken'); // only the phone knows that
    expect((await patch('queued')).json).toMatchObject({ status: 'queued', claimedBy: null });
  });
});

test('a socket that closed while its ticket was checked does not use up a place', () => {
  const registry = new StreamRegistry(h.ctx);
  const ws = { readyState: 3, OPEN: 1, on: vi.fn(), bufferedAmount: 0 } as any;
  expect(registry.add('u1', ws, 'd1')).toBe(false);
  expect(registry.count('u1')).toBe(0);
});

test('the listener reconnects once per lost connection and keeps trying while the database is down', async () => {
  vi.useFakeTimers();
  try {
    const made: { fire: (ev: string) => void }[] = [];
    let down = false;
    const hub = new PgHub({ query: async () => ({}) }, () => {
      const on: Record<string, (a?: any) => void> = {};
      const refuse = down;
      made.push({ fire: (ev) => on[ev]?.(new Error('x')) });
      return {
        connect: async () => {
          if (refuse) throw new Error('database is starting');
        },
        query: async () => ({}),
        on: (ev: string, fn: any) => (on[ev] = fn),
        end: async () => {},
      } as any;
    });
    await hub.start();
    down = true;
    made[0].fire('error');
    made[0].fire('end');
    await vi.advanceTimersByTimeAsync(2_100);
    expect(made.length).toBe(2); // one new connection, not two
    down = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(made.length).toBe(3); // the refused one was tried again, then it stays
    await hub.close();
  } finally {
    vi.useRealTimers();
  }
});

test('Cursor may register its own web callback next to its app and localhost ones', () => {
  const uris = ['cursor://anysphere.cursor-mcp/oauth/callback', 'https://www.cursor.com/agents/mcp/oauth/callback', 'http://localhost:8787/callback'];
  expect(impersonationProblem('Cursor', null, uris)).toBeNull();
  expect(classifyRedirect(uris[1])).toMatchObject({ kind: 'verified', app: 'Cursor' });
  expect(impersonationProblem('Cursor', null, ['https://cursor.com.evil.example/cb'])).not.toBeNull();
});

test('operator commands find an account by id, phone or email', async () => {
  expect(accountWhere('98765 43210')).toEqual({ sql: 'phone = $1', value: '+919876543210' });
  expect(accountWhere(' Someone@Example.com ')).toEqual({ sql: 'lower(email) = lower($1)', value: 'Someone@Example.com' });
  const s = await h.signup('a2-admin@example.com');
  const w = accountWhere(s.user.id);
  expect((await priv((q) => q.query(`select email from users where ${w.sql}`, [w.value]))).rows[0].email).toBe('a2-admin@example.com');
});

test('two first Google sign-ins at once: the one that loses the race still signs in', async () => {
  vi.spyOn(h.ctx.d.google, 'verify').mockResolvedValue({ sub: 'g-race', email: 'a2-race@example.com', emailVerified: true } as any);
  const real = h.ctx.db.tx.bind(h.ctx.db);
  let raced = false;
  const spy = vi.spyOn(h.ctx.db, 'tx').mockImplementation(((fn: any, c: any) => {
    if (raced || !c?.privileged) return real(fn, c);
    raced = true;
    return Promise.reject(Object.assign(new Error('duplicate key'), { code: '23505' }));
  }) as any);
  const r = await h.req('POST', '/v1/auth/google', { idToken: 'x'.repeat(30), deviceId: 'web1', platform: 'web' });
  spy.mockRestore();
  expect(raced).toBe(true);
  expect(r.status).toBe(200);
});

test('migration 009 keeps the files already stored', async () => {
  const { createPgliteDb, migrate, migrationsDir } = await import('../db');
  const { cpSync, mkdtempSync, readdirSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'mig-'));
  for (const f of readdirSync(migrationsDir())) if (/^00[1-8]_/.test(f)) cpSync(join(migrationsDir(), f), join(dir, f));
  const lite = await createPgliteDb();
  try {
    await migrate(lite.migrateTarget, dir);
    await lite.db.tx(
      async (q) => {
        const u = (await q.query(`insert into users (email) values ('old@example.com') returning id`)).rows[0];
        await q.query(`insert into blobs (user_id, sha256, size_bytes, content_type) values ($1, $2, 5, 'image/png')`, [u.id, 'a'.repeat(64)]);
      },
      { privileged: true },
    );
    expect(await migrate(lite.migrateTarget)).toEqual(['009_audit2.sql', '010_audit3.sql', '011_far_print.sql', '012_free_five.sql', '013_billing.sql', '014_professional.sql', '015_signup_phone.sql']);
    expect((await lite.db.tx((q) => q.query('select 1 from blobs'), { privileged: true })).rows).toHaveLength(1);
  } finally {
    await lite.db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
