import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda';
import { lambdaHandler } from '../src/handlers/common';
import * as routes from '../src/routes';
import { makeDeps } from './helpers';

const d = makeDeps();
const handler = lambdaHandler({
  'POST /v1/sync/push': (r) => routes.syncPush(d.deps, r),
  'POST /v1/sync/pull': (r) => routes.syncPull(d.deps, r),
  'GET /v1/export': (r) => routes.exportGet(d.deps, r),
  'GET /v1/me': (r) => routes.meGet(async () => ({ email: 'secret@example.com' }))(d.deps, r),
});

const event = (routeKey: string, over: Record<string, unknown> = {}, sub: string | null = 'user-1') =>
  ({
    routeKey,
    rawPath: '/' + routeKey.split(' ')[1],
    headers: { authorization: 'Bearer tok.en.value' },
    isBase64Encoded: false,
    requestContext: { http: { method: routeKey.split(' ')[0] }, authorizer: { jwt: { claims: sub ? { sub } : {} } } },
    ...over,
  }) as unknown as APIGatewayProxyEventV2WithJWTAuthorizer;

let logs: string[] = [];
beforeEach(() => {
  logs = [];
  vi.spyOn(console, 'log').mockImplementation((s) => void logs.push(String(s)));
  vi.spyOn(console, 'error').mockImplementation((s) => void logs.push(String(s)));
});
afterEach(() => vi.restoreAllMocks());

describe('Lambda wrapper', () => {
  it('runs a route for the caller in the token and answers JSON with no-store', async () => {
    const res = await handler(event('POST /v1/sync/push', { body: JSON.stringify({ deviceId: 'd', items: [{ collection: 'documents', id: 'a', updatedAt: 1765800000000, data: { t: 1 } }] }) }));
    expect(res.statusCode).toBe(200);
    expect(res.headers).toMatchObject({ 'content-type': 'application/json', 'cache-control': 'no-store' });
    expect(JSON.parse(res.body!).results[0].status).toBe('ok');
    expect(d.repo.users.has('user-1')).toBe(true);
  });

  it('answers 401 when the token has no subject, and 404 for an unknown route', async () => {
    const none = await handler(event('POST /v1/sync/pull', { body: '{}' }, null));
    expect(none.statusCode).toBe(401);
    expect(JSON.parse(none.body!)).toEqual({ error: { code: 'unauthorized', message: expect.any(String) } });
    const unknown = await handler(event('GET /v1/nope'));
    expect(unknown.statusCode).toBe(404);
  });

  it('uses one error shape: 400 bad JSON, 400 validation, 413 too large', async () => {
    const badJson = await handler(event('POST /v1/sync/pull', { body: '{nope' }));
    expect(badJson.statusCode).toBe(400);
    expect(JSON.parse(badJson.body!).error.code).toBe('bad_request');
    const invalid = await handler(event('POST /v1/sync/pull', { body: JSON.stringify({ limit: 9999 }) }));
    expect(invalid.statusCode).toBe(400);
    const big = await handler(event('POST /v1/sync/push', { body: JSON.stringify({ deviceId: 'd', pad: 'x'.repeat(1024 * 1024 + 1) }) }));
    expect(big.statusCode).toBe(413);
    expect(JSON.parse(big.body!).error.code).toBe('too_large');
  });

  it('decodes base64 bodies, and export takes its cursor from the query string', async () => {
    const body = Buffer.from(JSON.stringify({ cursor: null })).toString('base64');
    expect((await handler(event('POST /v1/sync/pull', { body, isBase64Encoded: true }))).statusCode).toBe(200);
    expect((await handler(event('GET /v1/export', { queryStringParameters: { cursor: 's0' } }))).statusCode).toBe(200);
    expect((await handler(event('GET /v1/export', { queryStringParameters: { cursor: 'zz' } }))).statusCode).toBe(400);
    expect((await handler(event('GET /v1/export', { queryStringParameters: { evil: '1' } }))).statusCode).toBe(400);
  });

  it('turns unexpected failures into a generic 500 and never logs tokens, bodies, ids or contact details', async () => {
    const boom = lambdaHandler({ 'GET /v1/me': async () => { throw new Error('db exploded for secret@example.com'); } });
    const res = await boom(event('GET /v1/me'));
    expect(res.statusCode).toBe(500);
    expect(res.body).not.toContain('exploded');
    await handler(event('GET /v1/me'));
    await handler(event('POST /v1/sync/push', { body: JSON.stringify({ deviceId: 'dev-xyz', items: [{ collection: 'documents', id: 'private-id', updatedAt: 1765800000000, data: { name: 'Asha Rao' } }] }) }));
    const all = logs.join('\n');
    for (const secret of ['tok.en.value', 'secret@example.com', 'Asha Rao', 'private-id', 'dev-xyz', 'user-1', 'exploded']) expect(all).not.toContain(secret);
    expect(all).toContain('"route":"POST /v1/sync/push"');
  });

  it('GET /v1/me includes the looked-up profile', async () => {
    const res = await handler(event('GET /v1/me'));
    expect(JSON.parse(res.body!)).toMatchObject({ userId: 'user-1', email: 'secret@example.com' });
  });
});
