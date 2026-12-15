# Releasing A4 Print (Android)

Everything below is run from the project root (`c:\Users\rishi\Desktop\A4-app`). The Gradle build
itself is run from the `X:` drive as described in the project notes (`subst X:`), never from the
long `C:\Users\...` path.

## 1. Versions

`app.json` is the source of truth (`version`, `android.versionCode`). `android/` is generated, so
after changing either, sync the native files instead of editing them by hand:

```
node scripts/release/configure-android.js          # apply
node scripts/release/configure-android.js --check  # report only, exit 1 if out of sync
```

It updates `versionCode`/`versionName` in `build.gradle`, `expo_runtime_version` in `strings.xml`
(the runtime policy is `appVersion`, so an APK only takes over-the-air updates published for its own
version), the update URL and the permissions in `AndroidManifest.xml`. Raise `versionCode` on
every APK you hand to anyone; Android refuses an update whose versionCode is not higher.

## 2. Release signing key

Until you do this, release APKs are signed with the debug key (fine for your own phone, not for
the Play Store, and anyone can re-sign such an APK).

Create the key once and keep two copies somewhere safe. **If you lose it you can never update the
app on the Play Store.**

```
keytool -genkeypair -v -storetype PKCS12 -keystore C:\keys\a4print-release.jks ^
  -alias a4print -keyalg RSA -keysize 2048 -validity 10000
```

Create `keystore.properties` in the project root (it is git-ignored, never commit it):

```
storeFile=C:/keys/a4print-release.jks
storePassword=...
keyAlias=a4print
keyPassword=...
```

`storeFile` may also be relative to `keystore.properties`. With the file present the release build
is signed with that key; without it the build falls back to the debug key. To make a release build
fail instead of silently falling back, build with `-Pa4.requireReleaseSigning=true`.

**Warning: switching key = uninstall first.** Android will not update an app installed with one
signing key using an APK signed with another. The phone that has the debug-signed build must
uninstall A4 Print before the first release-signed APK is installed. That wipes the app's local data
(saved bills, profile, recents), so back up anything needed first. Pick the moment on purpose.

If you ever run `expo prebuild`, `plugins/with-release-signing.js` re-applies the signing setup to
the regenerated `android/` folder.

## 3. Over-the-air updates and cleartext HTTP

Developer builds (default) take updates from the LAN server (`npm run ota:serve`, URL in
`app.json` → `updates.url`, plain HTTP, so cleartext traffic is allowed). That is not suitable for
a release. Control it with environment variables before `configure-android.js` (and before any
`expo prebuild`):

| Variables | Result |
| --- | --- |
| none | developer build: LAN update URL from `app.json`, cleartext allowed |
| `A4_RELEASE=1` | production: updates **off**, cleartext **off** |
| `A4_RELEASE=1` and `A4_OTA_URL=https://updates.example.com/api/manifest` | production with your own https update server, cleartext off |
| `A4_OTA=off` | updates off, whatever else is set |
| `A4_OTA_URL=http://192.168.x.x:3010/api/manifest` | developer build pointed at another PC |

PowerShell example for a production APK:

```
$env:A4_RELEASE = '1'
node scripts/release/configure-android.js
# ...then the usual Gradle assembleRelease from X:
```

To go back to a developer build run `node scripts/release/configure-android.js` with no variables.
The runtime version of published updates always matches `app.json` → `version`.

## 4. Before a Play Store listing (things only you can supply)

- A privacy policy URL (the app uses Bluetooth, photos and camera; text recognition runs on the
  device). The Play Console Data safety form needs it.
- Store listing: short and long description, a 512x512 icon, a 1024x500 feature graphic, 2-8 phone
  screenshots, a content rating questionnaire, the support email.
- Build an **AAB** for the Play Store (`bundleRelease`) rather than an APK.
- The app targets Android 16 / SDK of the Expo 58 template; check the Play Console target-API
  requirement on upload day.
