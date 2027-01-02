# Deploying Seznik A4 (Neon + DigitalOcean)

Step by step, from nothing to a live API, website and phone build. Everything in the code is ready; the steps
below are the parts only the account owner can do (accounts, keys, DNS). Budget: about 2 hours the first time.

Replace `yourdomain.in` with your domain everywhere. Run commands from the repo root unless a step says otherwise.

| Piece | Where | Cost to start |
|---|---|---|
| API + worker + migrations | DigitalOcean App Platform (`backend/.do/app.yaml`) | two small containers |
| Database | Neon Postgres | free plan works to start |
| Photos | DigitalOcean Spaces | $5/month (250 GiB) |
| Email codes | Resend | free tier to start |
| Website | DigitalOcean static site (`backend/.do/website.yaml`) or any static host | free tier |
| SMS codes (optional) | MSG91 + DLT registration | per SMS |

---

## 1. Secrets you generate yourself

```
node -e "console.log('k1:' + require('crypto').randomBytes(48).toString('base64url'))"   # JWT_KEYS
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"          # seznik_app DB password
```

Keep both in a password manager. Never commit them.

## 2. Neon (database)

1. **Done (2026-12-19):** Neon project `A4 Seznik` (`rough-glade-75561006`, org `org-falling-snow-09062157`), region **AWS Asia Pacific (Singapore)**, linked with `neon init` (see `.neon`). Migrations 001-004 applied; role `seznik_app` exists. DigitalOcean must use region `sgp` / Spaces `sgp1` to stay close.
   Postgres version: the newest offered.
2. In the project dashboard, **Connect**: copy two connection strings for the `neondb_owner` role:
   - **Direct** (Connection pooling OFF) -> this is `DATABASE_URL_DIRECT`.
   - **Pooled** (Connection pooling ON, the host contains `-pooler`) -> take this one, and **replace the user and
     password** with `seznik_app` and the password from step 1. That is `DATABASE_URL`:
     `postgres://seznik_app:<password>@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
3. Create the tables once from your computer (later deploys do this automatically):
   ```
   cd backend
   npm ci
   set DATABASE_URL_DIRECT=<direct string>          (PowerShell: $env:DATABASE_URL_DIRECT="<direct string>")
   set DATABASE_URL=<pooled seznik_app string>
   npm run migrate
   ```
   It prints `applied: 001_init.sql, ...`, `seznik_app password set from DATABASE_URL` and
   `check: seznik_app cannot bypass row level security`. The plans (free / plus / business) are seeded by the migration.
4. Double check in the Neon **SQL Editor**:
   ```sql
   select rolname, rolbypassrls, rolsuper from pg_roles where rolname = 'seznik_app';   -- must be false, false
   select id, name from plans;                                                           -- free, plus, business
   ```
5. Recommended: Neon **Branches** -> create a `staging` branch for testing. Never point a local dev server at `main`.

## 3. DigitalOcean Spaces (photos)

1. DigitalOcean -> **Spaces Object Storage** -> Create bucket. Region **SGP1** (Singapore), name `seznik-a4-blobs`
   (or change `SPACES_BUCKET` in `.do/app.yaml`), **File listing: Restricted** (never public).
2. Bucket -> **Settings -> CORS**: add a rule
   - Origins: `https://yourdomain.in` and `https://www.yourdomain.in`
   - Methods: `GET`, `PUT`, `HEAD`
   - Allowed headers: `*`
   - Max age: `3000`
3. **API -> Spaces Keys -> Generate**: scope it to this bucket (read/write) if offered. Copy the key and secret
   (shown once) -> `SPACES_KEY`, `SPACES_SECRET`.

## 4. Resend (email codes)

1. Sign up at resend.com -> **Domains -> Add domain** `yourdomain.in` (or a subdomain like `mail.yourdomain.in`).
2. Add the DNS records Resend shows (SPF, DKIM, and the recommended DMARC) at your DNS provider. Wait until the
   domain shows **Verified**.
3. **API Keys -> Create**, permission **Sending access**, limited to that domain -> `RESEND_API_KEY`.
4. `EMAIL_FROM` = `Seznik A4 <no-reply@yourdomain.in>` (must be on the verified domain).

## 5. The API on App Platform

1. Install `doctl` and sign in (`doctl auth init`), or use the web console (Create App -> from a spec).
2. Edit `backend/.do/app.yaml`: replace every `CHANGE_ME.in` (domain, `PUBLIC_API_URL`, `CORS_ORIGINS`,
   `EMAIL_FROM`, `EMAIL_REPLY_TO`). Do **not** put secrets in the file.
3. Give DigitalOcean access to the GitHub repo `SEZNIK-INNOVATIONS/Seznik-A4-` (it asks on first create).
4. Create the app:
   ```
   doctl apps create --spec backend/.do/app.yaml
   ```
5. Console -> the app -> **Settings -> App-Level Environment Variables**: set the real values (tick *Encrypt*):
   `DATABASE_URL`, `DATABASE_URL_DIRECT`, `JWT_KEYS`, `SPACES_KEY`, `SPACES_SECRET`, `RESEND_API_KEY`.
   Save; it redeploys.
   **Writing migrations:** the old version keeps serving while `migrate` runs, so only add things (new tables, nullable
   or defaulted columns, wider checks). Rename or drop a column in a later release, once no running version uses it.
   An index on a big table locks writes while it builds: create it by hand with `create index concurrently` first and
   use `if not exists` in the file. Before a risky one, make a Neon branch: it is the way back (there are no down files).
6. Each deploy runs the `migrate` job first (migrations + role password + row-level-security check). If it fails,
   the deploy stops and the old version keeps running. Logs: the app -> **Activity** / **Runtime Logs**.
7. The API refuses to start with a missing or unsafe setting and lists every problem in the runtime log
   (for example `CORS_ORIGINS entry ... must be an origin`, `EMAIL_FROM must use your own verified sending domain`).

## 6. DNS for the API

App -> **Settings -> Domains**: `api.yourdomain.in` is listed (from the spec). Add the **CNAME** it shows at your
DNS provider. The HTTPS certificate is issued automatically once DNS resolves (minutes to an hour).

## 7. Check the API

```
cd backend
npm run verify:deploy -- https://api.yourdomain.in --origin https://yourdomain.in
npm run verify:deploy -- https://api.yourdomain.in --origin https://yourdomain.in --email you@yourdomain.in --delete
```

The second run creates a real account, asks for the code from the email (proves Resend works), checks the free-plan
gate, and deletes the account. To test sync + realtime too, keep the account (`--password <pw>` and no `--delete`),
give it Professional (next section), and run again with the same `--email --password`.

`TRUST_PROXY=1` assumes one proxy hop (App Platform's edge). Rate limits are per client IP, so confirm the logged
IP is the client's and not a DigitalOcean address: runtime logs show `remoteAddress` per request.

## 8. Plans (until payments exist)

Accounts start on **free** (works offline, no cloud sync). To give someone Professional, open the app -> **Console** tab
of the `api` component and run:

```
node dist/server/admin.js set-plan someone@example.com plus        # no end date
node dist/server/admin.js set-plan someone@example.com plus 30     # 30 days
node dist/server/admin.js show someone@example.com       # a phone number (+91...) or the account id works too
node dist/server/admin.js stats
```

The apps notice on the next token refresh (within 15 minutes) or when "Check my plan again" is tapped.

## 9. Website

1. Edit `backend/.do/website.yaml` (domains, `VITE_SYNC_API_URL`), then `doctl apps create --spec backend/.do/website.yaml`.
   Or build it yourself: copy `A4 web/.env.production.example` to `A4 web/.env.production`, fill it, run
   `npm ci && npm --prefix "A4 web" ci && npm --prefix "A4 web" run build`, and upload `A4 web/dist` to any static
   host that serves `index.html` for unknown paths.
2. Add the website's DNS records (apex + www) as shown in the console.
3. Before launch, fill the placeholders in `A4 web/src/site.ts` (`SUPPORT_EMAIL`, `ANDROID_APP_URL`),
   `src/constants/store.ts` (`STORE_WHATSAPP`), and `A4 web/src/pages/site/Legal.tsx` (company name, address,
   grievance officer, dates). The legal pages are drafts: have them reviewed.
4. Check: `https://yourdomain.in/account` -> "Sign in to sync" works, `https://yourdomain.in/privacy` loads.

## 10. Phone app (release build)

1. Copy `.env.production.example` to `.env.production` and fill `EXPO_PUBLIC_SYNC_API_URL`,
   `EXPO_PUBLIC_WEBSITE_URL` (and Google, if set up). Make sure `.env.local` does not set any of them.
2. Bump `version` / `android.versionCode` in `app.json`, run `node scripts/release/configure-android.js`.
3. Build as in `scripts/release/README.md` (from the `X:` drive). If you built before with other values, force a
   fresh JS bundle: `.\gradlew.bat :app:createBundleReleaseJsAndAssets --rerun` then `assembleRelease`.
4. Confirm the URL is inside the APK: unzip `assets/index.android.bundle` and search for `api.yourdomain.in`
   (and make sure `127.0.0.1:8787` is **not** there).
5. On a phone: Me -> Storage & sync -> Sign in to sync. The card shows "Cloud: connected to api.yourdomain.in".

## 11. Optional sign-in methods

**Google**
1. Google Cloud console -> APIs & Services -> OAuth consent screen (External, app name, support email, your domain).
2. Credentials -> Create OAuth client ID -> **Web application**:
   - Authorized JavaScript origins: `https://yourdomain.in`
   - Authorized redirect URIs: `https://yourdomain.in/auth/google-return`
3. Put the client id in: server `GOOGLE_CLIENT_IDS`, website `VITE_GOOGLE_CLIENT_ID`, phone
   `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (+ `EXPO_PUBLIC_GOOGLE_RETURN_URL=https://yourdomain.in/auth/google-return`).
   Rebuild the website and the phone app. The button appears only when all of this is set.

**Phone OTP (India)** — hidden until configured.
1. DLT registration with an operator portal (Jio/Airtel/Vodafone Idea/BSNL): register the business (entity),
   a sender ID (header, 6 letters, e.g. `SEZNIK`), and an OTP content template such as
   `Your Seznik A4 code is {#var#}. It expires in 10 minutes. -Seznik`.
2. MSG91: add the DLT entity id, sender id and template; in **OTP -> Templates** create the template with `##OTP##`
   and copy its id. Copy your **Authkey**.
3. Server env: `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY` (secret), `MSG91_TEMPLATE_ID`. Redeploy. `/v1/auth/config`
   then reports `phone: true` and the apps show "Use my phone number".

## Going further

- **More than one API instance**: set `HUB_MODE=pg` (realtime fan-out over Postgres LISTEN/NOTIFY on the direct
  connection) before raising `instance_count`.
- **Backups**: Neon keeps point-in-time history (length depends on the plan). Spaces has no automatic backup; enable
  versioning or a periodic copy if photos matter.
- **Alerts**: the spec emails you on failed deploys and domain problems. Add CPU/memory alerts in the console.
- **Rotating the JWT key**: prepend a new key (`JWT_KEYS=k2:<new>,k1:<old>`), deploy, remove the old one after 15 minutes.
