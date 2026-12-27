import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import WebSocket from 'ws';
import { PgHub, decodeNote, encodeNote, MemoryHub, NOTIFY_CHANNEL, type PgListener } from '../adapters/hub';
import { Harness, doc, type Session } from './helpers';

let h: Harness;
let base = '';
beforeAll(async () => {
  h = await Harness.create();
  await h.app.listen({ port: 0, host: '127.0.0.1' });
  base = `ws://127.0.0.1:${(h.app.server.address() as any).port}`;
});
afterAll(async () => { await h.close(); });

async function ticket(s: Session, deviceId: string) {
  const r = await h.req('POST', '/v1/stream-ticket', { deviceId }, s.accessToken);
  expect(r.status).toBe(200);
  return r.json.ticket as string;
}

interface Client { ws: WebSocket; msgs: any[]; closed: Promise<number> }
function open(): Client {
  const ws = new WebSocket(base + '/v1/stream');
  const msgs: any[] = [];
  ws.on('message', (d) => msgs.push(JSON.parse(d.toString())));
  const closed = new Promise<number>((res) => ws.on('close', (code) => res(code)));
  return { ws, msgs, closed };
}
const opened = (c: Client) => new Promise<void>((res, rej) => { c.ws.on('open', () => res()); c.ws.on('error', rej); });
const until = async (fn: () => boolean, ms = 3000) => { const end = Date.now() + ms; while (!fn()) { if (Date.now() > end) throw new Error('timeout'); await new Promise((r) => setTimeout(r, 15)); } };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function connect(s: Session, deviceId: string) {
  const c = open();
  await opened(c);
  c.ws.send(JSON.stringify({ t: 'auth', ticket: await ticket(s, deviceId) }));
  await until(() => c.msgs.some((m) => m.t === 'ready'));
  return c;
}

describe('websocket nudges', () => {
  test('another device is nudged after a push; the writer and other users are not', async () => {
    const s = await h.plusUser('ws@example.com', 'phone');
    const other = await h.plusUser('ws-other@example.com', 'phone');
    const phone = await connect(s, 'phone');
    const web = await connect(s, 'web1');
    const stranger = await connect(other, 'web9');
    const r = await h.req('POST', '/v1/sync/push', { deviceId: 'phone', items: [doc('a', Date.now())] }, s.accessToken);
    expect(r.json.results[0].status).toBe('ok');
    await until(() => web.msgs.some((m) => m.t === 'changed'));
    expect(web.msgs.find((m) => m.t === 'changed')).toEqual({ t: 'changed', seq: 1, deviceId: 'phone' });
    await wait(200);
    expect(phone.msgs.filter((m) => m.t === 'changed')).toHaveLength(0);
    expect(stranger.msgs.filter((m) => m.t === 'changed')).toHaveLength(0);
    // the nudge carries no item data
    expect(JSON.stringify(web.msgs)).not.toContain('title');
    // a conflict or rejected-only push sends nothing
    const before = web.msgs.length;
    await h.req('POST', '/v1/sync/push', { deviceId: 'phone', items: [{ collection: 'documents', id: 'nodata', updatedAt: Date.now() }] }, s.accessToken);
    await wait(150);
    expect(web.msgs.length).toBe(before);
    for (const c of [phone, web, stranger]) c.ws.close();
  });

  test('a ticket works once and expires after 60 seconds', async () => {
    const s = await h.plusUser('ws-ticket@example.com', 'p');
    const t = await ticket(s, 'p');
    const c1 = open(); await opened(c1);
    c1.ws.send(JSON.stringify({ t: 'auth', ticket: t }));
    await until(() => c1.msgs.some((m) => m.t === 'ready'));
    const c2 = open(); await opened(c2);
    c2.ws.send(JSON.stringify({ t: 'auth', ticket: t }));
    expect(await c2.closed).toBe(4401);
    const t2 = await ticket(s, 'p');
    h.kit.clock.advance(61_000);
    const c3 = open(); await opened(c3);
    c3.ws.send(JSON.stringify({ t: 'auth', ticket: t2 }));
    expect(await c3.closed).toBe(4401);
    c1.ws.close();
  });

  test('bad first messages and silence are closed', async () => {
    const c = open(); await opened(c);
    c.ws.send('not json');
    expect(await c.closed).toBe(4401);
    const d = open(); await opened(d);
    d.ws.send(JSON.stringify({ t: 'auth', ticket: 'guess' }));
    expect(await d.closed).toBe(4401);
  });

  test('needs a plan with sync, a bearer token, and caps connections per user', async () => {
    const free = await h.signup('ws-free@example.com');
    expect((await h.req('POST', '/v1/stream-ticket', { deviceId: 'x' }, free.accessToken)).status).toBe(402);
    expect((await h.req('POST', '/v1/stream-ticket', { deviceId: 'x' })).status).toBe(401);
    const s = await h.plusUser('ws-cap@example.com', 'p');
    const conns: Client[] = [];
    for (let i = 0; i < 8; i++) conns.push(await connect(s, 'd' + i));
    const ninth = open(); await opened(ninth);
    ninth.ws.send(JSON.stringify({ t: 'auth', ticket: await ticket(s, 'd9') }));
    expect(await ninth.closed).toBe(4429);
    conns.forEach((c) => c.ws.close());
  });

  test('deleting the account closes its sockets', async () => {
    const s = await h.plusUser('ws-del@example.com', 'p');
    const c = await connect(s, 'p');
    await h.req('DELETE', '/v1/me', { password: 'correct horse battery' }, s.accessToken);
    expect(await c.closed).toBe(4401);
  });
});

describe('hubs', () => {
  test('MemoryHub delivers to subscribers of that user only, and unsubscribe works', async () => {
    const hub = new MemoryHub();
    const a: any[] = [], b: any[] = [];
    const off = hub.subscribe('u1', (n) => a.push(n));
    hub.subscribe('u2', (n) => b.push(n));
    await hub.publish('u1', { seq: 3, deviceId: 'x' });
    off();
    await hub.publish('u1', { seq: 4, deviceId: 'x' });
    expect(a).toEqual([{ seq: 3, deviceId: 'x' }]);
    expect(b).toEqual([]);
  });

  test('notify payload round trips and garbage is ignored', () => {
    const p = encodeNote('u1', { seq: 12, deviceId: 'ph' });
    expect(decodeNote(p)).toEqual({ userId: 'u1', note: { seq: 12, deviceId: 'ph' } });
    expect(Buffer.byteLength(p)).toBeLessThan(8000);
    expect(decodeNote('{"u":1}')).toBeNull();
    expect(decodeNote('nope')).toBeNull();
  });

  test('PgHub publishes through pg_notify and fans out what the listener hears', async () => {
    const sent: any[] = [];
    const handlers: Record<string, (a: any) => void> = {};
    const queries: string[] = [];
    const listener: PgListener = {
      connect: async () => {},
      query: async (t) => { queries.push(t); },
      on: (ev, fn) => { handlers[ev] = fn; return listener; },
      end: async () => {},
    };
    const hub = new PgHub({ query: async (t, p) => { sent.push([t, p]); } }, () => listener);
    await hub.start();
    expect(queries).toEqual([`LISTEN ${NOTIFY_CHANNEL}`]);
    const got: any[] = [];
    hub.subscribe('u1', (n) => got.push(n));
    await hub.publish('u1', { seq: 9, deviceId: 'd' });
    expect(sent[0][0]).toBe('select pg_notify($1, $2)');
    expect(sent[0][1][0]).toBe(NOTIFY_CHANNEL);
    handlers.notification({ channel: NOTIFY_CHANNEL, payload: sent[0][1][1] }); // what Postgres would deliver
    handlers.notification({ channel: 'other', payload: sent[0][1][1] });
    handlers.notification({ channel: NOTIFY_CHANNEL, payload: 'garbage' });
    expect(got).toEqual([{ seq: 9, deviceId: 'd' }]);
    await hub.close();
  });
});
