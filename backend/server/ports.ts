// The interfaces the app depends on. Production, dev and tests plug in different implementations.

export interface Clock { now(): number }
export interface Ids { uuid(): string; token(bytes?: number): string }

export interface EmailMessage { to: string; subject: string; text: string; html?: string; kind?: 'code' | 'alert' }
export interface EmailSender { send(m: EmailMessage): Promise<void> }
/** `otp` carries the code for providers that fill their own DLT-approved template (MSG91) instead of sending `text`. */
export interface SmsSender { readonly available: boolean; send(to: string, text: string, otp?: { code: string; minutes: number }): Promise<void> }

export interface ObjectStore {
  /** Presigned PUT. The caller must send exactly `headers`. */
  presignPut(key: string, contentType: string, size: number, ttlSec: number): Promise<{ url: string; headers: Record<string, string> }>;
  presignGet(key: string, ttlSec: number): Promise<string>;
  /**
   * Size and SHA-256 (hex) of the stored object, or null if it is not there. `expectedSize`: when the stored size
   * differs, answer at once without downloading (sha256 is then ''); the hash is never computed past it.
   */
  stat(key: string, expectedSize?: number): Promise<{ size: number; sha256: string } | null>;
  /** Deletes the objects. Throws if any of them could not be deleted (the caller retries or records them). */
  delete(keys: string[]): Promise<void>;
  /** Every key under a prefix (account deletion sweeps `<userId>/`). */
  list?(prefix: string): Promise<string[]>;
}

export interface GoogleProfile { sub: string; email?: string; emailVerified: boolean; name?: string }
export interface GoogleVerifier { verify(idToken: string): Promise<GoogleProfile> }

/**
 * A realtime nudge. Plain sync changes carry the new seq; print-job notes carry the job id and status
 * (seq is then 0) so phones can react to an incoming job without a sync pull.
 */
export interface ChangeNote { seq: number; deviceId: string; kind?: 'print-job' | 'devices'; jobId?: string; status?: string }
export interface Hub {
  publish(userId: string, note: ChangeNote): Promise<void>;
  subscribe(userId: string, fn: (n: ChangeNote) => void): () => void;
  close(): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(hash: string, password: string): Promise<boolean>;
}
