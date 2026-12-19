import { base64ToBytes, bytesToBase64 } from '@/lib/sync/core/base64';
import type { BlobPort, CryptoPort, FetchLike, KeyValue, LockRunner, ResponseLike, SecureStorage, SocketFactory, SocketLike } from '@/lib/sync/core/ports';

/** The sync engine's own bookkeeping (mode, cursor, change journal). Not secret. */
export const webKv: KeyValue = {
  async get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    localStorage.setItem(key, value);
  },
  async remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Nothing to remove.
    }
  },
};

/**
 * Where the sign-in tokens live. A browser has no keystore, so:
 *  - the short-lived ACCESS token is kept in memory only (a reload gets a new one with the refresh token),
 *  - the refresh and ID tokens are kept in localStorage so a reload stays signed in. Anything running
 *    on this site's page can read them, which is why the site ships no third-party scripts.
 * The one exception is the local development server's fake `dev-<name>` token, which is not a secret.
 */
const memory = new Map<string, string>();
const isAccessKey = (key: string) => key.endsWith('.access');

export const webSecure: SecureStorage = {
  async get(key) {
    if (memory.has(key)) return memory.get(key) ?? null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    if (isAccessKey(key) && !value.startsWith('dev-')) {
      memory.set(key, value);
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
      return;
    }
    memory.delete(key);
    localStorage.setItem(key, value);
  },
  async remove(key) {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

/* ---------- crypto ---------- */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7,
  0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
  0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** SHA-256 in plain JavaScript, for pages that are not a secure context (http on a LAN dev address). */
function sha256Fallback(data: Uint8Array): Uint8Array {
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const length = data.length;
  const padded = new Uint8Array(((length + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor((length * 8) / 0x100000000));
  view.setUint32(padded.length - 4, (length * 8) >>> 0);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a;
    h[1] += b;
    h[2] += c;
    h[3] += d;
    h[4] += e;
    h[5] += f;
    h[6] += g;
    h[7] += hh;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) outView.setUint32(i * 4, h[i]);
  return out;
}

export const webCrypto: CryptoPort = {
  randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
  async sha256(bytes) {
    if (globalThis.crypto?.subtle) return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource));
    return sha256Fallback(bytes);
  },
};

/* ---------- network ---------- */

/** The browser's fetch. No cookies are ever sent: every call carries its own bearer token. */
export const webFetch: FetchLike = async (url, init) => {
  const response = await fetch(url, {
    method: init?.method,
    headers: init?.headers,
    body: init?.body as BodyInit | undefined,
    signal: init?.signal as AbortSignal | undefined,
    credentials: 'omit',
    cache: 'no-store',
  });
  return response as unknown as ResponseLike;
};

/** The browser's WebSocket. The controller refuses to open one outside Cloud mode. */
export const webSocket: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike;

/**
 * One token refresh at a time across every open tab (Web Locks). Without Web Locks the single-tab case still
 * works; the session also re-reads the saved token inside the lock.
 */
export const webLock: LockRunner | undefined =
  typeof navigator !== 'undefined' && 'locks' in navigator
    ? <T,>(name: string, fn: () => Promise<T>) => navigator.locks.request(name, fn) as Promise<T>
    : undefined;

/* ---------- pictures ---------- */

function sniff(bytes: Uint8Array): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57) return 'image/webp';
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return 'image/gif';
  return 'image/png';
}

const MEDIA_DB = 'a4-sync-media';
const MEDIA = 'media';
let mediaDb: Promise<IDBDatabase> | null = null;

function openMedia(): Promise<IDBDatabase> {
  mediaDb ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(MEDIA_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(MEDIA)) request.result.createObjectStore(MEDIA);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return mediaDb;
}

const memoryMedia = new Map<string, string>();

/**
 * Pictures that travel with designs and custom tattoos. On the web a picture is a `data:` URL (that is
 * how designs already carry their photos), so "a local copy" is just that URL.
 */
export const webBlobs: BlobPort = {
  async read(uri) {
    try {
      if (!uri.startsWith('data:')) return null;
      const comma = uri.indexOf(',');
      if (comma < 0 || !/;base64$/i.test(uri.slice(0, comma))) return null;
      const bytes = base64ToBytes(uri.slice(comma + 1));
      if (!bytes.length) return null;
      return { bytes, contentType: sniff(bytes) };
    } catch {
      return null;
    }
  },

  async cached(key) {
    if (memoryMedia.has(key)) return memoryMedia.get(key) ?? null;
    try {
      const db = await openMedia();
      return await new Promise<string | null>((resolve) => {
        const request = db.transaction(MEDIA).objectStore(MEDIA).get(key);
        request.onsuccess = () => resolve(typeof request.result === 'string' ? request.result : null);
        request.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async save(key, bytes) {
    const url = `data:${sniff(bytes)};base64,${bytesToBase64(bytes)}`;
    try {
      const db = await openMedia();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(MEDIA, 'readwrite');
        tx.objectStore(MEDIA).put(url, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {
      memoryMedia.set(key, url); // No browser storage: the picture still works for this visit.
    }
    return url;
  },
};
