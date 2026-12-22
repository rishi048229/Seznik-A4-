import type { Collection } from './types';

/**
 * Which local records are synced and what they are called in the cloud. Shared by the phone and
 * the website so both sides use the same ids.
 *
 *  documents  bill:<id> customer:<id> product:<id> tattoo:<id>  and  k:<form key> (saved form drafts, the tattoo studio's client sessions)
 *  designs    <canvas design id>
 *  settings   shop-profile  and  k:<key> (tool options, print settings, favourites, ...)
 *  recents    <recent print id>
 */

export type ItemKey = { collection: Collection; id: string };

const DOCUMENT_KEYS: RegExp[] = [/^a4\.biodata\.v1$/, /^a4\.resume\.v1$/, /^a4\.agreement\.[a-z0-9-]+\.v1$/, /^a4\.visiting-card\.v1$/, /^a4\.tattoo\.studio\.v1$/];

const SETTING_KEYS: RegExp[] = [
  /^a4\.tool\.v1\./,
  /^a4\.tools\.recent\.v1\./,
  /^a4\.template\./,
  /^a4\.print\.settings$/,
  /^a4\.print\.settings\.v1\.[a-z]+$/,
  /^a4\.print\.favorites$/,
  /^a4\.cards\.style\.v1$/,
  /^a4\.print\.signature\.v1$/,
  /^a4\.print\.notice\.v1$/,
];

const MAX_ID = 64;

/** A local key-value entry -> its cloud item, or null when that key is device-only. */
export function kvKeyToItem(key: string): ItemKey | null {
  const id = `k:${key}`;
  if (id.length > MAX_ID || !/^[A-Za-z0-9_:.-]+$/.test(id)) return null;
  if (DOCUMENT_KEYS.some((re) => re.test(key))) return { collection: 'documents', id };
  if (SETTING_KEYS.some((re) => re.test(key))) return { collection: 'settings', id };
  return null;
}

/** The local key behind a `k:` item id, or null. */
export function itemIdToKvKey(id: string): string | null {
  if (!id.startsWith('k:')) return null;
  const key = id.slice(2);
  return kvKeyToItem(key) ? key : null;
}

export const SHOP_PROFILE_ID = 'shop-profile';
