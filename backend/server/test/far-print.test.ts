// Far print and account security: live devices, their printers, and signing the others out.
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { decodeNote, encodeNote } from '../adapters/hub';
import { Harness, type Session } from './helpers';

let h: Harness;
beforeAll(async () => { h = await Harness.create(); });
afterAll(() => h.close());
const list = async (s: Session) => (await h.req('GET', '/v1/auth/devices', undefined, s.accessToken)).json.devices as any[];
const enrol = (s: Session, deviceId: string, platform = 'web') => h.req('PUT', '/v1/devices/me', { deviceId, platform, name: deviceId }, s.accessToken);
const printer = (s: Session, deviceId: string, p: unknown, auto = false) => h.req('PUT', '/v1/devices/me/printer', { deviceId, printer: p, auto }, s.accessToken);

test('a device shows its printer to the account, and takes it back', async () => {
  const s = await h.plusUser('far1@example.com');
  await enrol(s, 'shop');
  expect((await printer(s, 'shop', { name: 'A4 Lite', state: 'ready' }, true)).status).toBe(200);
  expect((await list(s)).find((d) => d.deviceId === 'shop')).toMatchObject({ online: false, auto: true, printer: { name: 'A4 Lite', state: 'ready' } });
  await printer(s, 'shop', null);
  expect((await list(s)).find((d) => d.deviceId === 'shop')).toMatchObject({ auto: false, printer: null });
  // A device that was signed out does not come back by reporting.
  await printer(s, 'ghost', { name: 'X', state: 'ready' });
  expect((await list(s)).some((d) => d.deviceId === 'ghost')).toBe(false);
  expect((await printer(s, 'shop', { name: 'X', state: 'odd' })).status).toBe(400);
});

test('free accounts cannot use it, and accounts do not see each other', async () => {
  const free = await h.signup('far-free@example.com');
  expect((await printer(free, 'a', null)).status).toBe(402);
  const a = await h.plusUser('far-a@example.com');
  const b = await h.plusUser('far-b@example.com');
  await enrol(a, 'shared1');
  await enrol(b, 'shared1');
  await printer(b, 'shared1', { name: 'B printer', state: 'ready' });
  expect((await list(a)).find((d) => d.deviceId === 'shared1').printer).toBe(null);
});

test('a job for one device is offered only there', async () => {
  const s = await h.plusUser('far2@example.com');
  for (const d of ['one', 'two', 'three']) await enrol(s, d);
  const pdf = Buffer.from('%PDF-1.4 far');
  const sha = createHash('sha256').update(pdf).digest('hex');
  await h.req('POST', '/v1/blobs/upload-url', { sha256: sha, size: pdf.length, contentType: 'application/pdf' }, s.accessToken);
  h.kit.store.put(`${s.user.id}/b/${sha}`, pdf, 'application/pdf');
  const job = await h.req('POST', '/v1/print-jobs', { deviceId: 'one', targetDevice: 'two', title: 'Notice', pageCount: 1, pdf: `b/${sha}` }, s.accessToken);
  expect(job.status).toBe(201);
  const open = async (d: string) => (await h.req('GET', `/v1/print-jobs?status=open&forDevice=${d}`, undefined, s.accessToken)).json.jobs.length;
  expect([await open('one'), await open('two'), await open('three')]).toEqual([0, 1, 0]);
  expect((await h.req('PATCH', `/v1/print-jobs/${job.json.id}`, { deviceId: 'three', status: 'received' }, s.accessToken)).status).toBe(409);
});

test('sign out all others: they stop at once, this one goes on, and the list says so', async () => {
  const s = await h.plusUser('far3@example.com');
  await enrol(s, 'old1');
  const r = await h.req('POST', '/v1/auth/devices/sign-out-others', { deviceId: 'mine', platform: 'web' }, s.accessToken);
  expect(r.status).toBe(200);
  expect((await h.req('GET', '/v1/me', undefined, s.accessToken)).status).toBe(401);
  expect((await h.req('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken, deviceId: 'old1' })).status).toBeGreaterThanOrEqual(400);
  const mine = { ...s, accessToken: r.json.accessToken };
  expect((await list(mine)).map((d) => d.deviceId)).toEqual(['mine']);
  const act = (await h.req('GET', '/v1/auth/activity', undefined, mine.accessToken)).json.activity;
  expect(act[0].action).toBe('others_signed_out');
  const other = await h.plusUser('far4@example.com');
  expect((await h.req('GET', '/v1/auth/activity', undefined, other.accessToken)).json.activity.some((a: any) => a.action === 'others_signed_out')).toBe(false);
});

test('the device note survives the trip between servers', () => {
  const note = { seq: 0, deviceId: 'd1', kind: 'devices' as const };
  expect(decodeNote(encodeNote('u1', note))).toEqual({ userId: 'u1', note });
});
