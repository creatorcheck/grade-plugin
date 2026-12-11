# Grade

**The AI agent for affiliate and creator programs.**

Grade sets up your affiliate, creator, UGC and clipping programs, tracks every view, sale and install, then pays everyone worldwide with built-in tax compliance. Website: [usegrade.com](https://usegrade.com)

This repository is the Grade plugin for AI agents. It contains:

- **MCP server**: [`@usegrade/mcp-server`](https://www.npmjs.com/package/@usegrade/mcp-server), so your agent can read campaigns, creators, tracked posts, wallet balance and payouts, and prepare changes for you to approve.
- **Skill**: [`skills/grade/SKILL.md`](skills/grade/SKILL.md), which walks your agent through connecting to Grade.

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

## Safety

Read tools are on by default. Write tools stay off until you set `GRADE_MCP_ENABLE_WRITES=true`. Nothing moves money without a person: a payout your agent prepares is a preview until you confirm it.

## Docs

- MCP server: https://usegrade.com/docs/mcp-server
- API: https://usegrade.com/docs
- What Grade is: https://usegrade.com/llms.txt
