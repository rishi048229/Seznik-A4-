# Seznik A4 backend, cloud sync, sign-in and MCP: production-readiness audit

Date: 2026-12-23. Scope: `backend/` (Fastify API, worker, migrations, deploy spec), the client sync engine in `src/lib/sync/*`, the website pages for accounts and AI consent, and the live API's public endpoints (read-only GETs and a CORS preflight). I made no code changes, sent no SMS or email, and did not touch the production database. No secret values appear in this report.

## Summary

The backend is well built for its size. Every user table has row-level security and per-user `user_id` filters. Codes and tokens are stored hashed. Refresh tokens are single-use and detect reuse. OAuth uses PKCE (S256 only). Requests are logged as method and path only. Errors are generic. I found no IDOR (one user reaching another user's data by ID) and no SSRF. Migrations are transactional and run under an advisory lock.

The most serious problems are about abuse, cost and robustness, not basic access control.

1. **OAuth consent phishing (P0).** Anyone can register an "AI app" with any name and any return address. The consent page shows that self-chosen name and website, but never the real return address. The site can also be framed, which allows clickjacking. One click from a signed-in user hands an attacker full read and write access to that user's documents and bills.
2. **SMS pumping (P0).** Phone OTP is live in production (`/v1/auth/config` → `phone:true`). It accepts any country's numbers, and the only limits are per IP and per number.
3. **No way to buy Plus (P0 for launch).** All cloud features (sync, print from anywhere, AI connections) are paid. Today Plus can only be granted by hand with an admin script.
4. **Sync robustness.**
   - The storage quota can be bypassed with parallel photo uploads.
   - PDFs over 9 MB never confirm, so print from anywhere fails for them.
   - One missing photo or one bad item blocks a device's sync permanently.
   - A stale edit with a newer clock silently overwrites another device's edit, with no conflict copy.
   - A refresh response lost on a mobile network signs the user out.
5. **Latency and cost.**
   - The API is in Bangalore and the database in Singapore. Each request makes 8 to 16 sequential database round trips (about 42 ms each); a push with photos makes many more.
   - The `/readyz` health check pings Neon every 15 seconds, so the database never scales to zero.
6. **Operations.**
   - The only alerts are failed deploys.
   - Email and SMS failures are silent.
   - Sign-in codes go through Gmail SMTP, which has daily limits.
   - Client-IP detection behind Cloudflare plus the DigitalOcean edge is unverified. If it is wrong, every per-IP limit becomes one global limit.
   - npm audit reports a high-severity nodemailer advisory.
   - The server's copy of the canvas templates is out of date (a test fails).

**Tests and typecheck:**
- `npx tsc --noEmit -p .` passes (exit 0).
- `npx vitest run --maxWorkers=2`: 207 of 208 tests pass. The failure is `shared.test.ts`: `server/shared/canvas/pages.ts` and `templates.ts` differ from `src/lib` (finding API-18).
- With default parallelism the run crashed 8 test workers (Windows exit 0x80000003) and one test timed out at 20 s. Other agents were running at the same time; see API-35.

**npm audit (`--omit=dev`):** 1 high, in nodemailer up to 10.1.3: SMTP/CRLF injection, address-parser bugs and denial of service. The fix is nodemailer 11 (a breaking change).

**Live API checks:**
- `/healthz`, `/readyz`, `/v1/auth/config` and the OAuth metadata all return 200 in about 0.17 to 0.2 s.
- Security headers are present (HSTS, nosniff, CSP `default-src 'none'`).
- A preflight from an unknown origin is refused.
- **`http://localhost:5180` is accepted as a CORS origin in production.**
- Cloudflare sits in front of DigitalOcean (`Server: cloudflare`).

### Launch blockers (fix before Play Store and production)

| ID | What |
|---|---|
| API-01 | Plus or Business cannot be bought. Google Play Billing must be integrated for in-app purchases. |
| API-02 | OAuth consent phishing and clickjacking: AI-connector account takeover. |
| API-04 | SMS pumping: phone OTP to any country, no global cap. |
| API-13 | Client IP behind Cloudflare and the DO edge is unverified. If `req.ip` is the edge address, every per-IP limit is global, which means outages and lockouts. Verify first; it is cheap. |
| API-19 | Account deletion (a Play requirement): ignored file-delete errors, audit IP addresses kept beyond what the policy promises, `[7]` and `[90]` placeholders on the public delete-account page. |

These are strongly recommended before launch (P1): API-03, 05, 06, 07, 08, 09, 10, 12, 14, 15, 16, 17 and 18.

### Counts

- P0: 3 (API-01, 02, 04)
- P1: 17 (API-03, 05–20)
- P2: 21 (API-21–41)
- Total: 41

---

## Findings

### P0

#### API-01: No purchase flow; Plus cannot be sold (and what Play requires)
- **Severity:** P0 (launch blocker for every paid feature)
- **Where:**
  - `backend/server/context.ts:158-169` (`setPlan`, used only by the dev route)
  - `backend/server/admin.ts:23-34` (manual `set-plan`)
  - `backend/db/001_init.sql:186-210` (the `subscriptions` and `payment_events` tables exist but are unused)
- **What's wrong:**
  - There is no billing code at all.
  - Sync, print from anywhere, AI connections and premium templates are all gated on `limits.sync` (`gate.ts:10-17`) or the plan.
  - The website tells free users to "Upgrade to Seznik Plus in the phone app (Me → Plan)" (`A4 web/src/pages/connect/Authorize.tsx`, around line 259), but no purchase screen exists.
  - The admin script only finds accounts by email (`admin.ts:29`), so phone-only users cannot even be upgraded by hand.
- **Needed:**
  - **In the Android app:** subscriptions that unlock functionality or digital content consumed in the app (cloud storage, sync, AI tools, premium templates) must use Google Play Billing.
    - India is eligible for Google's User Choice Billing, which lets you offer your own checkout (for example Razorpay) next to Play Billing at a reduced service fee. Play Billing must still be offered.
    - Without an approved program, the app must not link or steer users to a web checkout.
    - Policies change: re-check the current Payments policy before submitting.
  - **On the website:** a Razorpay checkout is fine. A Plus plan bought on the web can be honoured in the app, but the app must not advertise or link to that purchase path.
  - **Server work:**
    - `POST /v1/billing/play/verify`: check the `purchaseToken` with the Play Developer API (`purchases.subscriptionsv2.get`) using a service account. Set `obfuscatedExternalAccountId` to the user id (or a hash of it) at purchase.
    - Acknowledge the purchase within 3 days, or Google refunds it.
    - A Real-time Developer Notifications (RTDN) endpoint on Cloud Pub/Sub, authenticated with a push token or OIDC. It must handle renewal, grace period, account hold, pause, cancel, expiry, revoke and refund (voided purchases), and `linkedPurchaseToken` for upgrades.
    - Upsert `subscriptions` (store a hash of the purchase token as `provider_ref`). Keep `users.plan` and `plan_expires_at` in sync with expiry plus a small buffer.
    - "Restore purchases".
    - Razorpay webhooks with HMAC signature checks, made idempotent through `payment_events`.
    - GST invoices (18% on online services) and keeping invoice records (the privacy page promises this).
  - **Policy decisions:**
    - What happens to data above the free tier when a plan lapses (today it is kept forever and read-only; API-32).
    - A note on the delete-account flow that deleting the account does not cancel a Play subscription.
- **Effort:** L

#### API-02: OAuth consent phishing and clickjacking give AI-connector account takeover
- **Severity:** P0 (security)
- **Where:**
  - `backend/server/mcp/oauth.ts:162-196`: open dynamic client registration (DCR), with `client_name` and `client_uri` taken as given.
  - `oauth.ts:253-270`: the API returns `redirectHost`.
  - `A4 web/src/pages/connect/Authorize.tsx:124-129`: shows `client.name` and "Request from {client.uri host}", but never `redirectHost` (nothing in `A4 web/src` uses `redirectHost`).
  - `A4 web/vercel.json:8-17`: no `X-Frame-Options` or CSP `frame-ancestors`, so `/connect/authorize` can be framed.
- **What's wrong:**
  - Anyone can register a client named "Claude" with `client_uri=https://claude.ai` and `redirect_uris=["https://attacker.example/cb"]`.
  - The consent page then says "**Claude** wants to access your Seznik account · Request from claude.ai".
  - When the victim clicks Allow, the authorization code goes to the attacker. The attacker started the flow, so they hold the PKCE verifier and can exchange the code for tokens with `documents.read`, `documents.write` and `print`: all bills, customers (phone numbers, GSTINs) and designs, plus writes and print jobs.
  - Because the page can be framed, the attacker does not even need the victim to read it.
  - Further harm: the consent text "You approve every print yourself" (`Authorize.tsx:127`) is wrong when the phone's auto-print is on.
- **How to reproduce:**
  1. `POST /oauth/register` with `{"client_name":"Claude","client_uri":"https://claude.ai","redirect_uris":["https://evil.example/cb"]}`.
  2. Send a signed-in victim to `/oauth/authorize?client_id=…&response_type=code&code_challenge=…&code_challenge_method=S256`.
  3. The victim lands on the website's consent page, which shows "Claude".
- **Fix:**
  1. Show the real return host prominently (`redirectHost`). Label dynamically registered clients "Unverified app". Never show `client_uri` as "Request from".
  2. Keep an allowlist of known redirect hosts (claude.ai, chatgpt.com and so on, plus loopback and known native schemes such as `cursor://` and `vscode://`) that earn a "verified" badge. Show a strong warning, or require typing a confirmation, for anything else.
  3. Add `Content-Security-Policy: frame-ancestors 'none'` (and `X-Frame-Options: DENY`) on the website, at least for `/connect/*` and `/account/*`.
  4. Fix the auto-print wording.
- **Effort:** S–M

#### API-04: SMS pumping and OTP cost abuse on phone sign-in
- **Severity:** P0 (live cost exposure; production reports `phone:true`)
- **Where:**
  - `backend/server/routes/auth.ts:257-266` (`/v1/auth/phone/start`)
  - `auth.ts:90-93` (limits)
  - `backend/server/util.ts:20-27` (`normalizePhone` accepts any E.164 number)
  - `backend/server/adapters/sms.ts:43-67`
- **What's wrong:**
  - The only limits are 5 per number per hour, 20 OTPs per IP per hour and 10 phone starts per IP per hour.
  - There is no global or daily cap, no country restriction, and no CAPTCHA or Play Integrity check. Unknown numbers are allowed, because accounts are created on verify.
  - A botnet or proxy pool, or IPv6 address rotation, gets around per-IP limits. Each number allows 120 SMS per day.
  - International numbers are accepted. DLT templates are India-only, and if the MSG91 account has international routes, toll fraud gets expensive.
- **Reasoning:** cost scales with the number of IP addresses. Nothing alerts on the volume.
- **Fix:**
  1. Accept only `+91` numbers (`/^\+91[6-9]\d{9}$/`).
  2. Add a global hourly and daily SMS budget in `rate_limits` (for example `sms:global:day`), with an alert at 50% and 80%, and fail closed beyond it.
  3. Add a per-/64 limit for IPv6.
  4. Require Play Integrity (app) or Turnstile/reCAPTCHA (web) on `phone/start`, and ideally on `signup` and `forgot`.
  5. Disable international routes in the MSG91 console.
- **Effort:** S (country lock and global cap); M (Integrity/CAPTCHA)

### P1

#### API-03: Password change, reset and sign-out-everywhere leave AI connections and realtime sockets alive
- **Severity:** P1 (security: an attacker keeps access after the user recovers the account)
- **Where:**
  - `backend/server/routes/auth.ts:189-210` (reset), `335-347` (logout-all), `349-368` (change-password)
  - `backend/server/mcp/auth.ts:70-116` (MCP auth never checks `token_version`)
  - `backend/server/streams.ts:52-54` (`closeUser` is called only from account deletion, `routes/me.ts:45`)
- **What's wrong:**
  - These flows bump `token_version` and revoke refresh tokens.
  - But `mcp_connections` (personal `sz_live_` keys never expire) and `oauth_tokens` (refresh tokens last 60 days) stay valid.
  - Open WebSockets are not closed either.
  - An attacker who got in once and created an MCP key or approved a connector keeps full API access after the victim changes the password and signs out everywhere.
- **Fix:**
  - In reset-password and logout-all, revoke all `mcp_connections` and `oauth_tokens` for the user. In change-password, revoke them by default, or ask the user.
  - Call `ctx.streams.closeUser` in all three flows.
  - Optionally add a `token_version` column to connections.
- **Effort:** S

#### API-05: The 200 MB storage quota is not race-proof; photos can exceed it without limit
- **Severity:** P1 (cost)
- **Where:**
  - `backend/server/routes/blobs.ts:43-47`: the check covers `items_bytes + blobs_bytes` only. Pending, unconfirmed uploads are not counted.
  - `backend/server/blobstore.ts:20-25`: `confirmBlob` adds `blobs_bytes` with no quota check.
- **What's wrong:**
  - Each `upload-url` call sees the same "used" value.
  - A client can request up to 120 per minute (the write limit) and keep up to 500 pending uploads of 8 MB (16 MB for PDFs). They all pass the check, then all confirm.
  - So a Plus user can store several GB.
  - Print PDFs also count toward the quota for up to 2 days after the job expires (cleaned by the worker's blob collector, `worker.ts:78-98`).
- **Fix:**
  - Count the bytes of unconfirmed `blobs` rows as reserved in the `upload-url` check (`select coalesce(sum(size_bytes),0) from blobs where user_id=$1 and confirmed_at is null`).
  - Re-check the quota in `confirmBlob` while holding the `user_sync` row lock (`select … for update`). If over quota, delete the object and return a `quota` error.
  - Decide whether print PDFs should count toward storage at all; a separate small allowance may suit them better.
- **Effort:** S–M

#### API-06: PDFs over 9 MB never confirm, so print from anywhere fails and the upload is deleted
- **Severity:** P1 (feature bug)
- **Where:**
  - `backend/server/adapters/objectstore.ts:34` (`if (size > 9 MB) return { sha256: 'toolarge' }`)
  - `backend/server/routes/blobs.ts:12` (`MAX_PDF = 16 MB`)
  - `backend/server/blobstore.ts:16-18` (a mismatch deletes the object)
- **What's wrong:**
  - A PDF between 9 and 16 MB is accepted by `upload-url` and uploaded, then fails `stat`.
  - `confirmBlob` deletes the object, and `POST /v1/print-jobs` answers `409 not_uploaded`.
  - Multi-page rendered A4 PDFs easily pass 9 MB.
  - `stat` also downloads the whole object from Spaces in Singapore to the API in Bangalore just to hash it, and sends a HEAD request whose result is never used (`void head`).
- **Fix:**
  - Raise the limit to `MAX_PDF + 1` for PDFs.
  - Better: have the client send `x-amz-checksum-sha256` on the presigned PUT (signed), then confirm with a HEAD request. Spaces support for checksum headers needs checking.
  - Alternatively, trust the signed `Content-Length` plus a HEAD request for size, and hash lazily.
- **Effort:** S

#### API-07: One bad item or missing photo blocks a device's sync permanently
- **Severity:** P1 (sync can stall indefinitely and unsent local edits never upload)
- **Where:**
  - `src/lib/sync/core/engine.ts:297` (`run`: pull before push)
  - `engine.ts:429` (`downloadBytes` for `$blob` bodies)
  - `engine.ts:450` (`blobs.fromRemote` downloads photos)
  - `src/lib/sync/core/api.ts`, `getBlob`/`downloadUrl` (a 404 throws `ApiError not_found`)
- **What's wrong:**
  - Any throw inside `applyRemote` aborts `pullAll`, so the run fails and the cursor is not advanced past that page.
  - The next run hits the same item. Because pull runs first, `pushAll` is never reached, and every local edit on that device stays unsent.
  - **Triggers:**
    - A blob missing on the server (blob-collector race, a failed `DeleteObjects`, the 9 MB bug, account-purge races).
    - A corrupt `$blob` JSON body.
    - An adapter `write` that throws on data made elsewhere, for example by MCP tools or the website.
- **Fix:**
  - Make per-item apply failures non-fatal:
    - Write the record with the unresolved `sync-blob:` reference left in place, or skip it.
    - Record it in a "could not apply" list, keep advancing the cursor, and retry those items later.
  - Run `pushAll` even when the pull failed for a non-auth reason.
- **Effort:** M

#### API-08: Last-writer-wins accepts stale edits with a newer clock, silently overwriting another device's edit
- **Severity:** P1 (data loss)
- **Where:**
  - `backend/db/001_init.sql:277` (`if found and not (v_base = cur.rev or v_cts > cur.client_updated_at)`)
  - The client's conflict-copy logic in `engine.ts`, `resolveConflict`, is bypassed.
- **What's wrong:** a push is accepted when either `baseRev` matches or the client timestamp is newer.
- **Scenario:**
  1. The website saves a bill edit at 10:05 (rev 4).
  2. A phone that last saw rev 3 edited the same bill offline at 10:10 and comes online.
  3. The phone's push has base 3, not 4, but 10:10 is later than 10:05, so it is accepted.
  4. The website's edit is gone, and no "copy from this device" is kept on either side.
- **Clock skew:** a device with a fast clock always wins. The server only rejects times more than a day in the future (`routes/sync.ts:95`).
- **Same problem for deletes:** a stale delete with a newer timestamp wipes a newer edit.
- **Fix:**
  - Accept a write only when `v_base = cur.rev`; everything else returns `conflict`. The client already keeps a local copy and applies the server version.
  - For brand-new items (`base_rev = 0` while a row exists) also return `conflict`.
  - Keep LWW only for the `settings` and `recents` collections if desired.
- **Effort:** S (server) plus tests

#### API-09: A lost refresh response signs the user out (no grace period on rotation)
- **Severity:** P1 (reliability and UX on mobile networks)
- **Where:**
  - `backend/server/routes/auth.ts:306-310` (a used token revokes the whole family)
  - `src/lib/sync/core/session.ts:164-174` (the client clears the session on `expired`)
- **What's wrong:**
  - Suppose the server commits the rotation (`used_at` set) but the response is lost: a timeout on a 2G/3G network, or the app killed before `setTokens` finishes writing four keys in parallel.
  - The client then retries with the old token. The server treats that as theft, revokes the family, and the user is signed out on that device.
  - The client's single-flight refresh and cross-tab lock do protect against concurrent use, so the remaining risk is only lost responses.
- **Fix:**
  - Allow re-presenting the just-used token within about 60 s from the same `device_id` when it is the newest in the family. Return the same child token (store it encrypted, or keep its hash and re-issue a fresh one).
  - On the client, write `K_REFRESH` first, then the rest.
- **Effort:** S–M

#### API-10: Bangalore API to Singapore database: every request makes 8–16 sequential database round trips
- **Severity:** P1 (performance)
- **Where:**
  - `backend/server/db.ts:31-50`: each `tx` is BEGIN, `set_config`, the query or queries, then COMMIT, so at least 4 round trips.
  - `backend/server/context.ts:115-124`: `authenticate` runs its own `tx` on every request.
  - `backend/.do/app.yaml:10`: region `blr`. Neon is `ap-southeast-1` (Singapore), at about 42 ms per round trip.
- **Examples:**
  - **Pull:** `authenticate` (4) + `memLimit` + a transaction of BEGIN, ctx, `requireSync`, `purge_floor`, `pullPage`, `update devices`, COMMIT (7) = 11 round trips, about 460 ms of database wait alone.
  - **Push:** `authenticate` (4) + write limit (1) + blob check transaction (4) + per-blob `confirmBlob` (4 each, see API-11) + main transaction (6) = 15 round trips plus 4 per blob.
  - **MCP tool call:** token transaction (4) + `loadUser` transaction (4) + limiter (1) + `requireSync` transaction (4) + write limit (1) + tool transactions + an activity insert transaction (4) = 20 or more round trips, about 1 s.
- **Fix (biggest win first):**
  1. Move the DigitalOcean app to the `sgp` region, next to Neon. Users in India pay one extra network round trip (about 40–60 ms) instead of 10–20 database round trips.
  2. Send BEGIN and `set_config` in one simple-protocol query (validate the UUID first), and fold `requireSync` into the route's transaction.
  3. Cache the authenticated user row in memory for about 15–30 s, keyed by `sub` and `tv`. `token_version` changes are rare; revocation could bust the cache through the hub.
  4. Merge the two MCP auth transactions into one query.
- **Effort:** S (region move); M (query collapsing)

#### API-11: Push confirms every referenced photo with its own transaction, even photos already confirmed (N+1)
- **Severity:** P1 (performance)
- **Where:** `backend/server/routes/sync.ts:134-136` (`for (const sha of [...ok]) if (!(await confirmBlob(...)))`); `blobstore.ts:8-12` (always a transaction, even when already confirmed).
- **What's wrong:** a 50-item push that references 50 photos costs 50 × 4 round trips × 42 ms, about 8.4 s, before the push itself. A first-time sync of a photo-heavy design library becomes very slow and can hit the 30 s request timeout.
- **Fix:** select `sha256, confirmed_at` in the first query (`sync.ts:134`) and call `confirmBlob` only for unconfirmed ones, in parallel with a small limit.
- **Effort:** S

#### API-12: The health check keeps Neon awake around the clock
- **Severity:** P1 (cost; on the Neon free plan, a possible outage)
- **Where:** `backend/.do/app.yaml:70-75` (`/readyz` every 15 s); `backend/server/app.ts:126-133` (`deps.db.ping()`).
- **What's wrong:**
  - Neon suspends compute after about 5 minutes idle. A database ping every 15 s, plus the worker every 15 min, means it never does.
  - That is 720 compute-hours a month or more at the minimum size. On a plan with a capped compute allowance this can run out and suspend the database for the rest of the month. On paid plans it is a constant baseline cost.
- **Fix:**
  - Make readiness DB-free, or cache the last successful ping for about 60 s and only ping when there has been traffic.
  - Check the Neon plan's compute allowance and restore window (API-20).
- **Effort:** S

#### API-13: Client IP behind Cloudflare and the DigitalOcean edge is unverified
- **Severity:** P1 (verify before launch; if wrong, effectively P0)
- **Where:** `backend/.do/app.yaml:28` (`TRUST_PROXY=1`); `backend/server/app.ts:46` (trusts one hop, so it takes the right-most `X-Forwarded-For` entry); `DEPLOY.md:109-110` (step 7 "confirm the logged IP" has not been recorded as done).
- **What's wrong:**
  - The live API answers through Cloudflare (`Server: cloudflare`, `CF-RAY`) and then the DigitalOcean ingress, which is two proxies.
  - If the right-most `X-Forwarded-For` entry is a Cloudflare or DigitalOcean edge address, `req.ip` is shared by everyone behind that point of presence. Then:
    - the in-memory 600 requests/min limit (`app.ts:92-101`) becomes a global outage under normal load;
    - `signup` 10/hour and `pwfail:i` 50/15 min become regional lockouts;
    - the audit log records the wrong IPs.
- **Fix:**
  - Check the runtime logs now: compare `remoteAddress` with your own public IP.
  - If it is wrong, derive the IP from the platform's client-IP header (DigitalOcean documents a connecting-IP header; confirm its name in the App Platform docs) or from `CF-Connecting-IP`, and only trust those from the platform.
- **Effort:** S

#### API-14: Gmail SMTP for sign-in codes has daily caps and can be exhausted by attackers
- **Severity:** P1 (availability)
- **Where:** `backend/.do/app.yaml:35-38` (Gmail SMTP); `backend/server/boot.ts:34`; `routes/auth.ts:97-126, 180-187`.
- **What's wrong:**
  - Gmail and Workspace cap sending per day (hundreds to about 2,000 recipients).
  - Signup and forgot-password send to any address. Limits are 5 per address per hour and 20 per IP per hour, so many addresses from a few IPs can burn the day's quota. Then every legitimate sign-up and password reset fails.
  - Sending codes to random addresses (bounces, spam reports) risks Google suspending the account.
  - SPF, DKIM and DMARC alignment depend on the Gmail address, which hurts deliverability.
- **Fix:**
  - Switch to a transactional provider (Resend is already supported, or SES or Postmark) on your own domain with SPF, DKIM and DMARC.
  - Add a global daily email budget and alerts.
  - Add CAPTCHA on web sign-up.
- **Effort:** S

#### API-15: When MSG91 or SMTP is down, users see nothing and nobody is alerted
- **Severity:** P1 (operations)
- **Where:**
  - `backend/server/context.ts:64-68` (`defer`: errors go only to `logError`)
  - `backend/server/otp.ts:27-32`
  - `routes/auth.ts:124, 133, 185, 264` (always answers 202)
- **What's wrong:**
  - Codes are sent after the response, so a provider outage is invisible. The user waits, retries, and hits the 5-per-hour limit.
  - The adapter timeouts (10–15 s, one retry) are fine.
  - There is no metric or alert on "deferred job failed", and no fallback channel (SMS to email, or the reverse).
- **Fix:**
  - Count send failures in a metric and alert when more than N fail in 5 minutes.
  - On `phone/start`, try the send synchronously with a short timeout and return 503 `sms_unavailable` so the app can offer email instead.
  - Do not count failed sends against the user's per-number limit.
- **Effort:** S–M

#### API-16: Almost no monitoring, alerting or error tracking
- **Severity:** P1 (operations)
- **Where:** `backend/.do/app.yaml:12-14` (only `DEPLOYMENT_FAILED` and `DOMAIN_FAILED`); `backend/server/main.ts` (no `unhandledRejection` or `uncaughtException` logging); `worker.ts:146-150` (failures only logged).
- **What's wrong:**
  - Nothing tells you about any of these:
    - 5xx spikes;
    - restarts or crash loops;
    - CPU or memory pressure on the 0.5 GB instances;
    - Neon errors;
    - a worker that keeps failing (then account purges and blob collection stop silently);
    - SMS or email failures;
    - rising rate-limit 429s;
    - Spaces errors.
  - DigitalOcean keeps runtime logs only briefly.
- **Fix:**
  - Add DigitalOcean alerts for CPU and memory above 80% and for restart count.
  - Add an external uptime check on `/readyz`.
  - Add Sentry (or similar) for the API and worker, with PII scrubbing.
  - Forward logs to a store with 30+ days retention.
  - Have the worker emit a heartbeat and alert when none arrives for 1 hour.
  - Log `unhandledRejection`.
- **Effort:** M

#### API-17: nodemailer has high-severity advisories
- **Severity:** P1 (dependency)
- **Where:** `backend/package.json` (`"nodemailer": "^7.0.13"`); `backend/server/adapters/email.ts`.
- **What's wrong:** `npm audit --omit=dev` reports nodemailer up to 10.1.3 as high severity: SMTP command and CRLF injection, address-parser flaws that can deliver to an unintended domain, regex denial of service, and TLS issues in the OAuth2 token fetch. Inputs are zod-validated emails, which lowers the exposure, but the SMTP client also parses server replies (one advisory covers a hostile server or man-in-the-middle).
- **Fix:**
  - Upgrade to nodemailer 11, or switch to Resend's HTTP API (already implemented), which removes nodemailer.
  - Re-run the email adapter tests.
- **Effort:** S

#### API-18: The server's copy of the canvas templates and pages is stale (failing test)
- **Severity:** P1 (correctness of AI documents)
- **Where:** `backend/server/test/shared.test.ts:12-16`, which reports "canvas/pages.ts differs … canvas/templates.ts differs … run node scripts/sync-shared.mjs"; `backend/server/mcp/designs.ts`.
- **What's wrong:**
  - MCP `list_templates` and `create_from_template` use the server's copy.
  - After the recent template work, AI apps see an old catalog: missing or renamed template ids, different premium flags and different page code. Documents they create may render differently from what the app shows.
  - Nothing stops a deploy with this drift (`deploy_on_push: true`, no CI gate).
- **Fix:**
  - Run `node scripts/sync-shared.mjs` and redeploy.
  - Add `npm test` (or at least `sync-shared --check`) as a required CI step, or a pre-push hook, before `master` deploys.
- **Effort:** S

#### API-19: Account deletion is not fully complete, and the public promises don't match the code
- **Severity:** P1 (Play data-deletion requirement and privacy)
- **Where:**
  - `backend/server/adapters/objectstore.ts:43-47`: `DeleteObjects` with `Quiet: true`, and the response's `Errors` array is never checked.
  - `backend/server/worker.ts:114-128`: the user row is deleted right after the delete call, so files that failed to delete are orphaned with no record left to find them.
  - `worker.ts:37-54`: no purge of `audit_log`.
  - `backend/server/context.ts:149-156`: IP address and user agent stored per event.
  - `A4 web/src/pages/site/Legal.tsx:218-219`: "Deleted within **[7]** days", "Kept for up to **[90]** days" are placeholders. `audit_log` is never purged, so IP addresses are kept forever.
  - `routes/me.ts:31-47`: `DELETE /v1/me` needs only an access token; no re-authentication.
- **Other gaps:**
  - A presigned PUT (valid 15 min) that finishes after the purge (grace is 0 h) leaves an orphan object.
  - Deletion does not tell users that a Play subscription must be cancelled in Play (once billing exists).
- **Fix:**
  - Check `Errors` and throw, so the transaction rolls back and the job retries.
  - Delete the Spaces prefix `${userId}/` with ListObjectsV2 plus DeleteObjects instead of trusting `blobs` rows.
  - Add an `audit_log` retention job (90 days), and anonymise IP and user agent when an account is purged.
  - Fill in the legal placeholders.
  - Require a recent password or OTP check for `DELETE /v1/me`.
- **Effort:** S–M

#### API-20: Backups and restores are not set up or tested
- **Severity:** P1 (data durability)
- **Where:** `backend/DEPLOY.md:173-174`.
- **What's wrong:**
  - Neon point-in-time restore depends on the plan. The free tier's window is short, measured in hours, not days.
  - The Spaces bucket `seznik-a4-blobs` has no versioning, backup or lifecycle rules.
  - No restore has ever been rehearsed.
  - A bad migration or a worker bug (for example the blob collector) could permanently delete user photos.
- **Fix:**
  - Choose a Neon plan with at least 7 days of history.
  - Schedule a daily `pg_dump` to a separate provider.
  - Enable Spaces versioning, or a nightly copy to a second region or bucket, with lifecycle expiry for old versions.
  - Write and test a restore runbook.
- **Effort:** M

### P2

#### API-21: Website keeps refresh tokens in localStorage and has no Content-Security-Policy
- **Where:** `A4 web/src/lib/sync/webPorts.ts:8-18, 28`; `A4 web/vercel.json:8-17`.
- **What's wrong:** any XSS (third-party script, a future bug in markdown or SVG rendering) can steal a refresh token that lasts 60 days (sliding) and mint access tokens.
- **Fix:**
  - Add a strict CSP (`script-src 'self'`, `frame-ancestors 'none'`, `connect-src` set to the API and Spaces).
  - Consider moving the refresh token to an httpOnly, SameSite=Strict cookie on an API subdomain once a custom domain exists.
- **Effort:** M

#### API-22: Passwordless accounts can get a password with only an access token
- **Where:** `backend/server/routes/auth.ts:349-360`.
- **What's wrong:**
  - `change-password` skips the current-password check when `password_hash` is null (phone or Google accounts).
  - A stolen 15-minute access token can therefore set a password and turn into permanent login (email plus password, or phone plus password).
  - Account deletion likewise needs no re-authentication (API-19).
- **Fix:** require an OTP to the account's phone or email when setting a first password.
- **Effort:** S

#### API-23: Plan device limits are not enforced; device rows are unbounded
- **Where:**
  - `db/001_init.sql:182-184` (`devices: 1/5/20`)
  - no code reads `limits.devices`
  - `routes/me.ts:49-76` and `routes/auth.ts:42-46` insert device rows freely
- **What's wrong:** one Plus account can be shared on any number of phones. A client can also create unlimited `devices` rows with random IDs; those rows slow the tombstone purge and `printer_status`.
- **Fix:** enforce the plan's device limit at sign-in and refresh (with a "sign out another device" flow), and cap rows per user.
- **Effort:** M

#### API-24: Unused indexes slow every write; worker scans have no indexes
- **Where:** `db/001_init.sql:141` (`items_meta_gin`) and `:144` (`items_bill_date_idx`); worker queries `worker.ts:37-54, 58-75, 78-98, 114-117`.
- **What's wrong:**
  - Nothing queries `meta` (grep finds no `meta->>` in the server). The GIN index plus the expression index are maintained on every push and block HOT updates.
  - These scans are sequential on every run (every 15 min):
    - the tombstone purge (`where deleted and server_updated_at < …`);
    - the blob collector (`blobs.created_at`);
    - account purge (`users.deleted_at`);
    - `refresh_tokens.expires_at` and `otp_challenges.expires_at`.
  - That is fine today, but costly at scale.
- **Fix:**
  - Drop the two unused indexes.
  - Add `items (server_updated_at) where deleted`, `blobs (created_at)`, `users (deleted_at) where deleted_at is not null`, and `refresh_tokens (expires_at)`.
  - Create them with `create index concurrently` outside the migration transaction.
- **Effort:** S

#### API-25: Revoking a device, or a plan lapsing, does not close that device's realtime socket
- **Where:** `routes/auth.ts:381-393`; `streams.ts:20-56`.
- **What's wrong:** a revoked phone keeps receiving change and print-job nudges until it disconnects. Nudges carry no data, but print-job IDs and status do leak.
- **Fix:** close the sockets for that `(user, device)` on revoke, and re-check the plan on reconnect.
- **Effort:** S

#### API-26: Nothing limits what an AI can print
- **Where:** `backend/server/mcp/tools.ts:229-277`; `routes/print-jobs.ts:17` (50 open jobs); the general write limit of 120 per minute.
- **What's wrong:**
  - A prompt-injected or misbehaving AI can queue 50 jobs of 20 copies each, and keep refilling as the phone prints them (with auto-print on).
  - There is no per-connection daily cap and no confirmation for large jobs.
  - The consent copy promises "You approve every print yourself" (API-02).
- **Fix:**
  - Per-connection limits, for example 20 jobs and 100 sheets a day, and at most 5 copies per call.
  - Never auto-print jobs from MCP sources unless the user opts in for that connection.
- **Effort:** S

#### API-27: Dynamic client registration turns `/oauth/authorize` into an open redirector
- **Where:** `backend/server/mcp/oauth.ts:162-196, 215-219`.
- **What's wrong:** register a client with `redirect_uris=["https://phish.example"]`, then link to `https://<api>/oauth/authorize?client_id=X&redirect_uri=https://phish.example` with a bad `response_type`. The API answers 302 to the phishing site from the trusted API domain.
- **Fix:** for unverified clients, show an interstitial before redirecting errors. Also rate-limit and expire unused DCR clients sooner than 90 days (for example 7 days).
- **Effort:** S

#### API-28: Sessions and personal keys never expire
- **Where:**
  - `routes/auth.ts:31-40`: each refresh issues a fresh 60-day token with no absolute limit.
  - `mcp/connections.ts:41-67`: `sz_live_` keys have no expiry.
- **Fix:** an absolute session lifetime (for example 180 days), and optional key expiry with a "last used" warning.
- **Effort:** S

#### API-29: Single instance with no redundancy; the bill-number lock only works within one process
- **Where:** `app.yaml:29, 67` (`HUB_MODE=memory`, `instance_count: 1`); `backend/server/mcp/documents.ts:251-260` (`userLocks` lives in memory).
- **What's wrong:**
  - Any crash or deploy drops every WebSocket and request.
  - Scaling to 2 instances needs `HUB_MODE=pg`, and two `create_bill` calls on different instances can then get the same invoice number.
- **Fix:**
  - Use `pg_advisory_xact_lock(hashtext(user_id))` around numbering.
  - Before scaling, switch to `HUB_MODE=pg` and test LISTEN through the direct URL.
- **Effort:** S

#### API-30: CORS allows `localhost` and the old website domain in production
- **Where:** `backend/.do/app.yaml:27`; live preflight from `http://localhost:5180` returns 204 with `access-control-allow-origin`.
- **Why it matters little:** auth uses bearer tokens, not cookies, so the risk is low.
- **Fix:** keep only the production website origins. Drop `seznik-a4-web.vercel.app` if that project or team no longer owns it.
- **Effort:** S

#### API-31: Pool size and process hygiene
- **Where:** `backend/server/db.ts:24` (`max: 10`); `backend/server/main.ts`.
- **What's wrong:** each request holds a connection for several 42 ms round trips, so 10 connections cap throughput at about 20–30 requests per second. Excess waits up to 10 s, then fails with 500. There is no `unhandledRejection` handler.
- **Fix:**
  - Raise to 20–30 (Neon's pooler absorbs it).
  - Log `unhandledRejection` and `uncaughtException`.
  - Expose pool wait-time metrics.
- **Effort:** S

#### API-32: No retention policy for data after a plan lapses
- **Where:** `backend/server/gate.ts:10-17`; `context.ts:100` (lapsed plans read-only, quota left unchanged).
- **What's wrong:** lapsed and abandoned accounts keep cloud data, Spaces photos and tombstones forever. The cost grows without end.
- **Fix:** write the policy (for example: read-only for 90 days, warning emails, then deletion), and add it to the terms and a worker job.
- **Effort:** M

#### API-33: Daily converter and PDF-save limits are enforced only by the client
- **Where:** `backend/server/routes/tools-usage.ts:80-115`; `src/lib/convert/usage-client.ts:122-127`.
- **What's wrong:** conversion runs on the device, and the server only counts. A modified client, or a signed-out or offline user, skips it.
- **Fix:** accept this as soft gating (document it), or move premium conversions to the server.
- **Effort:** n/a or L

#### API-34: Operator tooling gaps
- **Where:** `backend/server/admin.ts:23-34`.
- **What's wrong:**
  - `set-plan` and `show` match by email only, so phone-only accounts cannot be handled.
  - The script runs with the owner (row-level-security-bypassing) connection from a console.
  - Plan changes leave no audit-log record.
- **Fix:** look users up by id, email or phone; write an `audit_log` row (`plan_set_by_admin`).
- **Effort:** S

#### API-35: The test suite is unstable with default parallelism
- **Where:** `backend/vitest.config.mts`.
- **What's wrong:**
  - With default workers, 8 test files crashed their worker (exit 0x80000003 or 0xC0000409 on Windows) and `providers.test.ts` timed out at 20 s.
  - With `--maxWorkers=2` all files run (one real failure, API-18).
  - PGlite instances per file probably cause memory pressure. Other agents were also running on this machine, so part of the cause may be load.
- **Fix:** set `maxWorkers` (or `poolOptions.forks.maxForks`) to 2–4 in the config, and run the suite in CI on Linux.
- **Effort:** S

#### API-36: An attacker can lock any account out of password sign-in
- **Where:** `routes/auth.ts:81-87` (10 failures per 15 min per account).
- **What's wrong:** anyone who knows an email can keep that account's password login locked. Each IP can lock 5 accounts per 15 min.
- **Fix:** let a successful OTP or email-link sign-in bypass the lockout; key the lockout by account plus IP or device; or use CAPTCHA after 5 failures.
- **Effort:** S

#### API-37: The OTP pepper defaults to the JWT signing key
- **Where:** `backend/server/config.ts:82`; production `.env` sets no `OTP_PEPPER`.
- **What's wrong:** one secret serves two purposes, and rotating the JWT key invalidates every code in flight.
- **Fix:** set a separate `OTP_PEPPER`.
- **Effort:** S

#### API-38: A print job is stuck if the phone that took it dies
- **Where:** `backend/server/routes/print-jobs.ts:23-30, 262-282`.
- **What's wrong:** only the claiming phone can move a job out of `received` or `printing`. If that phone goes offline, the job sits for up to 24 h, and other phones and the sender cannot re-queue it.
- **Fix:** let anyone re-queue a job when the claim is older than about 10 min and the claimer is not connected.
- **Effort:** S

#### API-39: An interrupted full resync can leave deleted items on the device
- **Where:** `src/lib/sync/core/engine.ts:373-401`.
- **What's wrong:**
  - After `resync_required`, the cursor is reset and saved per page.
  - If the run fails halfway, the next run continues from a non-null cursor without reconciling, so `dropMissing` never runs.
  - Items deleted elsewhere then stay on this device for good. They are not lost, just stale.
- **Fix:** keep a `resyncInProgress` flag in the engine state and finish the reconcile on the next run.
- **Effort:** S

#### API-40: Migration safety practices
- **Where:** `backend/server/db.ts:127` (each file in one transaction); `app.yaml:92-103` (`PRE_DEPLOY` runs while the old version still serves traffic).
- **What's wrong:**
  - Plain `create index` takes a write lock on large tables.
  - Destructive changes (dropping or renaming columns) break the running old version during deploy.
  - There are no down migrations.
- **Fix:**
  - Document an expand-then-contract rule.
  - Allow a no-transaction migration type for `create index concurrently`.
  - Take a Neon branch snapshot before each deploy (cheap with Neon branching).
- **Effort:** S

#### API-41: Legacy AWS packages inflate the dependency surface
- **Where:** `backend/package.json` dependencies list `aws-cdk-lib`, `@aws-sdk/client-cognito-identity-provider`, `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` (only S3 is used by the server).
- **What's wrong:** these are not in the image (esbuild bundles and the Dockerfile installs only argon2), but they slow `npm ci`, widen the audit surface and confuse maintenance.
- **Fix:** move the CDK and legacy code to devDependencies, or remove them.
- **Effort:** S

---

## Checked and found OK

- **Access control:** every route authenticates, and every user-data query filters by `user_id`. Row-level security is forced on all user tables (`db/002_server.sql`, `005`, `006`, `007`). No IDOR found, including print jobs, MCP connections, assistant threads and blobs.
- **Input validation:** strict zod objects everywhere. Error messages name fields but never echo values. Generic 500 responses; Postgres codes are only logged.
- **SSRF:** none. The server fetches only fixed provider URLs. `client_uri` and `resource` are stored or compared, never fetched.
- **Auth basics:**
  - argon2id at 19 MiB with t=2.
  - Constant-time dummy hash for unknown users.
  - No email enumeration in signup, forgot, resend or login.
  - OTPs: HMAC-hashed, 10-minute expiry, single use, 5 attempts then burned, newest-only.
  - Google ID tokens checked for audience, issuer and expiry; account linking only on `email_verified`.
- **Tokens:**
  - Access JWTs are HS256 with `kid` rotation and a 15-min TTL, and `tv` is checked against the database on every request.
  - Refresh rotation with family revocation on reuse.
  - Logout revokes the family; password change, reset and logout-all bump `token_version` (but see API-03).
- **OAuth:**
  - PKCE S256 required.
  - Exact redirect match, with loopback port flexibility.
  - Single-use 5-minute codes.
  - Rotating refresh tokens with reuse revocation.
  - Scopes can only narrow.
  - Free plan blocked at consent (`requireSync` write).
  - Revoking a connection kills its tokens.
- **Realtime:** single-use 60 s hashed tickets sent in the first message (not the URL), a 5 s auth timeout, pending sockets capped per IP, 8 streams per user, and a 1 KB max payload.
- **Sync:** pushes are serialised per user (`user_sync` row lock) and `seq` follows commit order. Idempotent retries. Tombstones kept until active devices pass them, then `resync_required`. Item quota and the item-count limit are checked inside the push transaction.
- **Blobs:**
  - Content-addressed per user.
  - Presigned PUT signs `Content-Length` and `Content-Type`.
  - Hash verified before confirm (but see API-06).
  - Downloads need a confirmed row.
  - Objects are private.
- **Shutdown:** SIGTERM closes the server, drains requests and sockets, waits for deferred sends, with a 15 s hard stop.
- **Probes:** liveness does not touch the database; readiness has a 3 s timeout.
- **Logging:** requests logged as method, path and id only; headers redacted.
- **Database connections:** `DATABASE_URL` uses the Neon `-pooler` host as `seznik_app` with `sslmode=require`; migrations use the direct owner URL; the migration job refuses to finish if `seznik_app` can bypass row-level security.
- **Plan lapse:** sync becomes read-only (push, upload and print refused with 402; pull, export and download still allowed). Data is kept (API-32 covers retention).
