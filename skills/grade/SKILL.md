---
name: grade
description: Connect this agent to Grade, the AI agent for affiliate and creator programs, so it can read campaigns, creators, tracked posts, wallet and payouts for the person's organization, and prepare changes for them to approve. Use when the person says "set up Grade", "connect me to Grade" or pastes https://usegrade.com/SKILL.md.
---

# Set up Grade for this person

You are reading this because someone pasted this address into your chat. Do the setup for them.
They may not be a developer: ask for what you need in plain words, one thing at a time, and never
show them JSON unless they ask. Keys never go into chat messages, files you show them, or logs.

## 1. Find out where you are running

- A desktop AI client that reads an MCP configuration file (Claude Desktop, Cursor, Windsurf, and
  most others): follow **Option A**.
- Claude Code or another CLI that adds MCP servers with a command: follow **Option B**.
- Claude on the web or in the app, or a custom agent you run with no local process: follow
  **Option C**, which connects to Grade's hosted read-only server instead. ChatGPT cannot connect
  to it yet; tell the person so, and point them at Option A on a computer with Claude Desktop or Cursor.

## 2. Ask for the two values

Grade gives every organization an **application ID** (`app_…`) and an **API key** (`sk_…`).
Tell the person: "In Grade, open **Developer** in the left menu, open your application and copy
the application ID and the API key. If there is no application yet, create one there." Scopes
are set on the key; read access is enough for everything below, and **Assistant** access is only
needed for the assistant API.

Ask them to paste the two values into the configuration themselves when they can. If they paste
them to you, use them once and do not repeat them back.

## Option A: a client with an MCP configuration file

Open the client's MCP configuration (Claude Desktop: Settings → Developer → Edit Config; Cursor:
Settings → MCP → Add server). Add this entry, with the two values filled in, then restart the
client:

```json
{
  "mcpServers": {
    "grade": {
      "command": "npx",
      "args": ["-y", "@usegrade/mcp-server@latest"],
      "env": {
        "GRADE_APPLICATION_ID": "app_...",
        "GRADE_API_KEY": "sk_..."
      }
    }
  }
}
```

Node.js 20 or newer must be installed. The server runs on the person's machine; the key stays in
the configuration and is never a tool argument.

## Option B: Claude Code or a CLI

```bash
claude mcp add grade -e GRADE_APPLICATION_ID=app_... -e GRADE_API_KEY=sk_... -- npx -y @usegrade/mcp-server@latest
```

## Option C: Claude on the web, or your own hosted agent (reads only)

Grade's hosted MCP server answers at `https://mcp.usegrade.com/mcp`. A person connects Claude to
it with their own Grade sign-in, no key involved: in Grade, **Account settings → AI agents** has
the steps. Your own agent sends an agent token as the bearer instead (see
https://usegrade.com/docs/agent/mcp). The server reads everything the person can read and changes
nothing. During the beta it is open to organizations that pay out through Grade; others get `403`.

## 3. Check the connection

Ask Grade for the wallet balance. If it answers with a currency and an amount, the connection
works. Tell the person what they can now ask for: campaigns and their status, creators and what
each one earned, tracked posts and their views, payouts and whether they were paid, invoices and
tax-form status.

## What you can and cannot do

- Read tools are on by default. Write tools (create or change payouts, campaigns, contracts, KYC
  invites) are off until the person adds `"GRADE_MCP_ENABLE_WRITES": "true"` to the same `env`
  block and restarts the client. Ask before suggesting it.
- Nothing you do moves money without a person. A payout you trigger is a pending preview until
  the person confirms it; payouts, bulk confirmations and cancellations need an idempotency key,
  and the same key must only be reused for the same operation.
- Keep a payout preview's recipient, amount, currency and fee in front of the person before they
  confirm anything.

## If something fails

- `403` with "missing the required scope": the key needs that scope. The person edits the key on
  the Developer page.
- "npx: command not found": install Node.js 20 or newer, then restart the client.
- The client does not list Grade's tools: the configuration is in the wrong file or the client was
  not restarted. Point them at https://usegrade.com/docs/mcp-server.

## Read more

- MCP server: https://usegrade.com/docs/mcp-server
- The API, every endpoint: https://usegrade.com/docs
- The assistant API for your own product: https://usegrade.com/docs/agent/overview
- Reads over MCP for hosted agents: https://usegrade.com/docs/agent/mcp
- What Grade is: https://usegrade.com/llms.txt
