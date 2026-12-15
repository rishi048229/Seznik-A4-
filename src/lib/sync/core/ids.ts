import { bytesToHex, utf8Bytes, utf8Decode } from './base64';
import type { CryptoPort } from './ports';
import { ID_PATTERN } from './types';

/**
 * Local record ids can be anything (a name, a path, a bill number with a slash). The cloud only
 * accepts ID_PATTERN. Ids that already fit pass through unchanged, so data synced earlier and the
 * website keep working. The rest get one deterministic cloud id that every device computes the same:
 *
 *   x_<hex of the utf-8 id>   when that fits in 64 characters. Fully reversible.
 *   h_<hash of the id>        otherwise. The original id travels inside the item as `$localId`.
 *
 * Valid ids that start with `x_` or `h_` are encoded too, so an encoded id can never be mistaken
 * for a plain one.
 */
export const LOCAL_ID_FIELD = '$localId';
export const VALUE_FIELD = '$value';

const RESERVED = /^(x_|h_)/;

export type CloudId = { id: string; /** The original id must be stored inside the item's data. */ embed: boolean };

export async function toCloudId(local: string, crypto: CryptoPort): Promise<CloudId> {
  if (ID_PATTERN.test(local) && !RESERVED.test(local)) return { id: local, embed: false };
  const hex = bytesToHex(utf8Bytes(local));
  if (2 + hex.length <= 64) return { id: `x_${hex}`, embed: false };
  const digest = await crypto.sha256(utf8Bytes(`a4-id:${local}`));
  return { id: `h_${bytesToHex(digest).slice(0, 40)}`, embed: true };
}

/** The local id when it is recoverable from the cloud id alone; null for hashed ids. */
export function fromCloudId(cloud: string): string | null {
  if (!RESERVED.test(cloud)) return cloud;
  if (cloud.startsWith('x_')) {
    const hex = cloud.slice(2);
    if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/.test(hex)) return null;
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return utf8Decode(bytes);
  }
  return null;
}

/** Adds the original id to an item's data. Non-object data is wrapped. */
export function embedLocalId(data: unknown, local: string): Record<string, unknown> {
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) return { ...(data as Record<string, unknown>), [LOCAL_ID_FIELD]: local };
  return { [VALUE_FIELD]: data, [LOCAL_ID_FIELD]: local };
}

/** Takes the original id back out. `local` is null when the item does not carry one. */
export function extractLocalId(data: unknown): { local: string | null; data: unknown } {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return { local: null, data };
  const { [LOCAL_ID_FIELD]: id, ...rest } = data as Record<string, unknown>;
  if (typeof id !== 'string') return { local: null, data };
  return { local: id, data: VALUE_FIELD in rest && Object.keys(rest).length === 1 ? rest[VALUE_FIELD] : rest };
}
