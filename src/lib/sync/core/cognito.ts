import { AuthError, type AuthErrorCode, NetworkError, OfflineModeError } from './errors';
import type { FetchLike } from './ports';

/**
 * Amazon Cognito over plain HTTPS (the JSON "IDP" API), so the app needs no AWS SDK and no native
 * module. The app client is public (no secret). Nothing here is secret.
 */

export type CognitoConfig = {
  region: string;
  clientId: string;
  /** Auth-gated fetch. */
  fetch: FetchLike;
};

export type RawTokens = {
  accessToken: string;
  idToken: string;
  /** Absent on refresh: the old one stays valid. */
  refreshToken?: string;
  expiresInSec: number;
};

export type Challenge = { name: string; session: string; parameters: Record<string, string> };
export type AuthStep = { type: 'tokens'; tokens: RawTokens } | { type: 'challenge'; challenge: Challenge };

export type CodeDelivery = { destination?: string; medium?: string };

type Json = Record<string, unknown>;

const TARGET = 'AWSCognitoIdentityProviderService.';

export class CognitoClient {
  constructor(private readonly config: CognitoConfig) {}

  async signUp(input: { username: string; password?: string; email?: string; phone?: string }): Promise<{ confirmed: boolean } & CodeDelivery> {
    const attrs: { Name: string; Value: string }[] = [];
    if (input.email) attrs.push({ Name: 'email', Value: input.email });
    if (input.phone) attrs.push({ Name: 'phone_number', Value: input.phone });
    const out = await this.call('SignUp', {
      Username: input.username,
      ...(input.password ? { Password: input.password } : {}),
      UserAttributes: attrs,
    });
    const d = (out.CodeDeliveryDetails ?? {}) as Json;
    return {
      confirmed: out.UserConfirmed === true,
      destination: typeof d.Destination === 'string' ? d.Destination : undefined,
      medium: typeof d.DeliveryMedium === 'string' ? d.DeliveryMedium : undefined,
    };
  }

  /** Returns a session when the pool supports signing in straight after confirming. */
  async confirmSignUp(input: { username: string; code: string }): Promise<{ session?: string }> {
    const out = await this.call('ConfirmSignUp', {
      Username: input.username,
      ConfirmationCode: input.code.trim(),
      ForceAliasCreation: false,
    });
    return { session: typeof out.Session === 'string' ? out.Session : undefined };
  }

  async resendCode(username: string): Promise<CodeDelivery> {
    const out = await this.call('ResendConfirmationCode', { Username: username });
    const d = (out.CodeDeliveryDetails ?? {}) as Json;
    return { destination: typeof d.Destination === 'string' ? d.Destination : undefined, medium: typeof d.DeliveryMedium === 'string' ? d.DeliveryMedium : undefined };
  }

  async passwordSignIn(username: string, password: string): Promise<AuthStep> {
    const out = await this.call('InitiateAuth', {
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: { USERNAME: username, PASSWORD: password },
    });
    return this.toStep(out, username);
  }

  /** Sends an SMS code. The number must be E.164 (+91...). */
  async startOtp(username: string): Promise<AuthStep> {
    const out = await this.call('InitiateAuth', {
      AuthFlow: 'USER_AUTH',
      AuthParameters: { USERNAME: username, PREFERRED_CHALLENGE: 'SMS_OTP' },
    });
    const step = this.toStep(out, username);
    if (step.type === 'challenge' && step.challenge.name === 'SELECT_CHALLENGE') {
      const next = await this.call('RespondToAuthChallenge', {
        ChallengeName: 'SELECT_CHALLENGE',
        Session: step.challenge.session,
        ChallengeResponses: { USERNAME: username, ANSWER: 'SMS_OTP' },
      });
      return this.toStep(next, username);
    }
    return step;
  }

  async verifyOtp(input: { username: string; session: string; code: string }): Promise<AuthStep> {
    const out = await this.call('RespondToAuthChallenge', {
      ChallengeName: 'SMS_OTP',
      Session: input.session,
      ChallengeResponses: { USERNAME: input.username, SMS_OTP_CODE: input.code.trim() },
    });
    return this.toStep(out, input.username);
  }

  /** Signs in with the session returned by ConfirmSignUp (phone sign-up without a password). */
  async signInWithSession(username: string, session: string): Promise<AuthStep> {
    const out = await this.call('InitiateAuth', {
      AuthFlow: 'USER_AUTH',
      AuthParameters: { USERNAME: username },
      Session: session,
    });
    return this.toStep(out, username);
  }

  async refresh(refreshToken: string): Promise<RawTokens> {
    const out = await this.call('InitiateAuth', {
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: refreshToken },
    });
    const tokens = readTokens(out.AuthenticationResult);
    if (!tokens) throw new AuthError('expired', 'Please sign in again');
    return tokens;
  }

  async forgotPassword(username: string): Promise<CodeDelivery> {
    const out = await this.call('ForgotPassword', { Username: username });
    const d = (out.CodeDeliveryDetails ?? {}) as Json;
    return { destination: typeof d.Destination === 'string' ? d.Destination : undefined, medium: typeof d.DeliveryMedium === 'string' ? d.DeliveryMedium : undefined };
  }

  async confirmForgotPassword(input: { username: string; code: string; newPassword: string }): Promise<void> {
    await this.call('ConfirmForgotPassword', {
      Username: input.username,
      ConfirmationCode: input.code.trim(),
      Password: input.newPassword,
    });
  }

  async globalSignOut(accessToken: string): Promise<void> {
    await this.call('GlobalSignOut', { AccessToken: accessToken });
  }

  // ---- internals ------------------------------------------------------------------------

  private toStep(out: Json, username: string): AuthStep {
    const tokens = readTokens(out.AuthenticationResult);
    if (tokens) return { type: 'tokens', tokens };
    const name = out.ChallengeName;
    const session = out.Session;
    if (typeof name === 'string' && typeof session === 'string') {
      const params: Record<string, string> = {};
      const raw = out.ChallengeParameters;
      if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') params[k] = v;
      if (!params.USERNAME) params.USERNAME = username;
      return { type: 'challenge', challenge: { name, session, parameters: params } };
    }
    throw new AuthError('other', 'Sign in did not finish. Please try again.');
  }

  private async call(op: string, body: Json): Promise<Json> {
    const url = `https://cognito-idp.${this.config.region}.amazonaws.com/`;
    let res;
    try {
      res = await this.config.fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': TARGET + op },
        body: JSON.stringify({ ClientId: this.config.clientId, ...body }),
      });
    } catch (error) {
      if (error instanceof OfflineModeError) throw error;
      throw new NetworkError();
    }
    let payload: Json = {};
    try {
      const parsed = (await res.json()) as unknown;
      if (parsed && typeof parsed === 'object') payload = parsed as Json;
    } catch {
      payload = {};
    }
    if (res.ok) return payload;
    throw mapCognitoError(payload, res.status);
  }
}

function readTokens(value: unknown): RawTokens | null {
  if (!value || typeof value !== 'object') return null;
  const r = value as Json;
  if (typeof r.AccessToken !== 'string' || typeof r.IdToken !== 'string') return null;
  return {
    accessToken: r.AccessToken,
    idToken: r.IdToken,
    refreshToken: typeof r.RefreshToken === 'string' ? r.RefreshToken : undefined,
    expiresInSec: Number(r.ExpiresIn) > 0 ? Number(r.ExpiresIn) : 3600,
  };
}

const MESSAGES: Record<string, [AuthErrorCode, string]> = {
  NotAuthorizedException: ['invalid_credentials', 'That email, number or password is not right.'],
  UserNotFoundException: ['user_not_found', 'We could not find an account with that.'],
  UsernameExistsException: ['user_exists', 'An account with that already exists. Try signing in.'],
  AliasExistsException: ['user_exists', 'An account with that already exists. Try signing in.'],
  UserNotConfirmedException: ['not_confirmed', 'Please confirm your account first. We can send the code again.'],
  CodeMismatchException: ['code_mismatch', 'That code is not right. Check it and try again.'],
  ExpiredCodeException: ['code_expired', 'That code has expired. Ask for a new one.'],
  InvalidPasswordException: ['password_policy', 'Choose a stronger password: 8 or more characters with letters and a number.'],
  LimitExceededException: ['limit', 'Too many tries. Please wait a few minutes and try again.'],
  TooManyRequestsException: ['limit', 'Too many tries. Please wait a few minutes and try again.'],
  TooManyFailedAttemptsException: ['limit', 'Too many tries. Please wait a few minutes and try again.'],
  CodeDeliveryFailureException: ['other', 'We could not send the code. Check the number or email and try again.'],
};

export function mapCognitoError(payload: Json, status: number): AuthError {
  const raw = typeof payload.__type === 'string' ? payload.__type : typeof payload.code === 'string' ? payload.code : '';
  const type = raw.split('#').pop() ?? '';
  const known = MESSAGES[type];
  if (known) return new AuthError(known[0], known[1]);
  if (status >= 500) return new AuthError('other', 'The sign-in service is busy. Please try again.');
  return new AuthError('other', 'Something went wrong. Please try again.');
}

/** E.164 for the number a person typed. Indian 10-digit numbers get +91. null when it cannot be one. */
export function normalizePhone(input: string, defaultCountry = '+91'): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  let e164: string;
  if (trimmed.startsWith('+')) e164 = `+${digits}`;
  else if (trimmed.startsWith('00')) e164 = `+${digits.slice(2)}`;
  else if (digits.length === 10) e164 = `${defaultCountry}${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) e164 = `${defaultCountry}${digits.slice(1)}`;
  else if (digits.length === 12 && digits.startsWith('91') && defaultCountry === '+91') e164 = `+${digits}`;
  else e164 = `+${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** Quick check so most mistakes are caught before a request; the server has the final say. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include letters and a number.';
  return null;
}
