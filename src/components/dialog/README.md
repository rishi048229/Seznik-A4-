# Our own pop-ups

Every message, question and choice in the phone app and on the website goes through one small engine, so they all look and behave the same. The system `Alert` / `window.confirm` are not used.

## Calls

```ts
import { Alert, confirm, choose, prompt, toast, loading, withLoading, showError } from '@/lib/dialog'; // phone
import { …same names… } from '~/lib/dialog';                                                          // website

Alert.alert('Saved', 'Sales register saved.');                      // same signature as React Native's Alert
const yes = await confirm({ title: 'Delete bill?', confirmLabel: 'Delete bill', tone: 'danger' });
const size = await choose({ title: 'Paper size', options: [{ value: 'a4', label: 'A4', hint: '210 × 297 mm' }] });
const name = await prompt({ title: 'Rename', initialValue: current, validate: (v) => (v.trim() ? null : 'Type a name.') });
toast({ message: 'Copied', tone: 'success' });
await withLoading('Preparing pages…', async () => { /* work */ });
showError('Could not print', error, 'Try again.');                  // plain message + "Show details" for technical errors
```

`confirm` → `boolean`, `choose` → the chosen `value` or `null`, `prompt` → the text or `null`.

## Layout rules (decided by the engine)

- 1–2 short buttons: a row. Three buttons or long labels: stacked, primary first.
- 3+ actions: a bottom sheet of rows. `choose({ columns: 5 })` gives a grid (stickers, emoji).
- Icon and colour come from the title and buttons (`Could not…` → red, `Saved` → green, a destructive button → red). Pass `tone` to override.
- Technical errors (stack traces, `java.…`, long messages) show a plain sentence, with the real text under "Show details".
- One dialog at a time; the rest wait. Calls made before the host mounts are kept.

## Look: a printed slip

- Alert, confirm, prompt and loading come out of a slim black printer bar: the paper is fed in three short pulls (0.39 s), has a torn bottom edge and then stays still. The lamp is green, or red when something failed.
- Each popup has one ink drawing that fits its subject (Bluetooth, internet, bin, pencil, tick…). `artFor()` in `src/lib/dialog-art.ts` chooses it from the title; a failure gets a red cross.
- No round pastel icon, no glow, no gradient. Text is on the left, buttons are flat.
- Sheets (3+ choices) are flat rows that come in one after the other. Toasts are a dark pill.
- With reduced motion everything appears at once.

## Where things live

| Piece | Phone | Website |
| --- | --- | --- |
| Engine (queue, rules) | `src/lib/dialog-core.ts` (shared) | same file |
| Types | `src/lib/dialog-types.ts` (shared) | same file |
| Singleton + API | `src/lib/dialog.ts` | `A4 web/src/lib/dialog.ts` |
| Host (drawing) | `src/components/dialog/dialog-host.tsx`, mounted in `app/_layout.tsx` | `A4 web/src/components/dialog/DialogHost.tsx`, mounted in `Layout.tsx` |
| Drawings, timings | `src/lib/dialog-art.ts` (shared) | same file |
| Slip (bar, paper, drawing) | `src/components/dialog/slip.tsx` | `Slip`, `Art` in `DialogHost.tsx` + `dialog.css` |
| Camera / photos | `src/lib/permissions.ts` `ensurePermission()` | n/a |
| Tests | `npx tsx scripts/dialog/check.ts` | |

## Notes

- The phone host is an absolute overlay at the root, not React Native's `Modal` (a `Modal` is a separate window and would cover it). A screen that opens its own `Modal` (Canvas `sheets.tsx`) must not call dialogs while that modal is open, or the dialog appears behind it.
- Android's own permission box cannot be restyled. `ensurePermission()` explains why in our dialog first, and if access was blocked for good it offers "Open Settings".
- Motion follows the app's rule: eased fades and slides, no springs. The website honours `prefers-reduced-motion`.
- Website dialogs trap focus, close on Esc, return focus to what opened them, and are announced (`role="dialog"` / `alertdialog`, `aria-modal`).
