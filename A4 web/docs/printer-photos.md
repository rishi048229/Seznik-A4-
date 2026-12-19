# Printer photos

Real product photos used across the website by `src/components/PrinterPhoto.tsx`
(landing hero and printer section, Printers page, Printer setup page).

| File           | Printer        | Colour            | Size       | Shown for                                             |
|----------------|----------------|-------------------|------------|-------------------------------------------------------|
| `a4-lite.webp` | Seznik A4 Lite | black / dark grey | 2000 × 459 | A80 family (Bluetooth names with A4LITE, A80, C80)    |
| `a4-hd.webp`   | Seznik A4 HD   | white / light grey| 2000 × 655 | TEJ / Y50 family (Bluetooth names with TEJ, Y50, HD)  |

Both are front-on cut-outs on a transparent background, trimmed to the printer.

If you replace a photo:
- Keep it front-on, transparent, trimmed, about 2000 px wide, and keep the file name.
- Update `aspect` and `slot` for that model in `PRINTER_PHOTO_INFO` (`src/components/PrinterPhoto.tsx`):
  `slot.y` is the paper slot's height as a fraction of the photo (A4 Lite 0.81, A4 HD 0.765) and `x0`/`x1`
  its left and right ends. The hero animation feeds the sheet out of that line.
- If a photo is missing or fails to load, the site shows a drawn illustration instead.
