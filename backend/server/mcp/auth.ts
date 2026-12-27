import type { FastifyRequest } from 'fastify';
import type { AuthUser, Ctx } from '../context';
import { ApiError } from '../errors';
import { randomToken, sha256 } from '../util';

/**
 * What an AI connection may do. `photos` is reserved (no tool uses it yet).
 * Order matters only for display.
 */
export const SCOPES = ['documents.read', 'documents.write', 'print', 'photos'] as const;
export type Scope = (typeof SCOPES)[number];
export const DEFAULT_SCOPES: Scope[] = ['documents.read', 'documents.write', 'print'];
export const SCOPE_TEXT: Record<Scope, string> = {
  'documents.read': 'See your documents, designs, bills and customers',
  'documents.write': 'Make documents (notices, letters, worksheets) and bills',
  print: 'Send documents to your printer and see printer status',
  photos: 'Use your photos (not used yet)',
};
export const isScope = (s: string): s is Scope => (SCOPES as readonly string[]).includes(s);
/** Known scopes from a space-separated string (unknown ones are dropped), in canonical order. */
export function parseScopes(raw: string | string[] | undefined | null): Scope[] {
  const want = new Set(Array.isArray(raw) ? raw : String(raw ?? '').split(/\s+/));
  return SCOPES.filter((s) => want.has(s));
}

// Token shapes. Everything is stored as sha256; only the prefix tells the kinds apart.
export const KEY_PREFIX = 'sz_live_';
export const ACCESS_PREFIX = 'sza_';
export const REFRESH_PREFIX = 'szr_';
export const ACCESS_TTL_SEC = 3600;
export const REFRESH_TTL_SEC = 60 * 24 * 3600;
export const CODE_TTL_SEC = 300;
export const REQUEST_TTL_SEC = 600;

export const newKey = () => KEY_PREFIX + randomToken(32);
export const newAccessToken = () => ACCESS_PREFIX + randomToken(32);
export const newRefreshToken = () => REFRESH_PREFIX + randomToken(32);
export const keyPreview = (key: string) => `${KEY_PREFIX}…${key.slice(-4)}`;

export const mcpUrl = (ctx: Ctx) => `${ctx.cfg.publicApiUrl}/mcp`;
export const resourceMetadataUrl = (ctx: Ctx) => `${ctx.cfg.publicApiUrl}/.well-known/oauth-protected-resource`;

/** The resource (RFC 8707) values a client may name for this server. */
export function isOurResource(ctx: Ctx, resource: string): boolean {
  const r = resource.replace(/\/+$/, '');
  return r === mcpUrl(ctx) || r === ctx.cfg.publicApiUrl;
}

export interface Principal {
  user: AuthUser;
  connection: { id: string; kind: 'oauth' | 'key'; name: string; clientId: string | null };
  scopes: Scope[];
  /** The pseudo device id this connection writes items and print jobs as. */
  deviceId: string;
}

/** 401 with the RFC 9728 pointer AI clients use to discover how to sign in. */
export function mcpUnauthorized(ctx: Ctx, message: string, invalidToken: boolean): ApiError {
  const parts = [`Bearer resource_metadata="${resourceMetadataUrl(ctx)}"`, `scope="${DEFAULT_SCOPES.join(' ')}"`];
  if (invalidToken) parts.push('error="invalid_token"', `error_description="${message.replace(/"/g, "'")}"`);
  return new ApiError(401, 'unauthorized', message, { 'www-authenticate': parts.join(', ') });
}

const deviceIdFor = (connectionId: string) => `mcp_${connectionId.replace(/-/g, '')}`;

/**
 * Bearer token on /mcp -> the user and the connection it belongs to. Accepts our OAuth access tokens and personal keys,
 * never the apps' session JWTs. A revoked connection, an expired token or a deleted account all answer 401.
 */
export async function authenticateMcp(ctx: Ctx, req: FastifyRequest): Promise<Principal> {
  const m = /^Bearer\s+(\S{1,512})\s*$/i.exec(req.headers.authorization ?? '');
  if (!m) throw mcpUnauthorized(ctx, 'Connect this AI app to your Seznik A4 account first.', false);
  const token = m[1];
  if (!token.startsWith(KEY_PREFIX) && !token.startsWith(ACCESS_PREFIX)) throw mcpUnauthorized(ctx, 'This is not a Seznik A4 AI connection token.', true);
  const hash = sha256(token);
  const now = ctx.now();

  // One transaction for the token and its account (the database is a network hop away: fewer round trips).
  const found = await ctx.db.tx(
    async (q) => {
      const r = token.startsWith(KEY_PREFIX)
        ? await q.query(
            `select user_id, id, kind, name, client_id, scopes, last_used_at, expires_at
               from mcp_connections where key_hash = $1 and kind = 'key' and revoked_at is null`,
            [hash],
          )
        : await q.query(
            `select c.user_id, c.id, c.kind, c.name, c.client_id, t.scopes, c.last_used_at, t.expires_at
               from oauth_tokens t join mcp_connections c on c.user_id = t.user_id and c.id = t.connection_id
              where t.token_hash = $1 and t.kind = 'access' and t.revoked_at is null and c.revoked_at is null`,
            [hash],
          );
      const row = r.rows[0];
      if (!row || (row.expires_at && new Date(row.expires_at).getTime() <= now)) return { row };
      return { row, user: await ctx.loadUser(q, row.user_id) };
    },
    { privileged: true },
  );
  const row = found.row;
  if (!row) throw mcpUnauthorized(ctx, 'This AI connection was removed or its token is not valid. Connect again.', true);
  if (row.expires_at && new Date(row.expires_at).getTime() <= now) {
    throw mcpUnauthorized(ctx, row.kind === 'key' ? 'This personal key has expired. Make a new one in Seznik (Connected AIs).' : 'The access token has expired.', true);
  }
  const user = found.user;
  if (!user) throw mcpUnauthorized(ctx, 'This Seznik A4 account is no longer active.', true);

  // last_used_at at most once a minute (no write per request).
  if (!row.last_used_at || now - new Date(row.last_used_at).getTime() > 60_000) {
    ctx.defer(() =>
      ctx.db.tx((q) => q.query('update mcp_connections set last_used_at = $3 where user_id = $1 and id = $2', [row.user_id, row.id, new Date(now)]), { userId: row.user_id }),
    );
  }
  return {
    user,
    connection: { id: row.id, kind: row.kind, name: row.name, clientId: row.client_id ?? null },
    scopes: parseScopes(row.scopes),
    deviceId: deviceIdFor(row.id),
  };
}
