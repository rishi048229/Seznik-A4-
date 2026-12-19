// In-memory wiring (PGlite + fakes) shared by the dev server and the tests.
import { MemoryStore } from './adapters/objectstore';
import { ConsoleEmail } from './adapters/email';
import { ConsoleSms } from './adapters/sms';
import { createArgon2Hasher } from './adapters/hasher';
import { MemoryHub } from './adapters/hub';
import { loadConfig, type Env } from './config';
import type { Deps } from './context';
import { createPgliteDb, migrate, migrationsDir, type PgliteHandle } from './db';
import type { GoogleVerifier, Hub } from './ports';
import { realIds } from './boot';

export interface FakeClock { t: number; now(): number; advance(ms: number): void }
export const fakeClock = (start = Date.now()): FakeClock => ({ t: start, now() { return this.t; }, advance(ms: number) { this.t += ms; } });

export interface Kit {
  deps: Deps;
  handle: PgliteHandle;
  clock: FakeClock;
  email: ConsoleEmail;
  sms: ConsoleSms;
  store: MemoryStore;
  hub: Hub;
}

export async function makeKit(o: { env?: Env; rls?: boolean; google?: GoogleVerifier; hub?: Hub; dev?: boolean; smsAvailable?: boolean; printMail?: boolean; dataDir?: string; clock?: FakeClock } = {}): Promise<Kit> {
  const config = loadConfig({
    NODE_ENV: 'test',
    JWT_KEYS: 'k1:test-secret-test-secret-test-secret-1234',
    CORS_ORIGINS: 'https://web.test',
    ARGON2_MEMORY_KIB: '8',
    ARGON2_TIME_COST: '1',
    PUBLIC_API_URL: 'http://127.0.0.1:8787',
    ...o.env,
  });
  const handle = await createPgliteDb({ dataDir: o.dataDir });
  await migrate(handle.migrateTarget, migrationsDir());
  if (o.rls !== false) await handle.enforceRls();
  const clock = o.clock ?? fakeClock();
  const email = new ConsoleEmail(!!o.printMail);
  const sms = o.smsAvailable === false ? Object.assign(new ConsoleSms(), { available: false as const }) : new ConsoleSms(!!o.printMail);
  const store = new MemoryStore(config.publicApiUrl);
  const hub = o.hub ?? new MemoryHub();
  const deps: Deps = {
    config,
    db: handle.db,
    clock,
    ids: realIds,
    email,
    sms,
    store,
    hub,
    hasher: await createArgon2Hasher(config.argon2),
    google: o.google ?? { verify: async () => { throw new Error('google not configured in this kit'); } },
    dev: o.dev ? { emails: email.outbox, sms: sms.outbox, store } : undefined,
  };
  return { deps, handle, clock, email, sms, store, hub };
}
