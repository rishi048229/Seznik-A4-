const { withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Build settings this project needs on Windows. They used to be hand edits in the
 * generated android/ folder, which `expo prebuild` throws away, so they live here.
 *
 * - Only arm64 (every phone we ship to), which also shortens build time.
 * - Keep CMake/Ninja object paths under Windows' 260-character limit.
 * - Prefer IPv4 for Gradle downloads.
 */
const PROPERTIES = {
  'org.gradle.jvmargs': '-Xmx2048m -XX:MaxMetaspaceSize=512m -Djava.net.preferIPv4Stack=true',
  reactNativeArchitectures: 'arm64-v8a',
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
