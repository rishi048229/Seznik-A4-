# Seznik A4 cloud backend (AWS)

Login and sync for the phone app and the website. The apps stay **local-first**: Offline mode never
calls this backend, and Cloud mode keeps working with no network and syncs when it is back.

The contract with the apps is [API.md](API.md). This folder builds everything that contract needs:

| Piece | AWS service | Notes |
|---|---|---|
| Login | Cognito User Pool (Essentials plan) | Email + password (email verification), Google, phone number + SMS one-time code |
| API | API Gateway HTTP API + 5 Lambda functions (Node.js 22, arm64) | JWT authorizer, throttled, per-function least-privilege IAM |
| Data | DynamoDB (single table, on demand, point-in-time recovery, deletion protection) | Items, usage counters, blob records |
| Photos and big bodies | S3 (private, encrypted, TLS only) | Presigned upload/download URLs bound to type, size and SHA-256 |
| Alerts | CloudWatch alarms + SNS topic | API 5xx and Lambda throttles |

Nothing here has been deployed. It was built and tested on a machine with no AWS access (unit tests,
`cdk synth`, and a local dev server). The first real deploy is yours to do; steps below.

## Layout

```
API.md                  the API contract (read this first)
bin/seznik-backend.ts   CDK app, reads the -c options below
lib/backend-stack.ts    the whole stack
src/service.ts          all sync rules (push, pull, conflicts, quota, blobs, delete account)
src/dynamo-repo.ts      DynamoDB access (table layout is documented at the top)
src/s3-blobstore.ts     S3 presigning
src/handlers/*.ts       the 5 Lambda entry points
dev-server.aws.ts       local in-memory server for developing the apps without AWS
test/                   vitest tests (npm test)
```

## Develop without AWS

```
cd backend
npm install
npm test               # 52 tests
npm run dev:server:aws     # http://127.0.0.1:8787, in memory, fake login
```

The dev server runs the same service code as the Lambdas. Login is fake: any token `dev-<name>` is the
user `<name>` (`Authorization: Bearer dev-alice`). Restarting it wipes the data. Android emulator: use
`http://10.0.2.2:8787`; a real phone over USB: `adb reverse tcp:8787 tcp:8787` and `http://127.0.0.1:8787`.
It binds to 127.0.0.1 only and refuses to start inside AWS or with `NODE_ENV=production`.

## Deploy (first time)

You need: an AWS account, Node 20+ and the AWS CLI v2 (`https://aws.amazon.com/cli/`).

1. **Sign in on this computer.** Either `aws configure` (access key of an IAM user with admin rights for
   the first deploy) or, better, `aws configure sso` for IAM Identity Center. Check with
   `aws sts get-caller-identity`.
2. **Pick a region.** For users in India `ap-south-1` (Mumbai) is closest. Set it once:
   `set AWS_REGION=ap-south-1` (PowerShell: `$env:AWS_REGION='ap-south-1'`) or in `aws configure`.
3. **Bootstrap CDK once per account and region:**
   `npx cdk bootstrap aws://<ACCOUNT_ID>/ap-south-1`
4. **(Optional) Google sign-in.** See "Google sign-in" below, then pass the two Google options.
5. **Deploy:**

   ```
   cd backend
   npm install
   npm run deploy -- -c webOrigins=https://a4.yourdomain.com -c alarmEmail=you@example.com
   ```

   Options (`-c name=value`, all optional):

   | Option | Meaning |
   |---|---|
   | `stage` | `prod` (default: data is kept if the stack is deleted, deletion protection on) or `dev` (throw-away, everything is deleted with the stack) |
   | `webOrigins` | Comma-separated https origins of the website, e.g. `https://a4.example.com`. Allowed for CORS, S3 uploads and the sign-in callback. `http://localhost:5173` and `:5180` are always allowed for development |
   | `googleClientId`, `googleSecretName` | Turns on Google sign-in. Give both or neither |
   | `domainPrefix` | Hosted-UI domain prefix; default `seznik-a4-<stage>-<account id>` |
   | `alarmEmail` | Gets the alarm emails (you must click the confirmation link AWS sends) |

   The deploy prints the outputs. Re-deploy with the same options whenever you change code.
6. **Copy the outputs into the apps** (table below), then rebuild the apps (Expo and Vite inline these
   values at build time).

To try it first without risk: `npm run deploy -- -c stage=dev`, test, then `npm run destroy -- -c stage=dev`.

### Where the outputs go

| CloudFormation output | Phone app (`.env`, `EXPO_PUBLIC_*`) | Website (`A4 web/.env`, `VITE_*`) |
|---|---|---|
| `ApiUrl` | `EXPO_PUBLIC_SYNC_API_URL` | `VITE_SYNC_API_URL` |
| `Region` | `EXPO_PUBLIC_COGNITO_REGION` | `VITE_COGNITO_REGION` |
| `UserPoolId` | `EXPO_PUBLIC_COGNITO_USER_POOL_ID` | `VITE_COGNITO_USER_POOL_ID` |
| `UserPoolClientId` | `EXPO_PUBLIC_COGNITO_CLIENT_ID` | `VITE_COGNITO_CLIENT_ID` |
| `HostedUiDomain` | `EXPO_PUBLIC_COGNITO_DOMAIN` | `VITE_COGNITO_DOMAIN` |

None of these is a secret. Leaving them empty keeps the apps in Offline-only mode.

## Google sign-in

1. Google Cloud console, create (or pick) a project, then APIs & Services, OAuth consent screen
   (External; add your app name and support email; publish it when ready).
2. Credentials, Create credentials, OAuth client ID, type **Web application**. Under *Authorized
   redirect URIs* add `https://<HostedUiDomain>/oauth2/idpresponse` (the domain is the `HostedUiDomain`
   output; it is also `<domainPrefix>.auth.<region>.amazoncognito.com`, so you can compute it before the
   first deploy). Note the client ID and the client secret.
3. Store the secret in AWS Secrets Manager (it never goes into the template or the repo):

   ```
   aws secretsmanager create-secret --name seznik/google-oauth --secret-string "{\"clientSecret\":\"<the secret>\"}"
   ```
4. Deploy with `-c googleClientId=<id>.apps.googleusercontent.com -c googleSecretName=seznik/google-oauth`.

## Phone number sign-in (SMS code): read this before relying on it

Cognito sends SMS through **Amazon SNS**, and a new AWS account cannot send to arbitrary numbers yet:

- **SMS sandbox.** New accounts start in the SNS SMS sandbox: you can only text phone numbers you have
  verified in the SNS console. Request production access (SNS console, *Text messaging (SMS)*, *Exit
  SMS sandbox*). AWS support usually answers within a day or two.
- **Origination identity and spend limit.** In production you also need a sender (a sender ID or a
  registered number) and a raised **monthly SMS spend limit** (default is small, around US$1).
- **India (DLT).** SMS to Indian numbers must follow TRAI rules: register your business as an entity on a
  DLT platform (Jio, Airtel, Vi and others), register your **sender ID (header)** and your **message
  templates**, and link them to SNS. Unregistered traffic is blocked by carriers. The templates need
  to match the Cognito messages (`Your Seznik A4 code is {####}` for verification) closely, so register
  that wording or change `smsMessage` in `lib/backend-stack.ts` to your approved template.
- **Cost.** Every code is a billed SMS (a few US cents each, differs by country; check the SNS SMS
  pricing page). Signing up counts, and so does every sign-in with a code.
- **Abuse.** Open SMS sign-up can be used to run up your bill ("SMS pumping"). Keep the SNS spend limit
  low, watch the SNS usage report, and if abuse appears add AWS WAF or a CAPTCHA in front of sign-up.

**Fallback:** if SMS is not ready, email + password and Google work without any of this. The apps should
hide or disable the phone option when it is not available, and nothing else depends on it.

## Cost (small scale, honest ranges)

Prices change; check the AWS pricing pages before you commit. For a few hundred active users, a few MB
of data each:

- Lambda, API Gateway, DynamoDB, S3, Cognito: usually **well under US$5 a month**, often cents. Cognito
  Essentials has a free tier for the first 10,000 monthly active users; Lambda and API Gateway have free
  tiers that cover tens of thousands of calls a month (API Gateway's is for the first 12 months).
- DynamoDB on demand has no free tier for requests but costs about US$0.125 per million reads and
  US$0.625 per million writes (about US$0.25 per GB-month storage after the free 25 GB); point-in-time
  recovery adds about US$0.20 per GB-month.
- S3: about US$0.023 per GB-month, so photos are the main cost driver. The per-user cap is 500 MB.
- CloudWatch logs (30 days) and alarms: roughly US$0.5 to 2.
- **SMS is the real wildcard** (above). Budget it separately.
- Not included: your domain, data transfer out beyond the free allowance.

**Set a safety net:** AWS Billing, Budgets, create a monthly cost budget (for example US$10) with email
alerts at 50%, 80% and 100%. Budgets are not created by this stack on purpose (they need separate
billing permissions).

## Backup and restore

- **DynamoDB:** point-in-time recovery is on (35 days). To restore, AWS console, DynamoDB, the table,
  *Backups*, *Restore to point in time*. It creates a **new** table; copy back what you need (or repoint
  the stack's Lambdas by redeploying with the restored table). `aws dynamodb restore-table-to-point-in-time
  --source-table-name <TableName output> --target-table-name <new name> --restore-date-time <time>`.
- **S3 photos:** versioning is off, so deleted photos are not recoverable. Turn on versioning on the
  bucket if you want that (it costs storage).
- **Cognito users:** not backed up by AWS. Users re-create accounts if the pool is lost; keep the pool
  protected (deletion protection is on in `prod`).
- **Per-user export:** `GET /v1/export` (API.md) gives users their own data.

## Tear down

- `stage=dev`: `npm run destroy -- -c stage=dev` deletes everything including data.
- `stage=prod` keeps data on purpose. To remove it: turn off deletion protection on the DynamoDB table
  and the Cognito user pool (console), run `npm run destroy`, then delete the retained table, user pool
  and the (emptied) S3 bucket by hand. This deletes **all users' data**; it cannot be undone.

## Security notes

- **Isolation:** every item, blob and rate counter is keyed by the caller's Cognito `sub` taken from
  the verified token (API Gateway checks signature, issuer, expiry and client). Nothing in a request
  body or path can pick another user. Tests cover cross-user reads, writes, blobs and deletes.
- **Public client:** the apps cannot keep a secret, so the Cognito app client has none and the hosted-UI
  flow uses PKCE. `USER_PASSWORD_AUTH` sends the password over TLS to Cognito directly (no custom
  server sees it).
- **Tokens:** access and ID tokens last 1 hour, refresh tokens 90 days, token revocation on, user-existence
  errors hidden. The apps must keep refresh tokens in secure storage (Keystore on Android).
- **S3:** all public access blocked, TLS required, server-side encryption on. Upload URLs expire in
  15 minutes and are bound to the content type, exact length and SHA-256 of the file, so a URL cannot be
  used to store anything else. Keys are `<sub>/b/<sha256>`, always built server-side from the token.
- **Limits:** 256 KB per item, 1 MB per request, 8 MB per photo, 500 MB per user, 20 000 items per user,
  120 writes a minute per user, API throttle 50 requests a second. All checked on the server.
- **Logs:** Lambda logs contain only the route, status and duration; access logs contain no IP, headers,
  query or token; validation errors never echo submitted values. Logs are kept 30 days.
- **IAM:** each Lambda has only the DynamoDB actions it uses. The one wildcard in the template is
  `sns:Publish` on `*` in the role Cognito uses to send SMS codes; AWS requires that for phone numbers.
- **Deleting an account** (`DELETE /v1/me`) removes all rows, all photos and the Cognito user.
- **Not included:** AWS WAF, a custom domain for the API/hosted UI, multi-region failover, antivirus
  scanning of uploaded images. Add them if the app grows.

## Tests

`npm test` runs 52 tests: push/pull ordering and paging, idempotent retries, conflict rules (equal base
revision accepted, stale revision with older edit is a conflict, stale revision with newer edit wins),
tombstones, concurrent writers getting gap-free sequence numbers, cross-user isolation, validation
(including that errors do not echo values), quotas and rate limits, blob dedupe, account deletion, the
exact DynamoDB requests (single transaction, consistent reads) with the AWS SDK mocked, local presigned
URL signing (signed headers, expiry), and the Lambda wrapper (error shape, base64 bodies, no PII in logs).

**Not tested without an AWS account:** a real deploy, real Cognito flows (Google, SMS), real S3 uploads
with the checksum header, and real DynamoDB transactions. Do a `stage=dev` deploy and one end-to-end
test from the app before you trust it with real data.
