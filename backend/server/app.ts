import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { randomUUID } from 'node:crypto';
import { Ctx, type Deps } from './context';
import { ApiError, E } from './errors';
import { assistantRoutes } from './routes/assistant';
import { authRoutes } from './routes/auth';
import { blobRoutes } from './routes/blobs';
import { devRoutes } from './routes/dev';
import { meRoutes } from './routes/me';
import { printJobRoutes } from './routes/print-jobs';
import { streamRoutes } from './routes/stream';
import { syncRoutes } from './routes/sync';
import { toolUsageRoutes } from './routes/tools-usage';
import { mcpConnectionRoutes } from './mcp/connections';
import { mcpRoutes } from './mcp/route';
import { oauthRoutes } from './mcp/oauth';

export interface BuiltApp { app: FastifyInstance; ctx: Ctx }

/** Paths that answer any origin (see openCors below). */
export const isOpenCorsPath = (url: string) => /^\/(mcp|oauth\/(token|register)|\.well-known\/oauth-[a-z-]+)(\/|\?|$)/.test(url);

/** Never log tokens, bodies, emails, phones or codes: requests are logged as method + path only. */
function loggerOptions(deps: Deps, logger?: FastifyServerOptions['logger'], stream?: { write(s: string): void }) {
  if (logger !== undefined) return logger;
  return {
    stream,
    level: deps.config.nodeEnv === 'production' ? 'info' : 'debug',
    serializers: {
      req: (r: any) => ({ method: r.method, path: String(r.url ?? '').split('?')[0], id: r.id }),
      res: (r: any) => ({ status: r.statusCode }),
    },
    redact: ['req.headers', 'res.headers'],
  };
}

export async function buildApp(deps: Deps, opts: { logger?: FastifyServerOptions['logger']; logStream?: { write(s: string): void } } = {}): Promise<BuiltApp> {
  const cfg = deps.config;
  const app = Fastify({
    logger: loggerOptions(deps, opts.logger, opts.logStream) as any,
    genReqId: () => randomUUID(),
    // N trusted hops: believe the socket peer plus N-1 forwarded entries, so the client address is the right-most one
    // the outermost proxy we trust appended (Fastify's plain `true` would trust the client-supplied left-most entry).
    trustProxy: cfg.trustProxy > 0 ? (_addr: string, hop: number) => hop < cfg.trustProxy : false,
    bodyLimit: 1024 * 1024,
    requestTimeout: 30_000,
    connectionTimeout: 30_000,
    forceCloseConnections: true,
  });
  const ctx = new Ctx(deps);
  ctx.logError = (e, msg) => app.log.error({ code: (e as any)?.code, name: (e as any)?.name }, msg);
  app.decorate('ctx', ctx);

  // Strict CORS: only the listed website origins. Native apps send no Origin header and are unaffected.
  const strictCors = {
    origin: (origin: string | undefined, cb: (e: Error | null, allow: boolean) => void) => cb(null, !origin || cfg.corsOrigins.includes(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['authorization', 'content-type', 'x-device-id'],
    exposedHeaders: ['x-request-id', 'retry-after', 'ratelimit-limit', 'ratelimit-remaining', 'ratelimit-reset'],
    maxAge: 600,
  };
  // The MCP endpoint and the OAuth discovery/registration/token endpoints are public by design (bearer tokens, no
  // cookies), so browser-based AI clients (e.g. MCP Inspector) may call them from any origin.
  const openCors = {
    origin: true,
    credentials: false,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['authorization', 'content-type', 'mcp-protocol-version', 'mcp-session-id', 'last-event-id', 'accept'],
    exposedHeaders: ['x-request-id', 'retry-after', 'www-authenticate', 'mcp-session-id', 'mcp-protocol-version'],
    maxAge: 600,
  };
  await app.register(cors, {
    delegator: (req: any, cb: (e: Error | null, o: any) => void) => cb(null, isOpenCorsPath(String(req.url ?? '')) ? openCors : strictCors),
  });
  await app.register(websocket, { options: { maxPayload: 1024 } });

  app.addHook('onRequest', async (req, reply) => {
    reply.header('x-request-id', req.id);
  });
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('x-content-type-options', 'nosniff');
    reply.header('cache-control', 'no-store');
    reply.header('referrer-policy', 'no-referrer');
    reply.header('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
    reply.header('cross-origin-resource-policy', 'cross-origin');
    if (cfg.nodeEnv === 'production') reply.header('strict-transport-security', 'max-age=15552000; includeSubDomains');
    return payload;
  });

  // Coarse per-IP ceiling in memory (cheap, per instance). Per-account and per-user limits live in Postgres.
  const ipHits = new Map<string, { n: number; reset: number }>();
  app.addHook('onRequest', async (req) => {
    if (req.url === '/healthz' || req.url === '/readyz') return;
    const now = ctx.now();
    if (ipHits.size > 20_000) ipHits.clear();
    let h = ipHits.get(req.ip);
    if (!h || h.reset <= now) ipHits.set(req.ip, (h = { n: 0, reset: now + 60_000 }));
    if (++h.n > 600) throw E.rateLimited((h.reset - now) / 1000, 600, (h.reset - now) / 1000);
  });

  app.setErrorHandler((err: any, req, reply) => {
    if (err instanceof ApiError) {
      for (const [k, v] of Object.entries(err.headers ?? {})) reply.header(k, v);
      return reply.status(err.status).send({ error: { code: err.code, message: err.message } });
    }
    if (err?.code === 'FST_ERR_CTP_BODY_TOO_LARGE' || err?.statusCode === 413) {
      return reply.status(413).send({ error: { code: 'too_large', message: 'Request is too large' } });
    }
    if (err?.code === '22P05' || err?.code === '22021' || err?.code === '22P02') {
      return reply.status(400).send({ error: { code: 'bad_request', message: 'The request contains characters that cannot be stored' } });
    }
    if (err?.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
      return reply.status(err.statusCode).send({ error: { code: 'bad_request', message: 'Invalid request' } });
    }
    // Log the error class and Postgres code only: messages can carry user data (emails, ids).
    req.log.error({ name: err?.name, code: err?.code, constraint: err?.constraint }, 'request failed');
    return reply.status(500).send({ error: { code: 'server', message: 'Something went wrong' } });
  });
  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: { code: 'not_found', message: 'Not found' } }));

  // Liveness: the process answers (no database call, so a Neon hiccup never restarts healthy containers).
  app.get('/healthz', async () => ({ ok: true }));
  // Readiness: the database answers within 3 s. DigitalOcean routes traffic only to ready instances.
  app.get('/readyz', async (_req, reply) => {
    try {
      await Promise.race([deps.db.ping(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000).unref())]);
      return { ready: true };
    } catch {
      return reply.status(503).send({ ready: false });
    }
  });

  await app.register(authRoutes, { ctx });
  await app.register(meRoutes, { ctx });
  await app.register(syncRoutes, { ctx });
  await app.register(blobRoutes, { ctx });
  await app.register(streamRoutes, { ctx });
  await app.register(printJobRoutes, { ctx });
  await app.register(assistantRoutes, { ctx });
  await app.register(toolUsageRoutes, { ctx });
  await app.register(oauthRoutes, { ctx });
  await app.register(mcpConnectionRoutes, { ctx });
  await app.register(mcpRoutes, { ctx });
  if (deps.dev) await app.register(devRoutes, { ctx });

  app.addHook('onClose', async () => {
    await ctx.idle();
  });
  return { app, ctx };
}

declare module 'fastify' {
  interface FastifyInstance { ctx: Ctx }
}
