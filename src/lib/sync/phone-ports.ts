import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';

import { base64ToBytes } from './core/base64';
import type { BlobPort, CryptoPort, FetchLike, KeyValue, SecureStorage, SocketFactory, SocketLike } from './core/ports';

/** Android Keystore-backed storage for the sign-in tokens. */
export const phoneSecure: SecureStorage = {
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
  remove: (key) => SecureStore.deleteItemAsync(key),
};

/** The sync engine's own bookkeeping (not secret). */
export const phoneKv: KeyValue = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};

export const phoneCrypto: CryptoPort = {
  randomBytes: (length) => Crypto.getRandomBytes(length),
  sha256: async (bytes) => new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes as unknown as ArrayBuffer)),
};

/** expo/fetch handles typed-array request bodies and binary responses. */
export const phoneFetch: FetchLike = (url, init) =>
  expoFetch(url, {
    method: init?.method,
    headers: init?.headers,
    body: init?.body as never,
  }) as unknown as ReturnType<FetchLike>;

/** React Native's WebSocket. Opened only through the controller, which refuses outside Cloud mode. */
export const phoneSocket: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike;

const EXTENSIONS = ['png', 'jpg', 'webp', 'gif'] as const;

function sniff(bytes: Uint8Array): { type: string; ext: (typeof EXTENSIONS)[number] } {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return { type: 'image/png', ext: 'png' };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return { type: 'image/jpeg', ext: 'jpg' };
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57) return { type: 'image/webp', ext: 'webp' };
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return { type: 'image/gif', ext: 'gif' };
  return { type: 'image/png', ext: 'png' };
}

function folder() {
  const dir = new Directory(Paths.document, 'sync-media');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

const safe = (key: string) => key.replace(/[^A-Za-z0-9]/g, '_');

export const phoneBlobs: BlobPort = {
  async read(uri) {
    try {
      let bytes: Uint8Array;
      if (uri.startsWith('data:')) {
        const comma = uri.indexOf(',');
        if (comma < 0 || !/;base64$/i.test(uri.slice(0, comma))) return null;
        bytes = base64ToBytes(uri.slice(comma + 1));
      } else {
        bytes = await new File(uri).bytes();
      }
      if (!bytes.length) return null;
      return { bytes, contentType: sniff(bytes).type };
    } catch {
      return null;
    }
  },

  async cached(key) {
    try {
      for (const ext of EXTENSIONS) {
        const file = new File(folder(), `${safe(key)}.${ext}`);
        if (file.exists) return file.uri;
      }
    } catch {
      // Not cached.
    }
    return null;
  },

  async save(key, bytes) {
    const file = new File(folder(), `${safe(key)}.${sniff(bytes).ext}`);
    if (!file.exists) file.create();
    await file.write(bytes);
    return file.uri;
  },
};
