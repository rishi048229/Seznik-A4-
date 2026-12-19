# Cloud design: DigitalOcean + Neon Postgres

Replaces the AWS design in `README.md`. The client contract in `API.md` stays the same (same
endpoints, same item shape, same conflict rule), so the phone and website sync cores keep working. What
changes is what sits behind it, and the login.

```
phone app ─┐                      ┌── Neon Postgres (items, users, plans...)   pooled endpoint for the API
           ├── HTTPS + WebSocket ─┤
website  ──┘     (API, Node)      └── DigitalOcean Spaces (photos, big bodies)  presigned PUT/GET
                 App Platform
```

- **API**: one Node (Fastify) container on App Platform. Stateless except the realtime hub (see below).
- **DB**: Neon Postgres. API uses the **pooled** connection string (`-pooler`), migrations and the
  purge job use the **direct** one. Production compute must not auto-suspend (cold starts add ~0.5 s).
- **Files**: Spaces is S3-compatible, so the existing presigned-URL logic works with
  `@aws-sdk/client-s3` pointed at the Spaces endpoint. Key layout `<user_id>/b/<sha256>`.
- **Region**: DigitalOcean Bangalore (BLR1) and the Neon region nearest to it; keep API and DB in the
  same region (every extra 30 ms is felt on every push).

## Schema

`backend/db/001_init.sql` (run `npm run db:check` to execute it and its tests on an in-process
Postgres). Groups:

| Group | Tables | Purpose |
|---|---|---|
| Accounts | `users`, `auth_identities`, `refresh_tokens`, `otp_challenges`, `devices` | login by email+password, Google, phone OTP; rotating refresh tokens; per-device state |
| Sync | `user_sync`, `items`, `blobs`, `item_blobs` | the data: one generic `items` table, a per-user change counter, photos |
| Money | `plans`, `subscriptions`, `payment_events` | plan limits, Razorpay / Play subscriptions, idempotent webhooks |
| Safety | `audit_log` | sign-ins, password changes, deletions, plan changes (no tokens, no codes) |

### Why one generic `items` table

The apps already store documents, designs, settings and recents as JSON blobs with a few fields
(`title`, `kind`, `date`). A table per document type would need a migration every time an app version
adds a field, and old app versions would break. Instead:

- `data jsonb` holds the whole thing as the app wrote it; the server never interprets it.
- `meta jsonb` holds a **small summary the API derives on write** (title, kind, number, total, date,
  customer). Every list, search and report reads `meta` only, so large bodies are never scanned.
- Anything that outgrows the model later (GST reports, team sharing) gets its own table fed from `meta`,
  without touching the sync path.

### Cursor: `seq`

Every accepted write gets the next number from the user's own counter (`user_sync.seq`).
`pull(cursor)` is "all rows with `seq > cursor` in order": one index range scan on
`items_pull_idx (user_id, seq)`. Locking the user's `user_sync` row in `sync_push` means two devices'
pushes run one after the other, so **seq order equals commit order** and a pull can never skip a change.
Gaps in `seq` are harmless (rejected items may use up numbers); order is what matters.

## Process flows

### Sign-up / sign-in
1. **Email + password**: `POST /auth/signup` → creates `users` row (unverified) + `otp_challenges` (email
   code, hashed). `POST /auth/verify` consumes the code (max 5 attempts, 10 min expiry, max 5 codes per
   target per hour via `otp_target_idx`). Password: argon2id.
2. **Google**: client gets a Google ID token / auth code; `POST /auth/google` verifies it server side,
   finds or creates the user through `auth_identities (provider, subject)`.
3. **Phone OTP**: `POST /auth/phone/start` sends an SMS code through the SMS provider (India: DLT
   registered); `POST /auth/phone/verify` signs in (creating the user on first use).
4. Every sign-in returns a **short access token (15 min, JWT)** and a **refresh token** (random 256-bit,
   stored hashed in `refresh_tokens`, rotated on every use). Using an already-used refresh token revokes
   its whole `family_id` (theft detection).
5. Sign-out revokes the family. "Sign out everywhere" revokes all of the user's families.

### First sync on a new device
`devices` row is created → client calls `pull(null)` repeatedly until `hasMore=false` (pages of 100,
keyset by `seq`) → stores the final cursor. Then it pushes anything local (after the "upload what is on
this phone?" choice).

### Ongoing sync (local-first)
1. A local edit marks the item dirty (outbox).
2. After ~3 s of quiet the client calls `push` with up to 50 items → one `select * from sync_push(...)`:
   one round trip, atomic, applies last-writer-wins and quota.
3. The API commits, then **publishes `{userId, seq}`** to the realtime hub (below).
4. Other devices receive the nudge and `pull(cursor)`; they apply the items and move their cursor.
5. A `conflict` result keeps the server version and saves the local one as a copy (documents, designs).

### Plan checks
`users.plan` + `plans.limits` decide what sync allows. Free: `sync=false` (the API returns 402 with
`code: "plan_required"` and the app shows the upgrade screen; nothing local is touched). Quota is
checked inside `sync_push` using `user_sync` counters, never by counting rows.

### Subscriptions
Razorpay/Play webhook → insert into `payment_events` (primary key `(provider, event_id)` makes duplicates
a no-op) → update `subscriptions` → recompute `users.plan` and `plan_expires_at` in one transaction. A
lapsed plan switches the account to read-only: existing data stays readable and exportable, new pushes
are refused with `plan_required`. Data is never deleted because a payment failed.

### Account deletion
`DELETE /me` sets `users.deleted_at`, revokes all tokens, and returns immediately. A background job
(runs every hour) deletes the user's Spaces prefix, then the `users` row (cascade removes everything
else). Done within 24 h; document this in the privacy policy.

### Background jobs (one worker process or cron, direct connection)
| Job | Frequency | What |
|---|---|---|
| Purge tombstones | daily | delete `items where deleted and server_updated_at < now() - 90 days`, raise `user_sync.purge_floor`; a client whose cursor is below `purge_floor` is told `resync_required` and does a full pull |
| Blob GC | daily | delete `blobs` with no `item_blobs` row and `created_at < now() - 7 days`, plus the Spaces object |
| Unconfirmed blobs | hourly | remove `blobs where confirmed_at is null and created_at < now() - 1 day` |
| Expire tokens / OTP | daily | delete expired `refresh_tokens`, old `otp_challenges` |
| Account deletions | hourly | finish `users.deleted_at` rows |

## Real time (phone and website)

**Principle: the realtime channel only says "something changed". The pull cursor is the source of
truth.** A missed or duplicated message can never lose or duplicate data, because the client always
asks `pull(cursor)`. That makes the realtime layer simple and failure-proof.

- **Transport**: one WebSocket per signed-in client (`wss://api.../v1/stream`). Auth: the client first
  gets a one-minute **ticket** from `POST /v1/stream-ticket` (so the long-lived token never appears in a
  URL) and sends it as the first message. Server pings every 25 s (proxies commonly close idle sockets; confirm App Platform's timeout).
- **Message**: `{"t":"changed","seq":1043}` only. No item bodies, so nothing sensitive is on the socket
  and messages are tiny.
- **Client rules**:
  - **Phone**: connect when the app is in the foreground and signed in with Cloud on; disconnect when it
    goes to the background; on reconnect or foreground, do one `pull` immediately.
  - **Website**: connect while the tab is visible; also pull on focus.
  - **Fallback**: if the socket cannot connect, poll `pull` every 30–60 s. Same code path.
  - Do not nudge the device that made the change (the message carries `deviceId`, skip when equal).
- **Fan-out on the server**: a `Map<userId, Set<socket>>` in memory. This is correct for **one** API
  instance. When you need two or more instances, publish through Postgres `LISTEN/NOTIFY` on a **direct**
  (non-pooled) Neon connection per instance (channel `user_changed`, payload `{userId, seq}`), or a small
  managed Redis/Valkey. Do not use `LISTEN` through the pooled endpoint (it does not work there).
- **Background on Android (optional, later)**: a silent FCM data message as the nudge, using
  `devices.push_token`. Free, and it lets sync happen while the app is closed.
- **Collaboration** (two people editing the same design live) is not needed; last-writer-wins with
  conflict copies is right for this product.

## Making queries fast

Applied in the schema and verified with `EXPLAIN` in `db/check.mjs` on 100,000 rows:

1. **Pull**: `items_pull_idx (user_id, seq)`: index range scan, no sort, `limit 100`. Keyset pagination
   (`seq > cursor`) instead of `OFFSET`, so page 500 costs the same as page 1.
2. **Lists** (recent designs, saved bills): `items_list_idx (user_id, collection, client_updated_at desc)
   include (id, rev) where not deleted`: ordered index scan, tombstones excluded by the partial index,
   and the select list only reads `meta`.
3. **Search / filter**: `meta` summary + `items_meta_gin` for ad-hoc filters. When one filter becomes a
   hot screen (bills by date is the example), add an **expression index** like `items_bill_date_idx`
   rather than scanning JSON.
4. **Push**: one SQL function call per batch (50 items) = one round trip, one transaction, one lock on one
   row. Do not write items one by one from Node.
5. **Hot row**: `user_sync` is locked per push. That is intended (it keeps order) and cheap, because it
   is one row per user, not one global row. Keep push transactions short: validate and size-check in
   the API **before** calling `sync_push`.
6. **Update-heavy table**: `fillfactor = 85` on `items` leaves room for in-page (HOT) updates, which
   keeps edits cheap and the table from bloating. Autovacuum defaults are fine at first; watch
   `n_dead_tup`.
7. **Big values**: bodies over ~256 KB go to Spaces (`data_blob`), so `items` rows stay small and the
   `jsonb` TOAST path stays rare.
8. **Connections**: API uses the pooled endpoint with a small pool (5–10 per instance); prepared
   statements through a pooler can be a problem, so check Neon's current pooler notes and keep
   `sync_push` as a plain function call. Set `statement_timeout = 5s` for API roles.
9. **Counters**: quota and usage come from `user_sync` (one row). Never `count(*)` over `items`.
10. **Row-level security (defence in depth, add before launch)**: `alter table items enable row level
    security` with a policy `user_id = current_setting('app.user_id')::uuid`, and the API does
    `set local app.user_id = ...` per request. Every query is already scoped by `user_id`; RLS makes a
    forgotten `where` impossible to exploit.
11. **When it grows** (tens of millions of rows): hash-partition `items` by `user_id` (e.g. 16 parts); the
    primary key and both hot indexes already start with `user_id`, so this is a drop-in change.

## Moving from the AWS version

| AWS piece | Becomes |
|---|---|
| Cognito | `users` + `auth_identities` + `refresh_tokens` + `otp_challenges`, Fastify auth routes |
| API Gateway + Lambda handlers (`src/handlers`) | Fastify routes calling Postgres; the validation (`schemas.ts`) and tests are reused |
| DynamoDB table + counter | `items` + `user_sync` + `sync_push()` |
| S3 + presigned URLs | Spaces + the same presigned URLs |
| CDK stack | DigitalOcean App Platform spec (`.do/app.yaml`) + Neon project (created in the console) |
| Client Cognito code (`src/lib/sync/core/cognito*`) | a thin `auth` client for the new routes; the sync engine, ids, conflicts and screens stay |

## Environment

`DATABASE_URL` (pooled), `DATABASE_URL_DIRECT`, `JWT_KEYS` (`kid:secret`, rotation = prepend a key), `SPACES_ENDPOINT`,
`SPACES_REGION`, `SPACES_BUCKET`, `SPACES_KEY`, `SPACES_SECRET`, `GOOGLE_CLIENT_IDS`, `RESEND_API_KEY`, `CORS_ORIGINS`,
`TRUST_PROXY`, `PUBLIC_API_URL`, `HUB_MODE` (the full list is in `README.md` and `.env.example`; payments will add
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`). All secrets live in App Platform's
encrypted environment, never in the repo.
