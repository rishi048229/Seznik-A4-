/**
 * Dynamic Expo config: app.json stays the single source of truth; this file only adjusts what
 * must differ between a store build and a developer build, from environment variables.
 *
 * Over-the-air updates bring fixes that are only JavaScript or pictures to phones that already have the app.
 * They are files on our own website (scripts/ota/publish-web.js) and every one is signed: the app refuses an
 * update that is not signed with our key (certs/app-updates.crt is the public half).
 *
 *   (nothing set)                 updates from the website over https, cleartext off.
 *   A4_OTA_URL=https://…          updates from another https address, cleartext off.
 *   A4_OTA=lan                    developer / test build only: updates from this computer (A4_OTA_URL, or
 *                                 DEV_LAN_SITE below), plain HTTP allowed. Never hand such a build to anyone.
 *   A4_OTA=off                    updates off, whatever else is set.
 *   A4_RELEASE=1                  production: forces the https rules even if A4_OTA=lan is set.
 *
 * Each version has its own address, so an app only ever sees updates made for its own native code. See
 * scripts/release/README.md. scripts/release/configure-android.js applies the same rule to an existing android/
 * folder, so a build does not need `expo prebuild`.
 */
const WEBSITE = 'https://seznik-a4-web-zeta.vercel.app';
/** Where phones with this version look for updates. */
const updateUrl = (version, site = WEBSITE) => `${site}/app-updates/${version}/android.update`;
/** This computer, from a phone on USB (adb reverse tcp:3010 tcp:3010). */
const DEV_LAN_SITE = 'http://localhost:3010';

function flag(value) {
  return String(value || '').trim().toLowerCase();
}

/** True only for an explicit developer / test build (A4_OTA=lan, not overridden by A4_RELEASE=1). */
function isDevOta(env = process.env) {
  return flag(env.A4_OTA) === 'lan' && env.A4_RELEASE !== '1';
}

function resolveUpdates(updates = {}, env = process.env, version = '') {
  const { url: _ignored, ...base } = updates;
  const off = { ...base, enabled: false, checkAutomatically: 'NEVER' };
  if (/^(off|0|false|none)$/.test(flag(env.A4_OTA))) return off;

  const url = String(env.A4_OTA_URL || '').trim();
  if (isDevOta(env)) {
    return { ...base, enabled: true, checkAutomatically: 'ON_LOAD', url: url || updateUrl(version, DEV_LAN_SITE) };
  }
  if (url && !/^https:\/\//i.test(url)) {
    console.warn(`[app.config] A4_OTA_URL=${url} is not https: over-the-air updates stay OFF. Use A4_OTA=lan for a developer build.`);
    return off;
  }
  return { ...base, enabled: true, checkAutomatically: 'ON_LOAD', url: url || updateUrl(version) };
}

/** Plain HTTP is allowed only in an explicit developer / test build (A4_OTA=lan). */
function needsCleartext(_updates, env = process.env) {
  return isDevOta(env);
}

module.exports = ({ config }) => ({ ...config, updates: resolveUpdates(config.updates, process.env, config.version) });
module.exports.resolveUpdates = resolveUpdates;
module.exports.updateUrl = updateUrl;
module.exports.needsCleartext = needsCleartext;
module.exports.isDevOta = isDevOta;
