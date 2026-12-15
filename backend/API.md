# Seznik A4 cloud sync: API contract (v1)

This file is the contract between the AWS backend (`backend/`) and the clients (phone app, website).
Both sides are built against it. If something here must change, change it here first.

## Two storage modes (client behaviour)

- **Offline (this device only)**: default. Nothing ever leaves the device, no network calls to the
  backend, no account. Works exactly as the app does today.
- **Cloud**: the user signs in. Data stays local-first (the app works with no network) and syncs in the
  background to the cloud, so the website and other devices see the same data.
- Switching Offline -> Cloud uploads existing local data after sign-in (user confirms).
  Switching Cloud -> Offline signs out, keeps the local copy, stops syncing (cloud copy stays until the
  user deletes the account).

## AWS services

- **Cognito User Pool** (email + password with email verification, Google federation, phone number
  SMS OTP). One public app client (no secret) with PKCE for the hosted UI (Google) and
  `USER_PASSWORD_AUTH` + `USER_AUTH` (SMS_OTP, PASSWORD) flows for the in-app screens.
- **API Gateway HTTP API** + **Lambda** (Node.js 22, TypeScript) with a Cognito JWT authorizer.
- **DynamoDB** (single table, on-demand, point-in-time recovery) for items.
- **S3** (private, block public access, SSE) for photos/images and oversized item bodies, via
  presigned URLs.
- Infrastructure as code: **AWS CDK (TypeScript)** in `backend/`.

## Auth

`Authorization: Bearer <Cognito access token>` on every request. The user id is the token's `sub`.
No other identifier is ever accepted from the client for scoping: every query is keyed by `sub`.

## Data model

Items are generic JSON documents in named collections.

Collections (the client may only use these):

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
  "blobs": ["b/ab12...ef"]    // blob keys this item references (for cleanup/quota)
}
```

Larger bodies: the client uploads the JSON as a blob and stores `{ "$blob": "<key>" }` in `data`.

## Endpoints (base URL = `SYNC_API_URL`, all JSON, all authenticated)

### `GET /v1/me`
-> `{ "userId", "email"?, "phone"?, "createdAt", "usage": { "items": n, "bytes": n, "quotaBytes": n } }`

### `POST /v1/sync/pull`
Request: `{ "cursor": string | null, "collections"?: string[], "limit"?: number (<=200, default 100) }`
Response: `{ "items": Item[], "cursor": string, "hasMore": boolean }`
Returns items with `seq` greater than the cursor, ordered by `seq`. `cursor: null` = from the start
(includes tombstones). Cursors are opaque strings (today `"s<seq>"`; do not parse them).
A page is also cut short when its body would exceed about 4 MB (Lambda's response limit), so a page
may hold fewer than `limit` items even if more exist: **always keep pulling while `hasMore` is true**.
Always store the returned `cursor`, also when `items` is empty. Use the same `collections` filter every
time you reuse a cursor. Re-applying an item you already have is harmless (compare `rev`).

### `POST /v1/sync/push`
Request: `{ "deviceId": string, "items": PushItem[] }` (<= 50 items, body <= 1 MB)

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

Response: `{ "results": Result[] }` in the same order:

```json
Result = { "collection", "id", "status": "ok" | "conflict" | "rejected",
           "rev": 7, "seq": 1043,
           "serverItem": Item,     // present on "conflict"
           "reason": "string" }    // present on "rejected" (validation, size, quota)
```

Conflict rule: if `baseRev` equals the server rev the write is accepted. If not, the server accepts
the write only when the client `updatedAt` is newer than the server item's `updatedAt`
(last-writer-wins); otherwise it returns `conflict` with the server item and does not write. The client
keeps the server version and saves its own as a copy (`"<title> (copy from this device)"`) for
`documents` and `designs`; for `settings` the server version wins silently.
Pushes are idempotent: re-sending the same `(collection, id, updatedAt, deviceId)` returns `ok` with the
current rev.

### `POST /v1/blobs/upload-url`
Request: `{ "sha256": hex, "size": number, "contentType": "image/png"|"image/jpeg"|"image/webp"|"application/json" }`
Response: `{ "key": "b/<sha256>", "exists": boolean, "url"?: string, "headers"?: { } }`
Content-addressed per user (`<sub>/b/<sha256>` in S3). If `exists`, no upload needed. Otherwise the client
`PUT`s the bytes to `url`, sending **exactly** the returned `headers` (`Content-Type` and
`x-amz-checksum-sha256`) and a `Content-Length` equal to `size`: the signature covers them, and S3 rejects
a body whose SHA-256 differs from `sha256`. The URL is valid for 15 minutes. A blob must be uploaded
before an item can list it in `blobs` (push answers `rejected: unknown blob` for a key that was never
registered through this endpoint). Asking again for a hash that was registered but never uploaded
returns a fresh URL (`exists: false`). The same hash with a different size or type is `bad_request`.
Max 8 MB per blob; per-user quota 500 MB (items + blobs).

### `POST /v1/blobs/download-url`
Request: `{ "key": "b/<sha256>" }` -> `{ "url": string }` (presigned GET, 10 min).

### `GET /v1/export`
Query: `?cursor=<cursor>` (optional). -> `{ "items": Item[], "cursor": string, "hasMore": boolean }`.
Same paging as `pull` (all collections, tombstones included, oldest change first); repeat with the
returned cursor while `hasMore` is true. Each item lists its `blobs` keys; download those with
`blobs/download-url`. For privacy / data portability. *(Additive change: the first draft returned only
`items`.)*

### `DELETE /v1/me`
Deletes all items, all blobs and the Cognito user. Irreversible. Response `204`.

## Errors

`{ "error": { "code": "bad_request|unauthorized|forbidden|not_found|too_large|quota|rate_limited|server", "message": "..." } }`
with the matching HTTP status (400, 401, 403, 404, 413, 413, 429, 500).

### Reasons a push item can be `rejected`

`data is required unless deleted`, `a deleted item carries no data`, `updatedAt is too far in the future`
(more than 24 h ahead), `item is larger than 256 KB; store the body as a blob`, `unknown blob; upload it
first`, `storage quota exceeded`, `too many items` (20 000 per user), `server busy, retry` (another
write for the same user raced this one; safe to retry the item as is). Malformed requests as a whole
(bad JSON, unknown fields, invalid ids, more than 50 items, body over 1 MB) are HTTP 400/413 errors
instead.

## Limits and safety

- Per-user rate limit: 120 writes per minute across `sync/push` and `blobs/upload-url` (HTTP 429
  `rate_limited`; back off and retry), plus API-wide throttling (50 req/s, burst 100); request
  validation with a schema library (unknown fields are rejected); unknown collections rejected; ids and
  keys validated against the patterns above.
- `GET /v1/me` takes `email`/`phone` from Cognito using the caller's own access token, so they are
  absent for tokens that cannot call Cognito's GetUser.
- Items are never readable across users; there is no admin endpoint.
- Never log tokens, item bodies, emails or phone numbers.
- No secrets in the clients. The Cognito app client is public (PKCE). Google client secret lives only in
  the CDK context / Secrets Manager.

## Client config (build-time, none of it secret)

`EXPO_PUBLIC_SYNC_API_URL`, `EXPO_PUBLIC_COGNITO_REGION`, `EXPO_PUBLIC_COGNITO_USER_POOL_ID`,
`EXPO_PUBLIC_COGNITO_CLIENT_ID`, `EXPO_PUBLIC_COGNITO_DOMAIN` (hosted UI domain, for Google).
The website reads the same values as `VITE_*`. When they are unset the Cloud option shows
"Cloud sync is not set up yet" and the app stays Offline only.

## Local dev server (no AWS needed)

`cd backend && npm install && npm run dev:server` starts the same API in memory on
`http://127.0.0.1:8787` (restart = empty). Fake login: any token `dev-<name>` is user `<name>`, e.g.
`Authorization: Bearer dev-alice`. Blob "presigned" URLs point back at the dev server and check the
SHA-256 like S3 does. Android emulator: `http://10.0.2.2:8787`; real phone over USB:
`adb reverse tcp:8787 tcp:8787` then `http://127.0.0.1:8787`. Dev only; it refuses to run in AWS.
