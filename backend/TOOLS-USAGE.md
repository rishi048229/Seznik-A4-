# PDF & Convert usage limits

The converters (Images, Word, Markdown, Text, CSV/Excel, HTML → PDF; PDF → images) and the PDF tools (merge, split,
reorder, rotate, delete, compress, page numbers, watermark) and the PDF editor all run **on the user's phone or in
their browser**. No file is ever uploaded for them and no paid service is used. The server only **counts** what was
done, per user per day, so a free account gets a fair daily allowance and Professional gets 500 a day for each converter (`tool` names it).

Migration: `db/007_tools_usage.sql`. Route: `server/routes/tools-usage.ts`. Tests: `server/test/tools-usage.test.ts`.

## Limits

Plan limits live in `plans.limits` (jsonb), next to the others:

| key                       | free | plus | business |
|---------------------------|-----:|-----:|---------:|
| `convert_per_day`         |    5 | 1000000 | 1000000 |
| `pdf_edit_saves_per_day`  |    5 | 1000000 | 1000000 |

A plan row without these keys falls back to the same numbers (`DEFAULT_TOOL_LIMITS`). A lapsed paid plan counts as
Free, like everywhere else. A value of `0` switches the tool off for that plan.

**Day** = the calendar day in India time (UTC+05:30), e.g. `"2026-12-22"`. Counters start again at midnight IST.

What counts:

- `convert`: one per result a converter or PDF tool produces (Images → PDF = 1, however many images; merging five
  PDFs = 1; splitting into three files = 1; PDF → images = 1).
- `pdf_save`: one per saved result of the PDF editor (web `/pdf/edit`, phone `/pdf-tools/edit`).

When it is counted: on the **first** download, print, share or send-to-phone of a result. Making the result and
looking at its preview are free, and using the same result again (print it twice, then share it) is not counted
again. Changing the options or the edits makes a new result, which counts once more when it is used.

Table `tool_usage (user_id, day, converts, pdf_saves, updated_at)`, primary key `(user_id, day)`, owner-only row
level security like every other user table. Rows go with the account (`on delete cascade`).

## Endpoints

Both need `Authorization: Bearer <access token>` (the normal sign-in). Signed-out users get `401` and the apps ask
them to sign in or create a free account.

### `GET /v1/usage/tools`

```json
{
  "day": "2026-12-22",
  "resetsAt": 1766428200000,
  "plan": "free",
  "convert":  { "used": 3, "limit": 5, "remaining": 2 },
  "pdf_save": { "used": 0, "limit": 5,  "remaining": 5 },
  "plus":     { "convert": 1000000, "pdf_save": 1000000 }
}
```

`resetsAt` is the next midnight in India (epoch ms). `plus` is what Professional would give, for the upgrade note
("2 of 5 conversions left today · Professional gives 500 a day for each converter"). Rate limit: 120 requests a minute per user.

### `POST /v1/usage/tools/consume`

Body: `{ "kind": "convert" | "pdf_save", "count"?: 1..100 }` (default `count` 1, strict: no other fields).

- `200`: counted. Same body as `GET` plus `"kind"` and `"counted"`.
- `429` `limit_reached`: nothing was counted. A batch is **all or nothing**: asking for 4 with 3 left counts none.
  Two requests at the same time can never go past the limit (one conditional upsert).

  ```json
  {
    "error": { "code": "limit_reached", "message": "You have used all 5 conversions for today" },
    "kind": "convert",
    "usage": { "day": "2026-12-22", "resetsAt": 1766428200000, "plan": "free",
               "convert": { "used": 5, "limit": 5, "remaining": 0 }, "pdf_save": { … }, "plus": { … } }
  }
  ```

  Messages: `Only N of your L conversions are left today`, `You have used all L conversions for today`,
  `Converting is not part of your plan` (limit 0); the same with "edited PDF saves" / "Saving edited PDFs".
- `400` `bad_request`: unknown kind, count outside 1..100, extra fields.
- `401` `unauthorized`; `429` `rate_limited` (120 a minute per user, plus the usual per-IP ceiling).

## How the apps use it

Both apps use it the same way, with the shared rules in `src/lib/convert/usage.ts`:

- website: `A4 web/src/lib/tools-usage.ts` (hook), `A4 web/src/pages/pdf/usage-ui.tsx` (meter, limit panel),
  `A4 web/src/pages/pdf/parts.tsx` (`useCharge`), screens in `A4 web/src/pages/pdf/`;
- phone: `src/lib/convert/usage-client.ts` (requests), `src/components/pdf-tools/usage.tsx` (`useToolsUsage`,
  `useChargeOnce`, strip, sign-in card), screens in `src/app/pdf-tools/` (`index`, `[tool]`, `edit`).

1. Show the counter from `GET` on the PDF & Convert screens.
2. Call `consume` on the first download / print / share / send of a result (see "When it is counted"); on `429` show
   the "limit reached" panel (with the Professional number and the reset time) and do not hand the file over.
3. **Signed out**: ask to sign in or create a free account before converting. In the phone's "this device only"
   (local) mode, when the build has cloud sign-in, the app also asks for a free account for these tools: signing in on
   the Free plan does not upload anything (cloud sync is a Professional feature), and all conversions stay on the device.
   A phone build with no cloud configured at all counts the Free numbers on the device instead (AsyncStorage
   `a4.tools.offline.v1`).
4. **No connection** (signed in, server unreachable): the apps allow up to the Free daily numbers counted on the
   device, so a flaky network never blocks work in an office; those are not sent later.
