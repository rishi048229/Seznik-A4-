# Seznik A4 (Android app): production and Play Store audit

Audit date: 2026-12-23. Scope: repo root `c:\Users\rishi\Desktop\A4-app` (Expo SDK 58, React Native 0.88, package `com.a4print.app`, 1.13.0 / versionCode 19) and the artifact `builds/A4Print-1.13.0.apk`.

**Method.** This was a static audit. No project files were changed.
- Read the code for the root layout, routing, native intents, the thermal-printer, share and vision native modules, sync, auth, the converters' quota client, storage, preview and print, scan, tattoos, canvas start-up, the browser, store, account and profile.
- Ran `tsc --noEmit`: clean, 0 errors.
- Ran `eslint src`: 12 warnings, 0 errors. They are 10 `import/first`, 1 `exhaustive-deps` (`extract.tsx:110`) and 1 unnamed.
- Inspected the APK with aapt2 (merged manifest), apksigner (signer), zipalign and llvm-readelf (16 KB alignment), and ran `strings` over the Hermes bundle to look for secrets and URLs.
- A sub-review read the UI styles screen by screen. I re-checked its key claims and dropped two that were wrong: it said a few `Alert.alert` calls used the native alert, but they import `@/lib/dialog`.
- Anything marked **[device]** needs confirmation on a phone.

---

## Summary

The codebase is in better shape than most apps at this stage:
- Typed and lint-clean.
- A single dialog engine, per-screen error boundaries (`Screen` → `ScreenErrorBoundary`) plus a root `ErrorBoundary`.
- Guarded JSON parsing almost everywhere.
- Tokens are kept in SecureStore (Android Keystore), and fetches have timeouts.
- The native printer layer fails every pending job when the printer disconnects mid-print.
- `targetSdk 36`, 16 KB page alignment (all 32 `.so` files have LOAD alignment 0x4000) and `BLUETOOTH_SCAN neverForLocation` already meet Play's 2026 rules.

What blocks launch is mostly **release engineering and policy, not code**:
- The current APK is a developer build: debug-signed, cleartext allowed, and pulling unsigned over-the-air JS from a LAN IP on every launch.
- There is no AAB.
- The privacy policy still has placeholders and does not mention the AI features.
- The generative-AI assistant has no way to report a response.

The biggest product and logic gaps:
- **PDF & Convert tools are blocked for anyone in "This phone only" mode.** A signed-in cloud session is required, which probably explains part of "converters are not working".
- **Every "Upgrade to Plus" path ends nowhere.** There is no purchase flow.
- **The shop's WhatsApp number is empty.**
- **Several flows build huge base64 HTML strings from photos and scans**, a likely out-of-memory crash on low-end phones.

### Play Store blockers (fix before the first upload)

1. **APP-40 Release signing.** The APK is signed with `CN=Android Debug` and `keystore.properties` does not exist. Create the upload key and enrol in Play App Signing.
2. **APP-41 Upload an AAB, not an APK.** Only APKs exist in `builds/`. Run `bundleRelease` with `A4_RELEASE=1`.
3. **APP-60 Over-the-air updates are unsafe.**
   - The APK has `EXPO_UPDATE_URL=http://10.38.229.136:3010/api/manifest`, `usesCleartextTraffic=true` and `CHECK_ON_LAUNCH=ALWAYS`, with no code signing.
   - Ship with updates off (`A4_RELEASE=1`), or with an HTTPS host plus `codeSigningCertificate`.
4. **APP-42 Privacy policy and Data safety.**
   - `Legal.tsx` still has `[registered company name]`, `[registered address]`, `[name of the grievance officer]` and `[7]`/`[90]`/`[30]` days.
   - It does not mention the AI assistant (chats and the user's API key go to Anthropic, Google or OpenAI), the MCP connections, ML Kit telemetry, or the sensitive biodata fields (religion, caste) that sync to the cloud.
   - The Data safety form must match (see APP-43).
5. **APP-44 AI-generated content policy.** The assistant chat has no in-app "report / flag this response" control. Play requires one for generative-AI features.
6. **APP-45 App access for review.** PDF tools, the assistant, cloud and print-anywhere all need sign-in. Give Play a demo account (or a review bypass) in App content → App access, or the review will reject "features not accessible".
7. **APP-10 Large-photo out-of-memory risk** (crash class). This is not a policy blocker, but crashes on low-end phones hurt Android vitals and ratings from day one. **[device]**

---

## Counts

| Severity | Crashes | Incomplete logic | UI | Store readiness | Security | Total |
|---|---|---|---|---|---|---|
| P0 | 0 | 0 | 0 | 5 | 1 | **6** |
| P1 | 5 | 6 | 9 | 4 | 2 | **26** |
| P2 | 4 | 4 | 14 | 5 | 5 | **32** |
| **Total** | 9 | 10 | 23 | 14 | 8 | **64** |

(APP-10 is a P1 that becomes P0 if a device test confirms the crash.)

---

## 1. Crashes and stability

### APP-10: Photos and scans are turned into giant base64 HTML strings (likely out-of-memory)
- **Severity:** P1 (P0 if confirmed) **[device]**
- **Where:**
  - `src/lib/printables/image-data.ts:78-82` (`toDataUri`; the file's own comment says there is no resize module)
  - `src/app/share.tsx:48` (every shared photo, `Promise.all`)
  - `src/app/scan.tsx:73-76` (up to 30 scanned pages)
  - `src/app/collage.tsx:70`
  - `src/app/id-photos.tsx:143,171`
  - `src/lib/canvas/export.ts:62,83`
  - `src/lib/tattoos/print-html.ts:40`
- **What's wrong:** Full-resolution files are read whole, base64-encoded (+33%) and concatenated into one HTML string. That string is then passed to `expo-print` (a WebView) and `addRecent` (which writes it to a file).
  - Ten 5 MB gallery photos is about 70 MB of JS string, plus the WebView copy and the PDF.
  - The 30-page signed scan path is about 40–60 MB.
- **Why it matters:** Hermes and the WebView run out of memory on 2–4 GB phones (your main market), or the app is killed in the background. Android vitals' crash and ANR rates affect store ranking.
- **Fix:**
  - Downscale before embedding. Add `expo-image-manipulator` and resize to about 2000 px on the long edge, JPEG 0.8. That is ample for an 8 dots/mm, 210 mm head (1680 dots).
  - Process sequentially, not with `Promise.all`.
  - Cap the number of images per job.
  - For scans, print `scan.pdf` directly and stamp the signature with pdf-lib instead of rebuilding HTML.
- **Effort:** M

### APP-11: The canvas editor can spin forever, or throw on a damaged design
- **Severity:** P1
- **Where:** `src/app/canvas/editor.tsx:53-76` (`startDoc`), `:90` (`void startDoc(params).then(...)` with no `.catch`), `:97-102` (spinner only); `src/lib/canvas/store.ts:45` (`loadDoc` returns the parsed JSON without checking its shape).
- **What's wrong:** If a template's `build()` throws, or a synced design has no `pages` array (`for (const page of saved.pages)` throws), the promise rejects silently. The user then sees a bare `ActivityIndicator` with no back button and no safe area. A doc with `pages: []` reaches `doc.pages[pi]` in the editor.
- **Why it matters:** The screen is stuck, and the only way out is the system back gesture. Designs come from the cloud and the website, so damaged shapes are realistic.
- **Fix:**
  - Add `.catch` that shows an error state with Back and Retry.
  - Validate the doc (`Array.isArray(pages) && pages.length`) in `loadDoc`, falling back to a blank page.
- **Effort:** S

### APP-12: The native "job running" flag can stick after a plan fails
- **Severity:** P1
- **Where:** `modules/thermal-printer/android/src/main/java/expo/modules/thermalprinter/ThermalPrinterModule.kt:270-290`
- **What's wrong:** In `printPlan`, `jobRunning = true` is set by `startJob`, but `spec(doc, plan)` and `Plans.layout(doc, spec)` (lines 279-280) run outside any try. If they throw (odd PDF size, out of memory), the framework rejects the promise but `jobRunning` stays `true` and `doc` is never closed.
- **Why it matters:** Every later print fails with "The printer is still printing." until the app is killed.
- **Fix:** Wrap everything after `startJob` in try/catch. Reset `jobRunning` and close `doc` on any throwable.
- **Effort:** S

### APP-13: Some printer commands run on the main thread with no guard
- **Severity:** P1
- **Where:**
  - `ThermalPrinterModule.kt:143-153`: `getPrinterInfo`, `setAutoOff` and `printTestPage` run in `main.post { … }` without `guarded()`.
  - `A80Printer.java:888-922`: `printer.addTask(Command.print_SELFTEST() …)` is not in try/catch.
  - Compare `printBitmap`, which wraps the SDK in try/catch.
- **What's wrong:** A `RuntimeException` or `SecurityException` from the vendor SDK (for example, socket closed between the `isConnected()` check and `addTask`, or Nearby-devices permission revoked while connected) is thrown on the UI thread.
- **Why it matters:** An uncaught exception on the main looper is a hard crash.
- **Fix:** Route these three through `guarded(promise) { … }` and wrap the vendor calls in try/catch → `op.failed(...)`.
- **Effort:** S

### APP-14: Start-up sync is not protected against SecureStore read failures
- **Severity:** P1 **[device]**
- **Where:**
  - `src/lib/sync/core/session.ts:46-65`: `load()` → `readStorage()` uses `Promise.all(secure.get…)` with no catch.
  - `src/lib/sync/core/controller.ts:159-173`: `loadState` only guards the mode read.
  - `src/lib/sync/manager.ts:105-112`: `await controller.load()` sits inside try/finally; the rejection escapes `void startSync()`.
- **What's wrong:** `expo-secure-store` throws `DecryptException` for some Keystore failures (key missing after restoring a backup, OEM Keystore bugs). The mode is then already `cloud` but `engine.init()` never runs, so local edits queue in memory forever and nothing syncs. The rejection is unhandled.
- **Why it matters:** A silent "sync never works on this phone" bug that is hard to diagnose remotely. It is made likely by APP-62 (backups are on).
- **Fix:**
  - In `readStorage`, catch per key (treat a failure as `null`) and clear the session.
  - In `loadState`, put `session.load()` in try/catch and always call `engine.init()`.
- **Effort:** S

### APP-15: An unguarded parse in Scan's signature loader
- **Severity:** P2
- **Where:** `src/app/scan.tsx:40-42`
- **What's wrong:** `AsyncStorage.getItem(...).then(raw => setStrokes(JSON.parse(raw)))` has no catch and no shape check. A damaged value (synced from the website as `a4.print.signature.v1`, `keymap.ts:26`) gives an unhandled rejection, or a non-array reaching `signatureSvg`.
- **Fix:** `.catch(() => undefined)` and `Array.isArray(parsed) && parsed.every(s => typeof s === 'string')`.
- **Effort:** S

### APP-16: The app never shows if a font fails to load
- **Severity:** P2
- **Where:** `src/app/_layout.tsx:45-62`
- **What's wrong:** `const [fontsLoaded] = useFonts(...)` ignores the error value. If a font fails (corrupt install, low storage), `fontsLoaded` stays false and the layout returns `null` forever. Because `SplashScreen.preventAutoHideAsync()` was called, the user is stuck on the native splash.
- **Fix:** `const [loaded, error] = useFonts(...)`, and render when `loaded || error` (falling back to system fonts).
- **Effort:** S

### APP-17: No `+not-found` route
- **Severity:** P2
- **Where:** `src/app/` (no `+not-found.tsx`)
- **What's wrong:** An unknown `a4app://…` link, or a stale path restored after a theme change (`_layout.tsx:93-99` navigates to `restorePath`), shows expo-router's built-in "Unmatched route" page, which looks developer-only.
- **Fix:** Add a branded `+not-found.tsx` with a "Go home" button.
- **Effort:** S

### APP-18: try/finally inside 21 components (project rule)
- **Severity:** P2
- **Where:** for example `src/app/preview.tsx:189-223`, `scan.tsx:69-100`, `connect.tsx`, `bills/edit.tsx`, `share.tsx`, `components/auth-ui.tsx` (21 files; `grep -l "} finally {" src/app src/components`)
- **What's wrong:** The project rule is "no try/finally in components". The React Compiler skips (does not optimise) components containing a `finally`. This is not a crash, but those screens, including the busiest one (Preview), lose memoisation.
- **Fix:** Move the async work into plain helper functions outside the component, or use `.finally()` on the promise.
- **Effort:** M

---

## 2. Incomplete logic

### APP-20: PDF & Convert tools are blocked in "This phone only" mode
- **Severity:** P1
- **Where:** `src/lib/convert/usage-client.ts:25-29` (`toolsAccess` returns `'signin'` unless `mode === 'cloud' && signedIn`); `:113-115` (`consumeTool` returns `{ ok:false, reason:'signin' }`).
- **What's wrong:** In any build with a cloud URL (every release build), a user who chose "This phone only" at Welcome cannot convert or save a single file. Every tool ends in "Sign in (a free account is enough)". The welcome screen promises "the app keeps working without internet".
- **Why it matters:** Users read this as "converters don't work". It contradicts the offline promise, and Play reviewers without an account hit it immediately.
- **Fix:**
  - Treat offline mode like `'local'`: a per-day count kept on the phone (`consumeLocally` already exists), with a soft "sign in for more" prompt.
  - Or state the sign-in requirement on the hub itself, before a file is picked.
- **Effort:** S

### APP-21: Every "Upgrade to Plus" path is a dead end
- **Severity:** P1
- **Where:**
  - `src/components/canvas/template-browser.tsx:320` ("Upgrade to Plus in Me → Account")
  - `src/components/assistant/screens/assistant-screen.tsx:191`
  - `src/components/pdf-tools/usage.tsx:52-58` ("See Plus" goes to `/account`)
  - `src/app/account.tsx:138-140` (only explains; there is no purchase button)
- **What's wrong:** Premium templates, the assistant, cloud sync and higher tool limits all point to Account, which has no way to buy. Plans are granted manually (`admin.js set-plan`).
- **Why it matters:** Users hit a paywall with no door. If you add a "buy on the website" link for these digital features, that breaks Play's Payments policy. Digital goods need Play Billing (India allows User Choice Billing alongside it).
- **Fix:**
  - Short term: hide the premium gates, or say "coming soon", in the Play build.
  - Long term: Play Billing subscriptions (for example `react-native-iap` or RevenueCat), with server-side entitlement.
- **Effort:** L

### APP-22: The shop sends orders to nobody
- **Severity:** P1
- **Where:** `src/constants/store.ts:11` (`STORE_WHATSAPP = ''`), `:9` ("sample prices"); `src/app/store/cart.tsx:69`
- **What's wrong:** With an empty number, checkout opens `https://wa.me/?text=…`, a contact chooser with no shop number. Prices are labelled as samples.
- **Fix:** Fill the number and the real prices, or hide Store and "Buy paper & rolls" (`(tabs)/profile.tsx:68`) until they are ready.
- **Effort:** S

### APP-23: "Add pages" in Scan replaces the pages already scanned
- **Severity:** P1
- **Where:** `src/app/scan.tsx:44-48` (`setScan(result)`), `:157` (the "Add pages" button calls the same `startScan`)
- **What's wrong:** The second scan throws away the first.
- **Fix:**
  - Merge the pages (`setScan(prev => prev ? { ...result, pages: [...prev.pages, ...result.pages], pdf: null } : result)`).
  - Rebuild the PDF with pdf-lib, or print through the HTML path when there is more than one batch.
- **Effort:** M

### APP-24: Custom tattoos point at a cache file that Android can delete
- **Severity:** P1
- **Where:** `src/app/(tabs)/tattoos.tsx:85-96` (saves `result.assets[0].uri`, which is in the ImagePicker cache); compare `src/app/tattoo/stencil.tsx:220` (`keepFile`)
- **What's wrong:** Uploaded designs keep the picker's cache path. Android clears cache under storage pressure, and users clear it from Settings.
- **Why it matters:** Designs silently turn into broken images (data loss). Sync then uploads or downloads a dead URI.
- **Fix:** Copy into `Paths.document/tattoos/` (reuse `keepFile`) before `saveCustomTattoo`. Do the same for biodata and resume photos (`biodata.tsx:125`, `resume.tsx`), which currently show "Photo not found" later.
- **Effort:** S

### APP-25: The bill editor loses everything on back
- **Severity:** P1
- **Where:** `src/app/bills/edit.tsx` (no `usePreventRemove`, `BackHandler` or draft save; verified by grep)
- **What's wrong:** A long bill is discarded silently by the hardware back key or header back. Resume and biodata autosave; bills do not.
- **Fix:** Use `usePreventRemove(dirty, …)` with a confirm dialog, or autosave a draft key.
- **Effort:** S–M

### APP-26: Web-only tools point to plain text "seznik.in/pdf"
- **Severity:** P2
- **Where:**
  - `src/app/pdf-tools/index.tsx:70`
  - `src/app/pdf-tools/[tool].tsx:80`
  - `src/app/pdf-tools/edit.tsx:63,101,169`
  - `src/components/pdf-tools/more-tools.tsx:65,208`
- **What's wrong:** It is not tappable, and the release build's website is `EXPO_PUBLIC_WEBSITE_URL` (currently `seznik-a4-web-zeta.vercel.app`), not seznik.in. Six tools are web-only: Redact, PDF to PowerPoint, PDF to images, Darken for thermal, Compress, Compare. Hindi text in PDF edit is also web-only.
- **Fix:**
  - Build links from `websiteUrl()` and open them with `WebBrowser.openBrowserAsync`.
  - Confirm that seznik.in actually serves `/pdf`.
  - Consider porting Compress and PDF→images (the native renderer already rasterises pages).
- **Effort:** S

### APP-27: The update check talks about a "development build" in the Play build
- **Severity:** P2
- **Where:** `src/app/(tabs)/profile.tsx:175-178`
- **What's wrong:** With `A4_RELEASE=1` (updates off), "Check for updates" says "Updates work in the installed APK, not in the development build." That is wrong for Play users.
- **Fix:** In release builds, hide the row or open the Play listing (or use the Play In-App Updates API).
- **Effort:** S

### APP-28: Signing out leaves the previous account's data on the phone
- **Severity:** P2
- **Where:** `src/lib/sync/core/controller.ts:450-460` ("Local data stays"); `engine.ts:197-205`
- **What's wrong:** On a shared or shop phone, the next person sees the previous account's bills, customers, business profile, biodata and signatures. If they sign in and accept "upload what is already here?", that data goes into their account.
- **Fix:** On sign-out, offer "Also remove this account's data from this phone". On sign-in, if the last user ID differs, ask before uploading local records.
- **Effort:** M

### APP-29: Long prints are not protected in the background
- **Severity:** P2 **[device]**
- **Where:** `ThermalPrinterModule.kt:393-452` (`printPages`); there is no foreground service or wake lock.
- **What's wrong:** A 20-page job runs on the main looper and a worker thread. If the user switches apps, newer Android versions may freeze or kill the process mid-job (stuck half sheet). The Preview screen blocks back while printing, but not Home or app switching.
- **Fix:** For jobs over a few pages, run a short foreground service (`foregroundServiceType="connectedDevice"`, which needs the `FOREGROUND_SERVICE_CONNECTED_DEVICE` permission and a notification). At minimum, keep the screen awake while printing.
- **Effort:** M

---

## 3. UI

All P1 items here are visible on a 360 dp phone or at font scale 1.3 and above. Line references were checked.

### APP-30: The "+" quick-create panel runs off the top of the screen
- **Severity:** P1
- **Where:** `src/components/quick-create.tsx:45` (absolute, `bottom` only) and styles about `:80-110`; `src/lib/quick-actions.ts` (24 actions)
- **What's wrong:** There is no `top`, `maxHeight` or ScrollView. Eight rows of 96 dp tiles overflow a 640–800 dp screen, so the first (most-used) actions sit under the status bar. `width:'31%', flexGrow:1` also stretches the last row's tiles.
- **Fix:** Add `top: insets.top + 8` (or `maxHeight`), wrap the grid in a ScrollView, and drop `flexGrow`.
- **Effort:** S

### APP-31: The canvas leaves too little room for the page
- **Severity:** P1 **[device]**
- **Where:** `src/app/canvas/editor.tsx:356-515`; `components/canvas/page-strip.tsx:19` (strip about 80 dp, always shown); `tray.tsx` (`body: { height: 132 }` plus tabs); `inspector.tsx:272-273` (132 / 200 dp)
- **What's wrong:** The top bar, page strip, tray or inspector and the insets take about 390–450 dp, leaving about 200–300 dp for the page on common phones. This is a large part of "the canvas is not useful".
- **Fix:**
  - Hide the page strip for single-page designs.
  - Make the tray and inspector collapsible, and collapse them while dragging or drawing.
  - Use `useWindowDimensions` to size the panels.
- **Effort:** M

### APP-32: The pinned footer can hide the field being typed in
- **Severity:** P1 **[device]**
- **Where:** `src/components/screen.tsx:57-73` (the scroll-into-view maths ignores the footer), `:144-153`
- **What's wrong:** With the keyboard open, the Print or Save footer (about 78 dp) sits on top of the keyboard. A field that lands in that band stays covered. This affects 38 screens with a footer (bills, resume, biodata, agreements, tool screens).
- **Fix:** Measure the footer (`onLayout`) and subtract it in `visibleBottom`, or hide the footer while the keyboard is shown.
- **Effort:** S

### APP-33: Button labels cannot shrink in side-by-side buttons
- **Severity:** P1
- **Where:**
  - `src/components/primary-button.tsx:58` (label `Text` has no `numberOfLines` or shrink), `:64-72` (24 dp side padding, 20 dp icon, 10 dp gap)
  - Cases: `bills/index.tsx:91` ("Estimate" in `width:132`), `ai.tsx:251-252`, `scan.tsx:157`, `connect.tsx:324`, `tattoo/stencil.tsx:231`
- **What's wrong:** Half-width buttons at 360 dp break words or clip.
- **Fix:** Add a `compact` variant (12–16 dp padding) and give the label `numberOfLines={1}` and `flexShrink:1`. Shorten labels.
- **Effort:** S

### APP-34: Canvas segmented controls overflow
- **Severity:** P1
- **Where:** `src/components/canvas/ui.tsx:144-157,192-193`; `inspector.tsx:181-185` ("Margin: None/Small/Normal", about 360 dp of content in 328 dp); `sheets.tsx:178-186`
- **What's wrong:** The control neither wraps nor shrinks, so options are clipped even at font scale 1.0.
- **Fix:** Use `flex:1` with `numberOfLines={1}` on each segment, or a horizontal ScrollView. Shorten the labels.
- **Effort:** S

### APP-35: Canvas text has no font-scale cap
- **Severity:** P1
- **Where:** about 40 raw `<Text>` elements in `components/canvas/{ui,tray,sheets,inspector,template-browser,page-strip}.tsx`, `app/canvas/index.tsx` and `editor.tsx`
- **What's wrong:** ThemedText and PrimaryButton cap scaling at 1.3. The canvas does not, so at font scale 1.5–2.0 the fixed-height tray (132 dp) and the cards overflow.
- **Fix:** Use a `CanvasText` wrapper with `maxFontSizeMultiplier={1.3}`.
- **Effort:** S

### APP-36: The "Auto" theme may open light on dark-mode phones
- **Severity:** P1 **[device]**
- **Where:** `app.json:9` (`"userInterfaceStyle": "light"`); `src/constants/theme.ts:17-20` (`resolve(mode)` runs before `setNativeScheme('system')`)
- **What's wrong:** expo-system-ui forces light mode in native code, so `Appearance.getColorScheme()` reads light at start-up. Dark-mode users get a light start, then possibly a ripple to dark.
- **Fix:** Set `userInterfaceStyle: "automatic"` (the app themes itself), or call `setNativeScheme` before `resolve`.
- **Effort:** S

### APP-37: "Print webpage" has no in-page back, loading indicator or Retry
- **Severity:** P1
- **Where:** `src/app/browser.tsx:84-125`
- **What's wrong:**
  - The hardware back key leaves the screen instead of going back in the page.
  - There is no loading indicator.
  - The "Could not load" overlay has no Retry button.
  - The preview title is the full URL (`:94`).
- **Fix:** Track `canGoBack` with `onNavigationStateChange` and handle `BackHandler`. Add `startInLoadingState` or a progress bar, a Retry button, and use `document.title` as the title.
- **Effort:** M

### APP-38: The premium upgrade sheet ignores insets and cannot scroll
- **Severity:** P1 **[device]**
- **Where:** `src/components/canvas/template-browser.tsx:296-336` (a `statusBarTranslucent` Modal with plain padding)
- **What's wrong:** "Not now" can fall under the 3-button navigation bar. At large font sizes the content is taller than the screen.
- **Fix:** Use `paddingBottom: Math.max(insets.bottom, 16)` and a ScrollView with `maxHeight: '85%'`.
- **Effort:** S

### P2 UI polish (each S unless noted)

| ID | File:line | Problem | Fix |
|---|---|---|---|
| APP-50 | `components/screen.tsx:103`; `preview.tsx:266`; `browser.tsx:94` | Page titles never truncate. File names and URLs wrap to 3–4 lines. | `numberOfLines={2}` on the title, 1 on the subtitle. |
| APP-51 | `(tabs)/tattoos.tsx:225,316-327` | At 360 dp each tile is about 97 dp with `aspectRatio .82`. Content (84 dp art plus text) is about 122 dp tall in a 118 dp tile, so the art and name spill over. | Size the art from the tile width. |
| APP-52 | `canvas/editor.tsx:399-426` | The "Printer view", "Hand" and "Drawing" badges all sit at `left:10, top:10`, on top of each other. | One stacked badge column. |
| APP-53 | `canvas/editor.tsx:357-374` | At 360 dp the top bar leaves about 70 dp for the design name. | Move B&W into the Print sheet or an overflow menu. |
| APP-54 | `pdf-tools/[tool].tsx` (`iconBtn` 38), `pdf-tools/edit.tsx:302-362`, `store/cart.tsx:209` (32), `store-ui.tsx:68`, `tool-hub.tsx:69`, `assistant/chat-screen.tsx:252`, `canvas/ui.tsx:64,130`, `form/form-section.tsx:142`, `tattoos.tsx:231` | Touch targets are under 44 dp. | `hitSlop={8}` or a 44 dp minimum. |
| APP-55 | `(tabs)/index.tsx:123` | The Tattoo studio arrow is the only icon-only Pressable without an `accessibilityLabel`. | Add a label. |
| APP-56 | `scan.tsx:169`; `pdf-tools/edit.tsx:313` | The signature pad and pen sit inside a scrolling Screen, so vertical strokes can scroll the page. **[device]** | Disable scrolling while drawing. Effort M. |
| APP-57 | `auth/devices.tsx:73`; `assistant/screens/settings-screen.tsx:82-90` | Load errors offer no Retry. | Add a Retry button. |
| APP-58 | `(tabs)/jobs.tsx:30,66`; `(tabs)/index.tsx:37,150` | The empty state flashes on every focus before data loads. | A `loaded` flag, as `bills/index.tsx` does. |
| APP-59 | `(tabs)/jobs.tsx:73-80` | HTML jobs are silently `disabled` and look tappable. | Dim them and add a hint ("Open from Labels to print again"). |
| APP-5A | `account.tsx:117,167-172,183` | Legal and "Details" links are about 20 dp tall. "Export my data" only shows in cloud mode, so phone-only users cannot back up. Delete sits with routine actions. | Proper rows, export for everyone, a separate danger zone. |
| APP-5B | `components/themed-text.tsx:57-75` | Fixed line heights (12/16, 14/20) may clip Devanagari matras in Hindi hints. **[device]** | Drop `lineHeight` or add a `hindi` text type. |
| APP-5C | `canvas/template-browser.tsx:349-352` (`#FFF6DC`/`#8A5A00`); `pdf-tools/edit.tsx` ink `#111111` | Colours fixed to the light theme look wrong in dark mode. | Theme-aware values. |
| APP-5D | `components/template-picker.tsx:241` | The template preview WebView is a blank box while loading. | `startInLoadingState` with `renderLoading`. |

---

## 4. Play Store readiness

### What already passes (verified in the APK)

| Check | Result |
|---|---|
| Target SDK | `targetSdkVersion 36` (Play requires 36 for new apps and updates from 31 Aug 2026). `compileSdk 37`, `minSdk 24`. |
| 16 KB page size | `zipalign -c -P 16` OK. All 32 `.so` files have LOAD alignment 0x4000, including the vendor `libPrinterNative.so` and ML Kit. |
| Bluetooth | `BLUETOOTH_SCAN` with `neverForLocation`. `ACCESS_FINE/COARSE_LOCATION` and `BLUETOOTH`/`BLUETOOTH_ADMIN` are capped at `maxSdkVersion 30`. Runtime requests are correct (`ThermalPrinterModule.kt:320-364`). |
| Photos | No `READ_MEDIA_IMAGES`/`VIDEO` (expo-image-picker uses the system photo picker on API 33+). `READ_EXTERNAL_STORAGE` is capped at 32. |
| Notifications, alarms, services | No `POST_NOTIFICATIONS`, exact alarms or foreground services, so no declarations are needed. |
| Debuggable / R8 | No `debuggable` flag. R8 minify is on, with keep rules for the vendor SDK. |
| Exported components | Only `MainActivity` (launcher, share and deep links) and androidx `ProfileInstallReceiver` (protected by `DUMP`). The cropper activity is forced `exported=false`. |
| Analytics / ads SDKs | None, which keeps Data safety simple. |

### APP-40: The release is signed with the debug key
- **Severity:** P0
- **Where:** APK signer `CN=Android Debug` (SHA-256 `fac61745…`); `keystore.properties` is missing; `plugins/with-release-signing.js` falls back to debug.
- **Why it matters:** Play rejects debug-signed uploads. Anyone can re-sign and replace a sideloaded debug build.
- **Fix:**
  - Generate an upload keystore (scripts/release/README.md §2) and back it up in two places.
  - Build with `-Pa4.requireReleaseSigning=true`.
  - Enrol in Play App Signing.
  - Note that existing debug-signed installs cannot update to it: users must uninstall first.
- **Effort:** S

### APP-41: Play needs an AAB, not an APK
- **Severity:** P0
- **Where:** `builds/` holds only APKs.
- **Fix:** `./gradlew bundleRelease` with `A4_RELEASE=1` (or an HTTPS `A4_OTA_URL`) and `.env.production` set. Run `node scripts/release/configure-android.js --check` first.
- **Effort:** S

### APP-42: The privacy policy is incomplete
- **Severity:** P0
- **Where:** `A4 web/src/pages/site/Legal.tsx:18-21,121,129,218-219` (placeholders)
- **What's wrong:**
  - There are no sections on the AI assistant (chat text and the user's provider API key are stored server-side and sent to Anthropic, Google or OpenAI), on MCP connections (AI apps acting on the account), on ML Kit (Google may collect on-device usage metrics), or on sensitive biodata fields (religion, caste, gotra) and signatures syncing to the cloud.
  - Support contact (`SUPPORT_EMAIL`) and `ANDROID_APP_URL` are empty (`A4 web/src/site.ts:12-13`).
- **Why it matters:** Play's User Data policy requires the policy to cover all collection and sharing. A placeholder policy is a common rejection reason.
- **Fix:** Fill the placeholders, add the sections above, and make sure the URL in Play Console and in the app (`EXPO_PUBLIC_WEBSITE_URL`) is the production domain.
- **Effort:** M

### APP-43: The Data safety form must be written
- **Severity:** P0
- **Where:** what the code sends:
  - `lib/sync/*` (documents, designs, settings, recents, photos to `sync-media`)
  - `lib/assistant/phone-client.ts` (chats and keys)
  - `remote-print/inbox.ts` (print-job PDFs)
  - `manager.ts:35-38` (device model, app version)
- **What to declare:**

| Data safety category | What the app collects |
|---|---|
| Personal info | Name, email, phone (account). Address and other info (bills, customers, business profile, biodata). Race and ethnicity, and religious beliefs (biodata caste and religion, when synced). |
| Photos | Synced images, tattoo uploads. |
| Files and docs | PDFs for print-anywhere, documents. |
| App activity | Print and tool usage counts (`/v1/usage/tools`). |
| App info and performance | ML Kit diagnostics, collected by Google. |
| Device or other IDs | Sync device ID. |

  - Shared with third parties: AI providers, when the user enables the assistant.
  - Encrypted in transit: yes, HTTPS.
  - Users can request deletion: yes, in-app (`account.tsx:60,95`) and on the web (`/delete-account`).
- **Fix:** Fill the form to match. It must agree with APP-42.
- **Effort:** S

### APP-44: The AI assistant has no way to report a response
- **Severity:** P0
- **Where:** `src/components/assistant/chat-message.tsx`, `chat-screen.tsx` (no report, flag or thumbs control; verified by grep)
- **Why it matters:** Play's AI-Generated Content policy requires a way for users to report or flag offensive AI output without leaving the app. Missing it is a rejection or removal risk.
- **Fix:** Add a long-press or "⋯ → Report response" on each assistant message that posts to the backend (store the thread and message ID). Mention it in the privacy policy.
- **Effort:** S–M

### APP-45: Review access to sign-in features
- **Severity:** P1
- **Where:** PDF tools (APP-20), assistant, cloud, print-anywhere, MCP
- **Fix:** Create a reviewer account on a Plus plan (`admin.js set-plan`) and enter it in Play Console → App access, with instructions ("no printer needed; preview works without one").
- **Effort:** S

### APP-46: No remote crash reporting
- **Severity:** P1
- **Where:** `ThermalPrinterApplicationLifecycleListener.kt:21-60` (writes `last-crash.txt` locally); `crash-screen.tsx` (share by hand)
- **What's wrong:** After launch, crashes on other people's phones are invisible except as aggregate Play vitals (no JS stack traces).
- **Fix:** Add Sentry (`@sentry/react-native` with the Expo plugin, source maps for the Hermes bundle) or Firebase Crashlytics. Respect offline mode with an opt-in, and declare "Crash logs" in Data safety.
- **Effort:** M

### APP-47: The build is arm64 only
- **Severity:** P1
- **Where:** `android/gradle.properties` (`reactNativeArchitectures=arm64-v8a`); `plugins/with-windows-build.js`
- **What's wrong:** Phones with a 32-bit system image cannot install the app. That includes many low-cost Android Go phones sold in India.
- **Why it matters:** It shrinks the reachable market for a budget printer product. With an AAB, Play serves each phone only its own ABI, so adding ABIs costs nothing in download size.
- **Fix:** For the AAB, build `armeabi-v7a,arm64-v8a` (and `x86_64` for Chromebooks and emulators). Check that the vendor `libPrinterNative.so` exists for armeabi-v7a.
- **Effort:** S (build time M)

### APP-48: Android 16 ignores the portrait lock on large screens
- **Severity:** P1 **[device]**
- **Where:** `app.json:6` (`"orientation": "portrait"`) with `targetSdk 36`
- **What's wrong:** On screens of 600 dp and wider (tablets, unfolded foldables), Android 16 ignores the orientation and resizability limits for apps targeting 36. The app will run in landscape and resizable windows. Screens are capped by `MaxContentWidth`, but the canvas, the preview paper box, quick-create and full-screen modals have not been checked in landscape.
- **Fix:** Test on a tablet and a foldable emulator (API 36). Fix the layouts or mark the large-screen experience in Play Console.
- **Effort:** M

### APP-49: Size is 79 MB (32-bit and resources not split)
- **Severity:** P2
- **Where:** APK breakdown (uncompressed or stored sizes):
  - native libs 50.6 MB: `librnskia` 14.3, `libmlkit_google_ocr_pipeline` 11.1, `libreactnative` 7.0, `libhermesvm` 2.7, and others
  - assets 11.6 MB: JS bundle 9.7 MB, OCR models about 1.5 MB
  - images 7.5 MB
  - dex 5.6 MB
- **What's wrong:**
  - OCR is the bundled `com.google.mlkit:text-recognition` plus `-devanagari` (`modules/thermal-printer/android/build.gradle:27-28`).
  - `shrinkResources` is off (`android/app/build.gradle:136`, `android.enableShrinkResourcesInReleaseBuilds` unset).
  - `src/lib/three-source.ts` adds 600 KB of three.js as a string for the Connect animation.
- **Fix:**
  - Switch to the unbundled Play-services OCR models (`play-services-mlkit-text-recognition` and `-devanagari`, downloaded on demand) to save about 12 MB.
  - Turn on `enableShrinkResourcesInReleaseBuilds=true`.
  - Convert large PNGs (`res/nv.png`, `res/RE.png`, tattoo art) to WebP.
  - Consider lazy-loading three.js.
  - The AAB will drop per-device download to about 45 MB.
- **Effort:** M

### APP-4A: Unused permissions
- **Severity:** P2
- **Where:** merged manifest: `USE_BIOMETRIC` and `USE_FINGERPRINT` (from expo-secure-store; biometric unlock is never used); `WRITE_EXTERNAL_STORAGE ≤32` (not needed for the picker or the SAF save)
- **Fix:** Add them to `android.blockedPermissions` in `app.json`. They are not policy-sensitive, but they show up in the store's permission list.
- **Effort:** S

### APP-4B: Content rating and Families
- **Severity:** P2
- **Where:** Kids section (`src/app/kids/*`), in-app browser (`browser.tsx`, unrestricted internet), AI chat
- **Fix:**
  - In Target audience, choose 18+ (or 13+) and describe Kids as "printables for parents and teachers". If any under-13 audience is chosen, the Families policy applies and every SDK must be Families-certified.
  - In the IARC questionnaire, answer yes to "unrestricted internet access" and "user-generated / AI content".
- **Effort:** S

### APP-4C: Listing and repo hygiene
- **Severity:** P2
- **Where:**
  - App label "A4 Print" (`app.json:3`) against the Seznik brand.
  - Tracked Gradle cache files `modules/thermal-printer/android/.gradle/**` (shown modified in git status).
  - `hs_err_pid*.log` and `replay_pid*.log` in the repo root.
- **Fix:** Decide the store name. Add `modules/**/.gradle/` to `.gitignore` and `git rm --cached` them. Delete the JVM crash logs.
- **Effort:** S

### APP-4D: OTA channel rules once updates go live
- **Severity:** P2
- **Where:** `app.config.js`, `scripts/ota/*`; `runtimeVersion.policy: appVersion`
- **Fix:**
  - Keep `appVersion` runtime (an update can never reach a mismatched native build).
  - Add code signing (see APP-60).
  - Publish staged (a percentage rollout, or a channel per release).
  - Never ship native-behaviour changes over the air: Play's Device and Network Abuse policy allows JS updates only if they do not change the app's core purpose.
- **Effort:** S

---

## 5. Security

### APP-60: Unsigned over-the-air code over plain HTTP from a LAN address
- **Severity:** P0
- **Where:** `app.json:117-123`; APK manifest `EXPO_UPDATE_URL=http://10.38.229.136:3010/api/manifest`, `usesCleartextTraffic=true`, `EXPO_UPDATES_CHECK_ON_LAUNCH=ALWAYS`, no `codeSigningCertificate`
- **What's wrong:** On every launch the app asks a private IP over HTTP for new JS. On any network where 10.38.229.136 belongs to someone else (shared Wi-Fi, office, hotspot), that host can serve a bundle the app will run. That code gets full access to the app: SecureStore tokens, printer, files.
- **Why it matters:** This is remote code execution. Cleartext traffic also fails Play's pre-launch security checks.
- **Fix:**
  - For the store build use `A4_RELEASE=1` (updates off, cleartext false; `plugins/with-local-ota.js` already does this).
  - If over-the-air updates are wanted: an HTTPS host plus expo-updates code signing (`codeSigningCertificate` with `codeSigningMetadata`, the private key kept offline).
  - Remove the LAN APKs from circulation.
- **Effort:** S

### APP-61: Share and "Open with" can copy the app's own private files
- **Severity:** P1
- **Where:** `modules/thermal-printer/android/src/main/java/expo/modules/thermalprinter/ShareModule.kt:128-136` (`isIncoming` accepts `file://` and any `content://`), `:182-210` (`copyIn` opens any URI with the app's own rights and copies it to cache; no size limit); `app.json` VIEW filter with `scheme: file`
- **What's wrong:** A malicious app can send `ACTION_SEND` with `EXTRA_STREAM=file:///data/data/com.a4print.app/...`, or a `content://com.a4print.app.a4share/files/...` URI pointing at the app's own non-exported FileProvider. A4 Print reads its private files (AsyncStorage DB, `last-crash.txt`, sync-media) into the Share screen, where the user can print or re-share them. This is the classic "file theft through a share intent" pattern. A very large stream can also fill the disk.
- **Fix:**
  - Reject the `file` scheme entirely (drop it from the VIEW filter).
  - Reject `content://` URIs whose authority belongs to this package.
  - For any file path, canonicalise it and refuse anything under `context.dataDir`.
  - Cap the copy size (for example 100 MB) and stop early.
- **Effort:** S

### APP-62: Android backup includes sync state and the encrypted tokens
- **Severity:** P1
- **Where:** merged manifest `allowBackup=true`, no `dataExtractionRules` or `fullBackupContent`; `expo-secure-store` is not in `app.json` plugins (its plugin adds the exclusion rules)
- **What's wrong:** Google backup copies the AsyncStorage DB (including the sync engine `deviceId` and journal) and the SecureStore prefs to a new phone.
  - Two phones can end up with the same sync device ID, which breaks echo suppression and conflict logic.
  - The restored tokens cannot be decrypted (new Keystore), which leads into APP-14.
- **Fix:** Add `"expo-secure-store"` to plugins (`configureAndroidBackup: true`) and write `dataExtractionRules` that exclude the sync state and session keys, or set `allowBackup=false`. Regenerate the device ID when a restore is detected.
- **Effort:** S

### APP-63: The FileProvider exposes all of the app's files and cache
- **Severity:** P2
- **Where:** `modules/thermal-printer/android/src/main/res/xml/a4_share_paths.xml` (`<files-path path=".">`, `<cache-path path=".">`)
- **What's wrong:** The provider is not exported, so URIs are only granted for files the app shares itself. But any bug that passes the wrong path to `shareFile` grants access to everything.
- **Fix:** Limit the paths to dedicated `share-out/` subfolders.
- **Effort:** S

### APP-64: Deep links accept file paths
- **Severity:** P2
- **Where:** `src/app/extract.tsx:64` and `src/app/id-photos.tsx:50` (`?uri=`); `src/app/canvas/editor.tsx:79` → `lib/canvas/store.ts:45` (`id` used in a file name)
- **What's wrong:** `a4app://extract?uri=file:///data/data/com.a4print.app/...` from any web page makes the app read and OCR its own private file. `canvas/editor?id=../x` reads JSON outside the canvas folder.
- **Fix:** Accept only `content://` URIs from pickers, or files inside the app's own cache or `shared/` folder. Validate `id` against `/^[A-Za-z0-9_-]{1,64}$/`.
- **Effort:** S

### APP-65: Any website in the in-app browser can trigger a print preview
- **Severity:** P2
- **Where:** `src/app/browser.tsx:93-99`
- **What's wrong:** `onMessage` accepts `postMessage` from any page and opens a preview with that HTML (and saves it to Recents).
- **Fix:** Inject a per-load nonce and accept only messages carrying it. Also check `event.nativeEvent.url`.
- **Effort:** S

### APP-66: Google sign-in returns the ID token through a custom scheme
- **Severity:** P2 (only if Google sign-in is turned on)
- **Where:** `src/lib/sync/config.ts:20` (`a4app://auth/callback`); `src/lib/sync/core/google.ts:29-40` (`response_type=id_token`)
- **What's wrong:** Another app can register `a4app://` and receive the ID token. `state` and `nonce` are checked only by this app, so an interceptor gets a token the backend accepts.
- **Fix:** Use an Android App Link (verified https) for the return, or switch to the auth-code flow with PKCE, exchanged by the backend.
- **Effort:** M

### APP-67: Server secrets live in the app root's `.env.local`
- **Severity:** P2
- **Where:** `.env.local` (`DATABASE_URL`, `AWS_SECRET_ACCESS_KEY`, `NEON_REALTIME_SECRET`, `VERCEL_OIDC_TOKEN`)
- **What's wrong:** It is git-ignored and has no `EXPO_PUBLIC_` prefix, so nothing is inlined today. A scan of the 1.13.0 bundle for `sk-`, `AIza`, `AKIA`, `postgres://` and JWTs found nothing. But Expo loads this file in release builds, and one accidental `EXPO_PUBLIC_` rename would ship database credentials.
- **Fix:** Move backend secrets to `backend/.env` (or the Vercel or DigitalOcean env) and keep the app root's env files free of server secrets.
- **Effort:** S

### Security checks that passed
- Access and refresh tokens are in SecureStore (Keystore-backed, `phone-ports.ts:11-15`). AsyncStorage holds only non-secret state.
- The API base is HTTPS (`https://seznik-a4-api-…ondigitalocean.app`, enforced in `config.ts:28-29`).
- Auth and sync requests time out (20 s and 30 s; tools 15 s).
- Logging is minimal: two `console.warn` calls and no personal data.
- The share-out FileProvider is not exported.
- Crash reports stay local until the user shares them.

---

## Suggested order of work

1. **Release pipeline (half a day).**
   - Create the upload key (APP-40).
   - Build the AAB with `A4_RELEASE=1`: updates off and cleartext off (APP-41, APP-60).
   - Add expo-secure-store backup rules (APP-62).
   - Block the unused permissions (APP-4A).
   - Add the second ABI (APP-47).
2. **Policy (1–2 days).**
   - Complete the privacy policy and Data safety (APP-42, APP-43).
   - Add AI response reporting (APP-44).
   - Set up the reviewer account (APP-45).
   - Add Sentry or Crashlytics (APP-46).
3. **Crash and data-loss fixes (1–2 days).**
   - APP-10 image downscaling.
   - APP-11, APP-12, APP-13, APP-14.
   - APP-24 (copy tattoo uploads), APP-25 (bill unsaved guard), APP-61 (share intent hardening).
4. **Product gaps.**
   - APP-20 converters in offline mode.
   - APP-21 the paywall dead end (hide it for v1, or add Play Billing).
   - APP-22 the shop number.
   - APP-23 adding pages in Scan.
5. **UI pass on a 360 dp phone at font scale 1.3.**
   - APP-30 to APP-38.
   - The canvas space and segmented controls go with the canvas redesign.
   - Then the P2 table.
6. **Device verification round.**
   - Every **[device]** item.
   - A tablet or foldable on API 36 (APP-48).
   - Restoring the app from a Google backup (APP-14, APP-62).
