# PDF & Convert audit: website and phone app (41 tools)

Date: 23 Dec 2026. Read-only audit: no project files were changed.

Evidence is in `C:\Users\rishi\AppData\Local\Temp\claude\s\197535952715\scratchpad\audit\convert\`:

| What | Where |
|---|---|
| Test fixtures | `files\` |
| Drivers | `run.cjs`, `neg.cjs`, `live-usage.cjs`, `routes.cjs`, `printprep.cjs` |
| Raw results | `run-all.log`, `run-extra.log`, `neg.log`, `routes-local.log` |
| Outputs and screenshots | `out\`, `neg\`, `live-dl\`, `shots\` |

**Fixtures used:**
- a 22.9 MB, 6-page, image-heavy PDF (`big-cards.pdf`)
- a 120-page text PDF
- three 12 MP photos and a photographed page
- a `.docx` with tables, pictures and Hindi
- a 3-sheet `.xlsx` (300 rows, 22 columns, Hindi)
- a `.pptx` with a photo, a table and Hindi
- Hindi `.txt`, `.md` and `.html`
- password PDFs: RC4, AES-128, AES-256 and the app's own output
- random-bytes, empty, truncated and renamed files

---

## 1. Why are the converters "not working"?

The converter engines themselves work. On the local dev server with `?mock=1`, 38 of the 41 tools produced correct output from the realistic files. Flatten and Repair only "failed" because their message vanished (see CONV-14 and CONV-15). Redact passed on a re-run.

What the user hits is everything around the engines.

### 1. On `localhost:5180` without `?mock=1`, every tool page is blocked

This is the only place the 41 tools exist. The page shows **"Cloud sync is not set up yet. Everything you make stays in this browser, as before."** No file picker appears.

- **Evidence:** `shots\localhost_5180_pdf_merge.png`.
- **Cause:** `A4 web` has no `.env.local`, so `readCloudConfig()` returns null.
  - `useMcpAccount()` then returns `not-configured` (`A4 web/src/lib/mcp/account.ts:24`).
  - `AccessGate` renders `<NotSetUp/>` instead of the tool (`A4 web/src/pages/pdf/parts.tsx:46`).
  - The phone app handles the same case as `'local'` and lets the tools run (`src/lib/convert/usage-client.ts:29`). The website does not.
- `?mock=1` hides this, which is why the earlier `ui-test.cjs` run was green.

### 2. The live site does not have the new tools at all

`https://seznik-a4-web-zeta.vercel.app` runs commit `27c04f9`, which has 14 tools.

- **Untracked in git:**
  - 7 of the 8 shared engines: `pdf-pages.ts`, `pdf-security.ts`, `open-docs.ts`, `pptx.ts`, `pdf-images.ts`, `docx-write.ts`, `text-diff.ts`
  - the web pages `FixTools.tsx`, `FromPdfTools.tsx`, `PrintTools.tsx` and `one-pdf.tsx`
  - the phone's `more-tools.tsx`
- **Uncommitted:** the rest of the changes.
- **Effect:** `/pdf/rotate` on live bounces to `/pdf` (`shots\seznik_a4_web_zeta_vercel_app_pdf_rotate.png`).

### 3. On live, every tool requires sign-in before a file can even be picked

This also applies to visitors who chose "This browser only" (`shots\seznik_a4_web_zeta_vercel_app_pdf_merge.png`). The phone app does the same for signed-out users and "This phone only" users.

To a normal visitor, the converters "don't work".

### 4. When signed in, the daily-count call causes real bugs

The live build was driven with a simulated signed-in session and an intercepted API (`live-usage.cjs`; results in `live-dl\`):

| Scenario | What happens |
|---|---|
| Server slow, user clicks Download 3 times | **3 conversions charged** for one file (CONV-04) |
| Session rejected (401) | The page reloads through `/auth` and **the user's merged file is gone**, with no message (CONV-05) |
| Server 404 / unexpected | Toast "Not found"; the download is blocked |
| 500, offline or timeout | Falls back to a separate browser counter: the chip jumps from "7 of 10" to "9 of 10 (offline)". A timeout leaves the button dead for 15 s with no spinner. |
| 429 limit | Limit panel shown and the file is kept (correct) |
| 429 rate | "Too many at once…" (correct) |

**Usage counting itself is correct.** Each result was charged exactly once, and repeat downloads were free, for all 49 runs. The backend tests pass (`backend/server/test/tools-usage.test.ts`, 13/13).

Unverified: whether migration 007 (the `tool_usage` table) has run on the production Neon database. The read-only query was blocked by the auto-mode permission classifier. If it has not run, every conversion silently uses the offline counter (`e500` scenario).

### Short answer

- **On your computer:** the tools are gated behind a cloud configuration that does not exist in dev.
- **On the live site:** the new tools were never deployed, and the old ones are behind a sign-in wall.
- **For signed-in users:** the charge step can double-charge and can wipe their result.

---

## 2. Tool matrix

**Columns:**
- **Web local:** dev server with `?mock=1`, realistic files, output rendered and checked. Times are from clicking the action to the result, plus the download.
- **Web live:** the deployed build. "Not deployed" = the route redirects to `/pdf`. "Gated" = sign-in wall.
  - Only Merge was driven end to end on live, with a simulated session.
  - The other 13 deployed tools share the same frame and usage client, so they behave the same way.
- **Phone:** code review only; no device was available.

| # | Tool | Web local | Web live | Phone (code) | Notes |
|---|---|---|---|---|---|
| 1 | Edit PDF | works (Hindi text, 120 p, 13.9 s) | gated | works | Phone prints non-Latin as "?" (warned) |
| 2 | Sign PDF | works (redirects to editor) | not deployed | works (`edit?tool=sign`) | |
| 3 | Redact PDF | works (page rasterised, text gone: verified) | not deployed | web only | |
| 4 | Page numbers | works (22.9 MB, 0.8 s) | gated | works | |
| 5 | Watermark | works (Hindi, 2.8 s, 0.56 s UI stall) | gated | works (Latin only) | |
| 6 | Header & footer | works | not deployed | works (Latin only) | Default text is very small |
| 7 | Edit PDF details | works (Hindi title) | not deployed | works | |
| 8 | Images to PDF | works; partial on bulk | gated | works | 24 × 12 MP photos: 2.3 s freeze, 132 MB PDF (CONV-20) |
| 9 | Scan to PDF | partial | not deployed | uses `/scan` screen | No page detection; table background prints solid black (CONV-21) |
| 10 | Word to PDF | partial | gated | works (text PDF) | Correct look; the web download is image-only, 1 MB/page (CONV-07); fake `.docx` gives a raw JSZip error (CONV-12) |
| 11 | PowerPoint to PDF | works (landscape, Hindi) | not deployed | works | |
| 12 | Excel / CSV to PDF | partial | gated | works | Sideways setting ignored, so a 22-column sheet is squashed (CONV-08); random bytes accepted (CONV-11); 13.7 s, 249 MB heap, 6.5 MB for 11 pages |
| 13 | OpenDocument to PDF | works | not deployed | works | Wrong error wording (CONV-13) |
| 14 | RTF to PDF | works | not deployed | works | |
| 15 | EPUB to PDF | works | not deployed | works | Wrong error wording (CONV-13) |
| 16 | Markdown to PDF | works (Hindi) | gated | works | Image-only download (CONV-07) |
| 17 | Text to PDF | works (Hindi) | gated | works | 1.35 MB for 4 pages (CONV-07) |
| 18 | HTML to PDF | partial | gated | works | Scripts removed (good); content wider than the page is cut off (CONV-08) |
| 19 | SVG to PDF | works | not deployed | works | |
| 20 | PDF to Word | works (120 p in 4.4 s; scan via OCR 16 s) | not deployed | partial | Phone OCRs every page and stops at 200 (CONV-23) |
| 21 | PDF to PowerPoint | works (4.6 MB) | not deployed | web only | |
| 22 | PDF to text | works (120 p, 8 s) | not deployed | partial | CONV-23 |
| 23 | PDF to images | works (120 p, 11.9 s, 50 MB ZIP) | gated | web only | Possible stuck spinner (CONV-18) |
| 24 | Extract images | works (6 photos, full size) | not deployed | works | |
| 25 | OCR PDF | works (photographed page, 8.9 s) | not deployed | partial | Phone is Latin only and has the 200-page cap (CONV-23, CONV-25) |
| 26 | Merge PDFs | works (23 MB + 120 p, 2.4 s) | gated; verified with session | works | Silent 50-file cap (CONV-19) |
| 27 | Split / extract | works (120 files, ZIP) | gated | works | |
| 28 | Organise pages | works | gated | works | |
| 29 | Rotate | works | not deployed | works | |
| 30 | Delete pages | works | not deployed | works | |
| 31 | Crop | works | not deployed | works | |
| 32 | Resize to A4 | works (Letter / Legal / landscape) | not deployed | works | |
| 33 | 2 or 4 per sheet | works (120 p → 60 sheets) | not deployed | works | |
| 34 | Booklet | works (imposition correct) | not deployed | works | Needs double-sided printing; Seznik thermal printing is single-sided |
| 35 | Darken for thermal | works (4.2 s) | not deployed | web only | |
| 36 | Compress | works on images; broken on text PDFs | gated | web only | 143 KB text PDF → 28.4 MB (CONV-10) |
| 37 | Protect | works (22.9 MB, 12.5 s) | not deployed | works | |
| 38 | Unlock | RC4 / AES-256 work; AES-128 partial | not deployed | partial | AES-128 → 70 MB image PDF (CONV-09); phone fails on AES-128 and AES-256 |
| 39 | Flatten | works; the "no fields" message is only a 3.6 s toast | not deployed | works | CONV-15 |
| 40 | Repair | partial | not deployed | works (pdf-lib path only) | Half-downloaded file not recovered; raw "Invalid PDF structure." (CONV-12, CONV-16) |
| 41 | Compare | works | not deployed | web only | 120 p vs 1 p: 61 s, 122 pages, **168 MB** report (CONV-07) |

**Consistency:**
- **Local:** 41 hub cards, 41 icons and 27 "New" tags. All 41 card links and all 42 landing-page `/pdf` links open a tool page, with no 404 or redirect to the hub. Search works ("aadhaar", "2 per page"). The phone icon map is typed, so it is complete.
- **Live:** 14 cards, consistent with its own build. The live landing page has no converter grid.
- **Phone:** all 35 `app: true` tools have a working code path. The 6 web-only tools are listed on the hub with a link to a dead URL (CONV-22).

**Bad input, website, all handled without a crash or stuck spinner:**
- **Clear message:** random bytes, empty files, a JPG renamed `.pdf`, a truncated PDF, and a locked PDF in 13 tools.
- **Correct handling in Unlock:** an unlocked PDF, and a wrong password.
- **Problems:** the wording issues are in CONV-11 to CONV-14.

---

## 3. Findings

**Severity:** P0 blocks launch, loses data or crashes. P1 is a visible bug. P2 is polish.

**Effort:** S is under half a day, M is 1–2 days, L is more.

### CONV-01: P0. The 27 new tools and engines are not committed or deployed (M)

- **Where:** `git status` shows these as untracked:
  - `src/lib/convert/{pdf-pages,pdf-security,open-docs,pptx,pdf-images,docx-write,text-diff,xml,zip}.ts`
  - `A4 web/src/pages/pdf/{FixTools,FromPdfTools,PrintTools,one-pdf}.tsx`
  - `src/components/pdf-tools/more-tools.tsx`
  - `A4 web/src/pages/site/home/`

  `PdfTool.tsx`, `tools.ts` and others are modified but not committed.
- **Repro:**
  1. Open `https://seznik-a4-web-zeta.vercel.app/pdf/rotate`. It redirects to `/pdf`, and the hub shows 14 tools.
  2. `git show HEAD:src/lib/convert/tools.ts` has 14 entries.
- **Fix:**
  1. Commit on a branch.
  2. Run `npm run build` (tsc passes: 0 errors) and deploy a Vercel preview.
  3. Re-run this suite against the preview before promoting it.

  Until it is committed, one bad `git checkout` loses all of this work.

### CONV-02: P1. The web tools are blocked whenever cloud is not configured (this is the local "not working") (S)

- **Where:**
  - `A4 web/src/lib/mcp/account.ts:24`
  - `A4 web/src/lib/tools-usage.ts:223-230`
  - `A4 web/src/pages/pdf/parts.tsx:46`
- **Repro:** open `http://localhost:5180/pdf/merge` without `?mock=1`. It shows "Cloud sync is not set up yet", with no picker (`shots\localhost_5180_pdf_merge.png`). The copy says your work "stays in this browser" while the tool is unusable.
- **Fix:** do what the phone does (`usage-client.ts:29`): treat `not-configured` as `local` and count with the offline counter. Alternatively, add `.env.local` with `VITE_SYNC_API_URL` for dev and document it in `A4 web/README.md`.

### CONV-03: P1. A sign-in wall stands before any tool can be used, on web and phone (M, product decision)

- **Where:**
  - `parts.tsx:36-48` (`AccessGate`)
  - `account.ts:26`: `mode !== 'cloud'` means signed-out
  - `src/lib/convert/usage-client.ts:30`
  - `src/app/pdf-tools/[tool].tsx:321-329`
- **Repro:** visit any live `/pdf/*` page signed out, or in "This browser only" mode. You see "Sign in to use the PDF tools" and cannot pick a file.
- **Fix:**
  - Let signed-out users pick, convert and preview.
  - Ask for sign-in only at Download, Print or Share, and keep the result in memory across sign-in (see CONV-05).
  - Or give anonymous users a small browser or device allowance.

### CONV-04: P1. Repeated clicks while the count request is pending charge several times; no busy state for up to 15 s (S)

- **Where:**
  - Web: `parts.tsx:230-243` (`useCharge`; `paid.current` is set only after success, and there is no in-flight promise). It is used by every Download, Print and Send button, for example `parts.tsx:321-338` and `ToPdf.tsx:293-317`.
  - Phone: the same pattern in `src/components/pdf-tools/usage.tsx:69-80` (`useChargeOnce`).
- **Repro:** `live-usage.cjs slow`. With the server answering in 3 s, clicking Download PDF 3 times sends `consumes: 3`, and the chip goes from 7 to 4 left.
- **Fix:**
  - Keep the in-flight promise in a ref and return it to concurrent callers.
  - Disable the action buttons and show a spinner while charging.
  - Shorten the timeout to about 6 s before falling back.

### CONV-05: P1. An expired or rejected session throws away the user's result (S)

- **Where:** `parts.tsx:239`: `if (r.signin) window.location.assign(signInHref())`.
- **Repro:** `live-usage.cjs e401`.
  1. Merge two files.
  2. Click Download.
  3. The page navigates to `/auth?next=/pdf/merge`, comes back, and the merged file is gone. No message is shown (`live-dl\e401.png`).

  If the refresh succeeds but the API keeps returning 401, this repeats on every attempt.
- **Fix:**
  - Show the sign-in panel in a modal or popup and keep the page state.
  - Or stash the result in IndexedDB before redirecting and restore it on return.
  - Never redirect without telling the user.

### CONV-06: P1. "Download PDF" from every HTML-based converter is a 305 dpi picture PDF: huge, not searchable (M)

- **Where:**
  - `A4 web/src/lib/pdf/render.ts:100-115` (`htmlToPdfBytes`)
  - Used by `ToPdf.tsx:297` (Word, Excel, Text, Markdown, HTML, ODT, RTF, EPUB, SVG) and `FixTools.tsx:519` (Compare)
- **Repro:** convert the fixtures (`out\*`). None of the pages has extractable text.

  | Output | Pages | Size |
  |---|---|---|
  | `stock.xlsx` | 11 | 6.6 MB |
  | `agreement.docx` | 5 | 5.1 MB |
  | `hindi.txt` | 4 | 1.35 MB |
  | Compare, 120 p vs 1 p | 122 | **168 MB** (61 s) |

  The phone builds a real text PDF (`expo-print`), so the website output is worse than the phone's.
- **Fix:**
  - Make "Download PDF" produce a text PDF. Options: a print-to-PDF service, a pdf-lib layout with embedded Noto fonts, or keep the picture PDF but add an invisible text layer (the OCR code already does this).
  - At minimum, use about 200 dpi and JPEG quality 0.8, and render Compare as text.

### CONV-07: P1. Sideways pages and wide content are ignored by Download PDF and Print on Seznik (M)

- **Where:**
  - `A4 web/src/lib/printer/render.ts:132-140` (`htmlPages` always lays out at portrait A4 width)
  - `render.ts:107` (`widthPt` is fixed to portrait)
  - The toggle is at `ToPdf.tsx:229`.
- **Repro:**
  - Excel → PDF with `stock.xlsx`. The UI says "Sideways page (auto: on)", but the 22-column sheet comes out portrait with words broken mid-word ("Colu/mn", "valu/e") (`out\sheet\crop.png`).
  - HTML → PDF with a 1400 px paragraph: the end of the line is cut off (`out\html\p1.png`).
  - Sheet titles can also sit alone at the bottom of a page.
- **Fix:** when the document's `@page` is landscape, lay out at 297 mm and rotate each page image 90° for the upright printer and the PDF. Scale overflowing content to fit the width instead of clipping it.

### CONV-08: P1. Unlocking an AES-128 PDF on the web turns it into a huge picture PDF; the phone cannot unlock any AES file (M)

- **Where:**
  - `src/lib/convert/pdf-security.ts:91-93`
  - Fallback: `A4 web/src/pages/pdf/FixTools.tsx:337-345`
  - Phone: `src/components/pdf-tools/more-tools.tsx:168` (Hermes has no `crypto.subtle`, so AES-256 is refused too)
- **Repro:** unlock `files\locked-aes128.pdf` (147 KB, 120 pages). It takes 42.8 s, gives a 70.6 MB output, and the text is lost. AES-128 is common for bank statements and e-Aadhaar. RC4 and AES-256 on the web work (0.29 MB, text kept).
- **Fix:**
  - Add AES-128 decryption. It is AES-CBC with an MD5-derived key; implement it in JavaScript or use a library such as `pdf-lib-plus-encrypt` or qpdf-wasm.
  - On the phone, use a pure-JS AES (for example `aes-js`) and SHA-256, or a native module.

### CONV-09: P1. Compress can make a file 200× bigger and still offers it for download (S)

- **Where:** `A4 web/src/pages/pdf/PageTools.tsx:730-760`.
- **Repro:** compress `long-120p.pdf` (143 KB). The result is 28.4 MB, shown as "Done, but it did not get smaller", with the "after" size in green. Download, Print and Send are still offered and charged (`out\compress-text.png`).
- **Fix:**
  - Detect text-only pages and keep them as they are; only re-encode image XObjects.
  - If the result is bigger, do not offer it and do not charge; say "Already as small as it gets".

### CONV-10: P1. Excel / CSV accepts any file and makes a garbage PDF (S)

- **Where:**
  - `src/lib/convert/documents.ts:67-82` (SheetJS parses unknown bytes as text)
  - `ToPdf.tsx:86-101`
- **Repro:** pick `files\random.xlsx`. A table of mojibake appears, with Download, Print and Send available (`neg\sheet-random.png`).
- **Fix:** check the magic bytes first: `PK` for xlsx/ods, `D0CF11E0` for xls, or valid UTF-8 text for csv. Reject when more than about 5% of characters are replacement or control characters.

### CONV-11: P1. Raw library errors are shown to users (S)

- **Where:**
  - `ToPdf.tsx:145` (passes `e.message` through)
  - `FixTools.tsx:270` (passes the pdf.js message through)
  - `A4 web/src/lib/tools-usage.ts:175` (passes the server message through)
- **Repro and what the user sees:**

  | Input | Message shown |
  |---|---|
  | `text-renamed.docx`, or a PDF into Word to PDF | "Could not convert this file: Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html" |
  | Repair of `random.pdf` or `truncated.pdf` | "Invalid PDF structure." |
  | API 404 | "Not found" |

- **Fix:** map known failures to plain words, for example "This isn't a Word (.docx) file". For the Word tool, sniff `%PDF`, `PK` and `D0CF` and say what the file actually is.

### CONV-12: P2. Wrong file-type wording in the ODT, EPUB and PPTX errors (S)

- **Where:** `src/lib/convert/zip.ts:22`.
- **Repro:** a random `.odt` or `.epub` shows "…or an old format (.ppt, .doc) that needs saving again".
- **Fix:** pass the format name from the caller.

### CONV-13: P2. The locked-PDF message does not mention the Unlock tool (S)

- **Where:** `src/lib/convert/pdf-tools.ts:41`.
- **Repro:** put `protected-secret1.pdf` into Rotate, Merge or any of 13 PDF tools. The message says "…remove the password (print it to a new PDF), then try again."
- **Fix:** say "Use Unlock PDF first" and link to `/pdf/unlock` (web) or `/pdf-tools/unlock` (phone).

### CONV-14: P1. Errors and "nothing to do" outcomes are only a 3.6-second toast (S)

- **Where:**
  - `parts.tsx:212-222` (`useToastLine`, 3600 ms)
  - `one-pdf.tsx:33`
  - `FixTools.tsx:270`
- **Repro:**
  - Flatten `big-cards.pdf`: "This PDF has no form fields…" flashes and disappears. The page then looks as if nothing happened; the automated run waited 3 minutes.
  - Repair `truncated.pdf`: the same, for 5 minutes.
- **Fix:** show failures as a persistent `.notice` in the side panel, as `OnePdf` already does for open errors. Keep toasts for success only.

### CONV-15: P2. Repair cannot recover a half-downloaded PDF, which is its advertised use case (M)

- **Where:**
  - `src/lib/convert/pdf-pages.ts` (`repairPdf`)
  - `FixTools.tsx:214-237`
- **Repro:** repair `files\truncated.pdf`, the first 11.4 MB of the 6-page file. The catalog, the page tree and the first page objects are intact, but the result is "Invalid PDF structure." with 0 pages recovered.
- **Fix:** scan the bytes for `n 0 obj` and rebuild an xref from what is there. Build a page tree from the `/Type /Page` objects that survive, and skip objects whose streams are cut short.

### CONV-16: P2. The charge happens before the output exists, and is not refunded when the next step fails (S)

- **Where:**
  - `ToPdf.tsx:293-317`: charge, then `htmlToPdfBytes`; charge, then `printDirect`
  - `parts.tsx:327-331`: charge, then printer connection
  - `parts.tsx:388`: "Send to phone…" charges before `SendToPhone`, which then tells Free users "a Plus feature"
- **Repro:** code path. Retrying the same result is free, because the charge is keyed to the result, so the loss is one count.
- **Fix:** charge after the bytes are ready, or after the printer has connected. Check `canPrintRemotely()` before charging for Send to phone.

### CONV-17: P2. The offline counter is separate from the server count and easy to bypass (M)

- **Where:**
  - `A4 web/src/lib/tools-usage.ts:142, 165-174`
  - `src/lib/convert/usage-client.ts:96, 137`
- **Repro:** `live-usage.cjs e500` or `offline`. The server said 7 of 10 left; after one offline conversion the chip shows "9 of 10 conversions left today (offline)". Blocking the API host gives 10 extra conversions a day, and clearing `localStorage` resets them.
- **Fix:**
  - Start the offline count from the last server numbers.
  - Reconcile queued offline uses with `/consume` when back online.
  - Treat 5xx answers as errors rather than as "offline".

### CONV-18: P2. PDF to images and Compress can leave a spinner stuck (code-verified only) (S)

- **Where:** `PageTools.tsx:735` and `PageTools.tsx:1003`. `await openPdfjs()` runs before the `try`, so if pdf.js refuses a file that pdf-lib accepted, `setProgress(null)` never runs and the button stays disabled. The rejection is also unhandled (`void make()`).
- **Repro:** not reproduced with the fixtures; every file pdf-lib accepted, pdf.js also opened.
- **Fix:** move the call inside the `try`.

### CONV-19: P2. Merge silently ignores files beyond 50 (S)

- **Where:** `PageTools.tsx:266` (`list.slice(0, 50)`).
- **Fix:** show "Up to 50 files at a time", as Images to PDF does (`ImagesToPdf.tsx:99`).

### CONV-20: P2. Main-thread freezes and very large outputs with photos (M)

- **Where:**
  - `ImagesToPdf.tsx:120-126` (`Promise.all` decode, then `imagesToPdf` on the main thread)
  - `src/lib/convert/pdf-tools.ts` (`imagesToPdf` embeds the originals)
- **Repro:**
  - 24 × 12 MP photos: a 2.27 s frozen frame, a 132 MB PDF, and a 13 s download.
  - Smaller stalls: watermark with Hindi 0.56 s, Compare 0.57 s, editor with Hindi 0.55 s.
- **Fix:**
  - Downscale to about 300 dpi for the cell size, with a "keep originals" option.
  - Decode with `createImageBitmap` one at a time.
  - Move pdf-lib work into a Worker.

### CONV-21: P2. Web "Scan to PDF" has no page detection or crop (M)

- **Where:** `ImagesToPdf.tsx:40-75` (`scanLook` only applies a grey levels curve).
- **Repro:** `files\docphoto.jpg`, a page on a dark table. The output prints a full-bleed solid-black border around the tilted page (`out\scan\Scan 2026-12-23.png`). On a thermal printer that wastes heat and time, and it looks broken.
- **Fix:**
  - Find the document edges (a canvas/OpenCV.js quad), warp, crop, and whiten the background.
  - At minimum, offer manual crop corners.

### CONV-22: P1. The phone app sends users to `seznik.in/pdf`, which is a 404 (Shopify) (S)

- **Where:**
  - `src/app/pdf-tools/index.tsx:70`
  - `src/app/pdf-tools/[tool].tsx:80`
  - `src/app/pdf-tools/edit.tsx:63`, `edit.tsx:101`, `edit.tsx:169`
- **Repro:** `curl https://seznik.in/pdf` and `https://seznik.in/pdf/edit` both return 404.
- **Fix:** use the real web address from one constant (the same place as `VITE_SYNC_API_URL`'s web origin), and make the text a tappable link.

### CONV-23: P1. Phone PDF to Word, PDF to text and OCR read at most 200 pages, silently, and OCR even text PDFs (M)

- **Where:**
  - `src/components/pdf-tools/more-tools.tsx:357-363` (`Math.min(first.pageCount, 200)`)
  - `more-tools.tsx:169-198`
- **Repro (code):**
  - A 300-page PDF gives a `.docx` or `.txt` with pages 201–300 missing, and no notice.
  - Every page goes through ML Kit OCR even when the PDF has a text layer. That is slower and loses accuracy compared with the website, which reads the text layer first.
  - The wait is a `withLoading('Reading the pages…')` with no progress and no cancel, although the handle supports both (`src/lib/dialog-core.ts:418`).
- **Fix:**
  - Read the text layer first (pdf.js-like extraction, or the native renderer).
  - Report pages that were not read.
  - Use `handle` for "Page 12 of 120" and a Cancel button.

### CONV-24: P1. The phone charges twice on a double tap (S)

- **Where:** `src/components/pdf-tools/usage.tsx:69-80`. The call sites are `src/app/pdf-tools/[tool].tsx:278-316` and `src/app/pdf-tools/edit.tsx:215-220`.
- **Repro (code):** this is the same pattern as CONV-04, which was verified on web. `paid.current` is set only after `await charge()`, so two quick taps on "Preview & print" or "Share" send two consume calls.
- **Fix:** keep an in-flight promise and disable the footer buttons while charging.

### CONV-25: P2. Phone OCR is Latin only; Hindi scans are not made searchable (S)

- **Where:** `src/components/pdf-tools/more-tools.tsx:189` (`readPages(file.uri, 'latin')`). PDF to Word and PDF to text do offer Hindi (`more-tools.tsx:314`); the website OCR offers English + Hindi.
- **Fix:** add the same script picker to OCR.

### CONV-26: P2. Unhandled promise rejections in the phone file pickers (S)

- **Where:**
  - `src/app/pdf-tools/[tool].tsx:127-165` (`pick()`, called as `void pick()`, with no try)
  - `src/app/pdf-tools/edit.tsx:112-114` (`open()`)

  `DocumentPicker.getDocumentAsync` or `launchImageLibraryAsync` can reject, for example "Different document picking in progress" on a double tap, or a provider error from Drive.
- **Fix:** wrap both in `attempt()` and toast with `friendlyError`.

### CONV-27: P2. Phone Images to PDF asks for photo-library permission it does not need (S)

- **Where:** `src/app/pdf-tools/[tool].tsx:129` (`ensurePermission('photos')` before `launchImageLibraryAsync`). The system photo picker needs no permission; if the user denies, the tool is blocked.
- **Fix:** drop the permission check here. This also helps Play Store review of photo and video permissions.

### CONV-28: P2. Phone editor, watermark and header/footer are English-only (S–M)

- **Where:**
  - `src/app/pdf-tools/edit.tsx:168-170` (Hindi prints as "?")
  - `more-tools.tsx:65`
  - `[tool].tsx:595`

  The website rasterises text with the browser (`canvasTextRaster`). The phone could do the same with Skia, which is already used in `phone-files.ts`.
- **Fix:** render non-Latin text to PNG with Skia and embed it.

### CONV-29: P2. Console errors on every HTML conversion (S)

- **Where:** `A4 web/src/lib/printer/render.ts:361`. `setAttribute('viewBox', '__VIEWBOX__')` on a live SVG logs "Error: <svg> attribute viewBox: Expected number" (and the same for width and height) on every conversion and print. This noise hides real errors in support logs.
- **Fix:** build the template as a string, or use valid placeholder numbers.

---

## 4. Not verified, and why

- **Print on Seznik (Web Serial / BLE) and the browser print dialog:** no printer is connected, and headless Chrome cannot open the dialog.
  - The page-image preparation was measured instead: 120 pages in 28 s with a progress bar; the 22.9 MB file in 4.7 s; heap under 30 MB.
- **Send to phone with large documents:** not run. It requires a Plus cloud account. Note that `MAX_PRINT_PDF_BYTES` is 16 MB (`src/lib/sync/core/print-jobs.ts:48`).
- **Production database state** (`tool_usage` table and plan limits): the read-only query was blocked by the auto-mode permission classifier. The live `GET /v1/usage/tools` route exists (401 when signed out).
- **Phone runtime behaviour** (memory with 20 MB files on low-RAM devices, ML Kit speed): code review only.
  - Inputs are read with `File.bytes()` (native, not base64), which is good.
  - Merge loads every file at once (`[tool].tsx:226`), and Word/PPTX images travel to `expo-print` as base64 data URIs inside the HTML.
  - Both are worth a device test with a 20 MB file on a 3 GB-RAM phone.

---

## 5. Counts

| Severity | Count | Findings |
|---|---|---|
| P0 | 1 | CONV-01 |
| P1 | 13 | CONV-02 to CONV-11, CONV-14, CONV-22 to CONV-24 |
| P2 | 15 | CONV-12, CONV-13, CONV-15 to CONV-21, CONV-25 to CONV-29 |
| **Total** | **29** | |
