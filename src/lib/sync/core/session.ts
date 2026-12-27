import { AuthError, NetworkError } from './errors';
import type { Clock, LockRunner, SecureStorage } from './ports';
import type { AuthSessionTokens, AuthUser } from './types';

const K_ACCESS = 'a4.sync.auth.access';
const K_REFRESH = 'a4.sync.auth.refresh';
const K_EXPIRES = 'a4.sync.auth.expires';
const K_USER = 'a4.sync.auth.user';
/** Left behind by the old (Cognito) sign-in; removed on load. */
const K_OLD_ID = 'a4.sync.auth.id';

/** Refresh a little early so a request never leaves with a token about to expire. */
const SKEW_MS = 60_000;

/** The development server's fake token: never expires, never refreshed. */
export const DEV_REFRESH = 'dev';

export interface TokenRefresher {
  refresh(refreshToken: string): Promise<AuthSessionTokens>;
  logout(refreshToken: string): Promise<void>;
}

/**
 * Holds the sign-in. Tokens live only in the injected secure storage (the Android Keystore on the phone);
 * they are never logged and never put in the sync state.
 *
 * Refresh tokens are single use (backend/API.md): refreshes run one at a time, the new refresh token is saved
 * before the new access token is handed out, and when several browser tabs share one login a lock plus a
 * re-read of the stored token make sure they never spend the same token twice.
 */
export class AuthSession {
  private access: string | null = null;
  private refreshToken: string | null = null;
  private expiresAt = 0;
  private current: AuthUser | null = null;
  private inflight: Promise<string> | null = null;
  /**
   * Counts sign-ins and sign-outs. A refresh that was on its way when one of them happened belongs to the old
   * session: its answer must not be saved, or it would bring back an account the person just left.
   */
  private generation = 0;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly secure: SecureStorage,
    private readonly refresher: TokenRefresher,
    private readonly now: Clock = Date.now,
    private readonly lock?: LockRunner,
  ) {}

  async load(): Promise<void> {
    await this.readStorage();
    // A sign-in from the old version has no saved user: ask for a fresh sign-in rather than guess.
    if (this.refreshToken && !this.current) await this.clear();
    void this.secure.remove(K_OLD_ID).catch(() => undefined);
    this.emit();
  }

  private async readStorage(generation = this.generation): Promise<void> {
    // A key that can't be read (e.g. its encryption key is gone after a restore) counts as missing,
    // so the session loads signed out instead of failing start-up.
    const read = (key: string) => this.secure.get(key).catch(() => null);
    const [access, refresh, expires, user] = await Promise.all([read(K_ACCESS), read(K_REFRESH), read(K_EXPIRES), read(K_USER)]);
    if (generation !== this.generation) return; // signed in or out meanwhile
    this.access = access;
    this.refreshToken = refresh;
    this.expiresAt = Number(expires) || 0;
    this.current = refresh ? parseUser(user) : null;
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

  /** Saves a session. The refresh token goes to storage together with the access token, before anyone uses it. */
  async setTokens(tokens: AuthSessionTokens): Promise<void> {
    this.generation += 1;
    this.inflight = null;
    await this.save(tokens);
  }

  private async save(tokens: AuthSessionTokens): Promise<void> {
    this.access = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    this.expiresAt = this.now() + tokens.expiresInSec * 1000;
    this.current = tokens.user;
    // The refresh token first, on its own: the server has already spent the old one, so if the app dies halfway
    // the new refresh token must be the part that made it to storage (the rest is re-derived on the next refresh).
    const generation = this.generation;
    await this.secure.set(K_REFRESH, tokens.refreshToken);
    if (generation !== this.generation) return; // signed out (or in again) meanwhile: do not write over it
    await Promise.all([
      this.secure.set(K_USER, JSON.stringify(tokens.user)),
      this.secure.set(K_EXPIRES, String(this.expiresAt)),
      this.secure.set(K_ACCESS, tokens.accessToken),
    ]);
    this.emit();
  }

  /** The server told us something new about the account (e.g. the plan changed). */
  async setUser(user: AuthUser): Promise<void> {
    if (!this.refreshToken) return;
    const same = this.current && JSON.stringify(this.current) === JSON.stringify(user);
    this.current = user;
    await this.secure.set(K_USER, JSON.stringify(user));
    if (!same) this.emit();
  }

  /** A valid access token, refreshed when it is about to expire (one refresh at a time). */
  accessToken(force = false): Promise<string> {
    if (!this.refreshToken) return Promise.reject(new AuthError('expired', 'Please sign in again'));
    if (!force && this.access && this.now() < this.expiresAt - SKEW_MS) return Promise.resolve(this.access);
    if (!this.inflight) {
      const stale = force ? this.access : null;
      const mine: Promise<string> = this.refreshOnce(stale).finally(() => {
        if (this.inflight === mine) this.inflight = null;
      });
      this.inflight = mine;
    }
    return this.inflight;
  }

  /** The refresh token, for ending the session on the server. */
  refreshTokenValue(): string | null {
    return this.refreshToken;
  }

  /** Ends this session on the server (best effort) and forgets it here. */
  async signOut(): Promise<void> {
    const refresh = this.refreshToken;
    if (refresh && refresh !== DEV_REFRESH) {
      try {
        await this.refresher.logout(refresh);
      } catch {
        // Offline or already invalid: signing out on this device still works.
      }
    }
    await this.clear();
  }

  async clear(): Promise<void> {
    this.generation += 1;
    this.access = null;
    this.refreshToken = null;
    this.expiresAt = 0;
    this.current = null;
    this.inflight = null;
    await Promise.all([this.secure.remove(K_ACCESS), this.secure.remove(K_REFRESH), this.secure.remove(K_EXPIRES), this.secure.remove(K_USER)]);
    this.emit();
  }

  private refreshOnce(stale: string | null): Promise<string> {
    const generation = this.generation;
    const run = () => this.doRefresh(stale, generation);
    return this.lock ? this.lock('a4-auth-refresh', run) : run();
  }

  private async doRefresh(stale: string | null, generation: number): Promise<string> {
    // Another tab may have refreshed while this one waited for the lock: read what it saved first.
    this.assertCurrent(generation);
    await this.readStorage(generation);
    this.assertCurrent(generation);
    if (!this.refreshToken) {
      this.emit();
      throw new AuthError('expired', 'Please sign in again');
    }
    if (this.access && this.access !== stale && this.now() < this.expiresAt - SKEW_MS) {
      this.emit();
      return this.access;
    }
    if (this.refreshToken === DEV_REFRESH) return this.access ?? '';
    try {
      const tokens = await this.refresher.refresh(this.refreshToken);
      this.assertCurrent(generation);
      await this.save(tokens);
      return tokens.accessToken;
    } catch (error) {
      this.assertCurrent(generation); // a failed refresh of the old session must not sign the new one out
      if (error instanceof NetworkError) throw error;
      if (error instanceof AuthError && (error.code === 'expired' || error.code === 'invalid_credentials')) {
        // The refresh token was revoked, expired, or already used (the server then signs the whole chain out).
        await this.clear();
        throw new AuthError('expired', 'Your sign-in has expired. Please sign in again.');
      }
      throw error;
    }
  }

  private assertCurrent(generation: number) {
    if (generation !== this.generation) throw new AuthError('expired', 'Please sign in again');
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}

function parseUser(raw: string | null): AuthUser | null {
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as Partial<AuthUser>;
    if (!u || typeof u.sub !== 'string' || !u.sub) return null;
    return {
      sub: u.sub,
      email: typeof u.email === 'string' ? u.email : undefined,
      phone: typeof u.phone === 'string' ? u.phone : undefined,
      plan: u.plan === 'plus' || u.plan === 'business' ? u.plan : 'free',
      name: typeof u.name === 'string' ? u.name : undefined,
    };
  } catch {
    return null;
  }
}
