import type { BusinessProfile } from '@/lib/bills/types';
import { type Doc } from '@/lib/canvas/types';
import type { CollectionAdapter } from '@/lib/sync/core/engine';
import { itemIdToKvKey, SHOP_PROFILE_ID } from '@/lib/sync/core/keymap';
import { TATTOO_STUDIO_KEY } from '@/lib/tattoos/studio';
import type { Collection } from '@/lib/sync/core/types';
import { loadCanvasIndex, loadDoc, putDocFromSync, removeDocFromSync } from '~/lib/canvas-store';
import { cloudFiles, cloudFolders } from '~/lib/cloud-files';
import { emitExternalWrite } from '~/lib/storageEvents';
import { BUSINESS_KEY, EMPTY_PROFILE } from '~/pages/business/shared';

/**
 * Connects the website's local stores to the sync engine, using the SAME collections and item ids as
 * the phone (src/lib/sync/adapters.ts) so a bill saved on the phone shows up here and the other way
 * round. Where the website keeps a record in a different shape, it is converted here.
 *
 * Synced here: saved bills, the shop profile, Kids/Study tool options and "recently used" rows, recent
 * prints (small ones), custom tattoos, Canvas designs.
 * Device-only on the web: theme, printer settings (the browser talks to a printer differently), the
 * cart, and the form drafts (resume, biodata, agreements... the phone stores those in another shape).
 */

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

function copyId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** localStorage keys the website keeps these records under. */
export const KEYS = {
  bills: 'a4.bills.saved',
  business: `a4.${BUSINESS_KEY}`,
  tools: 'a4.tool.v1',
  toolRecents: 'a4.tools.recent.v1',
  jobs: 'a4.jobs.v1',
  tattoos: 'a4.tattoo.custom',
  /** Tattoo studio profile + client sessions: one JSON entry, the same key and shape as the phone. */
  tattooStudio: TATTOO_STUDIO_KEY,
} as const;

export const WATCHED_KEYS: string[] = Object.values(KEYS);

function readKey<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Cloud sync wrote this key: save it and tell the stores and forms to read it again. */
function writeFromSync(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  emitExternalWrite(key);
}

// ---- which items does a localStorage key hold? ------------------------------------------

/** Recent prints bigger than this stay on this browser (the phone keeps the same limit). */
const MAX_SYNC_JOB_CHARS = 60_000;

export type ItemSignatures = Map<string, string>;

const k = (collection: Collection, id: string) => `${collection}/${id}`;

/**
 * For a watched localStorage key: every item it holds and a short signature of its content. The
 * bridge compares these before and after a write, so only records that really changed are queued
 * (a page that re-saves unchanged defaults on open queues nothing).
 */
export function signaturesOf(key: string): ItemSignatures {
  const out: ItemSignatures = new Map();
  if (key === KEYS.bills) {
    for (const bill of readKey<Json[]>(key, [])) {
      if (isObject(bill) && typeof bill.id === 'string') out.set(k('documents', `bill:${bill.id}`), JSON.stringify(bill));
    }
  } else if (key === KEYS.business) {
    if (localStorage.getItem(key) !== null) out.set(k('settings', SHOP_PROFILE_ID), JSON.stringify(readKey<Json>(key, {})));
  } else if (key === KEYS.tools) {
    for (const [id, values] of Object.entries(readKey<Json>(key, {}))) out.set(k('settings', toolItemId(id)), JSON.stringify(values));
  } else if (key === KEYS.toolRecents) {
    for (const [group, list] of Object.entries(readKey<Json>(key, {}))) out.set(k('settings', recentItemId(group)), JSON.stringify(list));
  } else if (key === KEYS.jobs) {
    for (const job of readKey<{ items?: Json[] }>(key, {}).items ?? []) {
      if (isObject(job) && typeof job.id === 'string' && typeof job.html === 'string' && job.html.length <= MAX_SYNC_JOB_CHARS) {
        out.set(k('recents', job.id), `${job.at}|${job.title}|${job.html.length}`);
      }
    }
  } else if (key === KEYS.tattooStudio) {
    const raw = localStorage.getItem(key);
    if (raw !== null) out.set(k('documents', TATTOO_STUDIO_ID), raw);
  } else if (key === KEYS.tattoos) {
    for (const tattoo of readKey<{ items?: Json[] }>(key, {}).items ?? []) {
      if (isObject(tattoo) && typeof tattoo.id === 'string') {
        out.set(k('documents', `tattoo:${tattoo.id}`), `${tattoo.name}|${tattoo.createdAt}|${String(tattoo.uri ?? '').length}`);
      }
    }
  }
  return out;
}

/** The sync item id of one Kids/Study tool's saved options, e.g. k:a4.tool.v1.maze. */
const toolItemId = (toolId: string) => `k:a4.tool.v1.${toolId}`;
const recentItemId = (group: string) => `k:a4.tools.recent.v1.${group}`;
const RECENT_GROUPS = ['kids', 'study'];

// ---- bills ------------------------------------------------------------------------------

const BILL = 'bill:';

export const billsAdapter: CollectionAdapter = {
  collection: 'documents',
  handles: (id) => id.startsWith(BILL),
  async list() {
    return readKey<Json[]>(KEYS.bills, []).filter((bill) => isObject(bill) && typeof bill.id === 'string').map((bill) => BILL + String(bill.id));
  },
  async read(id) {
    const raw = id.slice(BILL.length);
    return readKey<Json[]>(KEYS.bills, []).find((bill) => isObject(bill) && bill.id === raw) ?? null;
  },
  async write(id, data) {
    if (!isObject(data)) return;
    const raw = id.slice(BILL.length);
    const list = readKey<Json[]>(KEYS.bills, []).filter((bill) => !(isObject(bill) && bill.id === raw));
    const next = [{ ...data, id: raw }, ...list].sort((a, b) => Number((b as Json).updatedAt ?? 0) - Number((a as Json).updatedAt ?? 0));
    writeFromSync(KEYS.bills, next);
  },
  async remove(id) {
    const raw = id.slice(BILL.length);
    writeFromSync(
      KEYS.bills,
      readKey<Json[]>(KEYS.bills, []).filter((bill) => !(isObject(bill) && bill.id === raw))
    );
  },
  updatedAt: (_id, data) => (isObject(data) && typeof data.updatedAt === 'number' ? data.updatedAt : undefined),
  copyForConflict(_id, local) {
    if (!isObject(local)) return null;
    const next = copyId('b');
    const copy: Json = { ...local, id: next, number: `${String(local.number ?? '')} (copy)`.trim(), updatedAt: Date.now() };
    return { id: BILL + next, data: copy, title: String(copy.number ?? '') };
  },
  title: (data) => (isObject(data) && typeof data.number === 'string' ? `Bill ${data.number}` : undefined),
};

// ---- shop profile (settings) and tool options (settings) --------------------------------

function readBusiness(): BusinessProfile {
  return { ...EMPTY_PROFILE, ...readKey<Partial<BusinessProfile>>(KEYS.business, {}) };
}

/** Everything in `settings` that the website keeps: the shop profile and the Kids/Study options. */
export const settingsAdapter: CollectionAdapter = {
  collection: 'settings',
  handles(id) {
    if (id === SHOP_PROFILE_ID) return true;
    const key = itemIdToKvKey(id);
    return key !== null && (key.startsWith('a4.tool.v1.') || key.startsWith('a4.tools.recent.v1.'));
  },
  async list() {
    const out: string[] = [];
    if (localStorage.getItem(KEYS.business) !== null) out.push(SHOP_PROFILE_ID);
    out.push(...Object.keys(readKey<Json>(KEYS.tools, {})).map(toolItemId));
    out.push(...Object.keys(readKey<Json>(KEYS.toolRecents, {})).filter((g) => RECENT_GROUPS.includes(g)).map(recentItemId));
    return out;
  },
  async read(id) {
    if (id === SHOP_PROFILE_ID) {
      const profile = readBusiness();
      // A profile nobody has filled in is not worth uploading.
      return Object.values(profile).some((value) => typeof value === 'string' && value.trim() !== '') ? profile : null;
    }
    const key = itemIdToKvKey(id);
    if (!key) return null;
    if (key.startsWith('a4.tool.v1.')) {
      const values = readKey<Json>(KEYS.tools, {})[key.slice('a4.tool.v1.'.length)];
      return isObject(values) ? { v: JSON.stringify(values) } : null;
    }
    const list = readKey<Json>(KEYS.toolRecents, {})[key.slice('a4.tools.recent.v1.'.length)];
    return Array.isArray(list) ? { v: JSON.stringify(list) } : null;
  },
  async write(id, data) {
    if (id === SHOP_PROFILE_ID) {
      if (!isObject(data)) return;
      const local = readBusiness();
      const remote = { ...EMPTY_PROFILE, ...(data as Partial<BusinessProfile>) };
      // Invoice counters only ever go up: keep the higher number for each financial year.
      const counters: Record<string, number> = { ...remote.counters };
      for (const [year, value] of Object.entries(local.counters ?? {})) counters[year] = Math.max(counters[year] ?? 0, value);
      writeFromSync(KEYS.business, { ...remote, counters });
      return;
    }
    const key = itemIdToKvKey(id);
    if (!key || !isObject(data) || typeof data.v !== 'string') return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(data.v);
    } catch {
      return;
    }
    if (key.startsWith('a4.tool.v1.')) {
      if (!isObject(parsed)) return;
      const { seed: _seed, ...values } = parsed;
      void _seed;
      writeFromSync(KEYS.tools, { ...readKey<Json>(KEYS.tools, {}), [key.slice('a4.tool.v1.'.length)]: values });
      return;
    }
    const group = key.slice('a4.tools.recent.v1.'.length);
    if (!RECENT_GROUPS.includes(group) || !Array.isArray(parsed)) return;
    writeFromSync(KEYS.toolRecents, {
      ...readKey<Json>(KEYS.toolRecents, {}),
      [group]: parsed.filter((x): x is string => typeof x === 'string').slice(0, 8),
    });
  },
  async remove(id) {
    // The shop profile is never deleted by sync.
    const key = itemIdToKvKey(id);
    if (!key) return;
    if (key.startsWith('a4.tool.v1.')) {
      const all = readKey<Json>(KEYS.tools, {});
      delete all[key.slice('a4.tool.v1.'.length)];
      writeFromSync(KEYS.tools, all);
    }
  },
};

// ---- Canvas designs ---------------------------------------------------------------------

/** Library flash designs are re-resolved each time a design opens: never upload that file. */
function withoutLibraryUris(doc: Doc): Doc {
  const copy = JSON.parse(JSON.stringify(doc)) as Doc;
  for (const page of copy.pages) {
    for (const el of page.elements) {
      if (el.type === 'image' && el.tattooId) el.uri = '';
    }
  }
  return copy;
}

export const designsAdapter: CollectionAdapter = {
  collection: 'designs',
  handles: () => true,
  async list() {
    return (await loadCanvasIndex()).map((item) => item.id);
  },
  async read(id) {
    const doc = await loadDoc(id);
    return doc ? withoutLibraryUris(doc) : null;
  },
  async write(id, data) {
    if (isObject(data) && Array.isArray(data.pages)) await putDocFromSync({ ...(data as unknown as Doc), id });
  },
  remove: (id) => removeDocFromSync(id),
  updatedAt: (_id, data) => (isObject(data) && typeof data.updatedAt === 'number' ? data.updatedAt : undefined),
  copyForConflict(_id, local) {
    if (!isObject(local) || !Array.isArray(local.pages)) return null;
    const id = copyId('d');
    const name = `${typeof local.name === 'string' ? local.name : 'Design'} (copy from this device)`;
    return { id, data: { ...local, id, name, updatedAt: Date.now() }, title: name };
  },
  title: (data) => (isObject(data) && typeof data.name === 'string' ? data.name : undefined),
};

// ---- recent prints ----------------------------------------------------------------------

type Job = { id: string; title: string; kind: string; html: string; at: number };

function jobs(): Job[] {
  return (readKey<{ items?: Job[] }>(KEYS.jobs, {}).items ?? []).filter((job) => isObject(job) && typeof job.id === 'string');
}

export const recentsAdapter: CollectionAdapter = {
  collection: 'recents',
  handles: () => true,
  async list() {
    return jobs()
      .filter((job) => typeof job.html === 'string' && job.html.length <= MAX_SYNC_JOB_CHARS)
      .map((job) => job.id);
  },
  async read(id) {
    const job = jobs().find((entry) => entry.id === id);
    if (!job || typeof job.html !== 'string' || job.html.length > MAX_SYNC_JOB_CHARS) return null;
    return { id: job.id, title: job.title, kind: job.kind, html: job.html, at: job.at };
  },
  async write(_id, data) {
    if (!isObject(data) || typeof data.id !== 'string' || typeof data.title !== 'string' || typeof data.html !== 'string') return;
    const incoming: Job = { id: data.id, title: data.title, kind: String(data.kind ?? 'document'), html: data.html, at: Number(data.at) || Date.now() };
    const rest = jobs().filter((job) => job.id !== incoming.id);
    writeFromSync(KEYS.jobs, { items: [incoming, ...rest].sort((a, b) => b.at - a.at).slice(0, 30) });
  },
  async remove(id) {
    writeFromSync(KEYS.jobs, { items: jobs().filter((job) => job.id !== id) });
  },
  updatedAt: (_id, data) => (isObject(data) && typeof data.at === 'number' ? data.at : undefined),
};

// ---- custom tattoos (the picture travels as a blob) -------------------------------------

type Tattoo = { id: string; name: string; uri: string; createdAt: number };
const TATTOO = 'tattoo:';
const MAX_TATTOOS = 24;

const tattoos = (): Tattoo[] => (readKey<{ items?: Tattoo[] }>(KEYS.tattoos, {}).items ?? []).filter((item) => isObject(item) && typeof item.id === 'string');

export const tattoosAdapter: CollectionAdapter = {
  collection: 'documents',
  handles: (id) => id.startsWith(TATTOO),
  async list() {
    return tattoos().map((item) => TATTOO + item.id);
  },
  async read(id) {
    const raw = id.slice(TATTOO.length);
    return tattoos().find((item) => item.id === raw) ?? null;
  },
  async write(id, data) {
    if (!isObject(data) || typeof data.uri !== 'string') return;
    const raw = id.slice(TATTOO.length);
    const incoming: Tattoo = { id: raw, name: String(data.name ?? 'My design'), uri: data.uri, createdAt: Number(data.createdAt) || Date.now() };
    writeFromSync(KEYS.tattoos, { items: [incoming, ...tattoos().filter((item) => item.id !== raw)].slice(0, MAX_TATTOOS) });
  },
  async remove(id) {
    const raw = id.slice(TATTOO.length);
    writeFromSync(KEYS.tattoos, { items: tattoos().filter((item) => item.id !== raw) });
  },
  updatedAt: (_id, data) => (isObject(data) && typeof data.createdAt === 'number' ? data.createdAt : undefined),
};

// ---- tattoo studio: profile + client sessions (k:a4.tattoo.studio.v1, a plain key-value document) -----

const TATTOO_STUDIO_ID = `k:${TATTOO_STUDIO_KEY}`;

export const tattooStudioAdapter: CollectionAdapter = {
  collection: 'documents',
  handles: (id) => id === TATTOO_STUDIO_ID,
  async list() {
    return localStorage.getItem(KEYS.tattooStudio) === null ? [] : [TATTOO_STUDIO_ID];
  },
  async read() {
    const raw = localStorage.getItem(KEYS.tattooStudio);
    return raw === null ? null : { v: raw };
  },
  async write(_id, data) {
    if (!isObject(data) || typeof data.v !== 'string') return;
    try {
      writeFromSync(KEYS.tattooStudio, JSON.parse(data.v));
    } catch {
      // A damaged copy in the cloud never replaces the local one.
    }
  },
  async remove() {
    localStorage.removeItem(KEYS.tattooStudio);
    emitExternalWrite(KEYS.tattooStudio);
  },
};

/** Every adapter, most specific first (the engine uses the first one that handles an id). */
export function createWebAdapters(): CollectionAdapter[] {
  return [billsAdapter, tattoosAdapter, cloudFiles.adapter, cloudFolders.adapter, tattooStudioAdapter, settingsAdapter, designsAdapter, recentsAdapter];
}
