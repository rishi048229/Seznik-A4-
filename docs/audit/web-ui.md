# Seznik A4 website: production UI audit

Date: 23 Dec 2026. Dev server: http://localhost:5180. No project files were changed.

Screenshot folder (every "Shot" below is in it):
`C:\Users\rishi\AppData\Local\Temp\claude\s\197535952715\scratchpad\audit\web-ui\shots\`
Scripts and raw JSON: `C:\Users\rishi\AppData\Local\Temp\claude\s\197535952715\scratchpad\audit\web-ui\`

## Summary

| ID | Sev | Page / area | Problem | Effort |
|---|---|---|---|---|
| WEB-UI-01 | P1 | Notes & QR (and the shared `.editor-form`) | A long note or URL pushes the form cards about 530 px under the preview, the same bug as the one on Print a PDF. On phones the page is 434 px wide even with the default content. | S |
| WEB-UI-02 | P1 | Print a PDF | Picking several files including a PDF shows a "Showing <file name>…" notice that pushes the form 226 px under the preview. The single-file fix does not cover this case. | S |
| WEB-UI-03 | P1 | PDF › Header & footer | `{title}` with a long file name breaks the preview page: the header and the faux text run off the page, the date is pushed out, and the whole page scrolls sideways at 768, 1024 and 1440. | S |
| WEB-UI-04 | P1 | Every editor tool (bills, office, agreements, resume…) at 981–1200 px | The preview column shrinks to about 220 px, so the page cannot be read and the preview buttons stack vertically. | S |
| WEB-UI-05 | P1 | Whole app | A chunk that fails to load (any open tab after a new deploy) replaces the whole site with React Router's "Unexpected Application Error!" page. | S |
| WEB-UI-06 | P1 | Shop kit › Price tags (Large) | A normal price such as ₹1,299.50 / bag is wider than the tag, so the ₹ touches the edge and "/ bag" is cut off on the printout. | S |
| WEB-UI-07 | P1 | Printer setup at about 641–900 px | The printer photo card squeezes its text into a column about 30 px wide that overflows the card, and the two connect buttons wrap onto 2 lines. | S |
| WEB-UI-08 | P1 | PDF › Edit PDF at 641–1100 px | The thumbnail rail is 120 px wide, so each page's delete button is cut off. | S |
| WEB-UI-09 | P1 | /use-cases and /studio/use-cases | CTA buttons wrap to 2 lines ("Ruled & graph paper", "Marriage biodata"…), so buttons in the same row have different heights (36 vs 43 px) and the icons sit off-centre. | S |
| WEB-UI-10 | P1 | /download, /support, /about | `ANDROID_APP_URL` and `SUPPORT_EMAIL` are empty. The site says "Coming soon to Play Store" and shows no support email. | S |
| WEB-UI-11 | P2 | Every A4 preview | The preview ignores `@page` margins. Content sits flush left with about 60 px of empty space on the right, which contradicts "What prints is what you see". | S |
| WEB-UI-12 | P2 | Office › Certificate | The live preview shows the landscape certificate sideways, while the design cards show it upright. | S |
| WEB-UI-13 | P2 | Office › Visiting cards | With a long name or business, the address and QR are cut off without any warning. | M |
| WEB-UI-14 | P2 | Bill book › Your business | The GSTIN and UPI error lines appear as plain black body text because `business.css` is never loaded there. | S |
| WEB-UI-15 | P2 | Shop kit printables | Prices print as "₹1,299.5" instead of "₹1,299.50". | S |
| WEB-UI-16 | P2 | Tool pages on phones | The floating "Preview & print" button and the dock cover about 150 px of an 800 px screen, which hides form fields. | M |
| WEB-UI-17 | P2 | Studio on phones | Touch targets under 40 px: the menu button is 36, design zoom 28, row tools 34, auth back 34, "See all" 20 px high. | S |
| WEB-UI-18 | P2 | Design picker on touch devices | The "Preview" zoom button only shows on hover, so it is invisible but still tappable on phones. | S |
| WEB-UI-19 | P2 | Several | White text on bright green or coral falls below WCAG AA (2.3–3.3:1). | S |
| WEB-UI-20 | P2 | Canvas | The search boxes, number inputs and design name have no visible keyboard focus. | S |
| WEB-UI-21 | P2 | Marketing | The printer photos and the logo `<img>` have no width or height, which causes layout shift. | S |
| WEB-UI-22 | P2 | Edit PDF at 1024 px and below | The toolbar is cut off with no scroll hint, the "White-out" label wraps, and undo and redo end up on different rows. | S |
| WEB-UI-23 | P2 | Print webpage | "Open" with an empty address does nothing and gives no message. | S |
| WEB-UI-24 | P2 | /canvas/:id | An unknown or deleted design id silently opens a blank "Untitled design". | S |
| WEB-UI-25 | P2 | Performance | Every page, the landing page included, downloads 862 KB of JS (279 KB gzipped) up front, including the 208 KB printer chunk. The lab pages ship in the production build. | M |

**Counts: P0 0 · P1 10 · P2 15 · total 25**

### What was checked and came back clean
- **Links:** I crawled 390 internal pages from every route, following every `<a href>`. None led to NotFound. The only redirects are `/auth/upload → /auth`, `/pdf/sign → /pdf/edit?tool=signature` and `/pdf/redact → /pdf/edit?tool=redact`. Unknown ids in `/kids`, `/study` and `/pdf` redirect to their hub. Unknown ids in `/agreements`, `/templates`, `/tattoo` and `/store` show a proper empty state with a way back.
- **Console:** no app errors or page errors on any of the 92 audited routes, in either theme, at any of the 5 widths. The only errors were dev-server `ERR_INSUFFICIENT_RESOURCES`, caused by running many headless tabs at once.
- **Signed out:** none of the 101 checked pages broke or returned 401 without `?mock=1`. Cloud sync is not configured in dev, so pages fall back to local mode.
- **Marketing pages:** no horizontal overflow at 390 or 360 with animations on or off. `.site-main { overflow-x: clip }` is in place.
- **Icon-only buttons:** every one has an `aria-label` or `title`. The global `:focus-visible` green outline is present.
- **Form inputs:** the inputs clean typed text (GSTIN, PAN, phone and pincode are capped by `maxLength`).
- **Agreements, affidavits, money receipts, worksheets, stickers, salary slips, biodata and resumes:** realistic long values (50-character names, Hindi, ₹12,50,000, long emails) stay inside A4. They only break with unrealistic unbroken 70-character strings.

### How it was tested
- Puppeteer with Chrome: 92 representative routes (all static routes plus samples of each `:id` family) × 5 widths (1440, 1024, 768, 390, 360) × light and dark, with `prefers-reduced-motion`.
- The in-page checker covered:
  - overflow, including the mobile layout viewport growing wider than the device
  - children wider than their parent's content box
  - overlap between in-flow siblings
  - clipped text without an ellipsis
  - button labels that wrap
  - icon and text centre alignment
  - buttons of different heights in the same row
  - touch targets under 40 px
  - images without width and height
  - icon buttons without a label
  - contrast of filled buttons
- **Fill pass:** every visible field on 77 tool pages, run twice: once with extreme values (unbroken strings) and once with realistic long values. Then I checked inside the preview iframe for content that overflows or is clipped.
- **Upload pass:** 49 upload flows using files with a 104-character name. I generated PDF, DOCX, XLSX, PPTX, CSV, MD, TXT, HTML, SVG, RTF and PNG/WebP files.
- Dead-button probe on 50 routes, a signed-out crawl, unknown-id probes, and a simulated chunk-load failure.
- I verified every finding below in a screenshot and looked at it myself.
- False positives I dropped:
  - the scaled doc-art miniatures on the landing page
  - gradient buttons whose worst-case stop failed but whose average passes, such as the dark `.btn-primary`
  - buttons that were already selected when the probe clicked them
  - a PDF-editor "state loss" that turned out to be Puppeteer reloading the page when the `isMobile` emulation changes

---

## Global and Studio shell

### WEB-UI-01 · P1 · Notes & QR overflow, and why it keeps happening in editor forms
- **Route / width:** `/notes` at 1440, 1024, 390 and 360, both themes. Also `/bills` with an unbroken business name.
- **Where:**
  - `A4 web/src/styles.css:212` (`.editor-form { display: grid; gap: 16px; min-width: 0; }` has no `grid-template-columns`)
  - `A4 web/src/pages/business/business.css:43-44` (`.biz-note-item` row with a `white-space: nowrap` `.grow`)
- **What's wrong:** `.editor-form` is a grid with an implicit `auto` column. That column grows to the min-content width of its widest child. Any `nowrap` or unbroken text inside a card (a note's value, a long URL, the business summary on Bills, a notice) makes every card in the form wider than the column.
  - **Desktop:** the cards slide under the preview. Measured: the form column ends at 748 px but the sections end at 1276 px.
  - **Phones:** the default Notes page (two short sample notes) already needs 434 px. At 390 and 360 the page zooms out or scrolls sideways, and the Remove (×) buttons are cut off.
- **Repro:**
  1. Open `/notes` at 1440.
  2. Choose QR code, paste `https://www.shreevenkateshwaratraders.co.in/products/basmati-rice-premium-5kg?ref=qr-counter` and press Add.
  3. Or open `/notes` on a 390 px phone.
- **Fix:**
  - In `styles.css:212`, add `grid-template-columns: minmax(0, 1fr);` to `.editor-form`. This one line stops the whole class of bug in every editor tool.
  - Also give each `.editor-form > *` `min-width: 0`.
  - Add `overflow-wrap: anywhere` to text that comes from the user (captions, notices).
- **Effort:** S
- **Shots:** `v_notes_1440_longqr.png`, `v_notes_390.png`

### WEB-UI-04 · P1 · The preview is squeezed to about 220 px between 981 and about 1200 px
- **Route / width:** every `.editor` tool: `/bills`, `/office/*`, `/agreements/*`, `/resume`, `/biodata`, `/cards`, `/labels`, `/kids/*`, `/study/*`. Checked at 1024, both themes.
- **Where:** `A4 web/src/styles.css:211` and `:216`.
- **What's wrong:** the two columns are `minmax(320px, 440px) minmax(0, 1fr)`, and they only stack below a *viewport* width of 980 px. The Studio sidebar takes about 256 px. At 1024 that leaves about 220 px for the preview: the A4 page is a thumbnail you cannot read, and Print on Seznik, Print…, Save PDF and Open stack one per line.
- **Repro:** open `/agreements/general-affidavit` or `/office/certificate` at 1024×900.
- **Fix:** switch on the main column's width instead of the viewport. For example, use a container query on `.studio-main` with `@container (max-width: 760px) { .editor { grid-template-columns: minmax(0, 1fr) } }`. Or move the breakpoint to about 1200 px. Or let the form column shrink: `minmax(300px, 1fr) minmax(360px, 1fr)`.
- **Effort:** S
- **Shots:** `agreements_general_affidavit_1024_light.jpg`, `office_certificate_1024_dark.jpg`

### WEB-UI-05 · P1 · A failed lazy chunk shows React Router's developer error page
- **Route / width:** any route, any width.
- **Where:** `A4 web/src/App.tsx:44-74`. No route has an `errorElement`, and nothing handles `vite:preloadError`.
- **What's wrong:** every page is `React.lazy`. When a chunk cannot be fetched, the whole UI, sidebar and header included, is replaced with "Unexpected Application Error! Failed to fetch dynamically imported module…". After each Vercel deploy, old chunk hashes return 404, so any tab left open hits this on its next navigation. A flaky mobile connection can trigger it too. It also happened for real during this audit under load (`/office/rent-receipt`, `/pdf/protect`).
- **Repro:** open `/studio`, block `/src/pages/business/Notes.tsx` (in production, a chunk from the old build), then click Notes. See the simulation in `chunkfail.cjs`.
- **Fix:**
  - Add `errorElement` to the `Layout` route and the top-level routes, with a branded "Something went wrong · Reload" screen that keeps the shell.
  - Add `window.addEventListener('vite:preloadError', () => location.reload())`, guarded with a sessionStorage flag so it cannot loop.
  - Optionally wrap `page()` in `lazy.ts` with one retry.
- **Effort:** S
- **Shot:** `v_chunk_fail.png`

### WEB-UI-11 · P2 · The A4 preview has no page margins, so the content sits flush left
- **Route / width:** every tool preview, at all widths.
- **Where:** `A4 web/src/components/A4Preview.tsx:52-58`. The frame is exactly 794 px. The documents use `@page { margin: 8–10mm }` and a 190–194 mm `.page`, and the preview never applies the `@page` margin.
- **What's wrong:** the page content starts at x = 0 and leaves about 61 px empty on the right. Examples: the name-tracing lines, the price-tag grid, the rent receipt box. Printing is centred, so the preview is lopsided and does not match the "What prints is what you see" caption.
- **Repro:** open `/kids/name-tracing` or `/shop/price-tags` and compare the left and right margins of the sheet.
- **Fix:** in the preview only, inject `body { padding: <@page margin> }`, or centre `.page` / `.pg` with `margin: 0 auto`. Better, read the `@page` margin from the document and pad by it.
- **Effort:** S
- **Shots:** `fill_kids_name_tracing_1440.jpg`, `v_pricetags_Large.png`

### WEB-UI-16 · P2 · On phones, the floating "Preview & print" button and the dock hide form fields
- **Route / width:** every `.editor` tool at 390 and 360. Example: `/bills` at 360.
- **Where:** `A4 web/src/styles.css:344` (`.jump-preview` fixed at `bottom: 84px`) plus the dock in `components/studio/shell.css`.
- **What's wrong:** the two bars together cover about 150 px of an 800 px screen. In the screenshot the "State" select and the field under it are hidden. `.editor { padding-bottom: 72px }` covers the end of the page, but not the field being edited while scrolling.
- **Repro:** open `/bills` at 360×800 and scroll through the Your business card.
- **Fix:** hide the dock while a form field is focused or while the form is scrolling, or merge "Preview & print" into the dock's + slot. Add `scroll-padding-bottom: 170px` to the scroller so focused fields are never covered.
- **Effort:** M
- **Shot:** `bills_360_dark.jpg`

### WEB-UI-17 · P2 · Touch targets under 40 px on phones (measured at 390)
- **Where:**
  - `components/studio/shell.css:66-67`: `.sx-menu` (hamburger) is 36×36, on every Studio page (64 of 64 routes).
  - `components/design-picker.css:26`: `.dp-zoom` is 28×28 (11 tools).
  - `styles.css:137` and `:293`: the `.repeat-tools .icon-btn` (move, copy, remove a row) is 34×34 on bills, salary slip and resume.
  - `components/auth-scene/auth-scene.css:204`: `.as-back` is 34×34.
  - `pages/store/store.css:44`: `.add-round` is 36×36.
  - `components/design-picker.css:49`: `.st-all` ("See all") is 20 px high.
  - The footer and legal links are 23 px high.
- **Repro:** open any Studio page at 390.
- **Fix:** make icon buttons at least 44×44 on `(pointer: coarse)`, or extend the hit area with padding or `::after`. Give footer link rows at least 8 px of padding.
- **Effort:** S

### WEB-UI-18 · P2 · The design-picker "Preview" button is invisible on touch screens
- **Where:** `A4 web/src/components/design-picker.css:26-30`. It has `opacity: 0` and only shows on `.dp-card:hover` or `:focus-visible`.
- **What's wrong:** phones have no hover, so the zoom control is invisible but still tappable at 28 px, right next to the card's own tap target.
- **Fix:** add `@media (hover: none) { .dp-zoom { opacity: 1 } }` and make it at least 36 px.
- **Effort:** S

### WEB-UI-19 · P2 · White text on bright green or coral fails contrast
- **Where and ratios (white text):**
  - `pages/studio/studio-home.css:102`: `.sh-btn.is-green` "Connect printer" on Studio Home, gradient #19c264→#00923f, about 2.4–2.9:1, 13.5 px text.
  - `pages/studio/tattoo.css:23`: `.ink-btn-hot` "Make a stencil", #ff7a5c→#e24a6a, about 3.3:1, 15 px text.
  - `pages/site/site-pages.css:112`: `.fx-core-tag` "A4" on /features, #00b451, 2.75:1, 11 px text.
  - The same white on `#00b451` / `var(--green)` appears on small badges:
    - `styles.css:145`
    - `components/studio/shell.css:106` (`.sx-count`)
    - `studio/studio.css:48` (`.side-count`)
    - `pages/pdf/pdf.css:46`
    - `pages/site/home/home.css:158`
    - `pages/site/home/screens.css:215`
    - `pages/site/site-pages.css:351` and `:417`
- **Fix:** for text, use `--green-ink` (#007a36, 5.3:1) or the `--brand-gradient` that `.btn-primary` uses. Keep #00b451 for icons and fills that carry no text.
- **Effort:** S
- **Shots:** `v_studio_green.png`, `v_tattoo_hot.png`

### WEB-UI-21 · P2 · Images without dimensions (layout shift)
- **Where:**
  - `A4 web/src/components/PrinterPhoto.tsx:81`: `/printers/a4-lite.webp` and `/printers/a4-hd.webp` on /, /printers, /how-it-works and /printer.
  - `A4 web/src/components/Layout.tsx:101`: header logo `/favicon.svg`.
- **Fix:** add `width` and `height` (the intrinsic pixel size), or set an `aspect-ratio` in CSS.
- **Effort:** S

### WEB-UI-25 · P2 · Performance: heavy JS on first load, and lab pages ship to production
- **Where:**
  - `A4 web/dist/index.html` modulepreloads `react` (213 KB), `motion` (206 KB), `printer` (208 KB: pako + modern-screenshot + `src/lib/printer`), `router` (94 KB), `index` (131 KB) and 14 icon chunks. That is **862 KB raw / 279 KB gzip before any page code**, landing page included.
  - `vite.config.ts` has a `printer` codeSplitting group. `components/Layout.tsx:10` imports `usePrinter` eagerly for the header dot.
  - `App.tsx:21-56` registers `/dev/*` labs in production, so `dist` ships about 13 `V*-*.js` site-lab variants (76–91 KB each) and their CSS (about 70 KB each).
- **Largest chunks:**

  | Chunk | Size | Loaded |
  |---|---|---|
  | `xlsx` | 477 KB | lazy |
  | `pdf` (pdf.js) | 434 KB | lazy |
  | `CanvasEditor` | 388 KB | |
  | `es` (pdf-lib) | 365 KB | static import from PdfTool and PdfEditor |
  | `pptxgen` | 266 KB | |
  | `pdf.worker` | 1.24 MB | lazy |

- **Fix:**
  - Read printer status through a tiny store, and load `~/lib/printer` (pako, modern-screenshot) on demand when printing.
  - Gate the lab routes with `import.meta.env.DEV`, as is already done for `McpWidgetHarness`.
  - Consider dropping `motion` from the eager path of the Studio shell.
- **Effort:** M

---

## Marketing pages

### WEB-UI-09 · P1 · Use-case CTA buttons wrap and are different heights
- **Route / width:** `/use-cases` at 1440, 768 and 390; `/studio/use-cases` at 768, 390 and 360 (9 buttons wrap at 360). Both themes.
- **Where:**
  - `A4 web/src/studio/studio.css:481`: `.uc-actions .btn { flex: 1; min-width: 140px; }`. `StudioShell.tsx:16` loads this file globally, so it leaks into the marketing page.
  - `A4 web/src/pages/site/site-pages.css:292`
  - `A4 web/src/pages/site/UseCases.tsx:410`
  - `A4 web/src/pages/studio/UseCases.tsx:111`
- **What's wrong:**
  - "Ruled & graph paper", "Marriage biodata", "Rent agreement" and "Open kids corner" break onto 2 lines inside 152 px buttons, next to 1-line siblings (43 vs 36 px tall).
  - The arrow icon sits 10 px off the text's centre.
  - A third button falls to a full-width row on its own.
- **Repro:** open `/use-cases` at 1440 and look at the Students and Job seekers cards.
- **Fix:** scope the studio rule (`.studio .uc-actions .btn`), add `white-space: nowrap` to `.btn`, and use `flex: 1 1 auto` so a long label takes its natural width and wraps as a whole button.
- **Effort:** S
- **Shots:** `v_usecases_card2.png`, `v_usecases_card2_390.png`

### WEB-UI-10 · P1 · Launch configuration is empty (Play Store link, support email)
- **Route:** `/download`, `/support`, `/about`, and every "Get the app" CTA.
- **Where:** `A4 web/src/site.ts:12-13` (`ANDROID_APP_URL = ''`, `SUPPORT_EMAIL = ''`) and `pages/site/Download.tsx:128`.
- **What's wrong:** the download page says "Coming soon to Play Store" and sends people to WhatsApp. Support and About show no email. That does not work for a Play Store launch.
- **Fix:** set both constants before release. Consider making them build-time env vars so CI fails if they are empty.
- **Effort:** S

---

## Printer

### WEB-UI-07 · P1 · Printer photo card overflows and the connect buttons wrap (two-column layout)
- **Route / width:** `/printer` at 768 (anywhere the card is narrower than about 420 px but the viewport is wider than 460 px). Both themes.
- **Where:** `A4 web/src/components/printer-photo.css:47-53` (columns `minmax(150px, 260px) minmax(0, 1fr)`; it only stacks at `max-width: 460px` of the *viewport*) and `pages/PrinterSetup.tsx:93`.
- **What's wrong:**
  - The text column gets about 30 px: "Seznik A4 Lite / Selected model · not connected yet" spills 68 px past the card edge.
  - "Bluetooth serial / USB" and "Bluetooth LE" wrap to 2 lines, and the icon sits 11 px off the text.
- **Repro:** open `/printer` at 768×900.
- **Fix:**
  - Use `container-type: inline-size` on the card and stack below about 420 px of card width.
  - Or `grid-template-columns: minmax(120px, 40%) minmax(0, 1fr)`.
  - Give the connect buttons `white-space: nowrap` and let the row wrap.
- **Effort:** S
- **Shots:** `printer_768_light.jpg`, `v_printer_768.png`

---

## PDF & Convert

### WEB-UI-02 · P1 · Print a PDF: the multi-file notice pushes the form under the preview
- **Route / width:** `/print` at 1440 and 1024, both themes.
- **Where:**
  - `A4 web/src/pages/personal/PrintFile.tsx:69` builds the notice `Showing ${file.name}. Print one PDF at a time.`
  - `PrintFile.tsx:281` (and `:142`, `:195`) render it.
  - `A4 web/src/styles.css:330`: `.notice` has no `overflow-wrap`.
- **What's wrong:** picking a PDF together with any other file, which is easy with drag-and-drop, shows the notice. It contains the unbroken file name, so every card in the column grows to 974 px and slides 226 px under the preview. The title row is also clipped without an ellipsis at the preview edge. The single-file case (the bug already fixed) is fine.
- **Repro:** open `/print`, pick `Quarterly_GST_Return_Filing_Summary_for_…_final_v3.pdf` and a `.png` together.
- **Fix:** WEB-UI-01's `minmax(0, 1fr)`, plus `.notice { overflow-wrap: anywhere }`. Put the file name in a `<b>` with `word-break: break-all`, or truncate it in the middle.
- **Effort:** S
- **Shots:** `up_print_1440.jpg`, `v_print_multi.png`

### WEB-UI-03 · P1 · Header & footer: the preview breaks with a long file name
- **Route / width:** `/pdf/header-footer` at 1440, 1024 and 768 (the page scrolls sideways at all three). Both themes.
- **Where:** `A4 web/src/pages/pdf/FixTools.tsx:80-86`. The inner rows use `gridTemplateColumns: '1fr 1fr 1fr'`, and `1fr` = `minmax(auto, 1fr)` grows to fit unbroken text. The page box on line 80 has no `minmax(0, 1fr)` column.
- **What's wrong:**
  - The default header is `{title}`, which becomes the file name. A typical name like `Quarterly_GST_…_final_v3` widens the left slot.
  - The `{date}` slot is pushed off the page, and the grey placeholder lines extend 241 px beyond the paper.
  - The document is 1480 px wide at a 1440 viewport.
  - The generated PDF should also be checked: the header slots may overlap in the output.
- **Repro:** open `/pdf/header-footer` and upload the long-named PDF.
- **Fix:**
  - Use `gridTemplateColumns: 'repeat(3, minmax(0, 1fr))'` with `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` on each slot.
  - Use `gridTemplateColumns: 'minmax(0, 1fr)'` on the page box.
  - In the PDF writer, measure and truncate each slot to a third of the page width.
- **Effort:** S
- **Shot:** `up_pdf_header_footer_1440.jpg`

### WEB-UI-08 · P1 · Edit PDF: the page actions are cut off in the thumbnail rail (641–1100 px)
- **Route / width:** `/pdf/edit` (and `/pdf/sign`, `/pdf/redact`) at 1024 and 768.
- **Where:** `A4 web/src/pages/pdf/pdf.css:289`. It sets `.pe-body { grid-template-columns: 120px minmax(0,1fr) }`, but the three 40 px page buttons (rotate, insert, delete) need about 136 px.
- **What's wrong:** the delete button is half hidden behind the rail's right edge on every page thumbnail.
- **Repro:** open `/pdf/edit` at 1024 and load a PDF.
- **Fix:** widen the rail to 148 px at this breakpoint, use 32 px buttons as the ≤640 rule already does (`pdf.css:299`), or stack the actions vertically.
- **Effort:** S
- **Shot:** `up_pdf_edit_1024.jpg`

### WEB-UI-22 · P2 · Edit PDF toolbar at 1024 px and below
- **Where:** `A4 web/src/pages/pdf/pdf.css:251` (`.pe-top` wraps) and `:254` (`.pe-bar { overflow-x: auto }` with no visible scroll hint).
- **What's wrong:**
  - At 1024 the tool strip ends with a cut-off "S…" (Stamp), and White-out and Redact are off-screen with no fade or arrow.
  - "White-out" wraps to 2 lines at 1024 and 768.
  - The top bar wraps so that redo starts the second row while undo stays at the far right of the first.
- **Fix:** keep undo and redo in one group (`display: inline-flex`). Add an edge fade or scroll buttons to `.pe-bar`, and `white-space: nowrap` to the tool labels.
- **Effort:** S
- **Shot:** `up_pdf_edit_1024.jpg`

---

## Business tools

### WEB-UI-06 · P1 · Price tags (Large): a realistic price does not fit the tag
- **Route / width:** `/shop/price-tags` with the size set to Large; printed output.
- **Where:** `src/lib/printables/shop.ts:130`. This file is shared with the phone app. It sets `.price { font-size: 60pt; white-space: nowrap }` at Large, at `:61`, with no fitting. The markup is at `:85`.
- **What's wrong:** "₹1,299.5 / bag" measures 373 px inside a 366 px tag. The ₹ touches the tag's left border and "/ bag" is cut off at the right. Five-digit prices on Medium and Small fit, but any 4-digit price plus a unit on Large does not. The extreme test (₹12,50,00,000.75) cut the leading digits off entirely ("0.75").
- **Repro:** open `/shop/price-tags`, then set Item "Basmati Rice Premium 5 kg", Price 1299.50, MRP 1499, Per "bag", and Tag size Large.
- **Fix:** scale the price font by its character count (for example `min(60pt, tagWidth / (chars × 0.62))`), or move the unit onto its own line under the price. Add `overflow: hidden` on `.tag` so nothing bleeds into the next tag.
- **Effort:** S
- **Shot:** `v_pricetags_Large.png` (compare with `v_pricetags_Medium.png`)

### WEB-UI-15 · P2 · Prices print with one decimal place ("₹1,299.5")
- **Where:** `src/lib/printables/shop.ts:29`: `toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })`. It is used for price tags, MRP and the UPI amount (`:315`).
- **Fix:** if the value has paise, use `minimumFractionDigits: 2`. For example, format 1299.5 as `₹1,299.50` and 1299 as `₹1,299`.
- **Effort:** S
- **Shot:** `v_pricetags_Large.png`

### WEB-UI-13 · P2 · Visiting cards silently drop the address and QR when the text is long
- **Route:** `/office/visiting-card`.
- **Where:** `src/lib/printables/office.ts:1215` (`.card { … overflow: hidden }`), with the card layout at `:1204`. The field hint is in `A4 web/src/pages/business/Office.tsx:80`.
- **What's wrong:** with a realistic long business name ("Shree Venkateshwara Traders & Distributors Pvt Ltd") and a real address, the card content is 250 px tall in a 187 px card. The address disappears from all 10 cards with no warning. The only guidance is a grey hint, "Keep it short so it fits the card".
- **Repro:** fill Your name, Business name and a 2-line address.
- **Fix:** auto-shrink the font (down to about 6.5 pt), or show an inline "Doesn't fit: shorten the address" warning when `scrollHeight > clientHeight` in the preview.
- **Effort:** M
- **Shot:** `fill2_office_visiting_card_1440.jpg`

### WEB-UI-14 · P2 · "Your business": error messages are unstyled
- **Route:** `/bills/business` on a fresh load, before `/bills` has ever been opened.
- **Where:** `A4 web/src/pages/studio/BusinessProfile.tsx:12` uses `FieldError` from `pages/business/shared.tsx:110` (`<p class="biz-error">`). The rule lives in `pages/business/business.css:9`, which this page never imports.
- **What's wrong:** "This GSTIN does not look right…" and "A UPI ID looks like name@bank" show as 15 px black body text instead of 12.5 px red, so they read like captions.
- **Fix:** import `~/pages/business/business.css` in `BusinessProfile.tsx`, or move `.biz-error` into `styles.css`. Better, use the shared `Field`'s `error` prop, which renders `.form-error` with `role="alert"`.
- **Effort:** S
- **Shot:** `fill_bills_business_1440.jpg`

### WEB-UI-12 · P2 · The certificate preview is sideways
- **Route:** `/office/certificate` (and `/kids/kids-certificate`) at all widths.
- **Where:** the certificate templates in `src/lib/printables/office.ts` place a landscape design on a portrait `.page` (194×280 mm), and `A4Preview.tsx` shows the page as is.
- **What's wrong:** the design cards show the certificate upright, but the live preview shows it rotated 90°. You have to tilt your head to check the spelling of a name. At 1024 it is also tiny (WEB-UI-04).
- **Fix:** for landscape documents, show the preview stage rotated −90° (or render a landscape preview and rotate only for print). Say "prints sideways on A4" in the caption.
- **Effort:** S
- **Shots:** `fill2_office_certificate_1440.jpg`, `office_certificate_1024_dark.jpg`

### WEB-UI-23 · P2 · Print webpage: "Open" does nothing with an empty address
- **Route:** `/browser`.
- **Where:** `A4 web/src/pages/studio/Browser.tsx:75` (`if (!next || next === 'https://') return;`). The button is at `:122`.
- **What's wrong:** the dead-button probe confirmed that clicking Open with the field empty gives no feedback.
- **Fix:** disable the button until there is a URL, or show "Type a website address first".
- **Effort:** S

---

## Canvas

### WEB-UI-20 · P2 · No focus indicator on the Canvas inputs
- **Where:**
  - `A4 web/src/pages/canvas/canvas.css:25` (`.cv-num input { outline: none }`)
  - `:72` (`.cv-name:focus` only changes the background slightly)
  - `:115` (`.cv-search input { outline: none }`)
  - `A4 web/src/pages/canvas/templates.css:5` (`.tb-search input { outline: none }`)
- **What's wrong:** none of their wrappers has a `:focus-within` style, unlike `.cx-find`, `.sh-find` and `.search-box`, which do. Keyboard users cannot see where they are.
- **Fix:** add `.cv-search:focus-within, .tb-search:focus-within, .cv-num:focus-within { border-color: var(--green); box-shadow: 0 0 0 3px rgba(0,180,81,.18) }`.
- **Effort:** S

### WEB-UI-24 · P2 · An unknown design id opens a blank canvas without saying so
- **Route:** `/canvas/<id that is not saved here>`, for example an old link, a design from another device before sync, or a deleted design.
- **Where:** `A4 web/src/pages/canvas/CanvasEditor.tsx:84` and onwards, where `id` falls through to a new design.
- **What's wrong:** you get "Untitled design · Not saved yet" with no "This design isn't on this device" message, which makes it look as if the work was lost. Templates, tattoos and agreements all show an empty state in the same situation.
- **Fix:** if `id !== 'new'` and the id is not found after sync is ready, show an empty state ("Design not found · Open Canvas · Start a new one").
- **Effort:** S
- **Shot:** `bad_canvas_nope.jpg`. Also visible there: the left tab strip cuts "Photos" off at 1280 because `.cv-tabs` at `canvas.css:95` hides its scrollbar.

---

## Scripts to re-run
All scripts are in `C:\Users\rishi\AppData\Local\Temp\claude\s\197535952715\scratchpad\audit\web-ui\`. Under Git Bash, set `MSYS_NO_PATHCONV=1` before passing a route.

| Script | What it does |
|---|---|
| `crawl.cjs` | link crawl |
| `audit.cjs` + `checks.js` | width × theme layout check; `ROUTES=routes2.json` |
| `fill.cjs` / `fill2.cjs` | extreme and realistic form fill |
| `upload.cjs` | long-file-name uploads |
| `deadbtn.cjs` | dead-button probe |
| `nosign.cjs` | signed-out and bad-id probe |
| `chunkfail.cjs` | simulated chunk-load failure |
| `shot.cjs` | element or viewport screenshot with an optional JS step |
