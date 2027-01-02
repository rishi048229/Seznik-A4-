# Seznik thermal printer protocol (as spoken by PrintSDK 70.1)

How the phone app's vendor SDK (`print-sdk.jar` = PrintSDK 70.1, `libPrinterNative.so`) talks to
Seznik printers, recovered so the web app can send the same bytes from the browser.

Evidence levels used below:

- **[run]**: produced by running the vendor's own code. The SDK's Java ran in a JVM harness with
  Android stubs, and `libPrinterNative.so` (x86_64) ran under Unicorn emulation. The TypeScript
  output was then compared against it (see "Verification").
- **[code]**: read directly from the decompiled SDK (CFR and Vineflower), the native disassembly, or the phone
  app's own `A80Printer.java` / `Documents.kt`.
- **[inferred]**: comes from vendor demo comments, naming, or reasoning. It has not been confirmed in code
  or on hardware.

There is **no cryptographic handshake with the printer.** The SDK's "licence" is a 3DES-encrypted list
of Bluetooth names (`Y50, Seznik_Ved_, Y468, SEZNIK-TEJ, A80, Seznik_A4Lite`). `NativeUtil.test3` checks it
**on the phone** against the device name before the SDK agrees to work. Nothing is exchanged with the
printer for it. [code] The command constants are DES-encrypted inside the jar, with the key `inventec`,
which the native init switches to. That only hides them in the jar; the bytes on the wire are plain. [run]

## Models

`A80Printer.modelFor` and the vendor `YXSDK.newInstance` pick the model from the Bluetooth name. [code]

| Model | Names | SDK modelKey | Language | Paper | Dots/mm | Print width |
|---|---|---|---|---|---|---|
| A80 (A4 Lite, C80) | `SEZNIK_A4LITE*`, `A80*`, `C80*`, contains `A4LITE`, `SEZNIK`, `A4` | `G0Z211` | ESC-style | 216 mm | 8 (200 dpi; was 12, which printed 1.5× too big) | 1664 dots (208 mm) |
| Y50 (TEJ) | `SEZNIK-TEJ*`, `Y50*`, contains `TEJ` | `Z212` | ESC-style | 216 mm | 8 | 1664 dots [inferred, see Unresolved] |
| TSPL label | anything else | `TP3Z431` | TSPL | 100 mm | 8 | 800 dots |

The modelKey grammar (`〇Ooo` ctor) [code]:

- `TP<n>` selects the language: 1 = ESC, 2 = CPCL, 3 = TSPL.
- `Z<h><nn>` sets the image header type `h` and the native codec `nn`.
- `G0` sets CreatePage = 0.

The codecs are:

- 11 = `Compress_codeLihu`
- 12 = `Compress_codeESC`
- 31 = `Code941_code`

## Transports

### Classic Bluetooth SPP (what the phone app uses)

- RFCOMM to service UUID `00001101-0000-1000-8000-00805F9B34FB`. Nothing is sent after connecting:
  no handshake and no init string. [code]
- Each job is written in **6144-byte packets with a 10 ms sleep** between them. [code]
- Replies are whatever the socket reads. The SDK hands each read to the waiting task. [code]

### BLE GATT (in the SDK, unknown whether Seznik printers offer it)

- Connect, `requestMtu(185)`, then discover services. The SDK tries these layouts in order. A name
  containing `P80` puts the ISSC layout first. [code]

  | Service | Write | Notify |
  |---|---|---|
  | `ff00` | `ff02` | `ff01` (+ `ff03`) |
  | `49535343-fe7d-4ae5-8fa9-9fafd205e455` (ISSC) | `49535343-1e4d-4bd9-ba61-23c647249616` | `49535343-8841-43f4-a8d4-ecbe34729bb3` |
  | `aaa0` | `aaa1` | `aaa1` |

- Notifications are enabled through CCCD `2902`.
- Writes use `WRITE_TYPE_NO_RESPONSE` in **182-byte chunks** with a **10 ms sleep** between chunks. The chunk is 90 bytes for names
  containing P11/P12/P15s/P15_/P50_/P50S_ or on HarmonyOS, and 100 bytes for names starting `AI2_`. There is no credit
  or flow control. [code]
- Whether Seznik printers advertise BLE at all is **[inferred]**. The old vendor demo filtered for
  names ending in `LE`, and a comment in `A80Printer` says the printer also shows up as `<name> LE`. No
  Seznik GATT table has been seen.

### Wire wrapping

`PrintNative.a` wraps command bytes with the header `FF F1 F2 F3 03 02 01 00` and escapes `01↔F1`, `02↔F2`
and `10↔FF`. `PrintNative.b` undoes that before the write, so **the bytes on the wire are plain**. [run]

## Command set: A80 and Y50 (ESC-style)

All entries are [run], taken from the SDK's own `getData`.

| Command | Bytes | Notes |
|---|---|---|
| Enable | `10 FF F1 03` | starts every job |
| Disable | `10 FF F1 45` | ends every job |
| Status | `10 FF 40` | reply described below |
| Paper type | `1F 80 01 tt` | tt: gap `20`, continuous `10`, black mark `30`, tattoo `40` |
| Density | `10 FF 10 00 dd` | **A4 HD: dd 0–3 only** [asked on A80H firmware 2.0.1, 1 January 2027]: 0–3 answer `OK` and read back, 4 and above answer `ER` and the old heat stays. This was the cause of pale prints and of the early `ER` after a page. The app's 2/7/12 become 1/2/3 (`heatStep`). Other printers get the step and then the level 0–15; their range is not tested |
| Paper width (A80 only) | `1F 90 01 ww` | ww = width in mm (216). The A80 ignores the height. Y50: not supported |
| Back off to the mark | `1F 11 51` | |
| Forward to the tear bar | `1F 11 50` | |
| Find the next gap or mark | `1D 0C` | |
| Feed n dots | `1B 4A nn` | The SDK truncates n to one byte (300 → `2C`), so the app's "long" 320-dot feed really feeds 64. **The web driver splits feeds into ≤255-dot steps.** |
| `LEARN_LABEL` | `1F 30 60` | Not sent any more: testers saw nothing happen, and the vendor demo never uses it. **Calibrate > Find the black mark** prints an 8 mm blank page on marked paper, like a normal page but without backing off first and with nothing sent for 20 s (a status question while the paper moves seems to stop it half way), because find and forward sent without a page also did nothing |
| `CALIBRATION` | `1F 30 52` | Bytes decoded from the SDK, effect undocumented, **not tested on hardware**. The web driver never sends it |
| Self test | `10 FF F4` | |
| Battery / version / serial / name | `10 FF 50 F1` / `10 FF 20 F1` / `10 FF 20 F2` / `10 FF 20 F0` | |
| Density read / auto-off read / auto-off set | `10 FF 11` / `10 FF 13` / `10 FF 12 hh ll` | |
| Image | `1F 10 RR RR HH HH LL LL LL LL` + data | RR = row bytes, HH = rows, LL = data length, all big-endian; header type 2 [code] |

### Job order, per copy (`A80Printer.printNext` = vendor `Printer_A80` / `Printer_Y50`) [code]

1. Send Status and wait for the reply (1000 ms timeout). Continue on ready, printing or low battery. No reply is not a
   fault (a busy printer is quiet for a few seconds): ask again up to 4 or 5 times, then send the page anyway.
2. Send one write of the following:
   1. enable
   2. paper type
   3. density (if set)
   4. A80 only: paper width 216, then back off when the paper is gap or black mark and this is copy 1, or the paper is black mark (any copy). Never on tattoo paper.
   5. Y50 only: back off when the paper is marked and this is copy 1.
   6. the image
   7. For marked paper: find the next mark (`1D 0C`), and on the last copy also forward (`1F 11 50`). For continuous paper: feed `feedDots` (default 160).
   8. disable
3. Wait for "page done": continuous paper sends `AA`, or a 3-byte reply ending in `AA`. Gap, black-mark and
   tattoo paper send `OK` (`4F 4B`). The timeout is `max(rows × 30 ms, 10 s)`. On the last copy, the app
   accepts any reply as done.

### Paper roll, sheet paper and black mark (web driver)

Sizes: A4 297 mm, Letter 279 mm, Legal 355 mm. **Black mark** (paper type `30`) is placed like sheet paper, but its sheets are joined:
out of paper means the pack is empty, so the driver stops instead of waiting for the next sheet.

The phone app drives `C80*` printers with the same bytes (DirectProtocol.java), because the SDK licence does not list that name.

The rules for placing a page are shared with the phone app: `src/lib/printer/paper.ts`. None of this section has been
tested on hardware.

- **Roll** = continuous paper. The page is 297 mm, as long as what is printed, or a set length. At the default settings the
  bytes are the same as before the choice existed.
- **"Page done" that never comes.** After about 6 ms per row (at least 6 s) the driver asks for the status every 1.5 s: ready
  twice in a row means the page is out, and the next one is sent. Before, page 2 waited for the full 30 ms per row.
- **A4 sheets** = gap paper. A page is at most 293 mm, so it ends before the sheet does. Back off (`1F 11 51`) once before
  the first page of the job, find the edge (`1D 0C`) after every page, forward (`1F 11 50`) only after the last one
  (`copyIndex` / `copies` count every page of the job).
- **Loose sheets.** Out of paper in the status before a page means the next sheet is not in yet: the driver asks for it,
  reads the status about once a second for up to 3 minutes, waits 1.5 s after paper is seen, and backs off again before
  that page. While a page prints, `FF 01` means the end of the sheet has passed the sensor [inferred]: if no `OK` comes
  within 8 s, the page counts as printed. Cover open and overheated still stop the job.

## Command set: TSPL label printers [run]

`SIZE 100 mm,<h> mm` / paper (`GAP 3.0 mm,0.0 mm`; continuous and tattoo `GAP 0 mm,0 mm`;
black mark `BLINE 3.0 mm,0.0 mm`) / `DENSITY d` (default 8) / `SPEED 3.0` / `CLS` /
`BITMAP 0,0,<rowBytes>,<rows>,3,<length>,` + data / `\r\nPRINT 1,1\r\n` / `SET GAP ON` (gap paper only).
Each line ends with `\r\n`. Mode `3` is the vendor's compressed bitmap (header type 4). [code]

TSPL printers send no status and no "done" (the Status command is `1B 68`). The app spaces labels
`max(heightMm × 30 ms, 8 s)` apart. [code]

## Image data

1. **Fit**: the phone app renders each A4 page across the whole print width, from HTML via PDF
   (`Documents.kt`), and centres it on white. [code]
2. **1-bit raster** (`bmp2Gray`, print model 1): 1 bit per dot, MSB first, rows padded to whole bytes, 1 = black.
   A pixel is black when its alpha ≠ 0, it is not pure white `FFFFFFFF`, and
   `(int)(b*0.11 + (g*0.59 + r*0.3)) < threshold`. The threshold defaults to 128. [run]
   Text pages do not use it: they are turned into dots by `clear-text.ts` / `ClearText.java` (the two must stay the same: `scripts/printer-sdk/clear-text/check.ts`), which keeps thin, coloured and scanned words. Tattoo pages still do.
  Dithering is the app's own `Dots.dither` (float Floyd–Steinberg, darker = threshold − 128), applied before `bmp2Gray`. [code]
3. **Codec** (`libPrinterNative.so`) [run]:
   - A80, `codeLihu`: a 256-byte substitution (`LIHU_TABLE`, from `.data`), then zlib with `deflateInit2(level -1, method 8, windowBits 10, memLevel 8, strategy 0)`. It uses a 1 KB window, header `28 91`.
   - Y50, `codeESC`: the same zlib, with no substitution.
   - TSPL, `Code941`: a 256-byte substitution (`CODE941_TABLE`), then standard `compress()` (32 KB window, header `78 9C`).

   The library statically links **zlib 1.2.3**.
4. Vendor quirk [code+run]: if the deflate output does not fit zlib 1.2.3's `compressBound`, the SDK
   still sends it, cut at the bound and with `error` written over its first 5 bytes. This only happens for
   incompressible (noise-like) rasters. The web driver always sends the complete stream.

## Replies

- Classifier (`〇Ooo.O8〇oO8〇88`) [code]:
  - 2 bytes `ER` → error; `FF xx` → system.
  - 9 bytes `FA 01…` → system.
  - 4 bytes `ER\r\n` → error. An A4 HD printed its page and the app still got an error (seen by the user, on paper set to roll), so `ER` alone is not
    a failed page (on black mark paper it came 0.2 s after the page was sent, most likely for the pull back before the picture, followed by 15 s of silence): the app asks for the status and only fails when the printer was ready at once or reports a fault.
  - 5 bytes `1B 1F FE` → system.
  - `1B 1E 01…` → system.
  - `1A 02 … 41 A1` → system.
- Status reply byte 0 [code]:
  - 0 = ready
  - `&2` = cover open
  - `&4` = out of paper
  - `&8` = low battery
  - `&16` = overheated
  - `&1` = printing

  Printing continues on ready, printing and low battery.
- Unprompted `FF 01` / `FF 02` / `FF 03` / `FF 04` = no paper / cover open / overheated / low voltage. This comes from vendor demo comments.
  [inferred] The web driver stops a page on the first three (on A4 sheets, `FF 01` is the end of the sheet instead).

## What the browser can reach

| Browser | Web Serial (SPP) | Web Bluetooth (BLE) |
|---|---|---|
| Chrome / Edge 117+ on Windows, macOS, Linux, ChromeOS | **yes**. Paired printers appear in the port chooser through `allowedBluetoothServiceClassIds: [SPP UUID]` | yes. On Linux it may need a flag |
| Chrome on Android | detected at runtime. Absent in most versions | yes, BLE only |
| Safari (macOS, iOS), every iOS browser, Firefox | no | no |

**Conclusion (BLE vs SPP).** The printers are proven to speak classic SPP: the phone app uses nothing else.
On a computer, Chrome or Edge with Web Serial is therefore the path expected to work. It has the same bytes, the same
link and the same pacing as the app, except that the browser does not reveal the device name, so the user picks
the model. Web Bluetooth (the only option on Android Chrome) works only if the printer also exposes one of the
SDK's GATT layouts. That is unconfirmed.

## Verification (no hardware)

`scratchpad/webprint-test/test.mjs` checks 149 cases:

- **Command bytes**: every command above, for A80, Y50 and TSPL, matches the SDK's own `getData` output byte for byte. The one deliberate exception is split feeds above 255 dots.
- **Raster**: `bmp2Gray` vectors at thresholds 128 and 200 match.
- **Codecs**, against the real `.so` under emulation, on 6 rasters (blank page, text-like A80 and TSPL rasters, ramp, noise, tiny):
  - **byte-identical** on blank, ramp and tiny inputs.
  - On text-like rasters the deflate *choices* differ: zlib 1.2.3 in the SDK versus pako, which ports zlib 1.2.8. Both streams inflate to the identical raster. The web stream inflates with a 1 KB window, as the native one does, and is 1–2% smaller.
- **Job layout** for every paper type and copy position.

A headless-Chrome run of the HTML path checked pagination, page geometry (the border lands on the
8 mm margin, ±2 dots) and line-safe cuts.

## Unresolved

- **Does the printer advertise BLE, and with which GATT layout?** If it does not, Android Chrome cannot
  print. Test this with nRF Connect against a real printer.
- **Y50 print width**: 1664 dots at 8 dots/mm assumes the same 208 mm as the A80. Not checked on a printer.
- How the firmware reacts to the stream differences above. Any standard inflate accepts both, so this is low risk.
- Whether status and "done" replies arrive over BLE notifications. If the printer never answers, the
  driver keeps going "blind": it waits out each page's timeout instead of failing.
- Cancelling mid-image leaves the printer waiting for the rest of the image data. Power-cycle it.
