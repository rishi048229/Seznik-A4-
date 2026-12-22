import AsyncStorage from '@react-native-async-storage/async-storage';

import { consumeOffline, offlineUsage, parseUsage, type ConsumeResult, type OfflineCount, type ToolKind, type ToolUsage } from '@/lib/convert/usage';
import { readCloudConfig } from '@/lib/sync/config';
import { errorParts } from '@/lib/sync/core/auth-client';
import { syncController } from '@/lib/sync/manager';

/**
 * The phone's client for backend/TOOLS-USAGE.md: today's PDF & Convert numbers and "count one use".
 *
 * Who may use the tools:
 * - Cloud mode and signed in: the server counts (Free 10 conversions / 5 edited-PDF saves a day, Plus 500).
 * - Signed in but the server cannot be reached (no signal): the Free numbers, counted on this phone per
 *   India day, so a weak connection never blocks a print.
 * - "This phone only" mode or signed out: asked to sign in (a free account; nothing is synced on Free).
 * - A build without cloud (developer builds): counted on the phone only, so the tools still work.
 */

const OFFLINE_KEY = 'a4.tools.offline.v1';
const TIMEOUT_MS = 15_000;

export type ToolsAccess = 'ready' | 'signin' | 'local';

/** What the user needs before the tools run. */
export function toolsAccess(snapshot = syncController().getSnapshot()): ToolsAccess {
  const c = syncController();
  if (!c.isConfigured()) return 'local';
  return snapshot.mode === 'cloud' && c.session.isSignedIn() ? 'ready' : 'signin';
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: unknown
  ) {
    super(message);
  }
}

async function readCount(): Promise<OfflineCount | null> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_KEY);
    return raw ? (JSON.parse(raw) as OfflineCount) : null;
  } catch {
    return null;
  }
}

async function writeCount(count: OfflineCount) {
  try {
    await AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(count));
  } catch {
    // A full disk only loses the offline count.
  }
}

async function request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
  const config = readCloudConfig();
  if (!config) throw new HttpError(0, 'not_configured', 'Cloud is not set up in this build.', null);
  const session = syncController().session;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let token: string;
    try {
      token = await session.accessToken(attempt > 0);
    } catch {
      throw new HttpError(401, 'unauthorized', 'Sign in to use the PDF tools.', null);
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
      });
    } catch {
      throw new HttpError(0, 'network', 'Could not reach Seznik.', null);
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401 && attempt === 0) continue;
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const parts = errorParts(json);
      throw new HttpError(res.status, parts.code, parts.message ?? 'Something went wrong.', json);
    }
    return json;
  }
  throw new HttpError(401, 'unauthorized', 'Sign in again to use the PDF tools.', null);
}

/** Today's numbers. Throws only when the user must sign in. */
export async function fetchToolUsage(): Promise<ToolUsage> {
  const access = toolsAccess();
  if (access === 'local') return offlineUsage(await readCount());
  if (access === 'signin') throw new HttpError(401, 'unauthorized', 'Sign in to use the PDF tools.', null);
  try {
    const usage = parseUsage(await request('GET', '/v1/usage/tools'));
    if (!usage) throw new HttpError(0, 'network', 'Unexpected reply', null);
    return usage;
  } catch (error) {
    if (error instanceof HttpError && (error.status === 0 || error.status >= 500)) return offlineUsage(await readCount());
    throw error;
  }
}

async function consumeLocally(kind: ToolKind, count: number, offlineMessage: string): Promise<ConsumeResult> {
  const next = consumeOffline(await readCount(), kind, count);
  if (!next) return { ok: false, reason: 'limit', usage: offlineUsage(await readCount()), message: offlineMessage };
  await writeCount(next);
  return { ok: true, usage: offlineUsage(next) };
}

/**
 * Counts `count` uses before a result is saved, shared or printed. `ok: false`: do not hand the result over
 * ('limit' → the limit panel, 'signin' → ask to sign in, 'error' → show the message).
 */
export async function consumeTool(kind: ToolKind, count = 1): Promise<ConsumeResult> {
  const access = toolsAccess();
  if (access === 'signin') return { ok: false, reason: 'signin', message: 'Sign in (a free account is enough) to use the PDF tools.' };
  if (access === 'local') return consumeLocally(kind, count, `You have used today’s ${kind === 'convert' ? 'conversions' : 'edited PDF saves'}.`);
  try {
    const usage = parseUsage(await request('POST', '/v1/usage/tools/consume', count === 1 ? { kind } : { kind, count: Math.min(100, count) }));
    if (!usage) return { ok: false, reason: 'error', message: 'Unexpected reply from Seznik. Try again.' };
    return { ok: true, usage };
  } catch (error) {
    if (!(error instanceof HttpError)) return { ok: false, reason: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' };
    if (error.status === 401) return { ok: false, reason: 'signin', message: 'Sign in again to use the PDF tools.' };
    if (error.code === 'limit_reached') {
      const usage = parseUsage((error.body as { usage?: unknown } | null)?.usage) ?? offlineUsage(null);
      return { ok: false, reason: 'limit', usage, message: error.message };
    }
    if (error.code === 'rate_limited') return { ok: false, reason: 'error', message: 'Too many at once. Wait a few seconds and try again.' };
    if (error.status === 0 || error.status >= 500) return consumeLocally(kind, count, 'You are offline and have used today’s offline allowance. Connect to the internet to continue.');
    return { ok: false, reason: 'error', message: error.message };
  }
}
