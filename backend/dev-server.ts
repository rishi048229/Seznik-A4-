/**
 * DEV ONLY. A tiny in-memory copy of the cloud API so the phone app and website can be tested without
 * an AWS account. It runs the same service code as the Lambdas (src/service.ts) against in-memory
 * storage, but its "login" is fake: ANY token of the form `dev-<name>` is accepted as user `<name>`.
 * It listens on 127.0.0.1 only, keeps everything in memory (a restart wipes it) and refuses to start
 * inside AWS or when NODE_ENV=production.
 *
 *   npm run dev:server            # http://127.0.0.1:8787
 *   curl -H "Authorization: Bearer dev-alice" http://127.0.0.1:8787/v1/me
 *
 * From an Android emulator use http://10.0.2.2:8787 (the host loopback). For a real phone use adb:
 *   adb reverse tcp:8787 tcp:8787   and then http://127.0.0.1:8787 on the phone.
 */
import { createHash } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { LIMITS } from './src/config';
import { errorResp, type Req, type Resp } from './src/http';
import { MemoryBlobStore, MemoryRepo } from './src/memory-repo';
import * as routes from './src/routes';
import type { Deps } from './src/service';

if (process.env.NODE_ENV === 'production' || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_EXECUTION_ENV) {
  console.error('dev-server is for local development only and must not run in production.');
  process.exit(1);
}

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT ?? 8787);
const ORIGIN = `http://${HOST}:${PORT}`;

const blobs = new MemoryBlobStore(`${ORIGIN}/dev-blob`);
const deps: Deps = {
  repo: new MemoryRepo(),
  blobs,
  now: () => Date.now(),
  deleteIdentity: async () => undefined,
};

const profile = async (req: Req) => ({ email: `${req.username.replace(/^dev_/, '')}@dev.local` });
const table: Record<string, (req: Req) => Promise<Resp>> = {
  'GET /v1/me': (r) => routes.meGet(profile)(deps, r),
  'DELETE /v1/me': (r) => routes.meDelete(deps, r),
  'POST /v1/sync/pull': (r) => routes.syncPull(deps, r),
  'POST /v1/sync/push': (r) => routes.syncPush(deps, r),
  'POST /v1/blobs/upload-url': (r) => routes.blobUpload(deps, r),
  'POST /v1/blobs/download-url': (r) => routes.blobDownload(deps, r),
  'GET /v1/export': (r) => routes.exportGet(deps, r),
};

const isLocalOrigin = (o: string | undefined) => !!o && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);

function cors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (isLocalOrigin(origin)) {
    res.setHeader('access-control-allow-origin', origin as string);
    res.setHeader('vary', 'origin');
  }
  res.setHeader('access-control-allow-methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('access-control-allow-headers', 'authorization,content-type,x-amz-checksum-sha256');
}

function readBody(req: IncomingMessage, max: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let n = 0;
    req.on('data', (c: Buffer) => {
      n += c.length;
      if (n > max) {
        reject(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, resp: Resp) {
  res.statusCode = resp.status;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(resp.body === undefined ? undefined : JSON.stringify(resp.body));
}

const server = createServer(async (req, res) => {
  cors(req, res);
  const url = new URL(req.url ?? '/', ORIGIN);
  const started = Date.now();
  try {
    if (req.method === 'OPTIONS') return void ((res.statusCode = 204), res.end());
    if (url.pathname === '/' && req.method === 'GET') return send(res, { status: 200, body: { ok: true, devOnly: true, auth: 'Authorization: Bearer dev-<name>' } });

    // "Presigned" blob URLs: the same checks S3 would make (exact length, SHA-256 of the body).
    if (url.pathname.startsWith('/dev-blob/')) {
      const key = decodeURIComponent(url.pathname.slice('/dev-blob/'.length));
      if (!/^[A-Za-z0-9_-]+\/b\/[a-f0-9]{64}$/.test(key)) return send(res, { status: 400, body: { error: { code: 'bad_request', message: 'bad blob key' } } });
      if (req.method === 'PUT') {
        const body = await readBody(req, LIMITS.maxBlobBytes);
        const digest = createHash('sha256').update(body).digest('hex');
        if (digest !== key.slice(-64)) return send(res, { status: 400, body: { error: { code: 'bad_request', message: 'checksum does not match' } } });
        blobs.objects.set(key, body);
        return void ((res.statusCode = 200), res.end());
      }
      if (req.method === 'GET') {
        const b = blobs.objects.get(key);
        if (!b) return send(res, { status: 404, body: { error: { code: 'not_found', message: 'No such blob' } } });
        res.statusCode = 200;
        return void res.end(b);
      }
      return send(res, { status: 405, body: { error: { code: 'bad_request', message: 'method not allowed' } } });
    }

    const handler = table[`${req.method} ${url.pathname}`];
    if (!handler) return send(res, { status: 404, body: { error: { code: 'not_found', message: 'Unknown route' } } });
    const token = /^Bearer\s+(dev-[a-z0-9_-]{1,32})$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) return send(res, { status: 401, body: { error: { code: 'unauthorized', message: 'Dev auth: send "Authorization: Bearer dev-<name>"' } } });
    const user = `dev_${token.slice(4).toLowerCase()}`;
    const body = req.method === 'GET' || req.method === 'DELETE' ? undefined : (await readBody(req, LIMITS.maxRequestBytes + 1)).toString('utf8');
    const out = await handler({
      sub: user,
      username: user,
      accessToken: token,
      method: req.method ?? 'GET',
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      body,
    });
    send(res, out);
    console.log(`${req.method} ${url.pathname} -> ${out.status} (${Date.now() - started} ms)`);
  } catch (err) {
    send(res, errorResp(err));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Seznik A4 DEV API on ${ORIGIN}  (in-memory, fake login: Authorization: Bearer dev-<name>)`);
});
