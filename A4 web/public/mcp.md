# Connect Seznik A4 to this AI

You are an AI assistant or coding agent. The user wants you to connect their **Seznik A4** account (seznik-a4-web-zeta.vercel.app) to the app you are running in, so you can make, find and print their A4 documents on their Seznik printer: office notices, circulars and orders, letters and applications, affidavit drafts, certificates, minutes, worksheets and question papers, and GST bills.

Follow the steps for the app you are running in. Keep every MCP server and setting the user already has: add Seznik, never replace or remove anything. When you finish, tell the user in plain words what you changed and what they still have to do.

## The server

| | |
|---|---|
| MCP server URL | `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp` |
| Transport | Streamable HTTP |
| Sign-in | OAuth 2.1 (dynamic client registration, PKCE). The user approves on a Seznik page in their browser. |
| Server name to use | `seznik` |

The user needs a Seznik account on the **Professional** plan. Sign-in fails with "plan required" otherwise; tell them to open https://seznik-a4-web-zeta.vercel.app/plans.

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

You cannot change these settings yourself. Give the user the steps for their app (checked against the apps' help pages, December 2026):

**Claude** (works on the Free plan, which allows one custom connector; add it on claude.ai in a browser or in Claude Desktop, then the phone app uses it too):

1. Open https://claude.ai/customize/connectors.
2. Choose **Add** → **Add custom connector**. URL: `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp`. Click **Continue**, keep the sign-in Claude detects (OAuth, automatic registration) and click **Add**.
3. Click **Connect**, sign in on the Seznik page and press **Allow**.
4. In a chat, use **+ → Connectors** to make sure Seznik is on.

Help: https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp

**ChatGPT** (custom MCP servers are documented for Business and Enterprise/Edu workspaces, on chatgpt.com in a browser, not the phone app):

1. Open https://chatgpt.com/plugins, choose **+** → **Add custom MCP server**.
2. Name: `Seznik`. URL: `https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp`. Authentication: OAuth. Accept the warning, create it and install it.
3. Sign in on the Seznik page and press **Allow**. In a chat, type **@** and pick Seznik.

Help: https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

**Gemini app**: custom apps are offered only in the US for now (https://support.google.com/gemini/answer/17209137). Elsewhere, use Gemini CLI (2b) or Claude.

## 2f. Apps that cannot open a browser to sign in

Ask the user to create a personal key at https://seznik-a4-web-zeta.vercel.app/account/ai (Create key) and to add it to the app's MCP settings themselves as the header `Authorization: Bearer <key>`. Never ask the user to paste the key into the chat, and never write it anywhere except the app's own MCP config if they ask you to.

## 3. Check it works

Once the user has approved, call the Seznik tool `printer_status`. Report which phone is online, or explain that printing needs the Seznik app on a phone, or the Seznik website on a computer, open and connected to the printer.

Then suggest a first request, for example: *"Make an office notice: water supply closed this Sunday, 10am–4pm, signed Executive Engineer, and print it."*

## What Seznik can do once connected

- `create_document`: make a printable A4 page from Markdown (notice, letter, application, affidavit draft, certificate, worksheet, minutes, circular, order...). It is saved as an editable design that appears at once in the Seznik app and website.
- `update_document`: change a saved page: words, title, or the whole page. Use it for corrections instead of making a second page.
- `list_templates`, `create_from_template`: browse Seznik's ready-made designs (government notices and orders, legal covers, certificates, school worksheets...) and fill one in. Premium templates need Seznik Professional or Business.
- `search_documents`, `get_document`, `list_customers`: find pages (by name or by the words on them), bills, customers and products.
- `create_bill`, `update_bill`: make or change GST tax invoices, bills of supply and estimates. Numbering, GST split (CGST/SGST or IGST) and totals are done by Seznik.
- `printer_status`, `print_document`, `get_print_job`, `cancel_print_job`: send a document or bill to the phone or computer that has the Seznik printer, follow it, or stop it before it starts. Nothing prints until the user approves it (or turns on auto-print).

Seznik prints on thermal paper, which can fade. For official papers someone must keep, tell the user to print on Seznik long-life paper or keep a photocopy.

The user can see and revoke every connection at https://seznik-a4-web-zeta.vercel.app/account/ai, and in the Seznik app under **Me → Connect an AI**.
