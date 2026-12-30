import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  loadBusiness,
  syncGet,
  syncListIds,
  syncPut,
  syncPutBusiness,
  syncRemove,
} from '@/lib/bills/store';
import type { Bill, BusinessProfile, Customer, Product } from '@/lib/bills/types';
import { loadDoc, loadIndex, putDocFromSync, removeDocFromSync } from '@/lib/canvas/store';
import { type Doc } from '@/lib/canvas/types';
import {
  loadCustomTattoos,
  putCustomTattooFromSync,
  removeCustomTattooFromSync,
  type CustomTattoo,
} from '@/lib/storage/custom-tattoos';
import { loadRecents, putRecentFromSync, removeRecentFromSync, type RecentItem } from '@/lib/storage/recents';

import { cloudFiles } from '@/lib/storage/cloud-files';
import { cloudFolders } from '@/lib/storage/cloud-folders';

import type { CollectionAdapter } from './core/engine';
import { itemIdToKvKey, kvKeyToItem, SHOP_PROFILE_ID } from './core/keymap';
import type { Collection } from './core/types';

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function copyId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// ---- bills, customers, products ---------------------------------------------------------

const BILL = 'bill:';
const CUSTOMER = 'customer:';
const PRODUCT = 'product:';

function split(id: string): { kind: 'bills' | 'customers' | 'products'; raw: string } | null {
  if (id.startsWith(BILL)) return { kind: 'bills', raw: id.slice(BILL.length) };
  if (id.startsWith(CUSTOMER)) return { kind: 'customers', raw: id.slice(CUSTOMER.length) };
  if (id.startsWith(PRODUCT)) return { kind: 'products', raw: id.slice(PRODUCT.length) };
  return null;
}

export const billsAdapter: CollectionAdapter = {
  collection: 'documents',
  handles: (id) => split(id) !== null,
  async list() {
    const ids = await syncListIds();
    return [
      ...ids.bills.map((id) => BILL + id),
      ...ids.customers.map((id) => CUSTOMER + id),
      ...ids.products.map((id) => PRODUCT + id),
    ];
  },
  async read(id) {
    const parts = split(id);
    return parts ? await syncGet(parts.kind, parts.raw) : null;
  },
  async write(id, data) {
    const parts = split(id);
    if (!parts || !isObject(data)) return;
    await syncPut(parts.kind, { ...data, id: parts.raw } as unknown as Bill | Customer | Product);
  },
  async remove(id) {
    const parts = split(id);
    if (parts) await syncRemove(parts.kind, parts.raw);
  },
  updatedAt(_id, data) {
    return isObject(data) && typeof data.updatedAt === 'number' ? data.updatedAt : undefined;
  },
  copyForConflict(id, local) {
    const parts = split(id);
    if (!parts || !isObject(local)) return null;
    const next = copyId(parts.kind === 'bills' ? 'b' : parts.kind === 'customers' ? 'c' : 'p');
    const copy: Json = { ...local, id: next };
    if (parts.kind === 'bills') {
      copy.number = `${String(local.number ?? '')} (copy)`.trim();
      copy.updatedAt = Date.now();
    } else if (typeof local.name === 'string') {
      copy.name = `${local.name} (copy)`;
    }
    const prefix = parts.kind === 'bills' ? BILL : parts.kind === 'customers' ? CUSTOMER : PRODUCT;
    return { id: prefix + next, data: copy, title: typeof copy.name === 'string' ? copy.name : String(copy.number ?? '') };
  },
  title(data) {
    if (!isObject(data)) return undefined;
    if (typeof data.name === 'string') return data.name;
    return typeof data.number === 'string' ? `Bill ${data.number}` : undefined;
  },
};

// ---- shop profile (settings) ------------------------------------------------------------

/** Plain AsyncStorage keys in the sync key map, for one collection. */
function kvAdapter(collection: Collection, extra?: CollectionAdapter): CollectionAdapter {
  return {
    collection,
    handles: (id) => (extra?.handles(id) ?? false) || (itemIdToKvKey(id) !== null && collectionOf(id) === collection),
    async list() {
      const keys = await AsyncStorage.getAllKeys();
      const own = keys.filter((key) => kvKeyToItem(key)?.collection === collection).map((key) => `k:${key}`);
      return [...(extra ? await extra.list() : []), ...own];
    },
    async read(id) {
      const key = itemIdToKvKey(id);
      if (!key) return extra ? extra.read(id) : null;
      const value = await AsyncStorage.getItem(key);
      return value === null ? null : { v: value };
    },
    async write(id, data) {
      const key = itemIdToKvKey(id);
      if (!key) {
        if (extra) await extra.write(id, data);
        return;
      }
      if (isObject(data) && typeof data.v === 'string') await AsyncStorage.setItem(key, data.v);
    },
    async remove(id) {
      const key = itemIdToKvKey(id);
      if (!key) {
        if (extra) await extra.remove(id);
        return;
      }
      await AsyncStorage.removeItem(key);
    },
  };
}

function collectionOf(id: string): Collection | null {
  const key = itemIdToKvKey(id);
  return key ? (kvKeyToItem(key)?.collection ?? null) : null;
}

const shopProfile: CollectionAdapter = {
  collection: 'settings',
  handles: (id) => id === SHOP_PROFILE_ID,
  async list() {
    return [SHOP_PROFILE_ID];
  },
  async read(id) {
    if (id !== SHOP_PROFILE_ID) return null;
    const profile = await loadBusiness();
    // A profile nobody has filled in is not worth uploading.
    return Object.values(profile).some((value) => typeof value === 'string' && value.trim() !== '') ? profile : null;
  },
  async write(id, data) {
    if (id === SHOP_PROFILE_ID && isObject(data)) await syncPutBusiness(data as unknown as BusinessProfile);
  },
  async remove() {
    // The shop profile is never deleted by sync.
  },
};

// ---- canvas designs ---------------------------------------------------------------------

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
    return (await loadIndex()).map((item) => item.id);
  },
  async read(id) {
    const doc = await loadDoc(id);
    return doc ? withoutLibraryUris(doc) : null;
  },
  async write(id, data) {
    if (isObject(data) && Array.isArray(data.pages)) await putDocFromSync({ ...(data as unknown as Doc), id });
  },
  remove: (id) => removeDocFromSync(id),
  updatedAt(_id, data) {
    return isObject(data) && typeof data.updatedAt === 'number' ? data.updatedAt : undefined;
  },
  copyForConflict(_id, local) {
    if (!isObject(local) || !Array.isArray(local.pages)) return null;
    const id = copyId('d');
    const name = `${typeof local.name === 'string' ? local.name : 'Design'} (copy from this device)`;
    return { id, data: { ...local, id, name, updatedAt: Date.now() }, title: name };
  },
  title: (data) => (isObject(data) && typeof data.name === 'string' ? data.name : undefined),
};

// ---- recents ----------------------------------------------------------------------------

export const recentsAdapter: CollectionAdapter = {
  collection: 'recents',
  handles: () => true,
  async list() {
    return (await loadRecents()).filter((item) => !!item.html).map((item) => item.id);
  },
  async read(id) {
    const item = (await loadRecents()).find((entry) => entry.id === id);
    if (!item?.html) return null;
    // The file location only means something on this phone.
    const { uri: _uri, htmlFile: _file, ...rest } = item;
    return rest;
  },
  async write(_id, data) {
    if (isObject(data) && typeof data.id === 'string' && typeof data.title === 'string') {
      await putRecentFromSync(data as unknown as RecentItem);
    }
  },
  remove: (id) => removeRecentFromSync(id),
  updatedAt: (_id, data) => (isObject(data) && typeof data.at === 'number' ? data.at : undefined),
};

// ---- custom tattoos (the picture travels as a blob) -------------------------------------

const TATTOO = 'tattoo:';

export const tattoosAdapter: CollectionAdapter = {
  collection: 'documents',
  handles: (id) => id.startsWith(TATTOO),
  async list() {
    return (await loadCustomTattoos()).map((item) => TATTOO + item.id);
  },
  async read(id) {
    const raw = id.slice(TATTOO.length);
    return (await loadCustomTattoos()).find((item) => item.id === raw) ?? null;
  },
  async write(id, data) {
    if (isObject(data) && typeof data.uri === 'string') {
      await putCustomTattooFromSync({ ...(data as unknown as CustomTattoo), id: id.slice(TATTOO.length) });
    }
  },
  remove: (id) => removeCustomTattooFromSync(id.slice(TATTOO.length)),
  updatedAt: (_id, data) => (isObject(data) && typeof data.createdAt === 'number' ? data.createdAt : undefined),
};

/** Every adapter, most specific first (the engine uses the first one that handles an id). */
export function createAdapters(): CollectionAdapter[] {
  return [
    billsAdapter,
    tattoosAdapter,
    cloudFiles.adapter,
    cloudFolders.adapter,
    kvAdapter('documents'),
    kvAdapter('settings', shopProfile),
    designsAdapter,
    recentsAdapter,
  ];
}
