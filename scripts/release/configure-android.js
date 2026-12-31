#!/usr/bin/env node
/**
 * Brings an existing android/ folder in line with app.json / app.config.js without running
 * `expo prebuild` (which wipes android/). Run it before every build:
 *
 *   node scripts/release/configure-android.js            apply
 *   node scripts/release/configure-android.js --check    only report (exit 1 if anything differs)
 *
 * Environment (same as app.config.js): A4_OTA_URL=https://…, A4_OTA=lan (developer / test build
 * only), A4_OTA=off, A4_RELEASE=1; and A4_ABIS (see plugins/with-windows-build.js).
 * With nothing set: signed updates from the website over https, cleartext off.
 *
 * It syncs: versionCode / versionName (build.gradle), expo_runtime_version (strings.xml, the
 * "appVersion" runtime policy), the update URL / enabled flag / cleartext allowance, allowBackup,
 * the removal of the file:// "Open with" filter and of unwanted permissions (AndroidManifest.xml),
 * and the ABIs (gradle.properties reactNativeArchitectures).
 */
/* global __dirname */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const check = process.argv.includes('--check');
const appConfig = require(path.join(root, 'app.config.js'));
const expo = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const config = appConfig({ config: expo });
const updates = config.updates || {};
const cleartext = appConfig.needsCleartext(updates);
const allowBackup = !(config.android && config.android.allowBackup === false) ? 'true' : 'false';
const architectures = require(path.join(root, 'plugins', 'with-windows-build.js')).abis();
const blocked = (config.android && config.android.blockedPermissions) || [];

const files = {
  gradle: path.join(root, 'android', 'app', 'build.gradle'),
  strings: path.join(root, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml'),
  manifest: path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
  properties: path.join(root, 'android', 'gradle.properties'),
};
for (const file of Object.values(files)) {
  if (!fs.existsSync(file)) {
    console.error(`Missing ${path.relative(root, file)}: run this from a project that has an android/ folder.`);
    process.exit(2);
  }
}

const versionName = String(config.version);
const versionCode = String(config.android.versionCode);
const changes = [];

function edit(file, label, transform) {
  const before = fs.readFileSync(file, 'utf8');
  const after = transform(before);
  if (after !== before) {
    changes.push(label);
    if (!check) fs.writeFileSync(file, after);
  }
}

edit(files.gradle, `build.gradle versionCode ${versionCode} / versionName ${versionName}`, (s) =>
  s.replace(/versionCode \d+/, `versionCode ${versionCode}`).replace(/versionName "[^"]*"/, `versionName "${versionName}"`)
);

edit(files.strings, `strings.xml expo_runtime_version ${versionName}`, (s) =>
  s.replace(/(<string name="expo_runtime_version"[^>]*>)[^<]*(<\/string>)/, `$1${versionName}$2`)
);

// The app themes itself ("Auto" follows the phone), so native code must not force light mode.
const uiStyle = String(config.userInterfaceStyle || 'light');
edit(files.strings, `strings.xml expo_system_ui_user_interface_style ${uiStyle}`, (s) =>
  s.replace(/(<string name="expo_system_ui_user_interface_style"[^>]*>)[^<]*(<\/string>)/, `$1${uiStyle}$2`)
);

edit(files.properties, `gradle.properties reactNativeArchitectures=${architectures}`, (s) =>
  /^reactNativeArchitectures=.*$/m.test(s)
    ? s.replace(/^reactNativeArchitectures=.*$/m, `reactNativeArchitectures=${architectures}`)
    : `${s.replace(/\s*$/, '')}\nreactNativeArchitectures=${architectures}\n`
);

edit(files.manifest, `AndroidManifest.xml updates (${updates.enabled === false ? 'off' : updates.url}), cleartext ${cleartext}, allowBackup ${allowBackup}`, (s) => {
  let out = s.replace(/android:usesCleartextTraffic="[^"]*"/, `android:usesCleartextTraffic="${cleartext}"`);
  out = out.replace(/android:allowBackup="[^"]*"/, `android:allowBackup="${allowBackup}"`);
  // "Open with" must not accept file:// URIs (another app could point them at our private files).
  out = out.replace(/\s*<data android:scheme="file"\/>/g, '');
  const meta = (name) => new RegExp(`\\s*<meta-data android:name="expo\\.modules\\.updates\\.${name}" android:value="[^"]*"/>`);
  const set = (name, value) => {
    out = out.replace(new RegExp(`(<meta-data android:name="expo\\.modules\\.updates\\.${name}" android:value=")[^"]*("/>)`), `$1${value}$2`);
  };
  // The app takes only updates signed with our key. Line breaks of the certificate are kept as &#xA;.
  for (const name of ['CODE_SIGNING_CERTIFICATE', 'CODE_SIGNING_METADATA']) out = out.replace(meta(name), '');
  if (updates.enabled !== false) {
    const certificate = fs.readFileSync(path.join(root, updates.codeSigningCertificate), 'utf8').replace(/\r/g, '').replace(/\n/g, '&#xA;');
    const metadata = JSON.stringify(updates.codeSigningMetadata).replace(/"/g, '&quot;');
    out = out.replace(
      /(\s*)(<meta-data android:name="expo\.modules\.updates\.ENABLED")/,
      (_, space, tag) =>
        `${space}<meta-data android:name="expo.modules.updates.CODE_SIGNING_CERTIFICATE" android:value="${certificate}"/>` +
        `${space}<meta-data android:name="expo.modules.updates.CODE_SIGNING_METADATA" android:value="${metadata}"/>${space}${tag}`
    );
  }
  if (updates.enabled === false) {
    set('ENABLED', 'false');
    set('EXPO_UPDATES_CHECK_ON_LAUNCH', 'NEVER');
    out = out.replace(meta('EXPO_UPDATE_URL'), '');
  } else {
    set('ENABLED', 'true');
    set('EXPO_UPDATES_CHECK_ON_LAUNCH', 'ALWAYS');
    if (meta('EXPO_UPDATE_URL').test(out)) {
      set('EXPO_UPDATE_URL', updates.url);
    } else {
      out = out.replace(
        /(\s*<meta-data android:name="expo\.modules\.updates\.EXPO_UPDATES_LAUNCH_WAIT_MS"[^>]*\/>)/,
        `$1\n    <meta-data android:name="expo.modules.updates.EXPO_UPDATE_URL" android:value="${updates.url}"/>`
      );
    }
  }
  for (const permission of blocked) {
    const name = permission.startsWith('android.') ? permission : `android.permission.${permission}`;
    // Libraries can declare it too (expo-secure-store: biometrics), so it must be removed from the merged manifest.
    const removal = `<uses-permission android:name="${name}" tools:node="remove"/>`;
    if (out.includes(removal)) continue;
    out = out.replace(new RegExp(`\\s*<uses-permission android:name="${name.replace(/\./g, '\\.')}"[^>]*/>`), '');
    out = out.replace(/(<manifest\b[^>]*>)/, `$1\n  ${removal}`);
  }
  return out;
});

if (changes.length === 0) {
  console.log('android/ already matches app.json (versions, updates, permissions).');
} else {
  console.log(`${check ? 'Would change' : 'Updated'}:`);
  for (const change of changes) console.log(`  - ${change}`);
  if (check) process.exit(1);
}
