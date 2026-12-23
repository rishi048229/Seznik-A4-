import { readCloudConfig, websiteUrl } from '@/lib/sync/config';
import { errorParts } from '@/lib/sync/core/auth-client';
import { syncController } from '@/lib/sync/manager';

/**
 * The phone's client for the AI connections of the Seznik MCP server (backend/server/mcp/connections.ts):
 * which AI apps can use this account, and removing one. Same access token and refresh as the rest of the API.
 */

export type McpConnection = {
  id: string;
  kind: 'oauth' | 'key';
  name: string;
  scopes: string[];
  createdAt: number;
  lastUsedAt: number | null;
  keyPreview?: string;
};

export type McpConnections = { serverUrl: string; connections: McpConnection[] };

export class McpClientError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'McpClientError';
    this.status = status;
    this.code = code;
  }
}

const TIMEOUT_MS = 20_000;

/** The MCP server address for this build's API (what people paste into Claude or ChatGPT). */
export function mcpServerUrl(): string | null {
  const config = readCloudConfig();
  return config ? `${config.apiUrl.replace(/\/+$/, '')}/mcp` : null;
}

/** The website (it serves /mcp.md, the setup guide AI agents follow). */
export function siteUrl(): string {
  return websiteUrl() ?? 'https://seznik-a4-web-zeta.vercel.app';
}

async function send(path: string, method: 'GET' | 'DELETE'): Promise<Response> {
  const config = readCloudConfig();
  const c = syncController();
  if (!config || !c.isConfigured()) throw new McpClientError(0, 'not_configured', 'Cloud is not set up in this build.');
  if (c.getSnapshot().mode !== 'cloud' || !c.session.isSignedIn()) throw new McpClientError(401, 'unauthorized', 'Sign in to see your AI connections.');
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let token: string;
    try {
      token = await c.session.accessToken(attempt > 0);
    } catch {
      throw new McpClientError(401, 'unauthorized', 'Sign in again to see your AI connections.');
    }
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${config.apiUrl}${path}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: abort.signal });
    } catch {
      throw new McpClientError(0, 'network', abort.signal.aborted ? 'The server took too long to answer. Try again.' : 'No internet connection. Try again when you are online.');
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 && attempt === 0) continue;
    if (res.ok) return res;
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    const parts = errorParts(payload);
    const code = parts.code || (res.status === 402 ? 'plan_required' : res.status === 404 ? 'not_found' : res.status === 429 ? 'rate_limited' : 'server');
    throw new McpClientError(res.status, code, parts.message && parts.message.length < 300 ? parts.message : 'Something went wrong. Try again.');
  }
  throw new McpClientError(401, 'unauthorized', 'Sign in again to see your AI connections.');
}

function parseConnection(raw: unknown): McpConnection | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.name !== 'string') return null;
  return {
    id: o.id,
    kind: o.kind === 'key' ? 'key' : 'oauth',
    name: o.name,
    scopes: Array.isArray(o.scopes) ? o.scopes.filter((s): s is string => typeof s === 'string') : [],
    createdAt: typeof o.createdAt === 'number' ? o.createdAt : 0,
    lastUsedAt: typeof o.lastUsedAt === 'number' ? o.lastUsedAt : null,
    ...(typeof o.keyPreview === 'string' ? { keyPreview: o.keyPreview } : {}),
  };
}

export async function listConnections(): Promise<McpConnections> {
  const res = await send('/v1/mcp/connections', 'GET');
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new McpClientError(502, 'server', 'Unexpected reply from the server.');
  }
  const o = (body ?? {}) as Record<string, unknown>;
  const list = Array.isArray(o.connections) ? o.connections.map(parseConnection).filter((c): c is McpConnection => c !== null) : [];
  return { serverUrl: typeof o.serverUrl === 'string' ? o.serverUrl : (mcpServerUrl() ?? ''), connections: list };
}

export async function revokeConnection(id: string): Promise<void> {
  await send(`/v1/mcp/connections/${encodeURIComponent(id)}`, 'DELETE');
}

/** "today", "yesterday", "3 days ago", "12 Dec". */
export function whenText(at: number | null, now = Date.now()): string {
  if (!at) return 'not used yet';
  const days = Math.floor((now - at) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
