import { jwtPayload } from './base64';
import type { CognitoClient, RawTokens } from './cognito';
import { AuthError, NetworkError } from './errors';
import type { Clock, SecureStorage } from './ports';
import type { AuthUser } from './types';

const K_ACCESS = 'a4.sync.auth.access';
const K_ID = 'a4.sync.auth.id';
const K_REFRESH = 'a4.sync.auth.refresh';
const K_EXPIRES = 'a4.sync.auth.expires';

/** Refresh a little early so a request never leaves with a token about to expire. */
const SKEW_MS = 60_000;

/**
 * Holds the sign-in. Tokens live only in the injected secure storage (the Android Keystore on the
 * phone); they are never logged and never put in the sync state.
 */
export class AuthSession {
  private access: string | null = null;
  private id: string | null = null;
  private refreshToken: string | null = null;
  private expiresAt = 0;
  private current: AuthUser | null = null;
  private inflight: Promise<string> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly secure: SecureStorage,
    private readonly cognito: CognitoClient,
    private readonly now: Clock = Date.now
  ) {}

  async load(): Promise<void> {
    const [access, id, refresh, expires] = await Promise.all([
      this.secure.get(K_ACCESS),
      this.secure.get(K_ID),
      this.secure.get(K_REFRESH),
      this.secure.get(K_EXPIRES),
    ]);
    this.access = access;
    this.id = id;
    this.refreshToken = refresh;
    this.expiresAt = Number(expires) || 0;
    this.current = refresh && id ? userFromIdToken(id) : null;
    this.emit();
  }

  user(): AuthUser | null {
    return this.current;
  }

  isSignedIn(): boolean {
    return this.current !== null && this.refreshToken !== null;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async setTokens(tokens: RawTokens): Promise<void> {
    this.access = tokens.accessToken;
    this.id = tokens.idToken;
    if (tokens.refreshToken) this.refreshToken = tokens.refreshToken;
    this.expiresAt = this.now() + tokens.expiresInSec * 1000;
    this.current = userFromIdToken(tokens.idToken);
    await Promise.all([
      this.secure.set(K_ACCESS, this.access),
      this.secure.set(K_ID, this.id),
      this.refreshToken ? this.secure.set(K_REFRESH, this.refreshToken) : Promise.resolve(),
      this.secure.set(K_EXPIRES, String(this.expiresAt)),
    ]);
    this.emit();
  }

  /** A valid access token, refreshed when it is about to expire (one refresh at a time). */
  accessToken(force = false): Promise<string> {
    if (!this.refreshToken) return Promise.reject(new AuthError('expired', 'Please sign in again'));
    if (!force && this.access && this.now() < this.expiresAt - SKEW_MS) return Promise.resolve(this.access);
    if (!this.inflight) {
      this.inflight = this.doRefresh().finally(() => {
        this.inflight = null;
      });
    }
    return this.inflight;
  }

  async signOut(global: boolean): Promise<void> {
    const access = this.access;
    if (global && access) {
      try {
        await this.cognito.globalSignOut(access);
      } catch {
        // Offline or already invalid: signing out on this device still works.
      }
    }
    await this.clear();
  }

  async clear(): Promise<void> {
    this.access = null;
    this.id = null;
    this.refreshToken = null;
    this.expiresAt = 0;
    this.current = null;
    await Promise.all([this.secure.remove(K_ACCESS), this.secure.remove(K_ID), this.secure.remove(K_REFRESH), this.secure.remove(K_EXPIRES)]);
    this.emit();
  }

  private async doRefresh(): Promise<string> {
    const refresh = this.refreshToken;
    if (!refresh) throw new AuthError('expired', 'Please sign in again');
    try {
      const tokens = await this.cognito.refresh(refresh);
      await this.setTokens(tokens);
      return tokens.accessToken;
    } catch (error) {
      if (error instanceof NetworkError) throw error;
      if (error instanceof AuthError && (error.code === 'invalid_credentials' || error.code === 'expired')) {
        // The refresh token was revoked or expired: the person must sign in again.
        await this.clear();
        throw new AuthError('expired', 'Your sign-in has expired. Please sign in again.');
      }
      throw error;
    }
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}

export function userFromIdToken(idToken: string): AuthUser | null {
  const p = jwtPayload(idToken);
  if (!p || typeof p.sub !== 'string') return null;
  const identities = Array.isArray(p.identities) ? (p.identities as { providerName?: unknown }[]) : [];
  const provider = typeof identities[0]?.providerName === 'string' ? (identities[0].providerName as string) : undefined;
  return {
    sub: p.sub,
    email: typeof p.email === 'string' ? p.email : undefined,
    phone: typeof p.phone_number === 'string' ? p.phone_number : undefined,
    provider,
  };
}
