import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, type AuthInfo } from '@modelcontextprotocol/server';
import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../context';
import { E } from '../errors';
import { authenticateMcp, mcpUrl, type Principal } from './auth';
import { buildMcpServer } from './tools';

export const MCP_RATE = { max: 240, windowSec: 60 };

/**
 * POST|GET|DELETE /mcp: the Seznik MCP server over Streamable HTTP.
 * Stateless: every request gets a fresh McpServer bound to the caller's connection. The SDK's handler serves the
 * 2026-07-28 protocol and falls back to stateless 2025-era serving (initialize per request; GET/DELETE answer 405).
 */
export async function mcpRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  const handler = createMcpHandler(
    (rc) => {
      const principal = rc.authInfo?.extra?.principal as Principal | undefined;
      if (!principal) throw new Error('mcp request without a principal');
      return buildMcpServer(ctx, principal);
    },
    {
      onerror: (e) => ctx.logError(e, 'mcp handler error'),
      // SDK diagnostics: warnings only, first 200 characters (no request bodies in logs).
      logger: { warn: (m: unknown) => ctx.logError({ name: 'McpSdkWarn' }, String(m).slice(0, 200)) },
    },
  );
  const node = toNodeHandler(handler, { onerror: (e) => ctx.logError(e, 'mcp adapter error') });
  app.addHook('onClose', async () => {
    await handler.close();
  });

  app.route({
    method: ['GET', 'POST', 'DELETE'],
    url: '/mcp',
    handler: async (req, reply) => {
      // Bearer tokens (never cookies) protect this endpoint, so any web origin is fine; only reject garbage Origins.
      const origin = req.headers.origin;
      if (origin !== undefined && origin !== 'null' && !/^https?:\/\/[^/\s]+$|^[a-z][a-z0-9+.-]*:\/\/[^\s]*$/i.test(origin)) throw E.forbidden('Bad Origin header');

      const principal = await authenticateMcp(ctx, req); // 401 + WWW-Authenticate when missing/invalid
      await ctx.limiter.enforce(`mcp:u:${principal.user.id}`, MCP_RATE.max, MCP_RATE.windowSec);

      const auth: AuthInfo = {
        token: 'redacted',
        clientId: principal.connection.clientId ?? `key:${principal.connection.id}`,
        scopes: principal.scopes,
        resource: new URL(mcpUrl(ctx)),
        extra: { principal },
      };
      // Hand the raw request to the SDK. Headers set so far (CORS, request id) go along; the security headers the
      // onSend hook adds to normal replies are set here because a hijacked reply skips onSend.
      reply.hijack();
      const res = reply.raw;
      for (const [k, v] of Object.entries(reply.getHeaders())) if (v !== undefined) res.setHeader(k, v as any);
      res.setHeader('x-content-type-options', 'nosniff');
      res.setHeader('cache-control', 'no-store');
      res.setHeader('referrer-policy', 'no-referrer');
      if (ctx.cfg.nodeEnv === 'production') res.setHeader('strict-transport-security', 'max-age=15552000; includeSubDomains');
      const raw = req.raw as typeof req.raw & { auth?: AuthInfo };
      raw.auth = auth;
      await node(raw as any, res as any, req.method === 'POST' ? req.body : undefined);
    },
  });
}
