const { withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Build settings this project needs on Windows. They used to be hand edits in the
 * generated android/ folder, which `expo prebuild` throws away, so they live here.
 *
 * - 32-bit and 64-bit ARM (budget Android Go phones still run a 32-bit system). An AAB lets Play
 *   serve each phone only its own ABI. A4_ABIS=arm64-v8a gives a faster arm64-only developer build.
 * - Keep CMake/Ninja object paths under Windows' 260-character limit.
 * - Prefer IPv4 for Gradle downloads.
 */
/** ABIs to build: A4_ABIS (comma list) or the release default, 32- and 64-bit ARM. */
function abis(env = process.env) {
  const list = String(env.A4_ABIS || '')
    .split(',')
    .map((abi) => abi.trim())
    .filter((abi) => /^(armeabi-v7a|arm64-v8a|x86|x86_64)$/.test(abi));
  return list.length ? list.join(',') : 'armeabi-v7a,arm64-v8a';
}

const PROPERTIES = {
  'org.gradle.jvmargs': '-Xmx2048m -XX:MaxMetaspaceSize=512m -Djava.net.preferIPv4Stack=true',
  reactNativeArchitectures: abis(),
  'expo.android.cmakeObjectPathMax': '240',
};

const STAGING_MARKER = '// a4-print: stage CMake output on C:\\cxx';

const STAGING_BLOCK = `
${STAGING_MARKER} so ninja object paths stay under MAX_PATH.
def stageCmakeIfPresent = { owner, cmake, force ->
    if (cmake == null) {
        return false
    }
    def canStage = cmake.class.methods.any { it.name == "setBuildStagingDirectory" }
    if (!canStage) {
        return false
    }
    if (!force && cmake.path == null) {
        return false
    }
    cmake.setBuildStagingDirectory(new File("C:/cxx/\${owner.name}"))
    return true
}

subprojects { sub ->
    ["com.android.library", "com.android.application"].each { pluginId ->
        sub.pluginManager.withPlugin(pluginId) {
            def androidExt = sub.extensions.findByName("android")
            def staged = false
            if (androidExt != null) {
                try {
                    staged = stageCmakeIfPresent(sub, androidExt.externalNativeBuild?.cmake, false)
                } catch (Throwable ignored) {
                    staged = false
                }
            }
            if (!staged) {
                def components = sub.extensions.findByName("androidComponents")
                if (components != null) {
                    try {
                        components.finalizeDsl { ext ->
                            stageCmakeIfPresent(sub, ext.externalNativeBuild?.cmake, pluginId == "com.android.application")
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
        }
    }
}
`;

function withWindowsBuild(config) {
  config = withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(PROPERTIES)) {
      const existing = cfg.modResults.find((item) => item.type === 'property' && item.key === key);
      if (existing) {
        existing.value = value;
      } else {
        cfg.modResults.push({ type: 'property', key, value });
      }
    }
    return cfg;
  });
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy' && !cfg.modResults.contents.includes(STAGING_MARKER)) {
      cfg.modResults.contents += STAGING_BLOCK;
    }
    return cfg;
  });
}

module.exports = withWindowsBuild;
module.exports.abis = abis;
