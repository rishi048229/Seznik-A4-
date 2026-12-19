/** What the core needs from the platform. The phone and the website each provide these. */

export type ResponseLike = {
  ok: boolean;
  status: number;
  /** Optional: used for Retry-After. */
  headers?: { get(name: string): string | null };
  json(): Promise<unknown>;
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
};

export type RequestInitLike = {
  method?: string;
  headers?: Record<string, string>;
  body?: string | Uint8Array;
  signal?: unknown;
};

export type FetchLike = (url: string, init?: RequestInitLike) => Promise<ResponseLike>;

/** Plain persistence for engine state (AsyncStorage on the phone, localStorage/IndexedDB on the web). */
export interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

/** Where tokens live. The phone uses the Keystore (expo-secure-store). */
export interface SecureStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface CryptoPort {
  randomBytes(length: number): Uint8Array;
  sha256(bytes: Uint8Array): Promise<Uint8Array>;
}

/** Reading local images and caching downloaded ones. */
export interface BlobPort {
  /** Bytes and type of a local image (file:// , content:// or data: uri). null when it cannot be read. */
  read(uri: string): Promise<{ bytes: Uint8Array; contentType: string } | null>;
  /** The local uri a downloaded blob was cached at, if any. */
  cached(key: string): Promise<string | null>;
  /** Stores downloaded bytes and returns the local uri. */
  save(key: string, bytes: Uint8Array): Promise<string>;
}

export type Clock = () => number;
export type Sleep = (ms: number) => Promise<void>;

/** A WebSocket as the stream client needs it (the phone's and the browser's both fit). */
export interface SocketLike {
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: ((event?: unknown) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: ((event: { code?: number }) => void) | null;
  onerror: ((event?: unknown) => void) | null;
}
export type SocketFactory = (url: string) => SocketLike;

/** Run `fn` while holding a named lock (Web Locks across browser tabs). Optional everywhere. */
export type LockRunner = <T>(name: string, fn: () => Promise<T>) => Promise<T>;
