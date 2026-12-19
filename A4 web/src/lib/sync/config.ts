import type { CloudConfig } from '@/lib/sync/core/controller';
import type { GoogleHost } from '@/lib/sync/core/google';

/**
 * Cloud settings baked in at build time (VITE_*). None of it is secret. Without VITE_SYNC_API_URL the website
 * has only the "This browser only" option and never contacts any server.
 *
 *   VITE_SYNC_API_URL        https://api.example.com   (the Node backend, backend/README.md)
 *   VITE_GOOGLE_CLIENT_ID    optional: Google "Web application" OAuth client id (also in the server's GOOGLE_CLIENT_IDS)
 *   VITE_DEV_USER            dev only: with a local http VITE_SYNC_API_URL, adds "Developer sign-in" as `dev-<name>`
 *
 * Google sign-in returns to `<this site>/auth/google-return`; add that address (and, for the phone app, the same
 * page) as an authorized redirect URI of the Google client.
 */
export const GOOGLE_RETURN_PATH = '/auth/google-return';

export function readCloudConfig(): CloudConfig | null {
  const env = import.meta.env;
  const apiUrl = String(env.VITE_SYNC_API_URL ?? '').trim().replace(/\/+$/, '');
  const devUser = String(env.VITE_DEV_USER ?? '').trim();
  if (!apiUrl) return null;
  // Real accounts and tokens must never travel over plain HTTP. The one exception is a development
  // server on this computer or the local network, which carries no real accounts.
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(apiUrl);
  if (!/^https:\/\//i.test(apiUrl) && !local) return null;
  return { apiUrl, devUser: local && devUser && /^[a-z0-9_-]{1,32}$/i.test(devUser) ? devUser : undefined };
}

/** Google needs a client id; without one the button is hidden. */
export function readGoogleHost(): GoogleHost | null {
  const clientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  if (!clientId) return null;
  return { clientId, returnUrl: `${window.location.origin}${GOOGLE_RETURN_PATH}` };
}

/** Whether this build knows about a cloud at all (cheap: no controller needed). */
export const cloudConfigured = readCloudConfig() !== null;

/** The API host shown on the account page ("Cloud: connected to api.example.in"). */
export function cloudHost(): string | null {
  const c = readCloudConfig();
  if (!c) return null;
  try {
    return new URL(c.apiUrl).host;
  } catch {
    return null;
  }
}
