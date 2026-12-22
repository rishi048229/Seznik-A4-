import { useCallback, useEffect, useState } from 'react';

import {
  consumeOffline,
  type ConsumeResult,
  offlineUsage,
  type OfflineCount,
  parseUsage,
  type ToolKind,
  type ToolUsage,
  todayIndia,
  resetsAtIndia,
} from '@/lib/convert/usage';
import { errorParts } from '@/lib/sync/core/auth-client';
import { AuthError } from '@/lib/sync/core/errors';
import { mcpMockActive } from '~/lib/mcp/api';
import { useMcpAccount } from '~/lib/mcp/account';
import { readCloudConfig } from '~/lib/sync/config';
import { syncController } from '~/lib/sync/manager';

/**
 * The website's client for backend/TOOLS-USAGE.md (PDF & Convert daily limits). Signed with the cloud-sync
 * session like the assistant. When the server cannot be reached the Free numbers are counted in this browser
 * (`a4.tools.offline.v1`) so a bad connection never blocks work. In the dev server `?mock=1` counts locally.
 */

const OFFLINE_KEY = 'a4.tools.offline.v1';
const MOCK_KEY = 'a4.tools.mock.v1';
const TIMEOUT_MS = 15_000;

class UsageHttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: unknown
  ) {
    super(message);
  }
}

function readCount(key: string): OfflineCount | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as OfflineCount) : null;
  } catch {
    return null;
  }
}

function writeCount(key: string, count: OfflineCount) {
  try {
    localStorage.setItem(key, JSON.stringify(count));
  } catch {
    // Private mode: the count lasts until the tab closes.
  }
}

/* ------------------------------------------------------------------ dev mock (?mock=1): a Free account */

function mockUsage(): ToolUsage {
  const u = offlineUsage(readCount(MOCK_KEY));
  return { ...u, offline: false };
}

function mockConsume(kind: ToolKind, count: number): ConsumeResult {
  const next = consumeOffline(readCount(MOCK_KEY), kind, count);
  if (!next) {
    const usage = mockUsage();
    return { ok: false, reason: 'limit', usage, message: `You have used all ${usage[kind].limit} ${kind === 'convert' ? 'conversions' : 'edited PDF saves'} for today` };
  }
  writeCount(MOCK_KEY, next);
  return { ok: true, usage: mockUsage() };
}

/** Dev only: start the mock's day again. */
export function resetMockUsage() {
  try {
    localStorage.removeItem(MOCK_KEY);
  } catch {
    // nothing to reset
  }
}

/* ------------------------------------------------------------------ server */

async function request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
  const config = readCloudConfig();
  if (!config) throw new UsageHttpError(503, 'not_configured', 'Cloud is not set up on this site', null);
  const session = syncController().session;
  let forced = false;
  for (;;) {
    let token: string;
    try {
      token = await session.accessToken(forced);
    } catch (error) {
      if (error instanceof AuthError) throw new UsageHttpError(401, 'unauthorized', 'Sign in to use the PDF tools', null);
      throw error;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${config.apiUrl}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      throw new UsageHttpError(0, 'network', 'Could not reach Seznik', null);
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 && !forced) {
      forced = true;
      continue;
    }
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok) {
      const parts = errorParts(json);
      throw new UsageHttpError(res.status, parts.code, parts.message ?? 'Something went wrong', json);
    }
    return json;
  }
}

export async function fetchToolUsage(): Promise<ToolUsage> {
  if (import.meta.env.DEV && mcpMockActive()) return mockUsage();
  try {
    const usage = parseUsage(await request('GET', '/v1/usage/tools'));
    if (!usage) throw new Error('Unexpected reply');
    return usage;
  } catch (error) {
    if (error instanceof UsageHttpError && (error.status === 0 || error.status >= 500)) return offlineUsage(readCount(OFFLINE_KEY));
    throw error;
  }
}

/**
 * Counts `count` uses of `kind` before the output is made. `ok: false` means do not make it:
 * 'limit' (show the limit panel), 'signin' (ask to sign in), 'error' (show the message).
 */
export async function consumeTool(kind: ToolKind, count = 1): Promise<ConsumeResult> {
  if (import.meta.env.DEV && mcpMockActive()) return mockConsume(kind, count);
  try {
    const usage = parseUsage(await request('POST', '/v1/usage/tools/consume', count === 1 ? { kind } : { kind, count: Math.min(100, count) }));
    if (!usage) return { ok: false, reason: 'error', message: 'Unexpected reply from Seznik. Try again.' };
    return { ok: true, usage };
  } catch (error) {
    if (!(error instanceof UsageHttpError)) return { ok: false, reason: 'error', message: error instanceof Error ? error.message : 'Something went wrong' };
    if (error.status === 401) return { ok: false, reason: 'signin', message: 'Sign in (a free account is enough) to use the PDF tools.' };
    if (error.code === 'limit_reached') {
      const usage = parseUsage((error.body as { usage?: unknown } | null)?.usage) ?? offlineUsage(null);
      return { ok: false, reason: 'limit', usage, message: error.message };
    }
    if (error.code === 'rate_limited') return { ok: false, reason: 'error', message: 'Too many at once. Wait a few seconds and try again.' };
    if (error.status === 0 || error.status >= 500) {
      // No connection: the Free allowance, counted in this browser.
      const next = consumeOffline(readCount(OFFLINE_KEY), kind, count);
      if (!next) {
        const usage = offlineUsage(readCount(OFFLINE_KEY));
        return { ok: false, reason: 'limit', usage, message: 'You are offline and have used today’s offline allowance. Connect to the internet to continue.' };
      }
      writeCount(OFFLINE_KEY, next);
      return { ok: true, usage: offlineUsage(next) };
    }
    return { ok: false, reason: 'error', message: error.message };
  }
}

export type ToolAccess =
  | { state: 'loading' }
  | { state: 'signed-out' }
  | { state: 'not-configured' }
  | { state: 'ready'; usage: ToolUsage | null; error: string | null };

/**
 * The account and today's numbers for a PDF & Convert page. `run(kind, count)` counts and returns whether
 * the tool may go ahead; the page shows `limit` (the panel) when it may not.
 */
export function useToolUsage() {
  const account = useMcpAccount();
  const ready = account.state === 'ready';
  const [usage, setUsage] = useState<ToolUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<{ kind: ToolKind; usage: ToolUsage; message: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      setUsage(await fetchToolUsage());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your daily limits');
    }
  }, []);

  useEffect(() => {
    if (ready) void refresh();
  }, [ready, refresh]);

  const run = useCallback(async (kind: ToolKind, count = 1): Promise<{ ok: true } | { ok: false; message: string; signin?: boolean }> => {
    const r = await consumeTool(kind, count);
    if (r.ok) {
      setUsage(r.usage);
      return { ok: true };
    }
    if (r.reason === 'limit') {
      setUsage(r.usage);
      setLimit({ kind, usage: r.usage, message: r.message });
      return { ok: false, message: r.message };
    }
    return { ok: false, message: r.message, signin: r.reason === 'signin' };
  }, []);

  const access: ToolAccess =
    account.state === 'loading'
      ? { state: 'loading' }
      : account.state === 'signed-out'
        ? { state: 'signed-out' }
        : account.state === 'not-configured'
          ? { state: 'not-configured' }
          : { state: 'ready', usage, error };

  return { access, usage, run, limit, clearLimit: () => setLimit(null), refresh };
}

/** Placeholder numbers while the first answer loads. */
export function emptyUsage(): ToolUsage {
  const day = todayIndia();
  return { day, resetsAt: resetsAtIndia(day), plan: 'free', convert: { used: 0, limit: 10, remaining: 10 }, pdf_save: { used: 0, limit: 5, remaining: 5 }, plus: { convert: 500, pdf_save: 500 } };
}
