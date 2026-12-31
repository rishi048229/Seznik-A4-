import { ApiError, NetworkError } from '@/lib/sync/core/errors';
import type { McpActivityItem, McpConnection, McpScope } from './types';

/**
 * Dev-only stand-in for the MCP account endpoints (`?mock=1` in the dev server, see api.ts). In-memory, so
 * revoking or creating a key changes the list until the page reloads.
 *
 * Consent request ids: `demo` (any unknown id works the same), `expired` (410), `missing` (404),
 * `plan` (Allow answers 402 plan_required), `offline` (no connection).
 */

const SERVER_URL = 'https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp';
const MIN = 60_000;
const now = Date.now();

let connections: McpConnection[] = [
  { id: 'c1', kind: 'oauth', name: 'Claude', scopes: ['documents.read', 'documents.write', 'print'], createdAt: now - 9 * 86_400_000, lastUsedAt: now - 2 * MIN },
  { id: 'c2', kind: 'oauth', name: 'ChatGPT', scopes: ['documents.read'], createdAt: now - 20 * 86_400_000, lastUsedAt: now - 26 * 3_600_000 },
  { id: 'c3', kind: 'key', name: 'Cursor on work laptop', scopes: ['documents.read', 'documents.write'], createdAt: now - 3 * 86_400_000, lastUsedAt: now - 64 * MIN, keyPreview: 'sz_live_4f2a' },
  { id: 'c4', kind: 'key', name: 'Gemini CLI', scopes: ['documents.read', 'documents.write', 'print', 'photos'], createdAt: now - 86_400_000, lastUsedAt: null, keyPreview: 'sz_live_91bd' },
];

const activity: McpActivityItem[] = [
  { at: now - 2 * MIN, connectionId: 'c1', connectionName: 'Claude', tool: 'print_document', summary: 'INV-0042 · 2 copies · printed on A4 HD', ok: true },
  { at: now - 4 * MIN, connectionId: 'c1', connectionName: 'Claude', tool: 'update_bill', summary: 'INV-0042 · 4 lines · total ₹42,480', ok: true },
  { at: now - 6 * MIN, connectionId: 'c1', connectionName: 'Claude', tool: 'create_bill', summary: 'GST invoice INV-0042 for Sharma Traders', ok: true },
  { at: now - 64 * MIN, connectionId: 'c3', connectionName: 'Cursor on work laptop', tool: 'get_document', summary: 'BL-0193 · Sharma Traders', ok: true },
  { at: now - 70 * MIN, connectionId: 'c3', connectionName: 'Cursor on work laptop', tool: 'print_document', summary: 'Not allowed: this key has no print access', ok: false },
  { at: now - 26 * 3_600_000, connectionId: 'c2', connectionName: 'ChatGPT', tool: 'printer_status', summary: "Rishi's Pixel 8 online", ok: true },
];

const wait = (ms = 280) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockCall(method: string, path: string, body?: unknown): Promise<unknown> {
  await wait();
  const url = new URL(path, 'https://mock.invalid');
  const parts = url.pathname.split('/').filter(Boolean); // v1, …

  if (parts[1] === 'oauth' && parts[2] === 'requests') {
    const id = decodeURIComponent(parts[3] ?? '');
    if (id === 'offline') throw new NetworkError();
    if (id === 'expired') throw new ApiError(410, 'expired', 'This request has expired');
    if (id === 'missing') throw new ApiError(404, 'not_found', 'Unknown request');
    if (method === 'GET') {
      return { id, client: { name: id === 'cursor' ? 'Cursor' : 'Claude', uri: 'https://claude.ai' }, scopes: ['documents.read', 'documents.write', 'print', 'photos'], expiresAt: Date.now() + 10 * MIN };
    }
    if (parts[4] === 'approve') {
      if (id === 'plan') throw new ApiError(402, 'plan_required', 'Professional plan required');
      return { redirect: '/account/ai?mock=1' };
    }
    return { redirect: '/account/ai?mock=1' };
  }

  if (parts[1] === 'mcp' && parts[2] === 'connections') {
    if (method === 'DELETE') {
      connections = connections.filter((c) => c.id !== decodeURIComponent(parts[3] ?? ''));
      return {};
    }
    return { serverUrl: SERVER_URL, connections };
  }

  if (parts[1] === 'mcp' && parts[2] === 'keys' && method === 'POST') {
    const input = body as { name?: string; scopes?: McpScope[] };
    const id = `k${Date.now()}`;
    const key = `sz_live_${Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
    connections = [{ id, kind: 'key', name: input.name || 'New key', scopes: input.scopes ?? [], createdAt: Date.now(), lastUsedAt: null, keyPreview: key.slice(0, 12) }, ...connections];
    return { id, key, name: input.name, scopes: input.scopes, createdAt: Date.now() };
  }

  if (parts[1] === 'mcp' && parts[2] === 'activity') return { items: activity };

  throw new ApiError(404, 'not_found', 'No mock for this call');
}
