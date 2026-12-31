# Seznik A4 backend (Node.js + Neon Postgres + DigitalOcean)

Accounts and cloud sync for the A4 phone app and website. One small Node service (Fastify), one Postgres database
(Neon), one Spaces bucket for photos, one worker for cleanup. The contract with the apps is [API.md](API.md); the design
and the reasoning behind the schema are in [DESIGN.md](DESIGN.md).

> The earlier AWS version (CDK, Cognito, Lambda, DynamoDB) is untouched and still builds: see
> [README.aws.md](README.aws.md), `lib/`, `bin/`, `src/`, `dev-server.aws.ts`. It is no longer the target.

```
server/           the new backend (TypeScript)
  app.ts            Fastify app factory: buildApp(deps)   (all services injected)
  routes/           auth, me (+export, devices), sync (pull/push), blobs, stream (websocket), dev (dev only)
  worker.ts         background jobs (npm run worker)
  adapters/         Resend email, MSG91 SMS, Spaces store, Google verifier, argon2, realtime hubs
  emails.ts         email templates (codes, new-device alert)
  admin.ts          operator commands: set-plan, show, stats
  main.ts boot.ts   production wiring and entry
  dev.ts testkit.ts local dev server on an in-process Postgres (PGlite), shared with the tests
  test/             vitest, offline
db/               001_init.sql (schema + sync_push), 002_server.sql (row level security, tickets, rate limits)
scripts/          build-server.mjs (esbuild bundle), smoke.mjs (end-to-end check)
Dockerfile  .do/app.yaml  .env.example
```

## Run it locally (no accounts, nothing leaves your computer)

```
cd backend
npm install
npm run dev:server     # http://127.0.0.1:8787, in-process Postgres, codes printed in the terminal
npm test               # 189 tests: the server (incl. MCP, OAuth and the assistant) plus the legacy AWS handlers
npm run smoke          # starts the dev server and walks signup -> push -> second device -> websocket nudge
npm run db:check       # schema rules and query plans on 100 000 rows
npm run typecheck
```

`Authorization: Bearer dev-alice` signs in as a Professional user (the phone dev build uses this). Email/SMS codes are printed
and listed at `GET /dev/outbox`. See the end of [API.md](API.md).

## MCP: connect your AI

The API is also an MCP server at `<PUBLIC_API_URL>/mcp` (live: `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp`).
Claude, ChatGPT, Cursor, Gemini CLI and Claude Code can find bills, make GST bills and print them for a Professional user.
Code: `server/mcp/` (OAuth server, tokens, tools), `db/005_mcp.sql`, widget HTML in `server/mcp-app/workspace.html`.
Full contract and setup snippets: [API.md, "MCP"](API.md).

- Claude / ChatGPT: add a custom connector with the URL above; sign-in and consent happen on the website
  (`WEBSITE_URL/connect/authorize`).
- Claude Code: `claude mcp add --transport http seznik https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp`
- Cursor / Gemini CLI: make a personal key on the website (Account > Connected AIs) and put
  `"headers": { "Authorization": "Bearer sz_live_..." }` next to the URL in `mcp.json` / `settings.json`.

Try it locally: `npm run dev:server`, make a key with
`curl -X POST localhost:8787/v1/mcp/keys -H "authorization: Bearer dev-alice" -H "content-type: application/json" -d '{"name":"test","scopes":["documents.read","documents.write","print"]}'`,
then point any MCP client (or `npx @modelcontextprotocol/inspector`) at `http://127.0.0.1:8787/mcp` with that key.
Bill maths is the app's own: `server/shared/bills/` is a copy of `src/lib/bills/{types,gst}.ts`; after changing those,
run `node scripts/sync-shared.mjs` (a test fails until you do).

## Seznik Assistant (in-app AI chat)

The website and the phone app have a chat that makes and edits bills with the user's **own** Claude, Gemini or ChatGPT
API key; Seznik never has or pays for an AI key. Professional and Business, 200 messages a month. Keys are stored encrypted
with `ASSISTANT_KEY_SECRET` (unset = assistant off). Contract: [ASSISTANT.md](ASSISTANT.md). Code: `server/assistant/`,
`server/routes/assistant.ts`, `db/006_assistant.sql`; the tools reuse `server/mcp/documents.ts` and the MCP schemas in
`server/mcp/schemas.ts` (no print tool: bill cards have a Print button). Tests use fake providers and local servers
that imitate each provider's wire format; nothing calls a real AI.

## Production setup (nothing here has been done yet)

> The full, ordered runbook is **[DEPLOY.md](DEPLOY.md)** (Neon, Spaces, Resend, App Platform, DNS, website, phone build,
> `npm run verify:deploy`, `admin.js set-plan`). The notes below are the background.

### 1. Neon (Postgres)

1. Create a project, region as close as possible to your DigitalOcean region (check what Neon offers).
2. **Branches**: use `main` for production. Create a `staging` branch for tests; each branch has its own connection
   strings. Never point the dev server or tests at production.
3. **Two connection strings** (the Neon console shows both; the pooled host contains `-pooler`):
   - `DATABASE_URL_DIRECT` = direct (non-pooled), role = the database owner. Used only for migrations and, when you
     scale out, for LISTEN/NOTIFY.
   - `DATABASE_URL` = pooled (PgBouncer), role = `seznik_app`. Used by the API and the worker.
4. Apply the schema: `DATABASE_URL_DIRECT=... npm run migrate` (it also runs before every deploy, see below). It
   creates the tables, the `seznik_app` role, and row level security on every per-user table.
5. Give the app role a password (it is created without one), in the Neon SQL editor:
   `alter role seznik_app with login password '<long random>';` then use it in `DATABASE_URL`.
6. Check that the app role cannot bypass row level security:
   `select rolbypassrls, rolsuper from pg_roles where rolname = 'seznik_app';` must be `false, false`. Do **not** run
   the API as the owner role: owners and Neon's default roles can bypass the policies.

### 2. DigitalOcean Spaces (photos)

1. Create a bucket (private, region `sgp1`), e.g. `seznik-a4-blobs`. Never make it public: the app uses presigned URLs.
2. Create an access key for it (a key limited to that bucket if the console offers it) -> `SPACES_KEY` / `SPACES_SECRET`.
3. **CORS** (browsers upload and download straight to Spaces): allow origin(s) = your website(s), methods `GET`,
   `PUT`, allowed headers `*` (at least `Content-Type`), max age 3000.
4. Endpoint is `https://sgp1.digitaloceanspaces.com`.

### 3. Email (Resend), Google, SMS

- **Resend**: verify your sending domain, create an API key -> `RESEND_API_KEY`, set `EMAIL_FROM`.
- **Google**: in Google Cloud create OAuth client ids (Android, Web) -> `GOOGLE_CLIENT_IDS` (comma separated). The
  server only verifies ID tokens, it needs no client secret.
- **SMS (phone OTP)**: MSG91 is implemented (`server/adapters/sms.ts`). Set `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY` and
  `MSG91_TEMPLATE_ID` once the DLT sender and OTP template are approved (DEPLOY.md step 11). Until then phone sign-in is
  hidden in the apps and the phone endpoints answer `503 sms_not_configured`.

### 4. DigitalOcean App Platform

1. `.do/app.yaml` describes the API service, a `PRE_DEPLOY` migration job, and the worker. It has not been validated
   against DigitalOcean: check the instance slug, region and Dockerfile path in the console when you create the app
   (`doctl apps create --spec backend/.do/app.yaml`).
2. Set the secrets in the dashboard (never in the file): `DATABASE_URL`, `DATABASE_URL_DIRECT`, `JWT_KEYS`,
   `SPACES_KEY`, `SPACES_SECRET`, `RESEND_API_KEY`.
3. **Custom domain**: add `api.<yourdomain>` to the service, set `PUBLIC_API_URL` to it, and put the website origin in
   `CORS_ORIGINS`.
4. **`TRUST_PROXY`** is the number of proxies in front of the app whose forwarded address you trust. Rate limits depend
   on the real client IP, so after the first deploy check what the server sees as the client address (for example log
   `req.ip` once from a test request from your own network) and set the hop count so it is your address, not the proxy's.
   Too low: everyone shares one limit. Too high: a client can forge its address.

### 5. Environment variables

| variable | required in production | meaning |
|---|---|---|
| `NODE_ENV` | yes | `production` turns on the boot checks below |
| `PORT` / `HOST` | no | default 8080 / 0.0.0.0 |
| `PUBLIC_API_URL` | yes | public https URL of the API |
| `CORS_ORIGINS` | yes | website origins allowed from a browser |
| `TRUST_PROXY` | yes | trusted proxy hops (0 = none, `true` = 1) |
| `DATABASE_URL` | yes | pooled Neon string, role `seznik_app` |
| `DATABASE_URL_DIRECT` | for migrations / `HUB_MODE=pg` | direct Neon string |
| `JWT_KEYS` | yes | `kid:secret[,kid:secret]`, secrets >= 32 chars; first signs, all verify |
| `OTP_PEPPER` | no | defaults to the first JWT secret |
| `SPACES_ENDPOINT` `SPACES_REGION` `SPACES_BUCKET` `SPACES_KEY` `SPACES_SECRET` | yes | file storage |
| `GOOGLE_CLIENT_IDS` | for Google | comma separated client ids |
| `RESEND_API_KEY` `EMAIL_FROM` | yes | email codes |
| `SMS_PROVIDER` `MSG91_*` | no | reserved; no provider is implemented |
| `HUB_MODE` | no | `memory` (1 instance, default) or `pg` |
| `WORKER_INTERVAL_SECONDS` | no | default 900 |
| `ACCOUNT_DELETE_GRACE_HOURS` | no | wait before purging a deleted account, default 0 |
| `ARGON2_MEMORY_KIB` `ARGON2_TIME_COST` | no | password hashing cost (>= 19456 KiB in production) |
| `ASSISTANT_KEY_SECRET` | no | base64 of 32 random bytes; encrypts users' AI keys. Unset turns the assistant off; changing it means users reconnect |
| `DEV_AUTH` | never | dev shortcut; the server refuses to start with it outside `NODE_ENV=development` |

The server stops at boot, naming each problem (never a secret value), if a production setting is missing or weak.

## Operating notes

- **Scaling**: one instance is fine (the realtime hub is in memory). Before running 2 or more instances set
  `HUB_MODE=pg` (needs `DATABASE_URL_DIRECT`: LISTEN needs a session connection, not the pooler). Everything else is
  already instance-safe (rate limits, tickets and locks live in Postgres).
- **Migrations** are numbered files in `db/`, applied once each, in order, under an advisory lock, through the direct
  connection. Add the next `NNN_*.sql` (latest: `007_tools_usage.sql`) for changes; never edit an applied file.
- **Worker**: expired tokens and codes (including MCP/OAuth requests, codes and tokens; MCP activity after 90 days), old deletion records (a device that has read past them or has been quiet for
  60 days), unreferenced photos after a day, accounts asked to be deleted. Idempotent and lock-guarded, so a second run
  at the same time does nothing.
- **Key rotation**: put a new key first in `JWT_KEYS` (`new:...,old:...`), deploy, remove the old key after 15 minutes
  (access tokens live that long).
- **Backups**: Neon keeps point-in-time history (the window depends on your plan); photos in Spaces are not versioned.
- **Plans**: change a user's plan with `ctx.setPlan` (payments will call it); the quota follows the plan.
- **Account deletion**: `DELETE /v1/me` signs the user out at once; the worker removes rows and files.

## What is tested, and what is not

Tested offline (PGlite, which is real Postgres compiled to WASM): sign-up, verification, sign-in, refresh rotation and
reuse detection, logout, password reset and change, lockouts and rate limits, Google tokens (good, wrong audience,
wrong issuer, expired, bad signature, unverified email, linking), phone OTP, the plan gate (free, plus, lapsed),
push/pull with every conflict case, paging and `resync_required`, quotas, photos (dedupe, hash check, confirm),
isolation between users with row level security switched on, export paging, account deletion and the worker jobs,
websocket nudges (not sent to the writer or other users, single-use tickets), log hygiene, config validation.

**Not tested against the real services**: Neon (pooler behaviour, `LISTEN` through the direct string, the
`seznik_app` role and its grants on a real project), Spaces (presigned PUT/GET, CORS, the signed `Content-Length`
header, hashing large objects), Google's real signing keys, Resend, any SMS provider, App Platform (spec, health check,
proxy hop count, WebSocket idle timeout), and the Dockerfile (Docker was not available when it was written). The
PostgreSQL features used are standard, but treat the first deploy as the test.
