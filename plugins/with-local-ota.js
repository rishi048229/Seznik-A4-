const { withAndroidManifest } = require('expo/config-plugins');

/**
 * The local update server (scripts/ota/server.js) speaks plain HTTP on the Wi-Fi network, and
 * Android blocks plain HTTP in release builds unless the app allows it. Only a developer build
 * whose update URL is http:// gets that allowance; a production build (https update server, or
 * updates off, see app.config.js) keeps cleartext traffic off.
 */
module.exports = function withLocalOta(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      const url = cfg.updates && cfg.updates.enabled !== false ? cfg.updates.url : undefined;
      const cleartext = typeof url === 'string' && url.startsWith('http://');
      application.$['android:usesCleartextTraffic'] = cleartext ? 'true' : 'false';
    }
    return cfg;
  });
};
