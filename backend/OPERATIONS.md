# Seznik A4 API: operations runbook

Day-to-day checks for the production API (DigitalOcean App Platform, Bangalore), its database (Neon, Singapore)
and file storage (DigitalOcean Spaces, `seznik-a4-blobs`). Deployment itself is in `DEPLOY.md`.

Never paste secrets (database URLs, keys, passwords) into tickets, chats or this file.

---

## 1. Backups and point-in-time restore (Neon)

Neon keeps a history of every change (the "restore window") and can branch the database at any moment inside it.
That history is the backup. Its length depends on the plan: the free plan keeps only hours, paid plans days.

### Enable

1. Neon console → the project → **Settings → Storage / History retention** (called "restore window" or
   "history retention" depending on the console version).
2. Set it to **at least 7 days** (14–30 if the plan allows). If the slider stops short, the plan is too small:
   upgrade first. A free-plan window of a few hours is not a backup.
3. Note the plan's **compute-hours** allowance on the same page (see section 4: the API no longer keeps the
   database awake, so idle hours are free).

### A second copy outside Neon (recommended)

Neon history protects against mistakes, not against losing the Neon account. Once a day, dump to somewhere else:

```sh
# On any machine with the Postgres 16+ client. DIRECT (non-pooler) URL, owner role, from the Neon console.
pg_dump "$DATABASE_URL_DIRECT" --format=custom --no-owner --file="seznik-$(date +%F).dump"
# Store it encrypted in a different provider (e.g. another cloud bucket); keep 30 days.
```

A scheduled job for this (GitHub Actions with the URL as a repository secret, or a small DigitalOcean job) is a
one-off setup; it is not in this repo yet.

### Test a restore (do this once now, then every quarter)

Restoring into a **branch** never touches production:

1. Neon console → **Branches → Create branch** → parent `main` → **"Past data"**: pick a time, e.g. 1 hour ago.
2. Copy the new branch's connection string (direct). Check it:
   ```sh
   psql "<branch url>" -c "select count(*) from users; select count(*) from items; select max(applied_at) from schema_migrations;"
   ```
   The counts should match production at that time (roughly).
3. Optional full drill: point a local API at it (`DATABASE_URL=<branch url> npm run dev:server` is NOT enough,
   the dev server uses PGlite; instead run the built server with production-like env against the branch) and sign in.
4. Delete the branch when done.
5. Write the date and the result at the bottom of this file.

### Restore production for real

Only after a bad migration, a worker bug or a mass deletion:

1. Stop writes: DigitalOcean → the app → **api** and **worker** → scale to 0 (or take the app down).
2. Neon → **Branches → main → Restore** (“Restore to a point in time”), choose the moment just before the damage.
   Neon keeps the pre-restore state as a backup branch, so this can be undone.
3. Scale **api** and **worker** back up. Check `/readyz`, sign in, open a synced document.
4. Phones that synced after the restore point still hold newer edits; they push them again on their next sync
   (pushes are idempotent; anything that clashes becomes a conflict copy, nothing is silently dropped).

---

## 2. Photos and PDFs (Spaces)

Spaces has no point-in-time restore. Options, cheapest first:

- **Versioning** on the bucket (DigitalOcean API / `s3cmd setversioning s3://seznik-a4-blobs enable`), with a
  lifecycle rule that expires non-current versions after 30 days. A buggy delete then stays recoverable for 30 days.
- A nightly copy to a bucket in another region (`rclone sync`).

Files whose delete failed are retried automatically (table `blob_deletions`, worker step 6). An alert
`stored_file_delete_failing` means a file has failed 10 times: check the Spaces keys and the bucket.

---

## 3. Alerts and logs

The API logs JSON lines. Lines with an `alert` field are things a person must look at:

| alert | meaning | what to do |
|---|---|---|
| `sms_daily_budget_80_percent` | 80 % of `SMS_DAILY_BUDGET` used today | normal on a busy day; if unusual, look for one IP or number range in the logs (SMS pumping) |
| `sms_daily_budget_exhausted` / `sms_hourly_budget_exhausted` | phone codes are paused; people are told to use email | raise the budget only if the traffic is real |
| `sms_send_failing` | 3+ SMS failed in 5 minutes | MSG91 balance, DLT template, auth key |
| `email_daily_budget_80_percent` / `email_daily_budget_exhausted` | sign-in emails near / over `EMAIL_DAILY_BUDGET` | move to a transactional provider (section 5) |
| `email_send_failing` | 3+ emails failed in 5 minutes | SMTP password / Gmail lock / Resend key |
| `stored_file_delete_failing` | a stored file failed to delete 10 times | Spaces credentials or bucket policy |

Set `ALERT_WEBHOOK_URL` (a Slack or Discord incoming webhook, https) to receive these as messages (at most one per
kind every 10 minutes). Alerts never contain phone numbers, emails, codes or tokens.

Also add, in the DigitalOcean console (App → Settings → Alerts): CPU > 80 %, memory > 80 %, restart count > 0.
Add an external uptime check (any free monitor) on `https://<api>/healthz`.

---

## 4. Costs: database sleep, region

- `/readyz` (probed every 15 s) only reaches the database on the first check, when real requests have been failing,
  or when there was traffic but no good answer in the last minute. While the API is idle it answers from memory, so
  Neon can scale to zero after 5 idle minutes.
- The worker runs every `WORKER_INTERVAL_SECONDS` (900 = 15 min) and wakes the database each time. Setting it to
  `3600` lets Neon sleep most of a quiet night; account deletions and file clean-up then run hourly instead.
- The API stays in Bangalore (owner's choice). Requests are tuned for the extra ~40 ms per database round trip:
  BEGIN is merged with the transaction settings, the signed-in user is cached for 15 s per instance
  (`AUTH_CACHE_MS`), and AI-connection checks use one transaction instead of two.

---

## 5. Email for sign-in codes

Gmail / Google Workspace SMTP works but caps a day's recipients (~500 Gmail, ~2,000 Workspace) and may suspend an
account that mails many unknown addresses. `EMAIL_DAILY_BUDGET` (default 450 on Gmail SMTP) stops before the cap.

For launch, use a transactional service on your own domain with SPF, DKIM and DMARC set up:

- **Resend** (built in): `EMAIL_PROVIDER=resend`, `RESEND_API_KEY=<secret>`, `EMAIL_FROM="Seznik A4 <no-reply@yourdomain.in>"`.
- **Any SMTP service** (Amazon SES, Postmark, Zoho, Brevo): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
  `EMAIL_FROM`, and set `EMAIL_DAILY_BUDGET` to that service's daily limit (or `0` for none).

---

## 6. Phone sign-in (SMS) protection

- Codes go only to Indian mobile numbers (+91, 10 digits starting 6–9). Also turn off international routes in the
  MSG91 console.
- Limits: one code per number per `SMS_COOLDOWN_SECONDS` (60), `SMS_PER_NUMBER_DAILY` (8) per number a day,
  10 starts / 20 codes per IP an hour and `SMS_PER_IP_DAILY` (20) a day (IPv6 counted per /64), and the global
  `SMS_DAILY_BUDGET` (300) / `SMS_HOURLY_BUDGET` (a quarter of the daily budget).
- A CAPTCHA / Play Integrity check has a ready hook: `requireHuman()` in `server/routes/auth.ts`, and the
  `captchaToken` field `phone/start` already accepts.

---

## 7. Check the client IP once after every platform change

Per-IP limits only work if the API sees each visitor's own address. On App Platform that is the
`do-connecting-ip` header (`CLIENT_IP_HEADER`). After a deploy:

1. From your own connection, sign in once on the website.
2. In the Neon SQL editor (owner role): `select action, host(ip), created_at from audit_log order by id desc limit 5`.
3. The `login` row must show **your** public IP (check on any "what is my IP" site), not a `10.x`, `100.64.x` or
   Cloudflare address.
4. Spoof check: sign in once with a forged header (`curl` the login endpoint with `-H "do-connecting-ip: 1.2.3.4"`);
   the recorded address must still be yours. If it shows 1.2.3.4, set `CLIENT_IP_HEADER` to the header the
   platform does control and tell the developer.

---

## Restore drills

| date | branch time | result | by |
|---|---|---|---|
| | | | |
