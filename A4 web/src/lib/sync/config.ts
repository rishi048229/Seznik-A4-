import type { CloudConfig } from '@/lib/sync/core/controller';

/**
 * Cloud settings baked in at build time (VITE_*). None of it is secret. Without them the website has
 * only the "This browser only" option and never contacts any server.
 *
 *   VITE_SYNC_API_URL           https://xxxx.execute-api.<region>.amazonaws.com
 *   VITE_COGNITO_REGION         e.g. ap-south-1
 *   VITE_COGNITO_CLIENT_ID      the public app client id
 *   VITE_COGNITO_DOMAIN         hosted UI domain, for Google (no https://)
 *   VITE_COGNITO_USER_POOL_ID   (optional here; used by tooling)
 *   VITE_DEV_USER               dev only: with a local http VITE_SYNC_API_URL, signs in as `dev-<name>`
 *
 * The Google sign-in redirect is `<this site>/auth/callback`; register it on the Cognito app client.
 */
export const CALLBACK_PATH = '/auth/callback';

export function readCloudConfig(): CloudConfig | null {
  const env = import.meta.env;
  const apiUrl = String(env.VITE_SYNC_API_URL ?? '').trim().replace(/\/+$/, '');
  const region = String(env.VITE_COGNITO_REGION ?? '').trim();
  const clientId = String(env.VITE_COGNITO_CLIENT_ID ?? '').trim();
  const domain = String(env.VITE_COGNITO_DOMAIN ?? '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const devUser = String(env.VITE_DEV_USER ?? '').trim();
  if (!apiUrl) return null;
  // Real accounts and tokens must never travel over plain HTTP. The one exception is a development
  // server on this computer or the local network, which carries no real accounts.
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(apiUrl);
  if (!/^https:\/\//i.test(apiUrl) && !local) return null;
  const redirectUri = `${window.location.origin}${CALLBACK_PATH}`;
  if (local && devUser && /^[a-z0-9_-]{1,32}$/i.test(devUser)) {
    // Local dev server: no Cognito, one fake user.
    return { apiUrl, region: region || 'dev', clientId: clientId || 'dev', domain: undefined, redirectUri, devUser };
  }
  if (!region || !clientId) return null;
  return { apiUrl, region, clientId, domain: domain || undefined, redirectUri };
}

/** Whether this build knows about a cloud at all (cheap: no controller needed). */
export const cloudConfigured = readCloudConfig() !== null;
