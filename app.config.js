/**
 * Dynamic Expo config: app.json stays the single source of truth; this file only adjusts what
 * must differ between a store build and a developer build, from environment variables.
 *
 * Safe by default: with nothing set, a build has over-the-air updates OFF and plain HTTP OFF.
 *
 *   (nothing set)                 store-safe build: updates off, cleartext off.
 *   A4_OTA_URL=https://…          updates from that https server, cleartext off.
 *   A4_OTA=lan                    developer / test build only: updates from the owner's LAN server
 *                                 (scripts/ota/server.js, DEV_LAN_OTA_URL below, or A4_OTA_URL if it
 *                                 is set), plain HTTP allowed (the LAN update server and a LAN sync
 *                                 API need it). Never hand such a build to anyone else.
 *   A4_OTA=off                    updates off, whatever else is set.
 *   A4_RELEASE=1                  production: forces the safe rules even if A4_OTA=lan is set, and
 *                                 only an https A4_OTA_URL can turn updates on.
 *
 * A plain-HTTP A4_OTA_URL without A4_OTA=lan is refused (updates stay off), so a release can
 * never point at a cleartext or LAN address by accident.
 *
 * See scripts/release/README.md. The same rule is applied to an existing android/ folder by
 * scripts/release/configure-android.js, so a build does not need `expo prebuild`.
 */
const DEV_LAN_OTA_URL = 'http://10.38.229.136:3010/api/manifest';

function flag(value) {
  return String(value || '').trim().toLowerCase();
}

/** True only for an explicit developer / test build (A4_OTA=lan, not overridden by A4_RELEASE=1). */
function isDevOta(env = process.env) {
  return flag(env.A4_OTA) === 'lan' && env.A4_RELEASE !== '1';
}

function resolveUpdates(updates = {}, env = process.env) {
  const { url: _ignored, ...base } = updates;
  const off = { ...base, enabled: false, checkAutomatically: 'NEVER' };
  if (/^(off|0|false|none)$/.test(flag(env.A4_OTA))) return off;

  const url = String(env.A4_OTA_URL || '').trim();
  if (isDevOta(env)) {
    return { ...base, enabled: true, checkAutomatically: 'ON_LOAD', url: url || DEV_LAN_OTA_URL };
  }
  if (/^https:\/\//i.test(url)) {
    return { ...base, enabled: true, checkAutomatically: 'ON_LOAD', url };
  }
  if (url) {
    console.warn(
      `[app.config] A4_OTA_URL=${url} is not https: over-the-air updates stay OFF. ` +
        'Use A4_OTA=lan for a developer build that talks to the LAN update server.'
    );
  }
  return off;
}

/** Plain HTTP is allowed only in an explicit developer / test build (A4_OTA=lan). */
function needsCleartext(_updates, env = process.env) {
  return isDevOta(env);
}

module.exports = ({ config }) => ({ ...config, updates: resolveUpdates(config.updates) });
module.exports.resolveUpdates = resolveUpdates;
module.exports.needsCleartext = needsCleartext;
module.exports.isDevOta = isDevOta;
module.exports.DEV_LAN_OTA_URL = DEV_LAN_OTA_URL;
