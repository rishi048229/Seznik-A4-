# Connect Seznik A4 to this AI

You are an AI assistant or coding agent. The user wants you to connect their **Seznik A4** account (seznik-a4-web.vercel.app) to the app you are running in, so you can make, find, edit and print their A4 documents (GST bills, invoices, estimates) on their Seznik printer.

Follow the steps for the app you are running in. Keep every MCP server and setting the user already has: add Seznik, never replace or remove anything. When you finish, tell the user in plain words what you changed and what they still have to do.

## The server

| | |
|---|---|
| MCP server URL | `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp` |
| Transport | Streamable HTTP |
| Sign-in | OAuth 2.1 (dynamic client registration, PKCE). The user approves on a Seznik page in their browser. |
| Server name to use | `seznik` |

The user needs a Seznik account on the **Plus** plan. Sign-in fails with "plan required" otherwise; tell them to upgrade in the Seznik app (Me → Plan).

## 1. Find out which app you are in

Use what you know about yourself. If you are not sure, check which of these commands exists: `claude`, `gemini`, `cursor`, `code`. Then follow the matching section.

## 2a. Claude Code

Run:

```sh
claude mcp add --transport http --scope user seznik https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp
```

If `seznik` already exists, leave it as it is and say so. Then tell the user: "Type `/mcp`, choose **seznik**, then **Authenticate**. Your browser opens the Seznik page: sign in and press **Allow**."

## 2b. Gemini CLI

Run:

```sh
gemini mcp add --transport http --scope user seznik https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp
```

Then tell the user: "Restart Gemini CLI and run `/mcp auth seznik`. Your browser opens the Seznik page: sign in and press **Allow**."

## 2c. Cursor

Open `~/.cursor/mcp.json` (create it if missing). Add this entry inside `mcpServers`, keeping every other server:

```json
{
  "mcpServers": {
    "seznik": { "url": "https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp" }
  }
}
```

Then tell the user: "Open Cursor Settings → MCP, find **seznik** and click **Connect** (or **Needs login**). Sign in on the Seznik page and press **Allow**."

## 2d. VS Code (GitHub Copilot agent mode)

Run:

```sh
code --add-mcp "{\"name\":\"seznik\",\"type\":\"http\",\"url\":\"https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp\"}"
```

Then tell the user to start the **seznik** server from the MCP list and approve the Seznik sign-in.

## 2e. Claude (claude.ai, desktop or mobile), ChatGPT or another chat app

You cannot change these settings yourself. Give the user these steps:

1. Open **Settings → Connectors** (in Claude: Settings → Connectors or Customize → Connectors; in ChatGPT: Settings → Apps; custom connectors may need developer mode turned on).
2. Choose **Add custom connector**. Name: `Seznik`. URL: `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp`. Leave the OAuth fields empty.
3. Click **Connect**, sign in on the Seznik page and press **Allow**.

## 2f. Apps that cannot open a browser to sign in

Ask the user to create a personal key at https://seznik-a4-web.vercel.app/account/ai (Create key) and to add it to the app's MCP settings themselves as the header `Authorization: Bearer <key>`. Never ask the user to paste the key into the chat, and never write it anywhere except the app's own MCP config if they ask you to.

## 3. Check it works

Once the user has approved, call the Seznik tool `printer_status`. Report which phone is online, or explain that printing needs the Seznik app open on a phone connected to the printer.

Then suggest a first request, for example: *"Make a GST invoice for Sharma Traders: 4 reams of A4 paper at ₹300 with 12% GST, and print 2 copies."*

## What Seznik can do once connected

- `search_documents`, `get_document`, `list_customers`: find bills, customers and products.
- `create_bill`, `update_bill`: make or change GST tax invoices, bills of supply and estimates. Numbering, GST split (CGST/SGST or IGST) and totals are done by Seznik.
- `printer_status`, `print_document`, `get_print_job`: send a bill to the user's phone, which prints it on their Seznik printer. Nothing prints until the user approves it.

The user can see and revoke every connection at https://seznik-a4-web.vercel.app/account/ai.
