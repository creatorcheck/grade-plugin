# Grade

[![Grade MCP server on Glama](https://glama.ai/mcp/servers/creatorcheck/grade-plugin/badges/score.svg)](https://glama.ai/mcp/servers/creatorcheck/grade-plugin)

**The AI agent for affiliate and creator programs.**

Grade sets up your affiliate, creator, UGC and clipping programs, tracks every view, sale and install, then pays everyone worldwide with built-in tax compliance. Website: [usegrade.com](https://usegrade.com)

This repository gives any AI agent Grade. Open source (Apache 2.0) and free to start: sign up at [usegrade.com](https://usegrade.com) and your agent can launch campaigns, track posts and pay creators. It contains:

- **MCP server**: [`mcp-server/`](mcp-server), published to npm as [`@usegrade/mcp-server`](https://www.npmjs.com/package/@usegrade/mcp-server). Your agent launches and manages campaigns and partner programs, tracks creators and their posts, checks the wallet, and prepares payouts for you to confirm.
- **Skill**: [`skills/grade/SKILL.md`](skills/grade/SKILL.md), which sets your agent up with Grade in a couple of minutes.

## Install

### Claude Code

```bash
/plugin marketplace add creatorcheck/grade-plugin
/plugin install grade@grade
```

Set `GRADE_APPLICATION_ID` and `GRADE_API_KEY` in your environment first. Both are in Grade under **Developer**.

### Any MCP client (Claude Desktop, Cursor, Windsurf and others)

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

### Claude on the web

Connect Grade's hosted read-only server at `https://mcp.usegrade.com/mcp` with your Grade sign-in. In Grade, open **Account settings → AI agents** for the steps.

## Try it on Glama

Grade is listed on [Glama](https://glama.ai/mcp/servers/creatorcheck/grade-plugin). There you can browse the server's tools, check its quality score and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before installing anything.

## Safety

Read tools are on by default. Write tools stay off until you set `GRADE_MCP_ENABLE_WRITES=true`. Nothing moves money without a person: a payout your agent prepares is a preview until you confirm it.

## Build from source

```bash
cd mcp-server
npm ci
npx tsc -p tsconfig.json
GRADE_APPLICATION_ID=app_... GRADE_API_KEY=sk_... node dist/index.js
```

Or with Docker: `docker build -t grade-mcp .` from the repository root.

## Docs

- MCP server: https://usegrade.com/docs/mcp-server
- API: https://usegrade.com/docs
- What Grade is: https://usegrade.com/llms.txt
