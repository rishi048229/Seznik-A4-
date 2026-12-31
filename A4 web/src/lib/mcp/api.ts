import { errorParts, retryAfter } from '@/lib/sync/core/auth-client';
import { ApiError, AuthError, NetworkError, type ApiErrorCode } from '@/lib/sync/core/errors';
import { readCloudConfig } from '~/lib/sync/config';
import { syncController } from '~/lib/sync/manager';
import { webFetch } from '~/lib/sync/webPorts';
import { isScope, type McpActivityItem, type McpConnection, type McpConnections, type McpNewKey, type McpScope, type OAuthRequest } from './types';

/**
 * The account side of the Seznik MCP: consent for AI apps, connected AIs, keys and the activity log.
 *
 * It signs requests with the same session as cloud sync (the SyncController's AuthSession: one refresh at a time,
 * shared across tabs), so there is no second sign-in. A 401 asks the session for a fresh token once, like
 * the sync ApiClient does.
 *
 * In the dev server, `?mock=1` on an MCP page swaps every call for canned data (./mock), so the pages can be
 * looked at without a backend or an account. Production builds never include the mock.
 */

const TIMEOUT_MS = 20_000;

export function mcpMockActive(): boolean {
  if (!import.meta.env.DEV) return false;
  try {
    if (new URLSearchParams(window.location.search).has('mock')) sessionStorage.setItem('a4.mcp.mock', '1');
    return sessionStorage.getItem('a4.mcp.mock') === '1';
  } catch {
    return false;
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (import.meta.env.DEV && mcpMockActive()) {
    const { mockCall } = await import('./mock');
    return mockCall(method, path, body) as Promise<T>;
  }
  const config = readCloudConfig();
  if (!config) throw new ApiError(503, 'server', 'Cloud is not set up on this site');
  const session = syncController().session;
  let forced = false;
  for (;;) {
    const token = await session.accessToken(forced);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let res;
    try {
      res = await Promise.race([
        webFetch(`${config.apiUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new NetworkError('The request timed out')), TIMEOUT_MS);
        }),
      ]);
    } catch (error) {
      throw error instanceof NetworkError ? error : new NetworkError();
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (res.status === 401 && !forced) {
      forced = true;
      continue;
    }
    if (res.status === 204) return {} as T;
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (res.ok) return (payload ?? {}) as T;
    const parts = errorParts(payload);
    throw new ApiError(res.status, codeFor(res.status, parts.code), parts.message && parts.message.length < 200 ? parts.message : 'Something went wrong on the server', retryAfter(res));
  }
}

function codeFor(status: number, code: string): ApiErrorCode {
  if (code === 'plan_required' || status === 402) return 'plan_required';
  if (status === 410 || code === 'expired') return 'expired';
  if (status === 404) return 'not_found';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 429) return 'rate_limited';
  if (status === 400) return 'bad_request';
  return 'server';
}

const scopes = (value: unknown): McpScope[] => (Array.isArray(value) ? value.filter(isScope) : []);

export async function getOAuthRequest(id: string): Promise<OAuthRequest> {
  const r = await call<OAuthRequest>('GET', `/v1/oauth/requests/${encodeURIComponent(id)}`);
  const kinds = ['verified', 'local', 'app', 'unverified'] as const;
  const c = r.client ?? ({} as OAuthRequest['client']);
  return {
    ...r,
    client: {
      name: c.name || 'An AI app',
      uri: c.uri,
      redirectHost: typeof c.redirectHost === 'string' ? c.redirectHost : undefined,
      // An older server that does not classify: treat as unverified (the page then warns).
      redirectKind: kinds.includes(c.redirectKind as (typeof kinds)[number]) ? c.redirectKind : 'unverified',
      knownApp: typeof c.knownApp === 'string' ? c.knownApp : undefined,
    },
    scopes: scopes(r.scopes),
  };
}

export async function approveOAuthRequest(id: string, chosen: McpScope[], opts: { confirmUnverified?: boolean } = {}): Promise<string> {
  const body = opts.confirmUnverified ? { scopes: chosen, confirmUnverified: true } : { scopes: chosen };
  const r = await call<{ redirect?: string }>('POST', `/v1/oauth/requests/${encodeURIComponent(id)}/approve`, body);
  if (!r.redirect) throw new ApiError(502, 'invalid_response', 'Unexpected reply from the server');
  return r.redirect;
}

export async function denyOAuthRequest(id: string): Promise<string> {
  const r = await call<{ redirect?: string }>('POST', `/v1/oauth/requests/${encodeURIComponent(id)}/deny`);
  if (!r.redirect) throw new ApiError(502, 'invalid_response', 'Unexpected reply from the server');
  return r.redirect;
}

export async function listConnections(): Promise<McpConnections> {
  const r = await call<McpConnections>('GET', '/v1/mcp/connections');
  return {
    serverUrl: typeof r.serverUrl === 'string' ? r.serverUrl : '',
    connections: (Array.isArray(r.connections) ? r.connections : []).map((c: McpConnection) => ({ ...c, scopes: scopes(c.scopes) })),
  };
}

export function createKey(name: string, chosen: McpScope[]): Promise<McpNewKey> {
  return call<McpNewKey>('POST', '/v1/mcp/keys', { name, scopes: chosen });
}

export async function revokeConnection(id: string): Promise<void> {
  await call('DELETE', `/v1/mcp/connections/${encodeURIComponent(id)}`);
}

export async function listActivity(limit = 50): Promise<McpActivityItem[]> {
  const r = await call<{ items?: McpActivityItem[] }>('GET', `/v1/mcp/activity?limit=${limit}`);
  return Array.isArray(r.items) ? r.items : [];
}

/** Plain words for whatever went wrong on these pages. */
export function mcpErrorText(error: unknown): string {
  if (error instanceof AuthError) return 'Your sign-in has ended. Sign in again to continue.';
  if (error instanceof NetworkError) return 'Could not reach Seznik. Check your internet connection and try again.';
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'plan_required':
        return 'Connecting AI apps is part of Seznik Professional.';
      case 'expired':
        return 'This request has expired. Start connecting again from your AI app.';
      case 'not_found':
        return 'This request was not found. Start connecting again from your AI app.';
      case 'unauthorized':
        return 'Your sign-in has ended. Sign in again to continue.';
      case 'rate_limited':
        return 'Too many tries. Wait a moment and try again.';
      case 'bad_request':
        return error.message || 'Please check what you entered.';
      default:
        return 'Seznik had a problem. Please try again in a moment.';
    }
  }
  return 'Something went wrong. Please try again.';
}
