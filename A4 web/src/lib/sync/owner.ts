import { emitExternalWrite } from '~/lib/storageEvents';

/**
 * Whose work is in this browser. The Studio needs an account, but the work itself lives in this browser
 * (localStorage and the Canvas database), so on a shared computer it must not pass from one person to the next:
 *
 * - Work made before anyone signed in belongs to the first account that signs in.
 * - When a different account signs in, the previous account's work is put aside under its own name and comes
 *   back when that account signs in here again. Nothing is deleted.
 *
 * Settings of the device itself (theme, printer, sidebar, daily tool counts) stay for everyone.
 */
const OWNER_KEY = 'a4.owner.v1';
const ENGINE_KEY = 'a4.sync.state.v1';
const ASIDE = 'a4.aside|';

type Owner = {
  sub: string;
  /** The account whose designs are in the original Canvas database. Others get one of their own. */
  first: string;
};

/** Keys that belong to the browser, not to a person. */
const DEVICE_KEYS = ['a4.owner.', 'a4.sync.', 'a4.theme', 'a4.studio.side.', 'a4.print.', 'a4.tools.offline.', 'a4.tools.mock.', 'a4.chunk'];

const isPersonal = (key: string) => key.startsWith('a4.') && !key.startsWith(ASIDE) && !DEVICE_KEYS.some((prefix) => key.startsWith(prefix));

function readOwner(): Owner | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(OWNER_KEY) ?? 'null') as Partial<Owner> | null;
    if (parsed && typeof parsed.sub === 'string' && parsed.sub) return { sub: parsed.sub, first: typeof parsed.first === 'string' ? parsed.first : parsed.sub };
  } catch {
    // Unreadable: treated as nobody's.
  }
  return null;
}

/** Before owners were recorded, the sync engine already remembered the last account used here. */
function lastSyncedAccount(): string | null {
  try {
    const state = JSON.parse(localStorage.getItem(ENGINE_KEY) ?? 'null') as { account?: unknown; lastAccount?: unknown } | null;
    const last = state?.account ?? state?.lastAccount;
    return typeof last === 'string' && last ? last : null;
  } catch {
    return null;
  }
}

function keys(): string[] {
  const out: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key) out.push(key);
  }
  return out;
}

/** Moves one entry. If the new place cannot be written (full storage) the entry goes back where it was. */
function move(from: string, to: string) {
  const value = localStorage.getItem(from);
  if (value === null) return;
  localStorage.removeItem(from);
  try {
    localStorage.setItem(to, value);
  } catch {
    localStorage.setItem(from, value);
  }
}

/** Account `sub` is signed in here. Returns true when this browser showed another account's work until now. */
export function claimBrowser(sub: string): boolean {
  try {
    const known = readOwner();
    const last = known ? null : lastSyncedAccount();
    const mine = `${ASIDE}${sub}|`;
    let owner = known ?? (last ? { sub: last, first: last } : null);
    // Left behind by a deleted account, while this account already has its own work put aside here: keep them apart.
    if (!owner && keys().some((key) => key.startsWith(mine))) owner = { sub: 'left', first: 'left' };
    if (owner?.sub === sub) {
      if (!known) localStorage.setItem(OWNER_KEY, JSON.stringify(owner));
      return false;
    }
    if (!owner) {
      localStorage.setItem(OWNER_KEY, JSON.stringify({ sub, first: sub }));
      return false;
    }
    const touched = new Set<string>();
    for (const key of keys().filter(isPersonal)) {
      move(key, `${ASIDE}${owner.sub}|${key}`);
      touched.add(key);
    }
    for (const key of keys().filter((name) => name.startsWith(mine))) {
      move(key, key.slice(mine.length));
      touched.add(key.slice(mine.length));
    }
    localStorage.setItem(OWNER_KEY, JSON.stringify({ sub, first: owner.first }));
    // Stores and forms already open in this tab read their (now different) entries again, without saving back.
    for (const key of touched) emitExternalWrite(key);
    return true;
  } catch {
    return false; // Blocked storage: nothing is kept in this browser anyway.
  }
}

/** The account was deleted: what is left in this browser is nobody's, so the next account that signs in gets it.
 *  (An account that was not the first here has its own designs database, so it keeps its place instead.) */
export function releaseBrowser() {
  try {
    const owner = readOwner();
    if (owner?.first === owner?.sub) localStorage.removeItem(OWNER_KEY);
  } catch {
    // Nothing recorded.
  }
}

/** Another account's work is kept aside in this browser. */
export function hasOtherWork(): boolean {
  try {
    return keys().some((key) => key.startsWith(ASIDE));
  } catch {
    return false;
  }
}

/** The IndexedDB database with the designs of whoever this browser belongs to now. */
export function canvasDbName(): string {
  const owner = readOwner();
  return !owner || owner.first === owner.sub ? 'a4-canvas' : `a4-canvas-${owner.sub}`;
}

// Another tab switched to a different account: this tab still holds the previous person's work in memory.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === OWNER_KEY && event.oldValue && event.newValue && event.oldValue !== event.newValue) window.location.reload();
  });
}
