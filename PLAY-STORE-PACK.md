# Play Console answers

Copy these into Play Console. Everything here describes version 1.0.0. Parts marked **OWNER** need you.

## 0. Before anything is sent to Google

1. The company name, address, phone, grievance officer and support email are filled in. `npm run check:legal` (in `A4 web`) passes. **OWNER** Read them once and tell me if anything is wrong.
2. **OWNER** Have the legal pages read by a lawyer or your CA. They are written from what the app does; they are not legal advice.
3. The app name is **Seznik A4**. The name can be changed later in Play Console. The package name `com.a4print.app` can never be changed.
4. Deploy the website, so Google can open the links in section 1.
5. **OWNER** Find the upload key (`.jks` or `.keystore` file, its alias and passwords) used for the version already in Play. Put it on this computer with a `keystore.properties` file in the project folder. Without it the build is signed with a test key and Google refuses it. If the key is lost, the Play account owner can ask for a new one: Play Console, App integrity, Request upload key reset.

## 1. Links Google asks for

| Field in Play Console | Link |
|---|---|
| Privacy policy | https://seznik-a4-web-zeta.vercel.app/privacy |
| Account deletion (Data safety) | https://seznik-a4-web-zeta.vercel.app/delete-account |
| Website | https://seznik-a4-web-zeta.vercel.app |
| Terms and conditions (link from the description) | https://seznik-a4-web-zeta.vercel.app/terms |
| Refunds (Razorpay asks for this one) | https://seznik-a4-web-zeta.vercel.app/refunds |
| Contact (Razorpay asks for this one) | https://seznik-a4-web-zeta.vercel.app/contact |

If you move to your own domain, change them here and in Play Console.

## 2. App access (reviewer login)

Answer: **All or some functionality is restricted.** The app cannot be used without signing in, so Google needs a working login or it will reject the app.

- The account is made and tested on the live server: **playreview@seznik.in**, Professional with no end date, no code needed. The password is in `C:\Users\rishi\seznik-a4-keys\play-reviewer.txt`, on this computer only. Copy both into Play Console, App content, App access.
- Do not change its password or delete it while the app is in the store: Google signs in again for later reviews.
- Text for the instructions box:

> Open the app, tap "Sign in", close the phone number box if it opens, tap "Use email and password", and enter the email and password above. No code is needed. All tools work without a printer: open any tool, then "Preview & print" to see the page. Printing itself needs a Seznik Bluetooth thermal printer. Paid (Professional) features are already on for this account.

## 3. Ads

Does your app contain ads? **No.**

## 4. Target audience

- Target age: **18 and over** only.
- Could the store listing unintentionally appeal to children? **No.** Keep cartoon pictures out of the screenshots. Kids sheets are described as "for parents and teachers to print".

Choosing an age group under 18 puts the app under Google's Families rules, which are much stricter.

## 5. Content rating (IARC form)

Category: **Utility, productivity, communication or other.**

| Question | Answer |
|---|---|
| Violence, blood, fear | No |
| Sexual content or nudity | No |
| Bad language | No |
| Drugs, alcohol, tobacco | No |
| Gambling, or simulated gambling | No |
| Users can interact or exchange content with each other | No |
| Shares the user's location with others | No |
| Lets users buy digital goods | Yes, once Professional is on sale in the app |

## 6. Data safety form

**First questions**

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes |
| Is all data encrypted in transit? | Yes |
| How can users create an account? | Username and password; and OAuth if Google sign-in is on |
| Can users ask for their data to be deleted? | Yes, in the app and at the link in section 1 |

**Data types.** "Shared" is **No** for every row: our hosting and SMS companies are service providers, and a connected AI app only gets what the user approves.

| Data type | Collected | Required? | Why |
|---|---|---|---|
| Name | Yes | Optional | Account management |
| Email address | Yes | Optional (or phone) | Account management |
| Phone number | Yes | Optional (or email) | Account management |
| User IDs | Yes | Required | Account management, app functionality |
| Purchase history | Yes, once Professional is on sale | Optional | App functionality (which plan is on) |
| Photos | Yes, Professional sync only | Optional | App functionality |
| Files and docs | Yes, Professional sync only | Optional | App functionality |
| Other user-generated content | Yes, Professional sync only | Optional | App functionality |
| App interactions (daily count of conversions and PDF saves) | Yes | Required | App functionality |
| Diagnostics (from Google's on-device text recognition) | Yes | Required | Analytics |
| Device or other IDs (a random id per signed-in device) | Yes | Required | App functionality, security |

**Not collected:** location, contacts, messages, calendar, audio, health, web history, installed apps, card or bank details.

## 7. Permissions, if Google asks

| Permission | Reason |
|---|---|
| Bluetooth scan and connect | Finds the user's printer and sends the page. Marked "never for location". |
| Location, Android 11 and older only | Old Android needs it for any Bluetooth search. The app does not read the location. |
| Storage, Android 12L and older only | Opens and saves the user's PDFs and pictures. |
| Camera | Only when the user takes a photo or scans a page. |
| Notifications | Only when the user sets a paper reminder in the shop. The phone makes the reminder itself; nothing is sent from a server. |
| Start at boot | Puts the user's paper reminder back after the phone restarts. |
| Vibrate, Internet | Small touch feedback; sign-in and sync. |

## 8. Other declarations

| Declaration | Answer |
|---|---|
| Shopping | The shop lists Seznik printers and paper. "Buy on Amazon" opens Amazon, which takes the order and payment. These are physical goods, so Play billing is not used for them. |
| Government app | No. The app has general templates for office and court work. It does not speak for any government body. |
| Financial features | None |
| Health features | None |
| News app | No |
| Advertising ID | Not used |

Do not use a government emblem, the word "official", or a court or police logo in the listing. Google removes apps that look like they act for the government.

## 9. Store listing

**Name (30 letters at most):** Seznik A4

**Short description (80 letters at most):**

> Edit PDFs, make bills, letters and study sheets, and print on A4 without ink.

**Full description:**

> Make a document, edit a PDF, or pick a ready template, then print it on A4 from your phone. Your Seznik thermal printer needs no ink and no cable.
>
> EDIT AND CONVERT
> • Edit the words inside a PDF, line by line
> • Read a scanned page and correct it
> • Sign, fill forms and white-out
> • Merge, split, rotate and protect PDFs
> • Turn photos into PDF, and PDF into Word or text
>
> READY FORMATS
> • Bills and quotations for shops
> • Letters, agreements, affidavits and applications
> • Resume and biodata
> • ID and passport photo sheets
> • Study sheets, and kids' worksheets for parents and teachers
> • A design canvas with templates, photos, QR codes and Hindi text
>
> PRINT
> • Bluetooth printing on A4 rolls, sheets and black mark paper
> • Preview every page before it prints
>
> SEZNIK SHOP
> • See Seznik printers, paper rolls and sheets, and buy them on Amazon
> • Set a reminder before your paper runs out
>
> WORKS OFFLINE
> Sign in once with internet. After that your work stays on your phone and the tools work offline.
>
> Templates are general formats, not legal, tax or financial advice. The app is not connected to any government office.
>
> Printing needs a supported Seznik A4 thermal printer, sold separately.
> Terms: https://seznik-a4-web-zeta.vercel.app/terms

**Category:** Productivity. **Tags:** Document editor, PDF, Printing.

**Pictures** (all in `store/google-play/`, in the sizes Google asks for). Upload them in this order. The text is the alt text for each one.

| File | Alt text |
|---|---|
| `icon-512.png` | App icon, 512 x 512 |
| `feature-graphic-1024x500.png` | Seznik A4, pages coming out of an A4 thermal printer |
| `phone-1-print-without-ink.png` | Home screen of the app and a page printing on an A4 thermal printer without ink |
| `phone-2-edit-pdf.png` | Editing the words inside a PDF on the phone |
| `phone-3-word-to-pdf.png` | Changing a Word file to PDF |
| `phone-4-agreements.png` | Ready agreement and affidavit formats |
| `phone-5-every-page.png` | Previewing every page before printing |
| `phone-8-homework-to-tattoos.png` | Study sheets, worksheets for parents and tattoo stencils |

**Keep back for now:** `phone-6-far-print.png` and `phone-7-cloud-files.png`. They show Professional features, and Professional cannot be bought in the app yet. Add them when it can.

Say "Claude", "ChatGPT" or "Professional" in the listing only when that feature can be bought and used.

## 10. Upload

Google takes an app bundle (`.aab`), not the APK, signed with the same upload key as the version already in Play. The new build must have a higher version code than the last one uploaded. This build is version 1.0.0 with version code 54. **OWNER** Look in Play Console, App bundle explorer: if the last code there is 54 or more, tell me the number and I raise it.

## 11. Selling Professional

- **Price:** 199 rupees a month or 999 rupees a year, plus 18% GST: 234.82 or 1,178.82 rupees are taken. The prices are in `src/lib/plan.ts`; the server makes the plans at Razorpay itself.
- **Website:** Razorpay Subscriptions with autopay (UPI, card, bank). It goes on sale when the server has three settings: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. In the Razorpay dashboard, **Subscriptions** and **Flash Checkout** must be turned on. Webhook address: `https://seznik-a4-api-d2d6s.ondigitalocean.app/v1/billing/razorpay/webhook`, with every event that starts with `subscription.`
- **Phone app:** Google allows only Google Play Billing for this. The products can be made in Play Console only after the first bundle is uploaded, so version 1.0.0 explains Professional and says it is coming soon. The app must never link to the website's payment page. Professional bought on the website does work in the app after signing in.
