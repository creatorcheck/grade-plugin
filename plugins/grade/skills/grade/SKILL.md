---
name: grade
description: Answer questions about a person's creator, affiliate, UGC or clipping programs from their own Grade account, such as how campaigns and posts are performing, what creators are owed, why someone was not paid, or what is waiting for approval. Use when the person mentions Grade or asks about their campaigns, creators, partner programs or creator payouts.
---

# Grade

Grade is the AI agent for affiliate and creator programs. It sets up affiliate, creator, UGC and clipping programs, tracks every view, sale and install, then pays everyone worldwide with built-in tax compliance. The `grade` server reads the person's own Grade organization, as far as their role allows.

## Connecting

The first request asks the person to sign in with Grade and allow read access. If Grade says their organization can't connect yet, it first has to verify its business at https://app.usegrade.com. If they have no account, they can create one at https://usegrade.com.

## Finding the answer

| The person asks about | Start with |
| --- | --- |
| How things are going, rankings, trends, comparisons, top posts | `show_page` |
| One campaign or one creator | `get_campaign`, `get_creator_overview` |
| What is owed now, and whether the wallet covers it | `list_due_now`, `check_wallet_against_dues` |
| Why a creator was or was not paid | `explain_creator_payment` |
| What was paid in a period | `get_payout_period` |
| What is waiting for a decision | `list_pending_approvals` |
| What still needs setting up | `list_campaigns_needing_setup`, `list_creators_by_terms` |

- Lists return a limited number of rows with the full count. Use the count for "how many", and narrow the question instead of paging.
- Keep each currency separate. Never add amounts in different currencies.
- Say which period and which campaigns a number covers.
- If a name matches more than one campaign or creator, ask which one.

## Limits

This plugin only reads. It cannot create, change, approve, pay or delete anything. When the person wants to act, tell them what you found and point them to https://app.usegrade.com. Payments are made there, never from this chat.

Show emails, payment details and other personal information only when the person asked for them.
