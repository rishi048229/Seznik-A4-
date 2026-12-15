const { withProjectBuildGradle } = require('expo/config-plugins');

const MAVEN = "maven { url 'https://gitee.com/it_space/bluetooth-sdk/raw/master' }";

/** Makes Gradle able to resolve com.yx.print:PrintSDK from the vendor Maven repo. */
function withPrintSdkMaven(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      return cfg;
    }
    if (cfg.modResults.contents.includes('bluetooth-sdk')) {
      return cfg;
    }
    const anchor = "maven { url 'https://www.jitpack.io' }";
    if (cfg.modResults.contents.includes(anchor)) {
      cfg.modResults.contents = cfg.modResults.contents.replace(anchor, `${anchor}\n    ${MAVEN}`);
    }
    return cfg;
  });
}

module.exports = withPrintSdkMaven;
