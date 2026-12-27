import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../context';
import { E } from '../errors';
import { requireSync } from '../gate';
import { sha256 } from '../util';
import { parse } from '../validate';
import { SCOPES, isScope, keyPreview, mcpUrl, newKey, parseScopes } from './auth';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_KEYS = 25;
/** Personal keys expire (default one year; 1 to 730 days). Rotate one to get a new secret with the same settings. */
export const KEY_TTL_DEFAULT_DAYS = 365;
const DAY_MS = 24 * 3600 * 1000;

/** The website's "Connected AIs" page: list connections, make personal keys, disconnect, see what each AI did. */
export async function mcpConnectionRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  app.get('/v1/mcp/connections', async (req) => {
    const user = await ctx.authenticate(req);
    ctx.memLimit(`mcp:list:${user.id}`, 120, 60_000);
    const r = await ctx.db.tx(
      (q) =>
        q.query(
          `select id, kind, name, scopes, created_at, last_used_at, key_preview, expires_at from mcp_connections
            where user_id = $1 and revoked_at is null order by created_at desc limit 100`,
          [user.id],
        ),
      { userId: user.id },
    );
    return {
      serverUrl: mcpUrl(ctx),
      connections: r.rows.map((c: any) => ({
        id: c.id,
        kind: c.kind,
        name: c.name,
        scopes: parseScopes(c.scopes),
        createdAt: new Date(c.created_at).getTime(),
        lastUsedAt: c.last_used_at ? new Date(c.last_used_at).getTime() : null,
        ...(c.kind === 'key' ? { keyPreview: c.key_preview, expiresAt: c.expires_at ? new Date(c.expires_at).getTime() : null } : {}),
      })),
    };
  });

  app.post('/v1/mcp/keys', async (req, reply) => {
    const user = await ctx.authenticate(req);
    const b = parse(
      z.object({ name: z.string().trim().min(1).max(100), scopes: z.array(z.string()).min(1).max(SCOPES.length), expiresInDays: z.number().int().min(1).max(730).optional() }).strict(),
      req.body,
    );
    if (!b.scopes.every(isScope)) throw E.badRequest(`Unknown scope; use ${SCOPES.join(', ')}`);
    await requireSync(ctx, ctx.db, user, 'write');
    await ctx.limiter.enforce(`mcpkey:u:${user.id}`, 20, 3600);
    const key = newKey();
    const id = ctx.d.ids.uuid();
    const scopes = parseScopes(b.scopes);
    const at = new Date(ctx.now());
    const expiresAt = new Date(at.getTime() + (b.expiresInDays ?? KEY_TTL_DEFAULT_DAYS) * DAY_MS);
    await ctx.db.tx(
      async (q) => {
        const n = await q.query<{ n: number }>(`select count(*)::int as n from mcp_connections where user_id = $1 and kind = 'key' and revoked_at is null`, [user.id]);
        if (Number(n.rows[0]?.n ?? 0) >= MAX_KEYS) throw E.conflict(`You can have up to ${MAX_KEYS} keys. Delete one you no longer use first.`, 'too_many_keys');
        await q.query(
          `insert into mcp_connections (user_id, id, kind, name, scopes, key_hash, key_preview, created_at, expires_at) values ($1, $2, 'key', $3, $4, $5, $6, $7, $8)`,
          [user.id, id, b.name, scopes, sha256(key), keyPreview(key), at, expiresAt],
        );
        await ctx.audit(q, user.id, 'mcp_key_created', req);
      },
      { userId: user.id },
    );
    return reply.status(201).send({ id, key, name: b.name, scopes, createdAt: at.getTime(), expiresAt: expiresAt.getTime() });
  });

  // Rotate a personal key: a new secret (and a fresh expiry) for the same connection; the old secret stops at once.
  app.post('/v1/mcp/keys/:id/rotate', async (req) => {
    const user = await ctx.authenticate(req);
    const id = String((req.params as { id?: string }).id ?? '');
    if (!UUID.test(id)) throw E.notFound('No such key');
    const b = parse(z.object({ expiresInDays: z.number().int().min(1).max(730).optional() }).strict(), req.body ?? {});
    await requireSync(ctx, ctx.db, user, 'write');
    await ctx.limiter.enforce(`mcpkey:u:${user.id}`, 20, 3600);
    const key = newKey();
    const expiresAt = new Date(ctx.now() + (b.expiresInDays ?? KEY_TTL_DEFAULT_DAYS) * DAY_MS);
    const row = await ctx.db.tx(
      async (q) => {
        const r = await q.query<{ name: string; scopes: string[] }>(
          `update mcp_connections set key_hash = $3, key_preview = $4, expires_at = $5
            where user_id = $1 and id = $2 and kind = 'key' and revoked_at is null returning name, scopes`,
          [user.id, id, sha256(key), keyPreview(key), expiresAt],
        );
        if (r.rows[0]) await ctx.audit(q, user.id, 'mcp_key_rotated', req);
        return r.rows[0];
      },
      { userId: user.id },
    );
    if (!row) throw E.notFound('No such key');
    return { id, key, name: row.name, scopes: parseScopes(row.scopes), expiresAt: expiresAt.getTime() };
  });

  app.delete('/v1/mcp/connections/:id', async (req, reply) => {
    const user = await ctx.authenticate(req);
    await ctx.limiter.enforce(`mcpdel:u:${user.id}`, 60, 3600);
    const id = String((req.params as { id?: string }).id ?? '');
    if (!UUID.test(id)) throw E.notFound('No such connection');
    const done = await ctx.db.tx(
      async (q) => {
        const now = new Date(ctx.now());
        const r = await q.query('update mcp_connections set revoked_at = $3 where user_id = $1 and id = $2 and revoked_at is null returning id', [user.id, id, now]);
        if (!r.rows[0]) return false;
        await q.query('update oauth_tokens set revoked_at = $3 where user_id = $1 and connection_id = $2 and revoked_at is null', [user.id, id, now]);
        await ctx.audit(q, user.id, 'mcp_disconnect', req);
        return true;
      },
      { userId: user.id },
    );
    if (!done) throw E.notFound('No such connection');
    return reply.status(204).send();
  });

  app.get('/v1/mcp/activity', async (req) => {
    const user = await ctx.authenticate(req);
    const qy = parse(z.object({ limit: z.coerce.number().int().min(1).max(200).optional() }).strict(), req.query);
    ctx.memLimit(`mcp:act:${user.id}`, 120, 60_000);
    const r = await ctx.db.tx(
      (q) =>
        q.query(`select at, connection_id, connection_name, tool, summary, ok from mcp_activity where user_id = $1 order by at desc, id desc limit $2`, [user.id, qy.limit ?? 50]),
      { userId: user.id },
    );
    return {
      items: r.rows.map((a: any) => ({
        at: new Date(a.at).getTime(),
        connectionId: a.connection_id,
        connectionName: a.connection_name,
        tool: a.tool,
        summary: a.summary,
        ok: !!a.ok,
      })),
    };
  });
}
