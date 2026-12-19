# Launch checklist: Seznik A4

Status as of 2026-12-19. **P0** = blocks launch. **P1** = should be done before or right after launch.
**P2** = nice to have. Everything marked "untested on device" was built and checked on a computer or by
automated tests only.

## P0: blocks launch

### Verify on real hardware (nothing below has been confirmed on a printer or a second phone)
- [ ] **A4 true size**: print the test page from Connect, a ruler line must measure 10 cm (the A80 is now
      8 dots/mm; this was 1.5x too big before). Check page pitch, top margin, left/right registration,
      feed after the last page.
- [ ] Print one sheet from each family: a bill, a Kids sheet, a Study sheet, a label sheet, a Canvas page
      with a QR code, a barcode and a photo. Check edges, clipping, and that QR/barcode scan.
- [ ] Label sheet registration on real sticker paper (edge-to-edge layouts 70x37, 105x37, 105x48,
      105x74 are limited by the print head's 1 mm).
- [ ] Other printer families the app claims: TEJ/Y50 page width (still a guess) and the TSPL label
      printers. Remove a family from the list if it cannot be tested.
- [ ] Canvas on a phone: drag, pinch, twist, resize handles, drag from tray, text editing with the
      keyboard, Hindi text, undo/redo, save and reopen.
- [ ] The new dialogs on the phone (focus, keyboard, back button, over the preview screen).
- [ ] Android 12+ Bluetooth permission flow on a phone that has never used the app (fresh install).
- [ ] Phone with an old or small screen and a large-font setting.
- [ ] **32-bit phones**: the build contains only `arm64-v8a` (`android/gradle.properties`). Phones that
      are 32-bit only cannot install it. Decide whether to add `armeabi-v7a` (APK grows).

### Release engineering
- [ ] **Release signing key**: still signed with the debug key. Generate a keystore (`scripts/release/README.md`),
      **back it up in two places** (losing it means you can never update the app), and switch. Existing
      debug-signed installs must be uninstalled once.
- [ ] **Update server**: `app.json` points at a LAN address. For launch choose: no over-the-air updates
      (`A4_RELEASE=1`), or a real HTTPS update host. Never ship plain HTTP.
- [ ] Build a **release AAB** for Play (`bundleRelease`); the APK is for side-loading only.
- [ ] **Crash reporting**: none installed. Add one (Sentry or Firebase Crashlytics) before launch, or
      the first crashes on other people's phones are invisible. Offline mode must not send anything
      without consent; say so in the privacy policy.
- [ ] Remove stray files from the repo root: `hs_err_pid*.log`, `replay_pid*.log`, `icons.html`.
- [ ] A CI job that runs `tsc`, `eslint`, the unit checks and `npm run db:check` on every push.

### Legal and store requirements
- [x] **Privacy policy**, **terms** and **account deletion** pages on the website (`/privacy`, `/terms`,
      `/delete-account`, linked in the footer, from Me > Privacy & terms and from Storage & sync in the app).
- [ ] **You**: fill the placeholders in `A4 web/src/pages/site/Legal.tsx` (company name, address, grievance officer,
      dates, retention days) and have the drafts reviewed (DPDP Act 2023, Play User Data policy). Set
      `EXPO_PUBLIC_WEBSITE_URL` so the app shows the links.
- [ ] Play Store listing: name, short and full description, screenshots, feature graphic, content rating,
      Data Safety form, app category, support email.
- [ ] Check the **vendor printer SDK licence** (`src/A4 SDK`, `src/ThermalPrinterSDK`, `print-sdk.jar` are in
      the repo). If the repo is public, confirm redistribution is allowed.
- [ ] App name: it is "A4 Print" in `app.json` but the brand is Seznik. Decide the store name.

### Website go-live
- [ ] Fill the placeholders: `ANDROID_APP_URL`, `SUPPORT_EMAIL` (`A4 web/src/site.ts`) and
      `STORE_WHATSAPP` and the real prices (`src/constants/store.ts`).
- [ ] Hosting, domain, HTTPS (`backend/.do/website.yaml` sets the single-page app fallback), cache
      headers for hashed assets, a sitemap and `robots.txt`, page titles and social preview images.
- [ ] Direct printing from the browser only works in desktop Chrome/Edge after pairing in the OS; say so
      on the Printers page (done) and test with a real printer.

## P0: backend

Done in code and tested offline (`cd backend && npm test`, `npm run smoke`, `npm run db:check`):
- [x] Node API, worker and migration job; DigitalOcean app spec (`backend/.do/app.yaml`) and website spec
      (`backend/.do/website.yaml`); Dockerfile. Step-by-step runbook: **`backend/DEPLOY.md`**.
- [x] Auth: email + password, Google (ID token check), phone OTP via MSG91 (hidden until configured).
- [x] Email via Resend with HTML templates (codes, password reset, new-device sign-in alert).
- [x] Realtime websocket + polling fallback; plan checks, quotas, rate limits, row-level security.
- [x] Production config validation (refuses to boot with missing/unsafe values and lists them), `/healthz`
      (liveness) and `/readyz` (database), graceful shutdown, structured logs without personal data.
- [x] Migrations run before every deploy, set the `seznik_app` password from `DATABASE_URL` and refuse to finish if
      that role could bypass row-level security. Plans are seeded by the migration.
- [x] `npm run verify:deploy -- <url>`: checks a live deployment (health, CORS, sign-up with a real email code,
      plan gate, websocket through the proxy, two-device sync).
- [x] `node dist/server/admin.js set-plan <email> plus [days]` to grant plans until payments exist.
- [x] Apps: release builds read the API from `.env.production` (phone) / `A4 web/.env.production` (website);
      the free-plan card shows right after sign-in; Storage & sync shows "Cloud: connected to <host>".

Only you can do (in this order, details in `backend/DEPLOY.md`):
- [ ] Buy/choose the domain; decide `yourdomain.in`, `api.yourdomain.in`.
- [ ] Neon project (Mumbai), copy direct + pooled strings, run `npm run migrate` once.
- [ ] Spaces bucket `seznik-a4-blobs` (BLR1) + CORS rule + access key.
- [ ] Resend account, verify the sending domain (DNS records), API key.
- [ ] DigitalOcean: connect the GitHub repo, `doctl apps create --spec backend/.do/app.yaml`, paste the secrets.
- [ ] DNS: CNAME for `api.`, records for the website and Resend.
- [ ] Run `npm run verify:deploy` against the live API, with `--email`.
- [ ] Website build with `VITE_SYNC_API_URL`; phone release build with `.env.production`.
- [ ] Optional: Google OAuth client (Web application) + consent screen.
- [ ] Optional: DLT registration (entity, sender ID `SEZNIK`, OTP template) + MSG91 template id. Start early: it takes
      days to weeks.
- [ ] One full end-to-end test on real devices: sign up on the phone, sync a design to the website and back, delete
      the account.

## P1: should be done soon

- [ ] **Payments**: Razorpay (UPI, subscriptions) for web; Google Play Billing for subscriptions sold
      inside a Play-distributed app. Server decides entitlement; 7 to 14 day offline grace.
- [ ] **Pricing and paywall screens** (`plans` table is ready; prices are blank on purpose).
- [ ] Analytics with consent (which tools are used, where users drop off). Keep it minimal.
- [ ] Onboarding: a first-run tour that gets a new user to a first print in under a minute.
- [ ] Hindi interface (the sheets already print Hindi; app menus and dialogs are English only).
- [ ] Performance on a low-end phone: cold start time, Canvas with 50 elements, a 100-label sheet.
      The APK is 75 MB mostly because of Skia and ML Kit; check install size on Play.
- [ ] Dependency upgrades: `expo-doctor` reports packages 8 patch/minor versions behind. Upgrade in a
      branch, rebuild, retest. Also remove the `metro` symlink override it flags.
- [ ] Canvas leftovers: photos are not kept in web designs after reload, drawn strokes have no eraser,
      the web editor does not live-update from remote changes while open.
- [ ] Accessibility pass: screen reader labels on icon-only buttons, contrast in both themes, touch
      targets of at least 44 px (the Canvas handles are small by design; keep them forgiving).
- [ ] Support: an in-app "Contact us" (WhatsApp and email) and a way to attach logs.
- [ ] A staging environment: second Neon branch + second App Platform app, so releases are tested before
      real users see them.

## P2: later

- [ ] iOS build (Web Bluetooth is not available on iOS; direct printing there needs a different route).
- [ ] Team seats and shared shops (needs an `orgs` table and sharing rules).
- [ ] Template and sticker marketplace; more tattoo flash packs.
- [ ] Silent-push sync while the app is closed; offline queue size limits and a visible outbox.
- [ ] Website: blog/help centre, localisation, a printable-sheet gallery for search traffic.

## Suggested order

1. Hardware verification round (one afternoon with the phone and printer) and fix what it shows.
2. Signing key, update-server decision, crash reporting; fill and review the legal pages.
3. Deploy the backend (`backend/DEPLOY.md`), run `verify:deploy`, build the website and phone with the live API,
   then the end-to-end test on real devices.
4. Payments and paywall.
5. Play Store listing, closed test with 10 to 20 real printer owners, then public launch.
