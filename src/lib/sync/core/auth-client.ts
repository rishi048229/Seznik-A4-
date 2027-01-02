import { ApiError, authErrorFrom, AuthError, NetworkError, OfflineModeError } from './errors';
import type { FetchLike, ResponseLike } from './ports';
import type { AuthCapabilities, AuthSessionTokens } from './types';
import { parseAuthSession, parseCapabilities } from './validate';

/**
 * The sign-in half of backend/API.md: `/v1/auth/*` calls that need no bearer token. Plain HTTPS JSON, no
 * SDK, no native module. Calls made while signed in (devices, change password, sign out everywhere) live in
 * ApiClient because they carry the access token.
 *
 * Every call is one attempt: a person pressed a button, so failures are shown, not retried silently. The one
 * thing that must never be retried blindly is `refresh` (the token is single use).
 */

export type AuthClientConfig = {
  baseUrl: string;
  /** Auth-gated fetch (see gate.ts). */
  fetch: FetchLike;
  /** Stable per install. */
  deviceId: () => string;
  platform: 'android' | 'ios' | 'web';
  deviceName?: () => string | undefined;
  timeoutMs?: number;
};

export type Identity = { email: string } | { phone: string };

export class AuthClient {
  private readonly base: string;
  constructor(private readonly config: AuthClientConfig) {
    this.base = config.baseUrl.replace(/\/+$/, '');
  }

  private device() {
    const name = this.config.deviceName?.();
    return { deviceId: this.config.deviceId(), platform: this.config.platform, ...(name ? { deviceName: name.slice(0, 60) } : {}) };
  }

  capabilities(): Promise<AuthCapabilities> {
    return this.call('GET', '/v1/auth/config').then(parseCapabilities);
  }

  async signup(input: { email: string; password: string; phone?: string; name?: string }): Promise<void> {
    await this.call('POST', '/v1/auth/signup', input);
  }

  async resendVerification(email: string): Promise<void> {
    await this.call('POST', '/v1/auth/resend-verification', { email });
  }

  /** 'phone_required': the email is confirmed, the mobile number given at sign-up is next. */
  async verifyEmail(input: { email: string; code: string; password: string }): Promise<AuthSessionTokens | 'phone_required'> {
    const out = await this.call('POST', '/v1/auth/verify-email', { ...input, ...this.device() });
    if (out && typeof out === 'object' && (out as { status?: unknown }).status === 'phone_required') return 'phone_required';
    return parseAuthSession(out);
  }

  /** Sign-up, step 2: sends the SMS (to another number when `phone` is given). Answers with the masked number. */
  async signupPhoneStart(input: { email: string; password: string; phone?: string }): Promise<string | undefined> {
    const out = (await this.call('POST', '/v1/auth/signup-phone/start', input)) as { to?: unknown };
    return typeof out.to === 'string' ? out.to : undefined;
  }

  signupPhoneVerify(input: { email: string; password: string; code: string }): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/signup-phone/verify', { ...input, ...this.device() }).then(parseAuthSession);
  }

  login(identifier: string, password: string): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/login', { identifier, password, ...this.device() }).then(parseAuthSession);
  }

  async forgotPassword(email: string): Promise<void> {
    await this.call('POST', '/v1/auth/forgot-password', { email });
  }

  async resetPassword(input: { email: string; code: string; newPassword: string }): Promise<void> {
    await this.call('POST', '/v1/auth/reset-password', input);
  }

  google(idToken: string): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/google', { idToken, ...this.device() }).then(parseAuthSession);
  }

  async phoneStart(phone: string): Promise<void> {
    await this.call('POST', '/v1/auth/phone/start', { phone });
  }

  phoneVerify(phone: string, code: string): Promise<AuthSessionTokens> {
    return this.call('POST', '/v1/auth/phone/verify', { phone, code, ...this.device() }).then(parseAuthSession);
  }

  /**
   * Exchanges the refresh token for a new session. A rejected token means "signed out" (AuthError 'expired');
   * a busy server or no network is NOT a sign-out (ApiError / NetworkError).
   */
  async refresh(refreshToken: string): Promise<AuthSessionTokens> {
    let res: ResponseLike;
    try {
      res = await this.send('POST', '/v1/auth/refresh', { refreshToken, deviceId: this.config.deviceId() });
    } catch (error) {
      if (error instanceof OfflineModeError) throw error;
      throw error instanceof NetworkError ? error : new NetworkError();
    }
    const payload = await readJson(res);
    // Only our own server may end a sign-in: its errors carry a code. A hotel Wi-Fi login page or a proxy that
    // answers 401/403 says nothing about the account, so the person stays signed in.
    if ((res.status === 400 || res.status === 401 || res.status === 403) && errorParts(payload).code) {
      throw new AuthError('expired', 'Your sign-in has expired. Please sign in again.');
    }
    if (!res.ok) throw toApiError(res, payload);
    return parseAuthSession(payload);
  }

  /** Ends this session on the server. Failures are ignored by callers: signing out locally always works. */
  async logout(refreshToken: string): Promise<void> {
    await this.call('POST', '/v1/auth/logout', { refreshToken });
  }

  // ---- internals ------------------------------------------------------------------------

  private async call(method: string, path: string, body?: unknown): Promise<unknown> {
    let res: ResponseLike;
    try {
      res = await this.send(method, path, body);
    } catch (error) {
      if (error instanceof OfflineModeError) throw error;
      throw error instanceof NetworkError ? error : new NetworkError();
    }
    const payload = await readJson(res);
    if (res.ok) return payload ?? {};
    const err = errorParts(payload);
    throw authErrorFrom(res.status, err.code, err.message, retryAfter(res));
  }

  private async send(method: string, path: string, body?: unknown): Promise<ResponseLike> {
    const timeoutMs = this.config.timeoutMs ?? 20_000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new NetworkError('The request timed out')), timeoutMs);
    });
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      return await Promise.race([
        this.config.fetch(`${this.base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
        timeout,
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

async function readJson(res: ResponseLike): Promise<unknown> {
  if (res.status === 204) return {};
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export function errorParts(payload: unknown): { code: string; message?: string } {
  const e = payload && typeof payload === 'object' ? (payload as { error?: { code?: unknown; message?: unknown } }).error : undefined;
  return { code: typeof e?.code === 'string' ? e.code : '', message: typeof e?.message === 'string' ? e.message : undefined };
}

export function retryAfter(res: ResponseLike): number | undefined {
  const raw = res.headers?.get('retry-after');
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function toApiError(res: ResponseLike, payload: unknown): ApiError {
  const e = errorParts(payload);
  const code = res.status === 429 ? 'rate_limited' : res.status >= 500 ? 'server' : 'bad_request';
  return new ApiError(res.status, code, e.message ?? 'The server had a problem', retryAfter(res));
}
