import AsyncStorage from '@react-native-async-storage/async-storage';

import { accountCounter, deviceCounter, parseUsage, type ConsumeResult, type ToolKind, type ToolUsage } from '@/lib/convert/usage';
import { asPlan } from '@/lib/plan';
import { readCloudConfig } from '@/lib/sync/config';
import { errorParts } from '@/lib/sync/core/auth-client';
import { syncController } from '@/lib/sync/manager';

/**
 * The phone's client for backend/TOOLS-USAGE.md: today's PDF & Convert numbers and "count one use".
 *
 * Who counts (a missing connection never blocks anyone):
 * - Cloud mode and signed in: the server counts (Starter 5 conversions / 5 edited-PDF saves a day, Professional 500 for each converter).
 * - Signed in but the server cannot be reached, is slow or rejects the session: the last numbers it gave plus
 *   the uses made since, which are sent once it answers again. A weak connection never blocks a print.
 * - The account has to sign in again ('guest'): the Free numbers, counted on this phone.
 * - A build without cloud (developer builds): counted on the phone only.
 */

const TIMEOUT_MS = 8_000;

/** 'ready': the server counts. 'guest': not signed in right now, counted on the phone. 'local': no cloud in this build. */
export type ToolsAccess = 'ready' | 'guest' | 'local';

/** Who counts the uses. Never a reason to block: every value lets the tools run. */
export function toolsAccess(snapshot = syncController().getSnapshot()): ToolsAccess {
  const c = syncController();
  if (!c.isConfigured()) return 'local';
  return snapshot.mode === 'cloud' && c.session.isSignedIn() ? 'ready' : 'guest';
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

const storage = {
  get: (key: string) => AsyncStorage.getItem(key),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value),
};

/** The phone's own count, used while no account is signed in (usage.ts deviceCounter). */
const device = deviceCounter(storage);

/** A signed-in person's numbers while the server cannot be reached (usage.ts accountCounter). */
const account = accountCounter(
  storage,
  () => syncController().session.user()?.sub ?? '',
  () => asPlan(syncController().session.user()?.plan)
);

const consumeOnServer = async (kind: ToolKind, count: number, tool?: string) =>
  parseUsage(await request('POST', '/v1/usage/tools/consume', { kind, ...(kind === 'convert' && tool ? { tool } : {}), ...(count === 1 ? {} : { count: Math.min(100, count) }) }));

/** Sends the uses made while the server could not be reached. Never throws. */
function settle() {
  return account.settle((kind, count, tool) =>
    consumeOnServer(kind, count, tool).catch((error: unknown) => (error instanceof HttpError && (error.code === 'limit_reached' || error.status === 400) ? ('drop' as const) : null))
  );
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

/** Today's numbers. Never throws for a missing account: the phone's own count is used instead. */
export async function fetchToolUsage(tool?: string): Promise<ToolUsage> {
  const access = toolsAccess();
  if (access !== 'ready') return device.usage(access === 'guest');
  try {
    const usage = parseUsage(await request('GET', `/v1/usage/tools${tool ? `?tool=${tool}` : ''}`));
    if (!usage) return account.usage(tool);
    await account.remember(usage, tool);
    if (!(await account.waiting())) return usage;
    await settle();
    return { ...(await account.usage(tool)), offline: await account.waiting() };
  } catch {
    // No signal, a slow or failing server, or an expired session: the last known numbers, never a block.
    return account.usage(tool);
  }
}

const usedUp = (kind: ToolKind) => `You have used today’s free ${kind === 'convert' ? 'conversions' : 'edited PDF saves'} on this phone.`;

/**
 * Counts `count` uses before a result is saved, shared or printed. `ok: false`: do not hand the result over
 * ('limit' → the limit panel, 'error' → show the message). Without an account the phone counts against the Free
 * numbers (usage.ts FREE_LIMITS); when the server cannot be reached the use is noted and sent later.
 */
export async function consumeTool(kind: ToolKind, count = 1, tool?: string): Promise<ConsumeResult> {
  const access = toolsAccess();
  if (access !== 'ready') return device.consume(kind, count, access === 'guest', usedUp(kind));
  const offlineMessage = 'You are offline and have used today’s allowance. Connect to the internet to continue.';
  try {
    const usage = await consumeOnServer(kind, count, tool);
    if (!usage) return account.consume(kind, count, offlineMessage, tool);
    await account.remember(usage, tool);
    void settle();
    return { ok: true, usage };
  } catch (error) {
    if (error instanceof HttpError && error.code === 'limit_reached') {
      const usage = parseUsage((error.body as { usage?: unknown } | null)?.usage) ?? (await account.usage(tool));
      await account.remember(usage, tool);
      return { ok: false, reason: 'limit', usage, message: error.message };
    }
    if (error instanceof HttpError && error.code === 'rate_limited') {
      return { ok: false, reason: 'error', message: 'Too many at once. Wait a few seconds and try again.' };
    }
    // Offline, timed out, server error or an expired session: never block the user, note it for later.
    return account.consume(kind, count, offlineMessage, tool);
  }
}
