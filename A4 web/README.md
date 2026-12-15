# A4 web

The web version of the Seznik A4 app: the same documents (agreements, bills, resumes, cards, office forms,
kids sheets, ruled paper…) made in the browser, printed through the browser's print dialog or saved as PDF.

## Run

```
cd "A4 web"
npm install
npm run dev        # http://localhost:5180 (also on your Wi-Fi IP, for phones)
npm run build      # type-check + production build into dist/
```

From the project root: `npm run web:a4`.

## How it is built

- Vite + React + TypeScript, React Router, lucide icons.
- **Shared documents.** `@/…` points at the phone app's `src/` (see `vite.config.ts`), so the HTML generators in
  `src/lib/printables`, `src/lib/bills` and `src/constants/store.ts` are used as-is. Change a document once,
  both apps get it. Never value-import phone-only code (react-native, expo, `@/components`, `@/lib/storage`).
- Phone-only helpers the generators need are swapped for web versions in `src/shims/` (aliased in
  `vite.config.ts` and `tsconfig.json`).
- `~/…` is this folder's `src/`.
- `src/components/ui.tsx` has the page building blocks: `EditorPage` (form + live A4 preview + Print / Save PDF),
  fields, `useStoredState` (form values kept in localStorage).
- **Kids, Study and Labels.** `/kids` and `/study` are hubs over the phone app's tool registry
  (`src/lib/tools/registry.ts`: each tool is a list of fields plus a generator). `src/pages/tools/ToolHub.tsx`
  draws the hub and `ToolPage.tsx` turns any registry entry into a form + live A4 preview, so a tool added to the
  registry appears on both apps. Last-used options and "Recently used" are kept by `src/lib/toolStore.ts`.
  `/labels` (`src/pages/business/Labels.tsx`) is the full label tool over `src/lib/printables/labels.ts`.
- Theme: light/dark with the brand tokens in `src/styles.css`; the toggle grows the new theme out of the button
  (View Transitions API), like the phone app's ripple.
- The phone app's tooling ignores this folder (root `tsconfig.json` exclude, `metro.config.js` blockList,
  `eslint.config.js` ignores).

## Printing

Today: browser print dialog (any printer the computer has) and Save as PDF. Direct Bluetooth printing to Seznik
printers from the browser needs the printer protocol in JavaScript; the phone app uses the vendor's Android SDK.

## Account and cloud sync (optional)

The website has two storage modes, the same two the phone app has:

- **This browser only** (the default). Everything is saved in the browser. The site sends nothing anywhere, and the sync code is not even downloaded.
- **Cloud**. Sign in (email + password, Google, or a mobile number) and your saved bills, shop details, Canvas designs, custom tattoos, Kids/Study options and recent prints sync with your account, the phone app and any other browser. See `backend/` for the AWS backend and `backend/API.md` for the contract.

It is switched on by build settings in `.env.local` (copy `.env.example`). With none set, the site has no sync UI and works as before.

How it is put together:

- `src/lib/sync/core/` (shared with the phone, in `../src/lib/sync/core`) does the work: sign-in, the change journal, conflict handling, blobs. The website only supplies browser parts:
  - `lib/sync/webPorts.ts`: storage (refresh token in localStorage, access token in memory), WebCrypto, fetch, image cache (IndexedDB).
  - `lib/sync/webData.ts`: which local records sync, using the same collections and ids as the phone (`bill:<id>`, `tattoo:<id>`, `shop-profile`, `k:a4.tool.v1.<tool>` ...). Form drafts, printer settings, theme and the cart stay on the device.
  - `lib/sync/manager.ts`: one tab (chosen with a Web Lock) talks to the cloud; other tabs pass their changes to it over a BroadcastChannel. Sync runs after edits, every 5 minutes, and when the tab regains focus or the network returns.
  - `lib/sync/status.ts`: the tiny always-loaded part (reads the saved choice). The manager is a lazy chunk, loaded only in Cloud mode or on `/auth/*` and `/account`.
  - `lib/storageEvents.ts`: how the existing stores tell the sync bridge that a key was saved.
- Pages: `/auth` (sign in), `/auth/sign-up`, `/auth/verify`, `/auth/phone`, `/auth/forgot`, `/auth/upload`, `/auth/callback` (Google), `/account` (status, usage, download my data, sign out, delete account). The first-visit choice banner is on the Studio home; the status chip is next to the printer chip.
- Google opens the Cognito hosted page in a pop-up and comes back to `/auth/callback`; register `https://<your site>/auth/callback` as a callback URL on the Cognito app client.

Local test without AWS: `npm run dev:server` in `backend/` (fake accounts on 127.0.0.1:8787), then start the site with `VITE_SYNC_API_URL=http://127.0.0.1:8787 VITE_DEV_USER=alice`.

Limits: refresh tokens live in localStorage (browsers have no keystore), so the site ships no third-party scripts. An open Canvas editor does not live-update from remote changes; reopen the design.
