# Grade

[![Grade on Glama](https://glama.ai/mcp/servers/creatorcheck/grade-plugin/badges/score.svg)](https://glama.ai/mcp/servers/creatorcheck/grade-plugin)

**The AI agent for affiliate and creator programs.**

Grade sets up your affiliate, creator, UGC and clipping programs, tracks every view, sale and install, then pays everyone worldwide with built-in tax compliance. Website: [usegrade.com](https://usegrade.com)

This repository connects Claude, ChatGPT, Codex, Gemini CLI, Antigravity, Cursor and VS Code to Grade. Connect your Grade account and ask about your campaigns, creators, posts, sales, what you owe and what was paid. The connection starts read-only and never pays anyone: payments are made in Grade.

## Connect your app

There is no API key to copy. Add Grade, sign in, and allow read access. You need a Grade account in an organization that has verified its business.

| App | What to do |
| --- | --- |
| Claude (web and desktop) | Open **Customize → Connectors**, choose **Add**, then **Add custom connector**. Enter `https://mcp.usegrade.com/mcp` and choose **Continue**. Name it `Grade`, choose **Add**, then **Connect**. |
| ChatGPT (Business, Enterprise or Edu, in the browser) | Open **Plugins**, choose the plus button, then **Add custom MCP server**. Name it `Grade`, enter `https://mcp.usegrade.com/mcp`, tick **I understand and want to continue** and choose **Create as a plugin**. Then install it and sign in to Grade. |
| Claude Code | Run `/plugin install grade --marketplace creatorcheck/grade-plugin`, then `/mcp` to sign in. |
| Codex | Run `codex plugin marketplace add creatorcheck/grade-plugin`, `codex plugin add grade@grade`, then `codex mcp login grade`. |
| Antigravity CLI | Run `agy mcp add --type http grade https://mcp.usegrade.com/mcp`, then open `/mcp`, select **grade**, choose **Authenticate** and paste back the code the browser shows. |
| Gemini CLI | Run `gemini extensions install https://github.com/creatorcheck/grade-plugin`, then `/mcp auth grade`. |
| VS Code | Run **MCP: Add Server** from the Command Palette, choose **HTTP**, enter `https://mcp.usegrade.com/mcp` and save it to **Copilot Global**. |
| Cursor (Grok Build) and other apps on your computer | Add `"grade": { "url": "https://mcp.usegrade.com/mcp" }` under `mcpServers` in the app's MCP settings. |

On Claude Team or Enterprise, an Owner adds Grade once under **Organization settings → Connectors**, and each person then chooses **Connect**. In a ChatGPT workspace, an admin may need to add it. See the [full steps](https://usegrade.com/help#connect-ai-apps).

## What you can ask

- Show how my campaigns performed in the last 30 days.
- What do we owe creators right now, and does our wallet cover it?
- Why was this creator not paid?
- Which creators still have no payment terms?
- Which payouts are waiting for approval?

Dashboards, rankings and lists can open as an interactive page in the chat, where the app supports it.

## What it does with your data

- You sign in on Grade's own page. The app sees only what your role in Grade allows.
- The connection starts read-only: it does not create, change, approve or pay anything. Your team decides who is paid, and payments are made in Grade, never from this connection.
- See or disconnect your apps at any time in Grade under **Account settings → AI agents**.

## What is in this repository

| Folder or file | What it is |
| --- | --- |
| [`plugins/grade/`](plugins/grade) | The plugin for Claude, Claude Code, ChatGPT, Codex, Antigravity and Cursor: one skill and one connection to `https://mcp.usegrade.com/mcp`. |
| [`gemini-extension.json`](gemini-extension.json) | The same connection as a Gemini CLI extension. |
| [`mcp-server/`](mcp-server) | The source of [`@usegrade/mcp-server`](https://www.npmjs.com/package/@usegrade/mcp-server), a separate local server for developers. |

## Directory submissions

Submit [`plugins/grade`](plugins/grade) on `main` to Claude. Claude and local Codex installs use the shared `.mcp.json`.

Run `python3 packaging/build-openai.py` from the repository root for a ChatGPT and Codex directory submission. Upload `dist/chatgpt-plugin.zip` to OpenAI. The build copies the skill, icons and license, then points the packaged manifest at [`openai-mcp.json`](packaging/openai-mcp.json). Keeping that OAuth configuration outside `plugins/grade` lets Claude validate the same source folder.

## For developers: the local server

The local server runs on your computer and uses a Grade API key instead of a sign-in. Use it for your own automations over the Grade SDK. It needs Node.js 22.20 or newer.

Before version 2.0.0 this plugin ran the local server. To keep using your API key and the tools that change data, add the configuration below.

```json
{
  "mcpServers": {
    "grade": {
      "command": "npx",
      "args": ["-y", "@usegrade/mcp-server@0.7.2"],
      "env": {
        "GRADE_APPLICATION_ID": "app_...",
        "GRADE_API_KEY": "sk_..."
      }
    }
  }
}
```

Both values are in Grade under **Developer**. Only read tools are on by default. `GRADE_MCP_ENABLE_WRITES=true` also turns on the tools that change data and send payouts, each limited by what the API key allows. See the [local server guide](https://usegrade.com/docs/mcp-server).

To build it from source:

```bash
cd mcp-server
npm ci
npx tsc -p tsconfig.json
```

Or with Docker: `docker build -t grade-mcp .` from the repository root.

## Links

[Documentation](https://usegrade.com/docs/agent/mcp) · [Help](https://usegrade.com/help) · [Privacy policy](https://usegrade.com/privacy) · [Terms](https://usegrade.com/terms) · support@usegrade.com

The code is licensed under [Apache 2.0](LICENSE). The Grade name and logo are trademarks, see [NOTICE](NOTICE).
