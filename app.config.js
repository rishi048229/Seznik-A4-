/**
 * Dynamic Expo config: app.json stays the single source of truth; this file only adjusts what
 * must differ between a developer build and a production build, from environment variables.
 *
 *   (nothing set)          developer build: over-the-air updates from the LAN server in app.json
 *                          (scripts/ota/server.js), plain HTTP allowed.
 *   A4_OTA_URL=https://…   updates from that server (an https URL keeps cleartext traffic off).
 *   A4_OTA=off             updates disabled (the app never contacts an update server).
 *   A4_RELEASE=1           production build: updates are disabled unless A4_OTA_URL is also set,
 *                          so a release never points at a LAN address.
 *
 * See scripts/release/README.md. The same rule is applied to an existing android/ folder by
 * scripts/release/configure-android.js, so a build does not need `expo prebuild`.
 */
function resolveUpdates(updates = {}, env = process.env) {
  const url = String(env.A4_OTA_URL || '').trim();
  const off = /^(off|0|false|none)$/i.test(String(env.A4_OTA || '').trim()) || (env.A4_RELEASE === '1' && !url);
  if (off) {
    const { url: _unused, ...rest } = updates;
    return { ...rest, enabled: false, checkAutomatically: 'NEVER' };
  }
  return url ? { ...updates, url } : updates;
}

/** Plain-HTTP update servers (the LAN dev server) need Android's cleartext allowance; https does not. */
function needsCleartext(updates) {
  return Boolean(updates && updates.enabled !== false && typeof updates.url === 'string' && updates.url.startsWith('http://'));
}

module.exports = ({ config }) => ({ ...config, updates: resolveUpdates(config.updates) });
module.exports.resolveUpdates = resolveUpdates;
module.exports.needsCleartext = needsCleartext;
