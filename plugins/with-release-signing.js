const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Signs release builds with the keystore described in <project>/keystore.properties (git-ignored):
 *
 *   storeFile=C:/keys/a4print-release.jks      (absolute, or relative to keystore.properties)
 *   storePassword=…
 *   keyAlias=a4print
 *   keyPassword=…
 *
 * Without that file the release build falls back to the debug key, exactly as before, so nothing
 * breaks for a developer build. Pass -Pa4.requireReleaseSigning=true to make a release build FAIL
 * instead of silently using the debug key. The same edit is already applied to the current
 * android/ folder; this plugin repeats it after `expo prebuild` regenerates the folder.
 * See scripts/release/README.md.
 */
const MARKER = '// a4-print: release signing';

const PROPS_BLOCK = `${MARKER}
def a4KeystoreFile = rootProject.file('../keystore.properties')
def a4Keystore = new Properties()
if (a4KeystoreFile.exists()) {
    a4KeystoreFile.withInputStream { a4Keystore.load(it) }
}
`;

const RELEASE_SIGNING = `
        release {
            if (a4KeystoreFile.exists()) {
                def a4Store = new File(a4Keystore['storeFile'])
                storeFile a4Store.isAbsolute() ? a4Store : new File(a4KeystoreFile.parentFile, a4Store.path)
                storePassword a4Keystore['storePassword']
                keyAlias a4Keystore['keyAlias']
                keyPassword a4Keystore['keyPassword']
            }
        }
`;

const SELECT_SIGNING = `signingConfig a4KeystoreFile.exists() ? signingConfigs.release : signingConfigs.debug
            if (!a4KeystoreFile.exists() && findProperty('a4.requireReleaseSigning') == 'true') {
                throw new GradleException('keystore.properties is missing: create it (see scripts/release/README.md) before a release build.')
            }`;

/** Applies the signing edit to the text of android/app/build.gradle; returns it unchanged if already applied. */
function patchBuildGradle(contents) {
  if (contents.includes(MARKER)) return contents;
  let out = contents.replace(/^android \{/m, `${PROPS_BLOCK}\nandroid {`);
  out = out.replace(/(signingConfigs \{\s*debug \{[\s\S]*?\n        \})/, `$1${RELEASE_SIGNING}`);
  out = out.replace(
    /(release \{\s*\/\/ Caution![^\n]*\n\s*\/\/ see [^\n]*\n\s*)signingConfig signingConfigs\.debug/,
    `$1${SELECT_SIGNING}`
  );
  return out;
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy') cfg.modResults.contents = patchBuildGradle(cfg.modResults.contents);
    return cfg;
  });
}

module.exports = withReleaseSigning;
module.exports.patchBuildGradle = patchBuildGradle;
