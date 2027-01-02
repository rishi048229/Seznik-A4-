# Seznik A4 cloud sync: API contract (v1)

This file is the contract between the backend (`backend/server/`) and the clients (phone app, website).
If something here must change, change it here first.

The backend is Node.js (Fastify) on DigitalOcean App Platform, Postgres on Neon, files on DigitalOcean Spaces.
The older AWS version (Cognito + Lambda + DynamoDB) is kept in `backend/lib` and `backend/src` as legacy and is no
longer the target; `backend/README.aws.md` describes it.

## Two storage modes (client behaviour)

- **Offline (this device only)**: default. Nothing ever leaves the device, no network calls, no account.
- **Cloud**: the user signs in. Data stays local-first and syncs in the background so the website and other devices
  see the same data. Cloud needs a plan with sync (see "Plans").
- Offline -> Cloud uploads the existing local data after sign-in (the user confirms). Cloud -> Offline signs out and
  keeps the local copy; the cloud copy stays until the user deletes the account.

## Auth

`Authorization: Bearer <access token>` on every request except the `/v1/auth/*` sign-in calls and `/healthz`.
The access token is a short-lived (15 minutes) signed token; the user id is its `sub` (a UUID). No other identifier
is ever accepted from the client for scoping. Refresh tokens last 60 days, are single use, and rotate on every refresh.

A session response (every sign-in and refresh):

```json
{ "accessToken": "...", "refreshToken": "...", "expiresIn": 900,
  "user": { "id": "uuid", "email": "a@b.com|null", "phone": "+91...|null", "plan": "free|plus|business", "displayName": "string|null" } }
```

Every sign-in call takes a `deviceId` (`[A-Za-z0-9_-]{1,64}`, stable per install) and `platform`
(`android | ios | web`, default `web`); `deviceName` (<= 60 chars) is optional.

### Email + password

| Call | Body | Result |
|---|---|---|
| `POST /v1/auth/signup` | `{ email, password, phone, name? }` (`phone`: Indian mobile, needed while SMS is on) | `202 { status: "verify_required" }`. Always the same answer, whether or not the email is registered. A 6-digit code is emailed (valid 10 min). |
| `POST /v1/auth/resend-verification` | `{ email }` | `202`, same answer for every email. |
| `POST /v1/auth/verify-email` | `{ email, code, password, deviceId, platform }` | Session, or `{ status: "phone_required", to }` when the mobile number given at signup is not confirmed yet. `password` must be the one given at signup (the client still has it on the code screen). |
| `POST /v1/auth/signup-phone/start` | `{ email, password, phone? }` | `202 { status: "sent", to }`. Step 2 of sign-up: the SMS code. `phone` changes the number. Until this is done `login` answers `403 phone_not_verified`. |
| `POST /v1/auth/signup-phone/verify` | `{ email, password, code, deviceId, platform }` | Session. `409 phone_in_use` when the number already has its own account. |
| `POST /v1/auth/login` | `{ identifier, password, deviceId, platform }` | Session. `identifier` is an email or a phone number. `403 email_not_verified` after a correct password if the email was never verified. |
| `POST /v1/auth/forgot-password` | `{ email }` | `202`, same answer for every email. Emails a 6-digit code. |
| `POST /v1/auth/reset-password` | `{ email, code, newPassword }` | `204`. Signs the account out everywhere; the user then logs in with the new password. |
| `POST /v1/auth/change-password` (bearer) | `{ currentPassword?, code?, newPassword, deviceId, platform }` | New session for this device; every other session is signed out. `currentPassword` is required when the account has a password; an account without one needs a `code` from `confirm/start`. |
| `POST /v1/auth/confirm/start` (bearer) | none | 202 `{ status: 'sent', channel: 'email'|'sms', to }` (`to` is masked). Sends a code to the account's own verified email, else its phone. Used by `DELETE /v1/me` and first passwords. |

Password rules: 8 to 128 characters, not a very common password, must not contain the email name.
A wrong code is counted; the 5th wrong attempt burns the code (ask for a new one).

### Google

`POST /v1/auth/google { idToken, deviceId, platform }` -> Session. `idToken` is the Google ID token the app or site
got from Google Sign-In. The server checks its signature, issuer, audience (`GOOGLE_CLIENT_IDS`) and expiry, and
needs `email_verified`. The first sign-in creates the account (or links to an existing account with the same
verified email).

### Phone OTP (sign-in without a password)

- `POST /v1/auth/phone/start { phone }` -> `202`. Indian numbers may be sent as 10 digits (`+91` is added);
  anything else must be E.164 (`+<country><number>`). `400 bad_request` for an invalid number.
  **`503 sms_not_configured`** until an SMS provider is set up on the server (clients should hide or disable phone
  sign-in when they see it).
- `POST /v1/auth/phone/verify { phone, code, deviceId, platform }` -> Session. Creates the account on first use.

### Sessions

- `POST /v1/auth/refresh { refreshToken, deviceId }` -> new Session (the old refresh token stops working).
  Presenting an already-used refresh token, or a token with the wrong `deviceId`, signs out that whole chain:
  clients must never retry a refresh whose response they did not receive with the same token more than once, and
  must serialise refreshes (one in flight at a time).
- `POST /v1/auth/logout { refreshToken }` -> `204`. Ends that session.
- `POST /v1/auth/logout-all` (bearer) -> `204`. Ends every session and invalidates all access tokens at once.
- `GET /v1/auth/devices` (bearer) -> `{ devices: [{ deviceId, platform, name, createdAt, lastSeenAt }] }`.
- `DELETE /v1/auth/devices/:deviceId` (bearer) -> `204`. Revokes that device's refresh tokens (its access token
  keeps working until it expires, at most 15 minutes).

## Plans

| plan | cloud sync | storage | items | notes |
|---|---|---|---|---|
| `free` | no | 0 | 0 | Offline mode is free forever. |
| `plus` | yes | 300 MB | 20 000 | Shown to people as **Professional** (`free` is **Starter**). 500 files a day for each converter, 500 PDF saves a day, 3,000 far prints a month. |
| `business` | yes | 10 GB | 100 000 | |

(The numbers above are the limits in the `plans` table; prices and GST are in `src/lib/plan.ts`.)

### Billing (website only)

- `GET /v1/billing/offer` (no sign-in) -> `{ onSale, currency, monthly, yearly, gstPercent, renews }`. `onSale` is false until the three `RAZORPAY_*` settings are there.
- `GET /v1/billing/me` -> `{ plan, until, autopay: { period, amount, status: "on" | "late" | "stopped" } | null, payments }`. Amounts are paise, GST included.
- `POST /v1/billing/subscribe { period: "month" | "year" }` -> `{ subscriptionId, keyId, amount, currency, period }` for Razorpay Checkout.
- `POST /v1/billing/confirm { subscriptionId, paymentId, signature }` -> `{ status: "active", until }` or `{ status: "pending" }`.
- `POST /v1/billing/cancel {}` -> `{ until }`. Stops autopay; the plan stays until its end.
- `POST /v1/billing/razorpay/webhook`: signed by Razorpay, every `subscription.*` event.

- A free account calling a sync route gets **`402 { "error": { "code": "plan_required" } }`**. Clients show "Cloud sync
  is part of Professional" and stay in Offline mode. `GET /v1/me`, `GET /v1/export`, `DELETE /v1/me` and the `/v1/auth/*`
  calls always work.
- A plan that **lapsed** (paid plan past its end date) counts as Free: `push`, `upload-url`, `confirm`, the stream, print jobs
  (sending, listing, taking) and AI connections answer `402 plan_required`. `pull`, `download-url` and `export` still
  work so people can get their data out, and a phone may still report how a job it already took went.
- The plan is read from the database on every request, so a plan change applies immediately.

## Data model

Items are generic JSON documents in named collections.

| collection  | meaning                                                                 |
|-------------|-------------------------------------------------------------------------|
| `documents` | saved bills, invoices, biodata, resumes, agreements and other saved forms |
| `designs`   | Canvas designs (pages + elements; images referenced by blob key)        |
| `settings`  | one item per area: `printer`, `shop-profile`, `ui-prefs`, `tool:<id>`   |
| `recents`   | recent prints metadata (no large bodies)                                |

Item (server shape):

```json
{
  "collection": "designs",
  "id": "d_8f3k2",            // client generated, [A-Za-z0-9_:.-]{1,64}
  "rev": 7,                   // server-assigned, increments on every accepted write of this item
  "seq": 1042,                // per-user monotonic change counter; the pull cursor
  "updatedAt": 1765800000000, // client clock (ms) at the time of edit; used for last-writer-wins
  "deleted": false,           // tombstone; data omitted
  "deviceId": "ph_ab12",      // device that wrote it
  "data": { },                // arbitrary JSON, <= 256 KB serialized
  "blobs": ["b/ab12...ef"]    // blob keys this item references
}
```

Larger bodies: upload the JSON as a blob and store `{ "$blob": "b/<sha256>" }` as `data`.
The server derives a small searchable summary of each item itself; clients cannot set it.
Text in `data` must be storable by Postgres: a NUL character (`\u0000`) or an unpaired surrogate gets the item rejected.

## Endpoints (all JSON, all authenticated unless noted)

### `GET /v1/me`
-> `{ userId, email?, phone?, createdAt, plan, planStatus: "free"|"active"|"lapsed", limits, usage: { items, bytes, quotaBytes } }`

### `POST /v1/sync/pull`
Request: `{ cursor: string | null, collections?: string[], limit?: number (<=200, default 100), deviceId?: string }`
Response: `{ items: Item[], cursor: string, hasMore: boolean }`
Returns items with `seq` greater than the cursor, ordered by `seq`. `cursor: null` = from the start (includes
tombstones). Cursors are opaque (`"s<seq>"`; do not parse them). A page is also cut when its body would pass about
4 MB, so **always keep pulling while `hasMore` is true** and always store the returned `cursor`, also when `items` is
empty. Use the same `collections` filter every time you reuse a cursor. Re-applying an item you already have is
harmless (compare `rev`). Send `deviceId` so the server knows how far this device has read (it keeps deletes long
enough for devices that pull regularly).

**`409 resync_required`**: the cursor is older than what the server still remembers (deletes were cleaned up). Throw
the cursor away, pull from `null`, and treat any local synced item that is missing from the full result as deleted.

### `POST /v1/sync/push`
Request: `{ deviceId: string, items: PushItem[] }` (<= 50 items, body <= 1 MB)

```json
PushItem = {
  "collection": "designs", "id": "d_8f3k2",
  "baseRev": 6,            // rev the client last saw (0 / omitted for new items)
  "updatedAt": 1765800000000,
  "deleted": false,
  "data": { },
  "blobs": ["b/..."]
}
```

Response: `{ results: Result[] }` in the same order:

```json
Result = { "collection", "id", "status": "ok" | "conflict" | "rejected",
           "rev": 7, "seq": 1043,
           "serverItem": Item,     // present on "conflict"
           "reason": "string" }    // present on "rejected"
```

Conflict rule: if `baseRev` equals the server rev the write is accepted. If not, the server accepts the write only
when the client `updatedAt` is newer than the server item's `updatedAt` (last-writer-wins); otherwise it returns
`conflict` with the server item and does not write. The client keeps the server version and saves its own as a copy
(`"<title> (copy from this device)"`) for `documents` and `designs`; for `settings` the server version wins silently.
Pushes are idempotent: re-sending the same `(collection, id, updatedAt, deviceId)` returns `ok` with the current rev.
The whole batch is atomic per item list: either every non-rejected item is applied in order or none is.

Reasons a push item can be `rejected`: `data is required unless deleted`, `a deleted item carries no data`,
`updatedAt is too far in the future` (more than 24 h ahead), `item is larger than 256 KB; store the body as a blob`,
`data contains characters that cannot be stored`, `unknown blob; upload it first`, `storage quota exceeded`,
`too many items` (the plan's item limit). Malformed requests as a whole (bad JSON, unknown fields, invalid ids, more
than 50 items) are HTTP 400, and a body over 1 MB is 413.

### Files (photos and big bodies)

- `POST /v1/blobs/upload-url { sha256: hex, size, contentType: "image/png"|"image/jpeg"|"image/webp"|"image/gif"|"application/json"|"application/pdf" }`
  -> `{ key: "b/<sha256>", exists: boolean, url?, headers? }`. Content addressed per user. If `exists`, nothing to
  upload. Otherwise `PUT` the bytes to `url`, sending exactly the returned `headers` (a `Content-Type`) and a body of
  exactly `size` bytes; the URL is valid 15 minutes. Max 8 MB per file (16 MB for `application/pdf`, used by print jobs). The server checks the stored size and SHA-256
  before it accepts the file, so a wrong body is refused later (at confirm or at the push that uses it).
  Asking again for a hash that was registered but never uploaded returns a fresh URL. The same hash with a different
  size is `400`; a different type is ignored (the first one stands).
- `POST /v1/blobs/confirm { key }` -> `{ key, exists: true }`, or `409 not_uploaded`. Optional: a push that
  lists the key confirms it anyway. Calling it right after the `PUT` gives the client an early error.
- A blob must be uploaded before an item can list it in `blobs` (`rejected: unknown blob; upload it first`).
- `POST /v1/blobs/download-url { key }` -> `{ url }` (presigned GET, 10 minutes). Only the owner's blobs.
- Quota: items + files together count against the plan's storage (`413 quota`).

### Print jobs (print from anywhere)

A signed-in device (the website, or another phone) sends a rendered A4 PDF to the user's phones; a phone that is
open and connected to a Seznik printer takes it, prints it and reports back. Same plan gate as sync (`402
plan_required` on Free). Jobs live **24 hours**, then a worker job deletes them (their PDF is collected a day later).

1. Render the PDF exactly as Print does, upload it with `POST /v1/blobs/upload-url` (`contentType:
   "application/pdf"`) and `PUT`.
2. `POST /v1/print-jobs { id?: uuid, deviceId, deviceName?, targetDevice?, title, pageCount, copies?: 1-20, pdf: "b/<sha256>" }`
   -> `201` job. `id` is optional and makes retries safe (the same id returns the first job). `targetDevice`
   (a registered device id) sends it to one phone; without it any of the user's phones may take it.
   `409 not_uploaded` if the PDF is not uploaded, `400` if the blob is not a PDF, `413 quota` past 50 open jobs.
3. Phones: on a `print-job` socket message, at start, on foreground and at each poll, call
   `GET /v1/print-jobs?status=open&forDevice=<myDeviceId>`: jobs from other devices, for any phone or this one, not
   taken by another phone. Download the PDF with `POST /v1/blobs/download-url { key: job.pdf }`.
4. `PATCH /v1/print-jobs/:id { deviceId, status, error? }` -> job. Allowed moves:

   | from | to | who |
   |---|---|---|
   | `queued` | `received` (take it), `cancelled` | anyone (a targeted job: only that phone may take it) |
   | `received` | `printing`, `failed`, `cancelled` (dismissed), `queued` (hand back) | the phone that took it |
   | `printing` | `done`, `failed`, `received` / `queued` / `cancelled` (the app closed halfway) | the phone that took it |
   | `received`, `printing` | `queued`, `cancelled` | anyone, once the phone has not reported for 30 minutes |
   | `failed` | `queued` (send again), `cancelled` | anyone |

   Anything else is `409 bad_transition`; another phone's job is `409 taken`; an expired job `409 expired`.
   Repeating the current status is accepted (safe retries).
5. Senders show live status from `GET /v1/print-jobs/:id` or `GET /v1/print-jobs?status=recent` (last 50, all
   statuses) on every `print-job` message.

Job: `{ id, title, pageCount, copies, pdf, pdfSize, source, status, error, sourceDevice, sourceName, targetDevice,
claimedBy, createdAt, updatedAt, expiresAt }` (times in ms).

**Document jobs** (made by the MCP `print_document` tool): `pdf` and `pdfSize` are `null` and `source` is
`{ "kind": "document", "collection": "documents", "id": "bill:<id>" }`. The phone renders that synced item itself
(it is already on the phone through sync) and prints it; the status flow is the same. `sourceName` is the AI app's
name (e.g. "Claude"). PDF jobs have `source: null`.

### `GET /v1/export?cursor=<cursor>`
-> `{ items, cursor, hasMore }`. Same paging as `pull` (all collections, tombstones included, oldest change first);
repeat while `hasMore`. Works on every plan, including lapsed and free. Download the listed `blobs` with
`download-url`.

### `PUT /v1/devices/me`
`{ deviceId, platform, name?, appVersion?, pushToken?: string|null, lastPulledSeq?: number }` -> `{ ok: true }`.
Registers or refreshes this install. Signing in already registers the device, so this is only needed to set
`pushToken` or `appVersion`.

### `DELETE /v1/me`
Signs the user out everywhere immediately (their tokens stop working), then a background job removes all rows and
stored files. Irreversible. `204`.

## Seznik Assistant (in-app AI chat on the user's own key)

The website and the phone app have a chat that makes and edits bills and looks up customers and documents, using the
user's **own** Claude, Gemini or ChatGPT API key (Seznik has no AI key). Professional and Business: 200 messages a month.
Routes: `GET`/`PATCH /v1/assistant`, `PUT`/`DELETE /v1/assistant/key`, `GET /v1/assistant/threads`,
`GET`/`DELETE /v1/assistant/threads/:id`, `POST /v1/assistant/chat` (server-sent events). The full contract, with
bodies, events and error codes, is [ASSISTANT.md](ASSISTANT.md). Off (`configured: false`, writes `503 assistant_off`)
until the server has `ASSISTANT_KEY_SECRET`.

## MCP: connect your AI (Claude, ChatGPT, Cursor, Gemini CLI, Claude Code)

The API is also an MCP server, so an AI app can use the user's Seznik A4 account: find bills, make a GST bill, print
it. Same plan rule as sync: **Professional** (Free accounts get `402 plan_required` when they try to connect, and a connected
AI gets a clear "needs Professional" tool error if the plan lapses).

**Server URL**: `<PUBLIC_API_URL>/mcp` (live: `https://a4-api.seznik.in/mcp`), Streamable HTTP,
stateless. Serves the 2026-07-28 protocol and 2025-era clients (each request stands alone; `GET`/`DELETE` answer
`405`). Auth is `Authorization: Bearer <token>` where the token is an OAuth access token (`sza_...`) or a personal
key (`sz_live_...`). Website session tokens are not accepted here. No token or a bad one:
`401` with `WWW-Authenticate: Bearer resource_metadata="<PUBLIC_API_URL>/.well-known/oauth-protected-resource", ...`.
Limit: 240 requests per minute per user, plus the normal write limit on tools that write.

### Tools

| tool | scope | does |
|---|---|---|
| `search_documents {query?, kind?: bill\|customer\|product\|any, from?, to?, limit?<=50}` | documents.read | bills (number, date, customer, total), customers, products |
| `get_document {id}` | documents.read | one item; `id` may be `bill:<id>`, a bare id, or a bill number like `INV/25-26/004` |
| `list_customers {query?}` | documents.read | saved customers |
| `create_bill {type, customer, lines, date?, notes?, taxIncluded?}` | documents.write | numbered from the shop profile, totals from the app's own GST code |
| `update_bill {id, patch: {customer?, lines?, notes?, date?, type?}}` | documents.write | edit; estimate <-> bill gets a number from the other series |
| `printer_status {}` | print | phones online now + last 10 jobs |
| `print_document {id, copies?: 1-20}` | print | queues a document job (see Print jobs above) |
| `get_print_job {id}` | print | job status |

Every tool answers readable text (for text-only AI apps) and `structuredContent`:
- `create_bill`, `get_document` (bills), `update_bill`: `{ document: { id: "bill:<id>", kind: "bill", bill }, profile,
  totals, links: { studio } }` (`profile.signature` is sent empty). Customers/products from `get_document`:
  `{ document: { id, kind, data } }`.
- `print_document`, `get_print_job`: `{ job: { id, status, copies, createdAt, updatedAt, source, title, error } }`.
- `printer_status`: `{ devices: [{ deviceId, name, platform, online, lastSeenAt }], recentJobs: [job...] }`.
- `search_documents`: `{ results: [...] }`; `list_customers`: `{ customers: [...] }`.

Bills are written through the same path as `POST /v1/sync/push` (as device `mcp_<connection id>`), so the seq moves on
and phones/website get the usual `changed` nudge. Like the app's own Save, `create_bill` also moves the shop profile's
yearly counter (only if the shop profile is synced) and saves a new customer and new item names.
`create_bill`, `get_document` and `update_bill` carry `_meta.ui.resourceUri = "ui://seznik/workspace.html"` (MCP Apps,
`text/html;profile=mcp-app`), the bill workspace view; the HTML is `server/mcp-app/workspace.html` (built by the website).

### OAuth 2.1 (what Claude / ChatGPT custom connectors use)

- `GET /.well-known/oauth-protected-resource` (also `/.well-known/oauth-protected-resource/mcp`) and
  `GET /.well-known/oauth-authorization-server`: discovery. Scopes: `documents.read`, `documents.write`, `print`,
  `photos` (reserved).
- `POST /oauth/register` (RFC 7591): public clients only (`token_endpoint_auth_method: none`). Redirect URIs: https,
  `http://localhost|127.0.0.1|[::1]` (any port at authorize time), or an app scheme like `cursor://...`.
- `GET /oauth/authorize?response_type=code&client_id&redirect_uri&code_challenge&code_challenge_method=S256&state&scope&resource`
  -> `302` to `<WEBSITE_URL>/connect/authorize?request=<id>` (10 minutes). Unknown client or unregistered redirect:
  `400` page, no redirect.
- Website consent page (normal Seznik session, website CORS):
  - `GET /v1/oauth/requests/:id` -> `{ id, client: { name, uri?, redirectHost }, scopes, scopeText, expiresAt }`
  - `POST /v1/oauth/requests/:id/approve { scopes }` (a subset of what was asked; Professional only) -> `{ redirect }`
  - `POST /v1/oauth/requests/:id/deny` -> `{ redirect }` (`error=access_denied`)
  The page then sends the browser to `redirect`. Expired/used requests answer `404`.
- `POST /oauth/token` (form or JSON): `authorization_code` (5-minute single-use code, PKCE S256, same client and
  redirect_uri) and `refresh_token` (rotated on every use; reusing an old one revokes the whole connection's tokens).
  Access tokens last 1 hour, refresh tokens 60 days. Errors are OAuth-style `{ error, error_description }`.
- Approving the same app again updates its existing connection. Codes, tokens and keys are stored as sha256 only.

### Connected AIs (website, normal session)

- `GET /v1/mcp/connections` -> `{ serverUrl, connections: [{ id, kind: "oauth"|"key", name, scopes, createdAt, lastUsedAt, keyPreview? }] }`
- `POST /v1/mcp/keys { name, scopes }` (Professional) -> `201 { id, key, name, scopes, createdAt }`. The key is shown once.
  Up to 25 keys.
- `DELETE /v1/mcp/connections/:id` -> `204`: removes the app or key; its tokens stop working at once.
- `GET /v1/mcp/activity?limit=50` (1-200) -> `{ items: [{ at, connectionId, connectionName, tool, summary, ok }] }`.
  Summaries hold bill numbers and amounts, never tokens. Kept 90 days.

### Setup snippets (give these to users)

- **Claude** (claude.ai / Desktop): Settings > Connectors > Add custom connector > URL
  `https://a4-api.seznik.in/mcp`. Claude opens the Seznik sign-in and consent page.
- **ChatGPT**: Settings > Apps & Connectors > Create (developer mode) > same URL, authentication OAuth.
- **Claude Code**: `claude mcp add --transport http seznik https://a4-api.seznik.in/mcp`
  (signs in with OAuth on first use; or add `--header "Authorization: Bearer sz_live_..."` to use a key).
- **Cursor** (`~/.cursor/mcp.json`), with a personal key from the website (Account > Connected AIs):
  ```json
  { "mcpServers": { "seznik": { "url": "https://a4-api.seznik.in/mcp",
      "headers": { "Authorization": "Bearer sz_live_..." } } } }
  ```
- **Gemini CLI** (`~/.gemini/settings.json`):
  ```json
  { "mcpServers": { "seznik": { "httpUrl": "https://a4-api.seznik.in/mcp",
      "headers": { "Authorization": "Bearer sz_live_..." } } } }
  ```

## Realtime nudges

Sockets carry **no data**: only "something changed". The pull cursor stays the source of truth, so a missed or
repeated message can never lose a change.

1. `POST /v1/stream-ticket { deviceId }` (bearer) -> `{ ticket, expiresIn: 60 }`. Single use, 60 seconds.
2. Open `wss://<api>/v1/stream`. **First message** must be `{ "t": "auth", "ticket": "<ticket>" }` within 5 seconds
   (the ticket never goes in the URL). The server answers `{ "t": "ready" }`.
3. After another device pushes, you get `{ "t": "changed", "seq": 1042, "deviceId": "ph_ab12" }`. The writer's own
   socket is not nudged. On a nudge, run the normal pull loop.
   Print jobs send `{ "t": "print-job", "id": "<job id>", "status": "queued", "deviceId": "<who changed it>" }` to
   the user's other devices (see "Print jobs"); this does not need a sync pull.
4. The server pings every 25 seconds (WebSocket ping frames; browsers and `ws` answer automatically).
5. Close codes: `4401` unauthorized / bad or used / expired ticket / signed out, `4429` too many connections
   (8 per user).
6. If the socket is down, **poll every 30-60 seconds** while the app is open, and pull on app start, foreground and
   sign-in. Reconnect with exponential backoff (1 s up to 30 s) and a new ticket each time.

## Errors

`{ "error": { "code": "...", "message": "..." } }` with the matching status. Messages are plain language and safe to
show; they never contain other people's data.

| status | code | meaning |
|---|---|---|
| 400 | `bad_request` | invalid input (also a wrong or expired code) |
| 401 | `unauthorized` | missing/expired/invalid token, wrong password |
| 402 | `plan_required` | the plan does not include this |
| 403 | `forbidden`, `email_not_verified`, `wrong_password` | not allowed |
| 404 | `not_found` | |
| 409 | `conflict`, `resync_required`, `not_uploaded`, `bad_transition`, `taken`, `expired` | |
| 413 | `too_large`, `quota` | body over 1 MB / storage quota |
| 429 | `rate_limited` | slow down; honour `Retry-After` |
| 503 | `sms_not_configured`, `google_not_configured`, `assistant_off` | feature not set up on the server |
| 500 | `server` | |

Every response has an `X-Request-Id` header (quote it when reporting a problem).

## Limits and safety

- Per user: 120 writes per minute across `sync/push`, `blobs/upload-url`, `blobs/confirm`; 300 pulls per minute.
- Sign-in endpoints are limited per IP, per email/phone and per account (10 wrong passwords lock an account for 15
  minutes; 5 code requests per hour per email/number). A `429` carries `Retry-After` (seconds) and
  `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
- Request validation rejects unknown fields; ids and keys are checked against the patterns above.
- Items are never readable across users (enforced in the API and again by Postgres row level security).
- Never log tokens, item bodies, emails, phone numbers or codes (the server does not; clients should not either).
- No secrets in the clients. Google needs only the public client id.

## Client config (build-time, none of it secret)

`EXPO_PUBLIC_SYNC_API_URL` (website: `VITE_SYNC_API_URL`) and, for Google sign-in, the Google client id. When the URL is
unset the Cloud option shows "Cloud sync is not set up yet" and the app stays Offline only.

## Client migration (from the AWS/Cognito version)

Only the auth layer and token handling change. Item shapes, push/pull, conflict handling, blob flow and error shape
are the same.

1. **Replace the Cognito client** (`src/lib/sync/core/cognito.ts`, `pkce.ts`, and the Cognito calls in `session.ts`
   and `controller.ts`, plus the website's equivalent) with calls to the `/v1/auth/*` endpoints above:
   - sign up -> `signup`, then `verify-email` (send the same password again) which returns the session;
   - sign in -> `login`; phone -> `phone/start` + `phone/verify` (no password, no Cognito challenge/session objects);
   - forgot password -> `forgot-password` + `reset-password` (a code, not Cognito's flow);
   - Google -> get a Google ID token (Google Sign-In on Android, Google Identity Services on the web) and `POST
     /v1/auth/google`. The Cognito hosted-UI redirect and the `/auth/callback` page are no longer needed;
   - sign out -> `logout`; "sign out everywhere" -> `logout-all`; refresh -> `refresh` with `deviceId`.
2. **Token handling**: store `{ accessToken, refreshToken }` as before. The access token lasts 15 minutes. Refresh
   tokens are single use: save the new one before using the new access token, and never run two refreshes at once.
   On `401` from a sync call, refresh once and retry; if the refresh fails, show the sign-in screen.
3. **Env**: drop the `*_COGNITO_*` variables; keep `*_SYNC_API_URL`; add the Google client id.
4. **New responses to handle**: `402 plan_required` (show the upgrade message, stay Offline), `409 resync_required` on
   pull (full re-pull as described), `503 sms_not_configured` (hide phone sign-in).
5. **Optional**: send `deviceId` on pull, open the websocket (ticket flow above) and pull on `changed`, keeping the
   30-60 second poll as a fallback.

## Local dev server (no accounts, no network)

`cd backend && npm install && npm run dev:server` starts the real server on `http://127.0.0.1:8787` with an in-process
Postgres (restart = empty database). Dev conveniences, refused outside `NODE_ENV=development`:

- `Authorization: Bearer dev-<name>` is user `<name>` with the Professional plan (the old dev server's shortcut; the phone
  dev build uses it).
- Codes are printed in the terminal and listed at `GET /dev/outbox?to=<email or phone>`.
- `POST /dev/plan { email, plan }` changes a plan.
- A Google token of the form `dev-google:<email>:<sub>` signs in.
- Blob "presigned" URLs point back at the dev server and check the SHA-256 like Spaces does.

Android emulator: `http://10.0.2.2:8787`; real phone over USB: `adb reverse tcp:8787 tcp:8787` then
`http://127.0.0.1:8787`. `npm run smoke` runs an end-to-end check against it.
