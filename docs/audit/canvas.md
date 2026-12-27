# Canvas designer audit: website and phone app

Date: 2026-12-23. Scope: website editor (`A4 web/src/pages/canvas/*`, routes `/canvas`, `/canvas/:id`), phone editor (`src/app/canvas/*`, `src/components/canvas/*`), shared model (`src/lib/canvas/*`). No project files were changed.

**How it was tested.**
- **Website:** driven for real in headless Chrome 159 against the dev server (`localhost:5180`, `?mock=1`). I used real mouse and touch events and read the saved design back from IndexedDB after every step.
- **Phone app:** read the code only. It shares `geometry.ts`, `ops.ts`, `html.ts` and `code.ts` with the website, so the shared-logic bugs I verified on the web also apply to the phone.
- **Screenshots:** all in `C:\Users\rishi\AppData\Local\Temp\claude\s\197535952715\scratchpad\audit\canvas\` (named `NN-*.png` below).

---

## 1. Summary

**What works now. The two earlier complaints are fixed on the website.**
- **Page moving while editing:** fixed. The page stayed at exactly the same screen position through every edit I tried, with both mouse and touch at 390 px: drag, corner resize, rotate, tap, and a one-finger drag on empty space. The Hand tool and "lock view" work. On the phone, the code also leaves the page alone on one-finger drags.
- **QR codes and barcodes:** fixed. They are normal elements: added from the Codes tab, value typed straight into the "Says" box, moved, resized (a QR code stays square), turned 90° from the Turn box, undo/redo all work, and both appear as sharp vector SVG in the print HTML (`07`, `08`, `10`, `11`, `12`). The phone uses the same `codeSvg` and print HTML.
- **Basic editing:** add, select, move, resize, rotate, duplicate (Ctrl+D), copy and paste, Delete, arrow-key nudge, undo/redo, lock, layer order, align to page, snapping guides, multi-page (add, duplicate, move, delete), page-size change and "Fill the sheet" (for example 30 labels per A4 sheet) all work.
- **Templates:** all 108 build without errors. Hindi text shapes correctly. Text wrapping in the editor and in print matched line for line in my test (`16` against `17`).
- **Console:** no errors or warnings in any run.

**Where it falls short.** The engine is sound. The problems are discoverability, a few hit-testing and placement bugs, honest printing, and missing features that offices need: real tables, profile auto-fill, signatures and stamps, mail merge, and multi-select.

**Bugs found:** 0 × P0, 11 × P1, 13 × P2 (24 in all).

The six P1 bugs that hurt most:
- **CANVAS-01:** on desktop, 5 of the 9 element tabs, including **Codes**, sit off-screen behind a hidden scrollbar. Mouse users cannot reach them.
- **CANVAS-02:** a hollow frame or border captures every click inside it. Once a page border is added, nothing underneath can be selected or edited. This probably explains "elements not editable".
- **CANVAS-03:** the Border tiles are placed off-centre, with a 10 mm margin on two sides and 0 mm on the other two.
- **CANVAS-05:** a premium-template link hangs on "Opening…" forever for anyone not in cloud mode.
- **CANVAS-06:** "One, real size" actually prints A4 designs at 92%.
- **CANVAS-07:** on the website, photos print as hard black-and-white blobs (no dithering), while the phone dithers them.

---

## 2. Bugs

Severity: **P0** blocks launch (broken or crash) · **P1** visible bug · **P2** polish. Effort: S < 1 day, M 1–3 days, L > 3 days.

### P1

**CANVAS-01 · P1 · Web (desktop) · Five tray tabs, including Codes, are hidden and unreachable with a mouse**
- File: `A4 web/src/pages/canvas/canvas.css:95` (`.cv-tabs { overflow-x:auto; scrollbar-width:none }`), `A4 web/src/pages/canvas/Tray.tsx:51`
- Repro: open `/canvas/new` at any desktop width. The tab strip is 748 px wide inside a 329 px panel. Flash, **Codes**, Draw, Page and Layers are beyond the edge, with no scrollbar, no arrow and no fade. The mouse wheel does not scroll sideways (only Shift+wheel or a trackpad does).
- Fix: replace the tab strip with a vertical icon rail (Canva style), or wrap the tabs onto two rows, so all 9 are always visible.
- Effort: S
- Screenshot: `02-editor-blank.png`

**CANVAS-02 · P1 · Web + phone (shared) · Hollow shapes and frames capture every click inside them; elements underneath cannot be selected or edited**
- File: `src/lib/canvas/geometry.ts:41-50` (`hitTest` tests the whole bounding box); `hitTestPrefer` at `:55`
- Repro: open any design with text and add Shapes → Border. Click or double-click any text: the full-page "Rectangle" is selected instead, and double-click never opens the text for editing. The same happens with table outer boxes, photo frames and "Outlined box".
- Fix: for shapes with no fill (rect, round, ellipse, icons with `fill === ''`), only count a hit within the stroke band (`|distance to edge| ≤ strokeW/2 + slop`). When several elements are hit, prefer the smallest one. Add Alt+click (long-press on the phone) to "select the element below". Insert frame tiles at the back of the layer order (see CANVAS-03).
- Effort: S–M
- Screenshot: `22-border-steals-clicks.png`

**CANVAS-03 · P1 · Web + phone · Border tiles are placed off-centre, touching or past the page edge**
- File: `src/lib/canvas/factory.ts:149-164` (`centred()` adds `(count % 6) * 3` mm), called from `A4 web/src/pages/canvas/CanvasEditor.tsx:242` and `src/app/canvas/editor.tsx:203`. Frame tiles are defined at `A4 web/src/pages/canvas/tiles.tsx:58-71`.
- Repro: on a page that already has 10 elements, add Border. It lands at x 10, y 10, w 200, h 287 on a 210 × 297 page: 10 mm margin top and left, 0 mm right and bottom, so it is clipped in print.
- Fix:
  - Skip `centred()` for tiles that set their own position (frames, page fills).
  - Add frames at index 0, behind everything else.
  - Place other new elements at the centre of what is visible, in a free spot.
- Effort: S
- Screenshot: `22-border-steals-clicks.png` (Inspector shows X 10, Y 10, W 200, H 287)

**CANVAS-04 · P1 · Web · Nine Shapes tiles show no picture**
- File: `A4 web/src/pages/canvas/canvas.css:108` (`.cv-glyph { font-size:30px }` on an empty inline `<span>`), `tiles.tsx:56`
- Repro: open the Shapes tab. Rectangle, Rounded, Circle, Line, Dashed line, Border, Thick border, Soft border and Dashed border are blank tiles; some show only a dot.
- Fix: `.cv-glyph { display:block; width:40px; height:30px; }` (the per-tile inline styles already set the shape).
- Effort: S
- Screenshot: `22-border-steals-clicks.png` (left tray)

**CANVAS-05 · P1 · Web · Premium-template links hang on "Opening…" forever when cloud sync is off**
- File: `A4 web/src/pages/canvas/CanvasEditor.tsx:93-101` waits on `sync.ready`. That flag is only set by `startSync()` (`A4 web/src/lib/sync/manager.ts:340-358`), which runs only in cloud mode or on the sign-in pages (`lib/sync/status.ts:80`).
- Repro: in a fresh browser (not signed in), open `/canvas/new?template=attendance-sheet`. It still shows "Opening…" after 20 s. Bookmarked, shared or reloaded premium links all hit this. The hub's own "Use" button is fine; it opens the upgrade sheet.
- Fix: if cloud is not configured or the stored mode is not `cloud`, treat the user as Free at once and redirect to `?preview=`. Otherwise call `loadSync().then(m => m.startSync())`, with a short timeout.
- Effort: S
- Screenshot: `14-premium-open.png`

**CANVAS-06 · P1 · Web + phone · "One, real size" prints A4, Letter and A4-landscape designs at 92%; the editor shows no printable area**
- File: `A4 web/src/pages/canvas/Dialogs.tsx:54-56,97`; `src/components/canvas/sheets.tsx:162-179`; `src/lib/canvas/sheet-layout.ts`
- Repro: make an A4 design and click Print. "One, real size" is selected, but the summary says "92% of real size". Forms, registers and certificates come out shrunk. The editor never shows the 8 mm (or 4 mm) margin, so users cannot design for it.
- Fix:
  - Draw a dashed "printable area" inside the page in both editors, with a toggle.
  - Rename the option for full-sheet sizes to "Fit printer margins (92%)".
  - Add "Actual size (edges may be cut)".
  - Default to actual size for templates that keep their content inside the safe area.
- Effort: M
- Screenshot: `11-print-dialog.png`

**CANVAS-07 · P1 · Web · Photos print as hard black-and-white blobs on the website, and the preview does not match**
- File: `A4 web/src/pages/canvas/Dialogs.tsx:121` (`PrintBar` gets no `printOptions`), `A4 web/src/lib/printer/session.ts:74` (`dither:false` default), `A4 web/src/pages/canvas/Scene.tsx:583` (preview uses `grayscale(1) contrast(1.5)`)
- Repro: add a photo (default mode is Colour, `factory.ts:74`) and use Print on Seznik. It is sent through threshold 128 with no dithering. The phone forces photo dithering (`src/lib/canvas/export.ts:113`), so the two platforms print the same design differently. The editor's B&W preview shows smooth grey, which is not what prints.
- Fix:
  - Pass `printOptions={{ dither: true }}` when `imageUris(doc).length > 0`, mirroring the phone.
  - Make the B&W preview simulate the 1-bit output (threshold or dither).
- Effort: S
- Screenshot: code-verified (no capture, since no printer was attached)

**CANVAS-08 · P1 · Web (touch) + phone · With an element selected, a two-finger gesture anywhere resizes or rotates that element; the page cannot be zoomed or panned**
- File: `A4 web/src/pages/canvas/Scene.tsx:328-346` (`onElement = !!sel && !sel.locked && tool==='select'`); `src/components/canvas/scene.tsx:375-378` (two-finger pan disabled while editing) and `:383-390` (pinch target)
- Repro: select a small text, then pinch elsewhere on the page to zoom in and read it. The text grows instead of the page zooming. Users must deselect, zoom, and select again.
- Fix: only pinch the element when the pinch midpoint (or both fingers) is inside its box plus slop; otherwise zoom or pan the view.
- Effort: S
- Screenshot: code-verified (pinch cannot be synthesised in headless Chrome)

**CANVAS-09 · P1 · Web (mobile 390 px) · Top bar overflows; the Print button is clipped at the right edge**
- File: `A4 web/src/pages/canvas/canvas.css:66-68,189`
- Repro: at 390 px, `.cv-top` scrollWidth is 408 against a client width of 390. Print is cut off at x 400, and the name shrinks to "Untitled d…" / "Not saved ye…".
- Fix: below 480 px, move Hand, Lock and B&W into a "⋯" menu, make Print a solid icon button that is always visible, and let the name take the remaining space.
- Effort: S
- Screenshots: `29-mobile-blank-tray.png`, `18-mobile-editor.png`

**CANVAS-10 · P1 · Web + phone (cloud sync) · An open editor silently overwrites edits made on another device; the save label hides cloud status**
- File: `A4 web/src/pages/canvas/CanvasEditor.tsx:179-215` (loads once and never listens to the store); `src/app/canvas/editor.tsx:148-163`; `A4 web/src/lib/canvas-store.ts` (`putDocFromSync` → `notify()` reaches only the hub). Label at `CanvasEditor.tsx:488-494` always says "Saved in this browser".
- Repro (from the code): open design X on the website, edit X on the phone and let it sync, then make any edit on the website. The autosave writes the stale document with a newer `updatedAt`, so the phone's change is lost with no conflict prompt.
- Fix:
  - Subscribe the editor to store changes for `doc.id`.
  - If a newer remote version arrives while local edits are unsaved, show "Updated on another device: Load it / Keep mine / Keep both".
  - Show the real status ("Saved · Synced", "Saved on this device", "Sync off").
- Effort: M
- Screenshot: code-verified

**CANVAS-11 · P1 · Web + phone · Template tables are loose lines and text boxes: clicks grab cell text, a small drag moves it out of its cell, and nothing can be typed into empty cells**
- File: `src/lib/canvas/template-kit.ts:123-165` (`table()` explodes into a box, vlines, hlines and text). For example, `attendance-sheet` has 123 elements and `syllabus-tracker` 243.
- Repro: open "Exam study plan" and click and drag inside a cell. The cell's text ("Chemistry") moves out of the table. There is no way to add a row, widen a column, or type into an empty cell; users must add and line up a text box per cell.
- Fix: a real table element (see plan item U3). In the meantime, lock the grid lines in templates so only the text can be picked.
- Effort: L for the real element; S for the stopgap
- Screenshot: `24-table-box-dragged-away.png`

### P2

**CANVAS-12 · P2 · Web + phone · Typing and dragging lag in busy designs**
- File: `A4 web/src/pages/canvas/CanvasEditor.tsx:218-237` and `Inspector.tsx:90`. Every keystroke commits a history step, re-measures with a new `Konva.Text` and redraws the whole page layer. The phone does the same with a Skia paragraph rebuild (`editor.tsx:176-194`).
- Measured on a design with 64 elements and 4 photos of 4000 × 3000 (2.3 MB):
  - typing 51 characters took 2.8 s (about 55 ms per key);
  - dragging took 30 ms per frame median, 42 ms at p95 and 97 ms at worst.
  - Headless Chrome uses software rendering, so real devices will be somewhat faster, but low-end Android phones are the target.
- Fix:
  - Keep the textarea value in local state and commit after 150 ms idle.
  - Cache the measurements.
  - Put the selected element on its own layer and `cache()` the static ones.
  - Debounce autosave to 2 s while typing.
- Effort: M
- Screenshot: `28-perf-60-elements.png`

**CANVAS-13 · P2 · Web + phone · Changing the page size shrinks codes and text below printable size**
- File: `src/lib/canvas/ops.ts:116-147` (`resizeDoc`, uniform `min(sx,sy)`, no `fixDocCodes`)
- Repro: take an A4 design with a QR code and change it to Label 50×25. The QR becomes 4.8 mm, the barcode 6.5 mm and the text 6 pt. The website's print dialog warns "Page 1: too small…" but does not say which element (the phone does select it).
- Fix:
  - Run `fixDocCodes` after resizing.
  - Ask "Scale content / Keep sizes / Start blank".
  - Make the website's warnings clickable so they select the element.
- Effort: S
- Screenshots: `26-resized-to-label.png`, `27-label-fill-sheet.png`

**CANVAS-14 · P2 · Web · Deleting a page has no confirmation (the phone asks)**
- File: `A4 web/src/pages/canvas/Sketch.tsx:70`, `CanvasEditor.tsx:608-611`
- Fix: confirm, or show an "Undo" toast.
- Effort: S
- Screenshot: n/a (verified: the page went from 2 to 1 with no dialog)

**CANVAS-15 · P2 · Web + phone · New elements pile up at the page centre on top of each other**
- File: `src/lib/canvas/factory.ts:149-164`
- Repro: add a QR code, then a barcode. The barcode covers the QR code.
- Fix: place new elements at the centre of the visible area, in a spot nothing else occupies.
- Effort: S
- Screenshot: `08-barcode-added.png`

**CANVAS-16 · P2 · Web · The zoom percentage is not real size**
- File: `A4 web/src/pages/canvas/Scene.tsx:231-235` (percent = px per mm × 100)
- Repro: a fitted A4 page shows "188%"; a fitted 50×25 label shows "1420%".
- Fix: divide by 3.78 px/mm so 100% means real size on screen.
- Effort: S
- Screenshots: `02-editor-blank.png`, `27-label-fill-sheet.png`

**CANVAS-17 · P2 · Web · The selection name pill covers the bottom of the page**
- File: `A4 web/src/pages/canvas/CanvasEditor.tsx:590-594`
- Fix: move it into the top bar or the Inspector header, or hide it after 1.5 s.
- Effort: S
- Screenshots: `20-mobile-dragged.png`, `04-heading-dragged.png`

**CANVAS-18 · P2 · Phone · A locked element can still be changed from the Inspector**
- File: `src/components/canvas/inspector.tsx:41-260`. There is no `disabled` while `el.locked`; the website wraps its controls in a disabled `fieldset` (`Inspector.tsx:86`).
- Repro: lock a text element. Font, Size, Colour, Align and Arrange still change it, while the hint says "unlock it to … change it".
- Fix: disable the chips and panels when locked, except Unlock, Copy and Done.
- Effort: S
- Screenshot: code-verified

**CANVAS-19 · P2 · Phone · Plus users can be bounced to the upgrade preview when opening a premium template from a deep link on a cold start**
- File: `src/app/canvas/editor.tsx:80-96` reads `plan` once at mount (empty dependencies), before `startSync()` has loaded the account.
- Fix: wait for `sync.ready` (with a timeout) before deciding.
- Effort: S
- Screenshot: code-verified

**CANVAS-20 · P2 · Web + phone · Elements can be dragged or resized off the page with no warning; they are clipped in print**
- File: `A4 web/src/pages/canvas/Scene.tsx:526-534`, `src/components/canvas/scene.tsx:334-345`
- Repro: resize "Heading" past the right edge (it reached x + w = 261 mm on a 210 mm page). Nothing warns.
- Fix:
  - Tint the part outside the page or safe area red.
  - Have the print dialog list elements that fall outside.
  - Snap to the safe-area edges.
- Effort: S
- Screenshot: `05-rotated.png`

**CANVAS-21 · P2 · Web + phone · Only Switzer ships with the app; the other 5 fonts and all Hindi use whatever the device has**
- File: `src/lib/canvas/fonts.ts:13-20`, `A4 web/src/lib/canvas-export.ts:5-8`, `src/components/canvas/text-layout.ts:10-20`
- Effect: "Roboto", "Condensed", "Serif", "Mono" and "Casual" become Arial, Arial Narrow, Georgia, Courier or Comic Sans on Windows, and different fonts on Android. The same design looks different on the website and the phone. Devanagari depends on Nirmala UI, Mangal or Noto being installed.
- Fix: bundle a small WOFF2 set, for example:
  - Noto Sans and Noto Serif Devanagari;
  - Mukta or Hind for Hindi UI text;
  - Roboto Condensed;
  - a handwriting face.
  Embed the fonts used in print HTML (as is already done for Switzer) and register them in the phone's Skia font provider.
- Effort: M
- Screenshots: `16-text-editor.png`, `17-text-print.png`

**CANVAS-22 · P2 · Web + phone · Cut marks are on by default even for full-sheet A4 designs**
- File: `A4 web/src/pages/canvas/Dialogs.tsx:50`, `src/app/canvas/editor.tsx:139`
- Fix: default `cutMarks` to on only when the design is smaller than the sheet.
- Effort: S
- Screenshot: `12-print-html.png` (corner ticks on the A4 sheet)

**CANVAS-23 · P2 · Phone · Autosave is not flushed when the app goes to the background**
- File: `src/app/canvas/editor.tsx:153-163` (900 ms debounce plus unmount only)
- Effect: if Android kills the app in the background, the last edit is lost.
- Fix: save immediately on `AppState` `background`.
- Effort: S
- Screenshot: code-verified

**CANVAS-24 · P2 · Web · Canvas hub: the floating bottom dock covers template cards on desktop; the hub text says designs are "saved here in this browser" even with cloud sync on**
- File: `A4 web/src/pages/canvas/CanvasHub.tsx` and the app shell dock
- Fix: add bottom padding equal to the dock height; make the text depend on sync status.
- Effort: S
- Screenshot: `01-hub.png`

### Checked and found OK
- **Shortcuts:** undo/redo (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z), Ctrl+D, Ctrl+C/V (also across pages), Delete (respects lock), Esc, Enter or double-click to edit text, `[` and `]` for layer order, arrow and Shift+arrow nudge, and Space+drag to pan all work.
- **Text editing:** Hindi typed into a text box reflows correctly.
- **QR codes and barcodes:** value editing, error correction level, symbology, quiet zone and "numbers under the bars" all work. Print output is SVG with `crispEdges`.
- **Page sizes:** 21 presets plus custom 20–420 mm. "Fill the sheet" places 30 labels of 50×25 per A4.
- **Templates:** all 108 build in the browser with no errors. Elements reported as "off page" are vertical rules drawn as rotated horizontal lines, which is a false alarm.
- **Phone React Compiler pitfalls:**
  - Every helper called from a worklet is a top-level `'worklet'` function (`geometry.ts`, `scene-math.ts`, `nowMs` in `scene.tsx:79`).
  - No `setState` inside effects in `scene.tsx` or `editor.tsx`. The Inspector's guarded set-state during render (`inspector.tsx:44-48`) is the legal derived-state pattern.
  - No refs are read during render on the phone.
- **Phone gestures:** the canvas has no parent scroll view, so there is no scroll-versus-drag conflict. Tray tiles use `activateAfterLongPress(220)`, so swiping the tray scrolls it.

---

## 3. "Make it useful" plan (ranked by value ÷ effort)

The audience (government offices, advocates, police, teachers, students, shopkeepers) needs **forms, registers, notices, certificates and labels filled with their own details, signed or stamped, and printed at the right size**. It does not need free-form art. The ranking reflects that.

### Now: high value, small effort (do before launch)

| # | Item | Value | Effort | Spec |
|---|---|---|---|---|
| U1 | **Fix discoverability and the top P1 bugs** (CANVAS-01 to -07, -09) | Very high | S each | A vertical tool rail showing all tabs. Frames only clickable on their outline and inserted at the back. Shape icons visible. Premium links never hang. Print shows the real scale. Photos dithered on the website. |
| U2 | **Safe print area and honest sizing** | Very high | S–M | Dashed printable-area guide (8 mm, 4 mm for edge to edge) in both editors. Snap to it. Warn about elements outside it. The print dialog offers "Actual size" and "Fit margins (92%)". The same rule applies to templates (CANVAS-06, -20). |
| U3a | **Smart start by profession** | High | S | The hub asks once "I am a… Teacher / Advocate / Police / Govt office / Shop / Student" (the `audience` tags already exist) and shows that group's top 8 templates first, plus "Recent". |
| U4 | **QR wizard** | High | S | A Codes tab with forms for UPI pay (`upi://pay?pa=&pn=&am=`), WhatsApp chat link, phone, vCard contact, Wi-Fi, location and website. It builds the value so nobody hand-types `WIFI:T:WPA;…`. |
| U5 | **Page numbers, header and footer** | Medium-high | S | An "Add page numbers" toggle ("Page 1 of 3", position, size) plus a header/footer strip repeated on every page. Rendered at print time, not as loose elements. |
| U6 | **N copies per sheet for any size** | Medium-high | S | Extend "Repeat" to full-size designs as 2-up (A5 on A4) or 4-up (A6). Used for receipts, gate passes and visitor slips. The layout code (`sheet-layout.ts`) already exists. |
| U7 | **Paste an image (Ctrl+V) and export PNG/JPG** | Medium | S | Paste screenshots and logos straight from the clipboard. Export a PNG to share a notice or poster on WhatsApp. |

### Next: high value, medium effort

| # | Item | Value | Effort | Spec |
|---|---|---|---|---|
| U8 | **"My details" profile with one-click fill** | Very high | M | A synced profile per user: name, designation, office or department, court or bar no., station, school or class, address, phone, email, logo or emblem, signature and stamp. Templates use tokens (`{office.name}`, `{person.designation}`, `{today}`, `{ref.no}`) instead of `______`. On open, and with a "Fill my details" button, the tokens are replaced and missing fields are highlighted. The Business Profile used by bills (`A4 web/src/pages/studio/BusinessProfile.tsx`) can be the start. |
| U9 | **Signature and stamp placement** | Very high | M | A "Sign & stamp" tab with: saved signatures (reuse Scan & sign and `src/lib/signature-svg.ts`); draw a signature; a round or rectangular office-seal generator (text around a circle, centre emblem, date line); "Received on __ / Diary no. __" stamps. All black-only vector, sized in mm, with snapping to signature lines in templates. |
| U10 | **Label sheet and certificate mail merge** | Very high | M | Paste a list, upload a CSV or Excel file, or type rows. Columns map to `{name}`, `{address}`, `{roll}`, `{class}`. Print makes one label or certificate per row, filling the A4 sheet (label presets) or one per page (certificates), with serial or token numbers. Typical uses: book labels, file labels, admit-card holders, address labels, participation certificates. |
| U11 | **Multi-select, group, align and distribute** | High | M | Shift-click and marquee select; Ctrl+A; group and ungroup; move, resize and delete together; align left, centre or right and distribute spacing between the selected elements (today alignment is only to the page). Phone: long-press, then "Select more". |
| U12 | **Inline text editing, auto-fit and lists** | High | M | Double-click edits in place on the canvas. An "Auto-fit" box that shrinks text to fit a fixed box (for filling forms). Bulleted and numbered lists, underline, and a fixed-height text box option. Phone: numeric X/Y/W/H fields for precision (the website has them; the phone does not). |
| U13 | **Indic fonts and bilingual templates** | High | M | Bundle the fonts (CANVAS-21). A Hindi/English toggle on government, police and school templates (most notices are bilingual). An optional phonetic Hindi typing helper ("namaste" → नमस्ते) for keyboards without Hindi. |
| U14 | **Photo cleanup for thermal printing, with crop** | High | M | One-tap presets: Document (white-out the background, raise contrast), Photo (dither), Line art (threshold). Auto contrast, remove background to white, rotate and crop inside the frame (today there is only Fill or Fit). The preview matches what the 1-bit printer will produce (CANVAS-07). |

### Later: high value, large effort

| # | Item | Value | Effort | Spec |
|---|---|---|---|---|
| U3 | **Real table element** | Very high | L | A `table` element type with rows, columns, header row, column widths, cell text, Tab to move to the next cell, add or remove a row or column, auto-numbering, row height, borders on or off, and header repeated when a table spans pages. Prints as HTML `<table>` or SVG. Migrate template registers (attendance, dak, stock, visitor, duty roster, mark sheet, case index) so each is one editable element instead of 100–240 loose ones. This also fixes CANVAS-11 and helps performance. |
| U15 | **Version history and conflict handling** | Medium | M | Keeps the last 20 autosaves per design with restore, together with the CANVAS-10 conflict banner. |
| U16 | **Rulers, grid snap and margin guides** | Medium | S–M | Optional mm rulers, snap to a 5 mm grid, and draggable custom guides for forms. |

### Suggested order
1. CANVAS-01, -02, -03, -04, -05, -07, -09 (all S). This gives the biggest visible gain in about 3–4 days.
2. U2 (safe area and real size), U4 (QR wizard), U5 (page numbers).
3. U8 (profile fill) and U9 (signature and stamp). These are the two features that turn templates into finished documents for officers and advocates.
4. U10 (mail merge), then U3 (real tables).
5. Performance (CANVAS-12) and fonts (CANVAS-21) before marketing to low-end phones.
