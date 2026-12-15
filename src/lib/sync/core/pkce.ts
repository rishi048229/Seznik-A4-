import { bytesToBase64Url, utf8Bytes } from './base64';
import { AuthError } from './errors';
import type { CryptoPort, FetchLike } from './ports';
import type { RawTokens } from './cognito';

/** Google sign-in through the Cognito hosted UI: authorization code flow with PKCE (no secret). */

export type HostedUiConfig = {
  /** e.g. seznik-a4.auth.ap-south-1.amazoncognito.com (no scheme) */
  domain: string;
  clientId: string;
  redirectUri: string;
};

export type Pkce = { verifier: string; challenge: string; state: string };

export async function createPkce(crypto: CryptoPort): Promise<Pkce> {
  const verifier = bytesToBase64Url(crypto.randomBytes(32));
  const challenge = bytesToBase64Url(await crypto.sha256(utf8Bytes(verifier)));
  const state = bytesToBase64Url(crypto.randomBytes(16));
  return { verifier, challenge, state };
}

export function buildAuthorizeUrl(cfg: HostedUiConfig, pkce: Pkce, provider = 'Google'): string {
  const q: [string, string][] = [
    ['response_type', 'code'],
    ['client_id', cfg.clientId],
    ['redirect_uri', cfg.redirectUri],
    ['scope', 'openid email phone profile'],
    ['identity_provider', provider],
    ['code_challenge', pkce.challenge],
    ['code_challenge_method', 'S256'],
    ['state', pkce.state],
  ];
  return `https://${cfg.domain}/oauth2/authorize?${q.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`;
}

export function parseCallback(url: string): { code?: string; state?: string; error?: string } {
  const start = url.indexOf('?');
  const hash = url.indexOf('#');
  const query = start >= 0 ? url.slice(start + 1, hash >= 0 && hash > start ? hash : undefined) : '';
  const out: Record<string, string> = {};
  for (const part of query.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const key = decodeURIComponent((eq >= 0 ? part.slice(0, eq) : part).replace(/\+/g, ' '));
    const value = eq >= 0 ? decodeURIComponent(part.slice(eq + 1).replace(/\+/g, ' ')) : '';
    out[key] = value;
  }
  return { code: out.code, state: out.state, error: out.error_description || out.error };
}

export async function exchangeCode(cfg: HostedUiConfig, fetchImpl: FetchLike, code: string, verifier: string): Promise<RawTokens> {
  const body = [
    ['grant_type', 'authorization_code'],
    ['client_id', cfg.clientId],
    ['code', code],
    ['redirect_uri', cfg.redirectUri],
    ['code_verifier', verifier],
  ]
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  const res = await fetchImpl(`https://${cfg.domain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }
  if (!res.ok || typeof payload.access_token !== 'string' || typeof payload.id_token !== 'string') {
    throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
  }
  return {
    accessToken: payload.access_token,
    idToken: payload.id_token,
    refreshToken: typeof payload.refresh_token === 'string' ? payload.refresh_token : undefined,
    expiresInSec: Number(payload.expires_in) > 0 ? Number(payload.expires_in) : 3600,
  };
}
