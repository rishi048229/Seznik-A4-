# Printer photos

Product photos of the Seznik printers, trimmed, with transparent backgrounds. Shown on the phone's Connect screen
(connected printer card and the device list) and on the Home printer chip, through `src/components/printer-photo.tsx`.

| file | printer | size |
|---|---|---|
| `a4-lite.png` | A4 Lite (dark grey; SDK family "A4 Lite" / A80) | 1200 x 275 |
| `a4-hd.png` | A4 HD (white; SDK family "TEJ" / Y50, or any Bluetooth name containing "HD") | 1200 x 393 |

To change a photo, replace the file under the same name and update its size in `PHOTO_ASPECT`
(`src/lib/printer/models.ts`), then rebuild the app. The white A4 HD sits on a tinted stage with a contact shadow in
the light theme, and the dark A4 Lite on a soft light backdrop in the dark theme, so both stay visible.
