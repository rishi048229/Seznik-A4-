import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../context';
import type { Queryable } from '../db';
import { E } from '../errors';
import { REFRESH_GRACE_MS } from '../routes/auth';
import { requireFeature } from '../gate';
import { b64url, randomToken, sha256 } from '../util';
import { parse } from '../validate';
import { classifyRedirect, impersonationProblem } from './known-apps';
import {
  ACCESS_TTL_SEC,
  CODE_TTL_SEC,
  DEFAULT_SCOPES,
  REFRESH_PREFIX,
  REFRESH_TTL_SEC,
  REQUEST_TTL_SEC,
  SCOPES,
  SCOPE_TEXT,
  isOurResource,
  isScope,
  mcpUrl,
  newAccessToken,
  newRefreshToken,
  parseScopes,
  type Scope,
} from './auth';

/*
 * OAuth 2.1 authorization server for AI apps (MCP authorization spec, 2025-06-18 and later):
 *   RFC 9728 protected resource metadata, RFC 8414 server metadata, RFC 7591 dynamic client registration,
 *   authorization code + PKCE (S256 only), public clients only, refresh token rotation.
 * The consent screen is the website (WEBSITE_URL/connect/authorize?request=<id>), which talks to the
 * /v1/oauth/requests/* routes below with the user's normal Seznik session.
 */

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);
// Schemes a redirect may never use. Other private-use schemes (cursor://, vscode://) are native apps (RFC 8252 7.1).
const BAD_SCHEMES = new Set(['javascript', 'data', 'file', 'vbscript', 'about', 'blob', 'ftp', 'ws', 'wss', 'mailto', 'tel', 'sms', 'intent', 'content', 'chrome', 'view-source']);

/** https anywhere, http only on loopback, or a native app's private-use scheme. No fragments. */
export function validRedirectUri(raw: string): boolean {
  if (typeof raw !== 'string' || raw.length > 500) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.hash || raw.includes('#')) return false;
  if (u.protocol === 'https:') return !!u.hostname;
  if (u.protocol === 'http:') return LOOPBACK.has(u.hostname);
  const scheme = u.protocol.slice(0, -1);
  return /^[a-z][a-z0-9+.-]{1,40}$/.test(scheme) && !BAD_SCHEMES.has(scheme);
}

/** Exact match, or the same loopback URL on another port (RFC 8252 7.3: native apps pick a free port). */
export function redirectMatches(registered: string[], given: string): boolean {
  if (registered.includes(given)) return true;
  let g: URL;
  try {
    g = new URL(given);
  } catch {
    return false;
  }
  if (g.protocol !== 'http:' || !LOOPBACK.has(g.hostname)) return false;
  return registered.some((r) => {
    try {
      const u = new URL(r);
      return u.protocol === 'http:' && u.hostname === g.hostname && u.pathname === g.pathname && u.search === g.search;
    } catch {
      return false;
    }
  });
}

function withParams(uri: string, params: Record<string, string | undefined | null>): string {
  const u = new URL(uri);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) u.searchParams.set(k, v);
  return u.toString();
}

const pkceS256 = (verifier: string) => b64url(sha256(verifier));
const VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;
const CHALLENGE = /^[A-Za-z0-9_-]{43,128}$/;
const REQUEST_ID = /^[A-Za-z0-9_-]{20,64}$/;

/** OAuth-style error (token and registration endpoints answer `{ error, error_description }`, not the API's shape). */
class OAuthError extends Error {
  constructor(public status: number, public error: string, description: string) {
    super(description);
  }
}

function htmlPage(reply: FastifyReply, status: number, title: string, text: string) {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return reply
    .status(status)
    .type('text/html; charset=utf-8')
    .send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><body><h1>${esc(title)}</h1><p>${esc(text)}</p><p>Seznik A4</p></body></html>`);
}

interface ClientRow { client_id: string; client_name: string; client_uri: string | null; redirect_uris: string[] }
interface RequestRow {
  id: string;
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  state: string | null;
  scopes: string[];
  resource: string | null;
  status: string;
  expires_at: Date;
  client_name: string;
  client_uri: string | null;
}

export async function oauthRoutes(app: FastifyInstance, { ctx }: { ctx: Ctx }) {
  // The token endpoint is form-encoded (RFC 6749); this parser only exists inside this plugin.
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 16 * 1024 }, (_req, body, done) => {
    try {
      done(null, Object.fromEntries(new URLSearchParams(String(body))));
    } catch (e) {
      done(e as Error, undefined);
    }
  });

  const issuer = ctx.cfg.publicApiUrl;
  const protectedResource = () => ({
    resource: mcpUrl(ctx),
    authorization_servers: [issuer],
    scopes_supported: [...DEFAULT_SCOPES],
    bearer_methods_supported: ['header'],
    resource_name: 'Seznik A4',
    resource_documentation: ctx.cfg.websiteUrl,
  });
  app.get('/.well-known/oauth-protected-resource', async () => protectedResource());
  app.get('/.well-known/oauth-protected-resource/mcp', async () => protectedResource());

  const serverMetadata = () => ({
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/register`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: [...DEFAULT_SCOPES],
    authorization_response_iss_parameter_supported: true,
    service_documentation: ctx.cfg.websiteUrl,
  });
  app.get('/.well-known/oauth-authorization-server', async () => serverMetadata());
  // Some clients insert the resource path (RFC 8414 section 3.1 style) when probing.
  app.get('/.well-known/oauth-authorization-server/mcp', async () => serverMetadata());

  const oauthSend = (reply: FastifyReply, e: unknown) => {
    if (e instanceof OAuthError) return reply.status(e.status).send({ error: e.error, error_description: e.message });
    throw e;
  };

  // ---- RFC 7591 dynamic client registration (public clients) -------------------------------------
  app.post('/oauth/register', async (req, reply) => {
    try {
      await ctx.limiter.enforce(`dcr:ip:${ctx.ipKey(req)}`, 30, 3600);
      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const uris = b.redirect_uris;
      if (!Array.isArray(uris) || !uris.length || uris.length > 10) throw new OAuthError(400, 'invalid_redirect_uri', 'redirect_uris must list 1 to 10 URIs');
      for (const u of uris) if (!validRedirectUri(String(u))) throw new OAuthError(400, 'invalid_redirect_uri', 'Redirect URIs must be https, http on localhost, or an app scheme, without a fragment');
      const grants = b.grant_types;
      if (grants !== undefined && (!Array.isArray(grants) || !grants.includes('authorization_code'))) throw new OAuthError(400, 'invalid_client_metadata', 'grant_types must include authorization_code');
      const types = b.response_types;
      if (types !== undefined && (!Array.isArray(types) || !types.includes('code'))) throw new OAuthError(400, 'invalid_client_metadata', 'response_types must include code');
      const name = (typeof b.client_name === 'string' && b.client_name.trim() ? b.client_name.trim() : 'AI app').slice(0, 100);
      let clientUri: string | null = null;
      if (typeof b.client_uri === 'string' && /^https:\/\/[^\s]{1,290}$/.test(b.client_uri)) clientUri = b.client_uri;
      // Anyone can register, so a name or website that claims to be a known AI app (or Seznik) must come back to
      // that app's own domain. The consent page never trusts the name anyway; this just stops the obvious lure.
      const fake = impersonationProblem(name, clientUri, uris.map(String));
      if (fake) throw new OAuthError(400, 'invalid_client_metadata', fake);
      const clientId = 'szc_' + randomToken(18);
      const at = new Date(ctx.now());
      await ctx.db.tx(
        (q) => q.query('insert into oauth_clients (client_id, client_name, client_uri, redirect_uris, created_at) values ($1, $2, $3, $4, $5)', [clientId, name, clientUri, uris.map(String), at]),
        { privileged: true },
      );
      return reply.status(201).send({
        client_id: clientId,
        client_id_issued_at: Math.floor(at.getTime() / 1000),
        client_name: name,
        ...(clientUri ? { client_uri: clientUri } : {}),
        redirect_uris: uris.map(String),
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: DEFAULT_SCOPES.join(' '),
      });
    } catch (e) {
      return oauthSend(reply, e);
    }
  });

  // ---- authorization endpoint: validate, park the request, send the browser to the website ---------
  app.get('/oauth/authorize', async (req, reply) => {
    await ctx.limiter.enforce(`authz:ip:${ctx.ipKey(req)}`, 60, 60);
    const p = (req.query ?? {}) as Record<string, string | undefined>;
    const str = (k: string) => (typeof p[k] === 'string' ? p[k] : undefined);
    const clientId = str('client_id');
    const client = clientId && /^[A-Za-z0-9_-]{16,64}$/.test(clientId)
      ? (await ctx.db.tx((q) => q.query<ClientRow>('select client_id, client_name, client_uri, redirect_uris from oauth_clients where client_id = $1', [clientId]), { privileged: true })).rows[0]
      : undefined;
    if (!client) return htmlPage(reply, 400, 'Unknown app', 'This AI app is not registered with Seznik A4. Remove the connector in your AI app and add it again.');
    let redirectUri = str('redirect_uri');
    if (!redirectUri && client.redirect_uris.length === 1) redirectUri = client.redirect_uris[0];
    if (!redirectUri || !redirectMatches(client.redirect_uris, redirectUri)) {
      return htmlPage(reply, 400, 'Wrong return address', 'This AI app asked to come back to an address it did not register. Remove the connector and add it again.');
    }
    const state = str('state');
    if (state && state.length > 500) return htmlPage(reply, 400, 'Bad request', 'The request is too long.');
    // Errors normally go back to the app (RFC 6749 4.1.2.1). For an unverified web address that would make this
    // trusted API domain an open redirector to any registered site, so those errors are shown here instead.
    const unverified = classifyRedirect(redirectUri).kind === 'unverified';
    const fail = (error: string, description: string) =>
      unverified
        ? htmlPage(reply, 400, 'Bad request', `This AI app sent an invalid sign-in request (${error}). Close this window and try again from the app.`)
        : reply.redirect(withParams(redirectUri!, { error, error_description: description, state, iss: issuer }), 302);

    if (str('response_type') !== 'code') return fail('unsupported_response_type', 'Only response_type=code is supported');
    const challenge = str('code_challenge');
    if (!challenge || str('code_challenge_method') !== 'S256' || !CHALLENGE.test(challenge)) return fail('invalid_request', 'PKCE with code_challenge_method=S256 is required');
    const resource = str('resource');
    if (resource !== undefined && !isOurResource(ctx, resource)) return fail('invalid_target', `Unknown resource; use ${mcpUrl(ctx)}`);
    let scopes: Scope[] = parseScopes(str('scope')).filter((s) => s !== 'photos'); // no tool uses photos: nobody is asked for it
    if (!scopes.length) scopes = [...DEFAULT_SCOPES];

    const id = randomToken(24);
    await ctx.db.tx(
      (q) =>
        q.query(
          `insert into oauth_requests (id, client_id, redirect_uri, code_challenge, state, scopes, resource, expires_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [id, client.client_id, redirectUri, challenge, state ?? null, scopes, resource ?? null, new Date(ctx.now() + REQUEST_TTL_SEC * 1000)],
        ),
      { privileged: true },
    );
    return reply.redirect(`${ctx.cfg.websiteUrl}/connect/authorize?request=${encodeURIComponent(id)}`, 302);
  });

  // ---- website consent API (normal Seznik session) ----------------------------------------------
  async function pending(q: Queryable, id: string, lock = false): Promise<RequestRow> {
    if (!REQUEST_ID.test(id)) throw E.notFound('This sign-in link has expired. Start again from your AI app.');
    const r = await q.query<RequestRow>(
      `select r.id, r.client_id, r.redirect_uri, r.code_challenge, r.state, r.scopes, r.resource, r.status, r.expires_at, c.client_name, c.client_uri
         from oauth_requests r join oauth_clients c on c.client_id = r.client_id
        where r.id = $1 ${lock ? 'for update of r' : ''}`,
      [id],
    );
    const row = r.rows[0];
    if (!row || row.status !== 'pending' || new Date(row.expires_at).getTime() <= ctx.now()) throw E.notFound('This sign-in link has expired. Start again from your AI app.');
    return row;
  }
  const reqId = (req: FastifyRequest) => String((req.params as { id?: string }).id ?? '');

  app.get('/v1/oauth/requests/:id', async (req) => {
    await ctx.authenticate(req);
    const row = await ctx.db.tx((q) => pending(q, reqId(req)), { privileged: true });
    // Where Allow sends the person (and the access code). This, not the self-chosen name, says who gets access.
    const where = classifyRedirect(row.redirect_uri);
    return {
      id: row.id,
      client: {
        name: row.client_name,
        ...(row.client_uri ? { uri: row.client_uri } : {}),
        redirectHost: where.host,
        /** verified: a known AI app's domain; local: this computer; app: an installed app's scheme; unverified: any other site. */
        redirectKind: where.kind,
        ...(where.app ? { knownApp: where.app } : {}),
        /** Every client here registered itself (RFC 7591): the name is the app's own claim. */
        selfRegistered: true,
      },
      scopes: parseScopes(row.scopes),
      scopeText: Object.fromEntries(parseScopes(row.scopes).map((s) => [s, SCOPE_TEXT[s]])),
      expiresAt: new Date(row.expires_at).getTime(),
    };
  });

  app.post('/v1/oauth/requests/:id/approve', async (req) => {
    const user = await ctx.authenticate(req);
    await ctx.limiter.enforce(`consent:u:${user.id}`, 30, 3600);
    const b = parse(z.object({ scopes: z.array(z.string()).min(1).max(SCOPES.length), confirmUnverified: z.boolean().optional() }).strict(), req.body);
    requireFeature(user, 'connect_ai');
    const id = reqId(req);
    return ctx.db.tx(
      async (q) => {
        const row = await pending(q, id, true);
        // A site that is not a known AI app gets access only after the person ticked "I trust <host>".
        if (classifyRedirect(row.redirect_uri).kind === 'unverified' && b.confirmUnverified !== true) {
          throw E.forbidden('This app sends you back to a website Seznik does not know. Confirm that you trust it first.', 'unverified_app');
        }
        const asked = new Set(row.scopes);
        if (!b.scopes.every((s) => isScope(s) && asked.has(s))) throw E.badRequest('You can only allow scopes the app asked for');
        const scopes = parseScopes(b.scopes);
        // One connection per app per user: approving the same app again updates it instead of adding a duplicate.
        const existing = (
          await q.query<{ id: string }>(`select id from mcp_connections where user_id = $1 and client_id = $2 and kind = 'oauth' and revoked_at is null order by created_at desc limit 1`, [
            user.id,
            row.client_id,
          ])
        ).rows[0];
        let connectionId: string;
        if (existing) {
          connectionId = existing.id;
          await q.query('update mcp_connections set scopes = $3, name = $4 where user_id = $1 and id = $2', [user.id, connectionId, scopes, row.client_name]);
        } else {
          connectionId = ctx.d.ids.uuid();
          await q.query(`insert into mcp_connections (user_id, id, kind, name, client_id, scopes, created_at) values ($1, $2, 'oauth', $3, $4, $5, $6)`, [
            user.id,
            connectionId,
            row.client_name,
            row.client_id,
            scopes,
            new Date(ctx.now()),
          ]);
        }
        const code = randomToken(32);
        await q.query(
          `insert into oauth_codes (code_hash, user_id, connection_id, client_id, redirect_uri, code_challenge, scopes, resource, expires_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [sha256(code), user.id, connectionId, row.client_id, row.redirect_uri, row.code_challenge, scopes, row.resource, new Date(ctx.now() + CODE_TTL_SEC * 1000)],
        );
        await q.query(`update oauth_requests set status = 'approved', user_id = $2 where id = $1`, [row.id, user.id]);
        await ctx.audit(q, user.id, 'mcp_connect', req);
        return { redirect: withParams(row.redirect_uri, { code, state: row.state, iss: issuer }) };
      },
      { privileged: true },
    );
  });

  app.post('/v1/oauth/requests/:id/deny', async (req) => {
    const user = await ctx.authenticate(req);
    const id = reqId(req);
    return ctx.db.tx(
      async (q) => {
        const row = await pending(q, id, true);
        await q.query(`update oauth_requests set status = 'denied', user_id = $2 where id = $1`, [row.id, user.id]);
        return { redirect: withParams(row.redirect_uri, { error: 'access_denied', error_description: 'The user did not allow access', state: row.state, iss: issuer }) };
      },
      { privileged: true },
    );
  });

  // ---- token endpoint ----------------------------------------------------------------------------
  async function issueTokens(q: Queryable, userId: string, connectionId: string, scopes: string[], parent: Buffer | null = null) {
    const access = newAccessToken();
    const refresh = newRefreshToken();
    const now = ctx.now();
    await q.query(
      `insert into oauth_tokens (token_hash, user_id, connection_id, kind, scopes, created_at, expires_at, parent_hash)
       values ($1, $3, $4, 'access', $5, $6, $7, $9), ($2, $3, $4, 'refresh', $5, $6, $8, $9)`,
      [sha256(access), sha256(refresh), userId, connectionId, scopes, new Date(now), new Date(now + ACCESS_TTL_SEC * 1000), new Date(now + REFRESH_TTL_SEC * 1000), parent],
    );
    return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL_SEC, refresh_token: refresh, scope: parseScopes(scopes).join(' ') };
  }

  app.post('/oauth/token', async (req, reply) => {
    try {
      await ctx.limiter.enforce(`token:ip:${ctx.ipKey(req)}`, 120, 60);
      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const s = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : undefined);
      const grant = s('grant_type');
      const clientId = s('client_id');
      const resource = s('resource');
      if (resource !== undefined && !isOurResource(ctx, resource)) throw new OAuthError(400, 'invalid_target', `Unknown resource; use ${mcpUrl(ctx)}`);
      const now = ctx.now();

      if (grant === 'authorization_code') {
        const code = s('code');
        const verifier = s('code_verifier');
        if (!code || !verifier || !clientId) throw new OAuthError(400, 'invalid_request', 'code, code_verifier and client_id are required');
        if (!VERIFIER.test(verifier)) throw new OAuthError(400, 'invalid_grant', 'Invalid code_verifier');
        const out = await ctx.db.tx(
          async (q) => {
            const c = (
              await q.query(
                `select c.*, m.revoked_at as conn_revoked from oauth_codes c join mcp_connections m on m.user_id = c.user_id and m.id = c.connection_id
                  where c.code_hash = $1 for update of c`,
                [sha256(code)],
              )
            ).rows[0];
            if (c?.used_at && c.client_id === clientId) {
              // A code works once. Seeing it again means two parties hold it: end what it was exchanged for (RFC 6749 4.1.2).
              await q.query('update oauth_tokens set revoked_at = $4 where user_id = $1 and connection_id = $2 and created_at >= $3 and revoked_at is null', [
                c.user_id,
                c.connection_id,
                c.used_at,
                new Date(now),
              ]);
            }
            if (!c || c.used_at || new Date(c.expires_at).getTime() <= now || c.conn_revoked) return { err: 'The authorization code is not valid (used, expired or unknown)' };
            if (c.client_id !== clientId) return { err: 'The code was issued to another client' };
            const redirectUri = s('redirect_uri');
            if (redirectUri !== undefined ? redirectUri !== c.redirect_uri : false) return { err: 'redirect_uri does not match the authorization request' };
            if (pkceS256(verifier) !== c.code_challenge) return { err: 'PKCE verification failed' };
            await q.query('update oauth_codes set used_at = $2 where code_hash = $1', [c.code_hash, new Date(now)]);
            await q.query('update oauth_clients set last_used_at = $2 where client_id = $1', [clientId, new Date(now)]);
            return { tokens: await issueTokens(q, c.user_id, c.connection_id, c.scopes) };
          },
          { privileged: true },
        );
        if ('err' in out) throw new OAuthError(400, 'invalid_grant', out.err!);
        return reply.send(out.tokens);
      }

      if (grant === 'refresh_token') {
        const token = s('refresh_token');
        if (!token || !token.startsWith(REFRESH_PREFIX)) throw new OAuthError(400, 'invalid_request', 'refresh_token is required');
        const wanted = s('scope');
        const out = await ctx.db.tx(
          async (q) => {
            const t = (
              await q.query(
                `select t.*, m.client_id, m.revoked_at as conn_revoked from oauth_tokens t join mcp_connections m on m.user_id = t.user_id and m.id = t.connection_id
                  where t.token_hash = $1 and t.kind = 'refresh' for update of t`,
                [sha256(token)],
              )
            ).rows[0];
            if (!t || t.revoked_at || t.conn_revoked || new Date(t.expires_at).getTime() <= now) return { err: 'The refresh token is not valid' };
            if (clientId && t.client_id && clientId !== t.client_id) return { err: 'The refresh token was issued to another client' };
            if (t.used_at) {
              // A rotated refresh token came back. Within a minute, once, and while the token it was rotated into is
              // still unused, that is an app whose reply got lost: retire the lost pair and give it a new one. If the
              // lost pair ever shows up after all, it counts as reuse. Anything else: someone kept a copy, so every
              // token of this connection dies.
              const fresh = now - new Date(t.used_at).getTime() <= REFRESH_GRACE_MS && !t.grace_used_at;
              const child = fresh
                ? (await q.query(`select token_hash, used_at, revoked_at from oauth_tokens where parent_hash = $1 and kind = 'refresh' for update`, [t.token_hash])).rows[0]
                : undefined;
              if (!child || child.used_at || child.revoked_at) {
                await q.query('update oauth_tokens set revoked_at = $3 where user_id = $1 and connection_id = $2 and revoked_at is null', [t.user_id, t.connection_id, new Date(now)]);
                return { err: 'The refresh token was already used' };
              }
              await q.query('update oauth_tokens set used_at = $2 where token_hash = $1', [child.token_hash, new Date(now)]);
              await q.query(`update oauth_tokens set revoked_at = $2 where parent_hash = $1 and kind = 'access' and revoked_at is null`, [t.token_hash, new Date(now)]);
              await q.query('update oauth_tokens set grace_used_at = $2 where token_hash = $1', [t.token_hash, new Date(now)]);
            }
            let scopes: string[] = t.scopes;
            if (wanted) {
              const ask = parseScopes(wanted);
              if (!ask.length || !ask.every((x) => scopes.includes(x))) return { err: 'scope is larger than what was granted', code: 'invalid_scope' };
              scopes = ask;
            }
            if (!t.used_at) await q.query('update oauth_tokens set used_at = $2 where token_hash = $1', [t.token_hash, new Date(now)]);
            return { tokens: await issueTokens(q, t.user_id, t.connection_id, scopes, t.token_hash) };
          },
          { privileged: true },
        );
        if ('err' in out) throw new OAuthError(400, (out as { code?: string }).code ?? 'invalid_grant', out.err!);
        return reply.send(out.tokens);
      }

      throw new OAuthError(400, 'unsupported_grant_type', 'grant_type must be authorization_code or refresh_token');
    } catch (e) {
      return oauthSend(reply, e);
    }
  });
}
