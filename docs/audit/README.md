# Production audit, December 2026

Five audits were run before the Play Store and website launch. Every finding has an ID, a severity, a file:line reference, repro steps and a suggested fix in its report.

| Area | Report | P0 | P1 | P2 |
|---|---|---|---|---|
| Backend, sign-in, sync, MCP | [backend.md](backend.md) | 3 | 17 | 21 |
| Android app and Play Store | [app.md](app.md) | 6 | 26 | 32 |
| Canvas designer | [canvas.md](canvas.md) | 0 | 11 | 13 |
| Website screens | [web-ui.md](web-ui.md) | 0 | 10 | 15 |
| PDF & Convert tools | [convert.md](convert.md) | 1 | 13 | 15 |

Severity: **P0** blocks launch (security hole, crash, data loss, store rejection). **P1** is a real bug or risk users will hit. **P2** is polish or hardening.

## Launch blockers

| ID | What | Who |
|---|---|---|
| API-02 | AI-connector consent page can be abused to take over an account | Fixed, not deployed |
| API-04 | Phone OTP can be abused to send thousands of paid SMS | Fixed, not deployed |
| API-13 | Client IP behind Cloudflare/DigitalOcean may be wrong, so rate limits act globally | Fixed, not deployed |
| API-19 | Account deletion leaves files and audit IPs behind | Fixed, not deployed |
| APP-60 | App checks for updates over plain HTTP from a LAN address, unsigned | Fixed |
| CONV-01 | 27 new converters not committed or deployed | After fixes are verified |
| API-01 | Plus cannot be bought (no Google Play Billing or web payments) | Owner decision: prices |
| APP-44 | AI chat needs a "report this response" action (Play AI-content policy) | Fixed: the chat screens are removed from the app |

## Not blockers: the apps are already live on Google Play and the App Store

Release signing (APP-40), the AAB (APP-41) and the review demo account (APP-45) are already handled through the existing store listings. Release builds must be signed with the existing upload key. Keep the privacy policy and Data safety form (APP-42/43) in step with new features (AI over MCP, cloud sync, OCR).

## Decisions and details needed from the owner

1. **Privacy policy:** company legal name, registered address, grievance officer name and email, support email.
2. **Shop WhatsApp number** for orders (the button stays hidden until set).
3. **Plus price**, monthly and yearly, to wire Google Play Billing (app) and Razorpay (website).
4. **Crash reporting provider** for the app (for example Sentry).
5. **CAPTCHA** for sign-up (for example Cloudflare Turnstile, free) as a second guard against SMS abuse.

## Not changed on purpose

- The API stays in Bangalore (owner's choice). The audit notes a Singapore move would cut latency to the Singapore database. Round trips are being reduced instead.

## Second round, 26 December 2026

The whole project was audited again after the first fixes and the new app design. All fixes are in the working tree, not deployed.

| Area | Main fixes |
|---|---|
| Backend, database, sync | API no longer crashes when a database connection drops; account mix-ups during sign-out or account change; lost edits and photos; one refused file no longer stops sync; stuck print jobs; 20 copies printed only 9. New migration `backend/db/009_audit2.sql` |
| Printing and connection | Failed page counted as printed; endless jobs; page sent to another printer; pages longer than A4; paper-out, cover and heat reports; double printing; new "Stop after this page"; website stop and disconnect handling |
| App screens | "Also delete cloud data" deleted the whole account; damaged bills file overwritten; unsaved work lost on Back; decimals in bills; double taps; layout at 320 to 360 dp |
| Website | Decimals in bills (499.50 became 49950); PDF editor and canvas losing edits; repeated estimate numbers; covered and clipped buttons |

Open after this round:

- **A4 Lite name:** the vendor SDK licence accepts `Seznik_A4Lite_` only (case-sensitive). Confirm the exact Bluetooth name of a real A4 Lite; another spelling needs a new vendor key.

## Third round, 27 December 2026

Fixed in the working tree, not deployed: the backend items left open above, plus a recheck of all 96 P2 items.

- A phone whose plan ends mid-job can still report the print result.
- Deleting an account, or setting a first password, needs the password or a code.
- MCP: one retry of a lost token refresh; reusing an authorization code cancels its tokens. Daily print limits per AI app.
- Localhost is ignored on the live server. New migration `backend/db/010_audit3.sql`.
- The AI chat screens are removed from the phone app (closes APP-44). The website keeps its assistant.
- Website: stricter Content-Security-Policy, tested on a built site (pages, OCR, PDF editor).
- `/dev/...-lab` design pages are no longer in the live website.

Open:

| ID | What | Who |
|---|---|---|
| CANVAS-21 | Only one font is bundled for the canvas | Owner: choose licensed fonts |
| APP-49 | App size (resource shrinking, OCR data) | Owner decision |
| APP 4B | Play content rating | Owner |
| APP 4D | Over-the-air update code signing | Engineering |
| APP-29 | Printing in the background needs a foreground service | Engineering |
| CONV-20 | PDF work still runs on the page's main thread | Engineering |
| - | Bill-number lock works for one server instance; device plan limits are not enforced | Engineering |
| - | How long data is kept after a plan ends | Owner |
| - | Legal pages still show placeholder company details | Owner |
