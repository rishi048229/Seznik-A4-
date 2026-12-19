import { bytesToBase64Url, jwtPayload } from './base64';
import { AuthError } from './errors';
import type { CryptoPort } from './ports';

/**
 * Google sign-in without any Google SDK: the OpenID "implicit" request that returns an ID token, which the
 * app then hands to `POST /v1/auth/google`. Nothing secret is involved (only the public web client id).
 *
 *   phone:  open the URL in the system browser tab; Google returns to `https://<site>/auth/google-return`,
 *           a tiny page on the website that forwards the result to `a4app://auth/callback`.
 *   web:    open the URL in a pop-up; the same return page tells the opener and closes itself.
 *
 * `state` starts with `app.` or `web.` so the return page knows where to send the result; both carry random
 * bytes the client checks, and the ID token's `nonce` is checked too.
 */

export type GoogleHost = {
  /** Web-application OAuth client id (also listed in the server's GOOGLE_CLIENT_IDS). */
  clientId: string;
  /** https://<site>/auth/google-return, registered as an authorized redirect URI. */
  returnUrl: string;
};

export type GoogleTarget = 'app' | 'web';

export type GoogleRequest = { url: string; state: string; nonce: string };

export function buildGoogleRequest(host: GoogleHost, crypto: CryptoPort, target: GoogleTarget): GoogleRequest {
  const state = `${target}.${bytesToBase64Url(crypto.randomBytes(16))}`;
  const nonce = bytesToBase64Url(crypto.randomBytes(16));
  const q: [string, string][] = [
    ['client_id', host.clientId],
    ['redirect_uri', host.returnUrl],
    ['response_type', 'id_token'],
    ['scope', 'openid email profile'],
    ['state', state],
    ['nonce', nonce],
    ['prompt', 'select_account'],
  ];
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${q.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`, state, nonce };
}

/** Reads `id_token`, `state` and `error` from a URL's query and fragment. */
export function parseGoogleReturn(url: string): { idToken?: string; state?: string; error?: string } {
  const out: Record<string, string> = {};
  const hash = url.indexOf('#');
  const query = url.indexOf('?');
  const parts: string[] = [];
  if (query >= 0) parts.push(url.slice(query + 1, hash > query ? hash : undefined));
  if (hash >= 0) parts.push(url.slice(hash + 1));
  for (const part of parts.join('&').split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    try {
      out[decodeURIComponent((eq >= 0 ? part.slice(0, eq) : part).replace(/\+/g, ' '))] = eq >= 0 ? decodeURIComponent(part.slice(eq + 1).replace(/\+/g, ' ')) : '';
    } catch {
      // Skip a malformed pair.
    }
  }
  return { idToken: out.id_token, state: out.state, error: out.error_description || out.error };
}

/**
 * Runs the whole thing. `open` shows the page and resolves with the final URL (or null when closed).
 * Returns the ID token, or null when the person backed out.
 */
export async function getGoogleIdToken(
  host: GoogleHost,
  crypto: CryptoPort,
  target: GoogleTarget,
  open: (url: string) => Promise<string | null>,
): Promise<string | null> {
  const request = buildGoogleRequest(host, crypto, target);
  const result = await open(request.url);
  if (!result) return null;
  const reply = parseGoogleReturn(result);
  if (reply.error && !reply.idToken) {
    if (/access_denied/i.test(reply.error)) return null;
    throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
  }
  if (!reply.idToken || reply.state !== request.state) throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
  const payload = jwtPayload(reply.idToken);
  if (!payload || payload.nonce !== request.nonce) throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
  return reply.idToken;
}
