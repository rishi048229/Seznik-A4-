# Seznik Assistant: in-app AI with the user's own key

The website and the phone app have a chat assistant that makes and edits bills, looks up customers and documents, and shows bills as cards with an A4 preview and a Print button.

- **The user's own AI only.** Each user connects their own API key for Claude (Anthropic), Gemini (Google) or ChatGPT (OpenAI). Seznik has no AI key and never pays for a model call. There is no fallback to a server key.
- **Professional and Business only**: 200 user messages per calendar month (India time), the same for both plans. Free users see an upgrade prompt.
- **Keys** are encrypted at rest (AES-256-GCM, key from `ASSISTANT_KEY_SECRET`, base64 of 32 bytes). They are never returned to clients; clients see only a preview like `sk-…abcd`. If `ASSISTANT_KEY_SECRET` is not set, the assistant is off: `configured: false`, and writes return 503 `assistant_off`.
- **Models.** When a key is saved, the server lists that provider's models with the key. Only chat models that can call tools are kept. The server picks a default: for Anthropic `claude-haiku-5-5` if listed; for the others the cheapest fast family (a "flash" model for Gemini, a "mini" model for OpenAI) or else the first model. Users can change the model.
- **Threads** are bound to the provider and model they started with. History is stored in that provider's native message format, so Anthropic thinking blocks are passed back unchanged. If the user changes provider or model, the next message starts a new thread.
- **Printing is never done by the AI.** The assistant has no print tool. Bill cards have a Print button that uses each client's existing print path: on the phone, the local bill print (billPdf → printer); on the website, the existing print flow in Bills.

All endpoints need the normal user access token (`Authorization: Bearer <access token>`), the same as `/v1/me`. Times are epoch milliseconds. Errors use the existing JSON error shape the API already uses.

## Status

`GET /v1/assistant` → 200
```json
{
  "configured": true,
  "plan": "plus",
  "allowed": true,
  "providers": [
    { "id": "anthropic", "name": "Claude", "keyUrl": "https://console.anthropic.com/settings/keys" },
    { "id": "gemini", "name": "Gemini", "keyUrl": "https://aistudio.google.com/apikey" },
    { "id": "openai", "name": "ChatGPT", "keyUrl": "https://platform.openai.com/api-keys" }
  ],
  "connection": null | { "provider": "anthropic", "keyPreview": "sk-ant-…abcd", "model": "claude-haiku-5-5", "models": ["claude-haiku-5-5", "..."], "connectedAt": 1766400000000 },
  "usage": { "month": "2026-12", "used": 12, "limit": 200 }
}
```
`allowed` is false on the Free plan. `limit` is 0 on Free.

## Connect, change, remove

- `PUT /v1/assistant/key` `{ "provider": "anthropic"|"gemini"|"openai", "key": string, "model"?: string }`
  - Checks the key by listing the provider's models.
  - Errors: 400 `invalid_key` (the provider rejected it, or the key has no chat model that can use tools), 502 `provider_unreachable`, 402 `plan_required`, 503 `assistant_off`, 400 `bad_request` (a `model` that is not in the key's list), 429 `rate_limited` (more than 10 tries in 10 minutes).
  - Replaces any earlier connection. Returns the same body as `GET /v1/assistant`.
- `PATCH /v1/assistant` `{ "model": string }`: the model must be in `connection.models`. Returns the status body. Errors: 400 `bad_request`, 409 `no_key`, 402 `plan_required`, 503 `assistant_off`.
- `DELETE /v1/assistant/key` → 204. Deletes the encrypted key. Threads are kept. Works even when the assistant is off, so a user can always remove their key. Deleting the account also deletes the key at once.

## Threads

- `GET /v1/assistant/threads` → `{ "threads": [{ "id", "title", "provider", "model", "createdAt", "updatedAt" }] }`, newest first, at most 50.
- `GET /v1/assistant/threads/:id` → `{ "thread": {...}, "messages": [DisplayMessage] }`
- `DELETE /v1/assistant/threads/:id` → 204.

```ts
type DisplayMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;                       // markdown-ish plain text
  tools: { name: string; label: string; ok: boolean }[];   // e.g. { name: 'create_bill', label: 'Created INV/25-26/007', ok: true }
  cards: Card[];
  createdAt: number;
};
type Card = {
  kind: 'bill';
  // Same object the MCP tools return as structuredContent (backend/server/mcp/documents.ts billPayload):
  document: { id: string /* "bill:<id>" */; kind: 'bill'; bill: Bill };
  profile: BusinessProfile;           // signature stripped
  totals: BillTotals;
  links: { studio: string };          // website link /bills?bill=<id>
};
```
`Bill`, `BusinessProfile` and `BillTotals` are the shared types in `src/lib/bills/types.ts` and `gst.ts`; the server copies live in `backend/server/shared/bills`.

## Chat (streaming)

`POST /v1/assistant/chat` `{ "threadId"?: string, "message": string (1–4000 chars) }`

**Errors before the stream starts** come back as normal JSON with an HTTP status:
- 402 `plan_required`
- 429 `limit_reached` (monthly limit) or `rate_limited` (more than 10 messages a minute)
- 409 `no_key` (no AI connected)
- 409 `thread_model_changed` (the thread's provider or model differs from the current connection; start a new thread)
- 404 `not_found` (thread)
- 400 `bad_request`
- 503 `assistant_off`

Otherwise the response is `200 text/event-stream`, with each event written as `event: <type>\ndata: <json>\n\n`:

| event | data | when |
|---|---|---|
| `thread` | `{ "id", "title", "provider", "model" }` | first, always |
| `text` | `{ "delta": string }` | streamed answer text |
| `tool` | `{ "id": string, "name": string, "label": string, "status": "running" \| "done" \| "error" }` | each tool call: `running` first, then `done` or `error` with the same `id`. Labels are human: "Looking up customers", "Created INV/25-26/007" |
| `card` | `Card` | after `create_bill`, `update_bill` or `get_document` (bill) |
| `done` | `{ "messageId": string, "usage": { "used": number, "limit": number } }` | last event on success |
| `error` | `{ "code": string, "message": string }` | last event on failure. Codes: `key_invalid` (the provider rejected the key; reconnect), `provider_rate_limited`, `provider_quota` (out of credit or quota on the user's provider account), `provider_error`, `refused` (the model declined), `too_long` (thread too long; start a new chat), `server_error` |

A user message counts toward the monthly limit when the stream starts. Text streamed before an error is kept in the thread.

`too_long` comes as a stream (`thread`, then `error`) when the thread already holds about 60 messages; that message is not counted and not stored. If the stored key can no longer be read (the server's `ASSISTANT_KEY_SECRET` changed), chat answers 409 `no_key` and the user connects again. If the client disconnects, the model call stops; the partial answer is kept and the message still counts.

The stream sends a comment line (`: keep-alive`) every 15 seconds; clients should ignore lines starting with `:`.

Clients read the stream with `fetch` and a streaming body: the browser's `fetch` on the website, and `fetch` from `expo/fetch` in the phone app (React Native's global fetch cannot stream).

## Tools the model gets

These reuse `backend/server/mcp/documents.ts`, the same logic as the MCP tools. There is no print tool.
- `search_documents` `{ query?, kind?: bill|customer|product|any, from?, to?, limit? }`
- `get_document` `{ id }` (an id or a bill number)
- `list_customers` `{ query? }`
- `create_bill` / `update_bill`: the same inputs as the MCP tools in `server/mcp/tools.ts`

At most 8 tool rounds per user message. Bills the assistant creates or edits sync to the user's devices like any other edit.

## Server notes

- Code: `server/routes/assistant.ts` (routes, SSE), `server/assistant/loop.ts` (the tool loop shared by all providers), `server/assistant/providers/*` (one adapter per provider on the official SDK: `@anthropic-ai/sdk`, `@google/genai`, `openai`), `server/assistant/tools.ts`, `server/assistant/prompt.ts`, `server/assistant/crypto.ts`. Tables in `db/006_assistant.sql`.
- Anthropic: no `thinking` or sampling parameters are sent (the model's defaults apply), `output_config.effort` is `medium`, prompt caching is automatic (top-level `cache_control`), and every tool has `eager_input_streaming`. Today's date goes in each user turn, so the system prompt stays cacheable.
- OpenAI uses Chat Completions. Gemini gets tool schemas without the JSON-schema keywords it rejects.
- Tool inputs are checked with the same zod schemas as the MCP tools (`server/mcp/schemas.ts`). An invalid input goes back to the model as an error tool result (`{"INVALID_JSON": <raw input>}`) so it can try again.
