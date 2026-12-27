const { withAndroidManifest } = require('expo/config-plugins');
const { needsCleartext } = require('../app.config.js');

/**
 * Android blocks plain HTTP unless the app allows it. Only an explicit developer / test build
 * (A4_OTA=lan, see app.config.js) gets that allowance, for the LAN update server
 * (scripts/ota/server.js) and a LAN sync API. Every other build keeps cleartext traffic off.
 */
module.exports = function withLocalOta(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = needsCleartext(cfg.updates) ? 'true' : 'false';
    }
    return cfg;
  });
};
