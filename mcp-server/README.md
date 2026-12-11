# Grade MCP server

This package connects MCP-compatible AI clients to the authenticated Grade SDK v1 API. It runs locally over stdio, so a customer's Grade API key stays in the MCP process environment and is sent only to the configured Grade API host.

## Requirements

- Node.js 20 or newer
- A Grade SDK application ID and API key

## Configure an MCP client

Add this server to the client's MCP configuration:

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

Restart the client after saving the configuration. Read tools are enabled by default.

## Enable write tools

To expose the tools that change data or send money (payouts and payout approvals, KYC invites, campaigns, partner programs, contracts, campaign media, bonus and payment templates, and analytics), add:

```json
{
  "GRADE_MCP_ENABLE_WRITES": "true"
}
```

Write tools remain subject to the MCP client's own tool approval controls. The single and bulk payout trigger, single and bulk confirmation, cancellation, and bulk approval tools require an explicit `idempotencyKey`; reuse a key only to retry the exact same operation. Approval tools also need the separately granted `approvals` scopes, and approving a request can execute a payout. Prefer creating payouts with `requireConfirmation: true`, reviewing Grade's preview, and only then confirming them.

When your agency requires approvals, a payout tool that would send money returns HTTP `202` with `status: "PENDING_APPROVAL"` and an `approvalId` instead: the payout is queued in Grade for approval and nothing is paid yet. Follow it with `grade_get_submitted_payout_approval`. Payouts above your agency's high-value threshold return `THRESHOLD_CONFIRMATION_REQUIRED` until resent with `confirmHighValuePayout: true`.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GRADE_APPLICATION_ID` | Yes | — | Customer SDK application ID. |
| `GRADE_API_KEY` | Yes | — | Customer SDK API key. |
| `GRADE_API_BASE_URL` | No | `https://infra.usegrade.com/api/email` | Override the production Grade API host or full `/sdk/v1` URL. HTTPS is required outside localhost. |
| `GRADE_MCP_ENABLE_WRITES` | No | `false` | Register tools that can change data or issue payments. |
| `GRADE_MCP_TIMEOUT_MS` | No | `15000` | Per-request timeout in milliseconds. |
| `GRADE_MCP_MAX_RESPONSE_BYTES` | No | `1000000` | Maximum response size passed into model context. |
| `GRADE_MCP_ALLOW_INSECURE_HTTP` | No | `false` | Allow HTTP for a trusted non-loopback development host. |

## API coverage

The server exposes allowlisted JSON operations for:

- Wallet balances, payouts, pending payout previews, payout status, and payout approvals (list, preview, approve, reject, cancel)
- Transactions and creator payment history
- KYC recipient management
- Settings and supported timezones
- The creator directory
- Campaigns and their creators, scoring, completion and reopening
- Contract history: reading a creator's contract versions and creating a new version
- Campaign media: listing, adding, discovered posts, freezing and restoring performance, tracking settings, manual analytics, review decisions, and fixed-rate or performance exclusions
- Content review and its filters
- Bonus templates, pending creator bonuses, and pay-cycle waivers
- Payment templates: creating, editing, applying to one creator or in bulk
- Standalone tracked-media analytics, analytics reports, and collections
- The Tracking allowance: how many tracked posts get the free daily update, how many are above it, and whether the wallet has been topped up
- Partner programs: inspecting connected sources, live overview analytics, listing/reading/simulating programs, drafting and publishing versions, Day-0 partner enrollment, idempotent conversion/clawback evidence, and partner ledgers (`programs:read` / `programs:write`)

CSV/PDF exports and invoice downloads remain available through the normal SDK API. They are intentionally not placed into model context.

### Upgrading from 0.1.0

Version 0.2.0 removes `grade_get_campaign_creator_contract`, `grade_set_campaign_creator_contract`, and `grade_delete_campaign_creator_contract`: the API they called now answers `410`. Read a creator's contract with `grade_get_campaign_creator_contract_history` and change it with `grade_create_campaign_creator_contract_version`. It also adds the timezone, creator directory, content review, payment template, payout approval, and campaign media workflow tools listed above. Clients started with `@usegrade/mcp-server@latest` pick it up on their next restart.

## License

Licensed under the Apache License 2.0. The Grade name and related marks are not licensed for use except to identify the origin of this package; see `NOTICE`.

## Develop locally

From the monorepo root:

```bash
pnpm install --frozen-lockfile
pnpm --filter @usegrade/mcp-server check
pnpm --filter @usegrade/mcp-server test
pnpm --filter @usegrade/mcp-server build
pnpm --filter @usegrade/mcp-server test:package
```

The normal suite covers configuration, HTTP behavior, operation routing, and MCP protocol negotiation. The package smoke test builds the publishable tarball, installs it with npm in a clean temporary directory, and launches both the default read-only server and the explicitly write-enabled server over stdio.

Test the built process with the MCP Inspector:

```bash
GRADE_API_BASE_URL="http://localhost:4005" \
GRADE_APPLICATION_ID="app_..." \
GRADE_API_KEY="sk_..." \
npx @modelcontextprotocol/inspector node mcp-server/dist/index.js
```

## Release

1. In the pull request that changes what the package ships, raise `version` in `package.json` and both `version` fields in `server.json`. The MCP CI fails a pull request that changes `src/`, the dependencies or `tsconfig.json` while its version is already on npm; the `mcp-no-release` label skips that for a change that does not affect the installed server.
2. Merge the change through `dev_main` to `main`. When the repository variable `MCP_AUTO_RELEASE` is `on`, a push to `main` whose version npm does not have publishes it and tags the commit `mcp-server-vX.Y.Z`. Pushing that tag by hand also publishes it.

The release workflow checks that the tag and metadata agree, runs the complete MCP and package test suite, publishes the inspected tarball to npm through trusted publishing, then publishes the same version to the official MCP Registry. A weekly check fails while `main`'s version is not on npm.
