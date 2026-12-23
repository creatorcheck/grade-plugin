export type Operation = {
  name: `grade_${string}`;
  title: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  pathParams?: readonly string[];
  query?: boolean;
  body?: 'required' | 'optional';
  write?: boolean;
  destructive?: boolean;
  idempotency?: boolean;
  idempotencyMaxLength?: number;
};

const payoutReceiptRetry = 'HTTP 503 with "Payout receipt storage is unavailable." means Grade stopped this attempt before processing. Retry the same request with its original idempotencyKey.';

export const OPERATIONS: readonly Operation[] = [
  {
    name: 'grade_get_wallet_balance', title: 'Get wallet balance', method: 'GET', path: 'wallet/balance',
    description: 'Get the agency wallet balance and preferred display currency.',
  },
  {
    name: 'grade_check_payout_balance', title: 'Check payout balance', method: 'POST', path: 'wallet/check-payout-balance', body: 'required',
    description: 'Check whether the wallet can cover one payout. Body follows payout trigger rules; recipient email is optional.',
  },
  {
    name: 'grade_check_bulk_payout_balance', title: 'Check bulk payout balance', method: 'POST', path: 'wallet/check-payout-balance-bulk', body: 'required',
    description: 'Check whether the wallet can cover up to 100 payouts. Body: { payouts: Payout[] }.',
  },
  {
    name: 'grade_list_payouts', title: 'List payouts', method: 'GET', path: 'payouts', query: true,
    description: 'List agency payouts. Query supports page, limit, search, payoutType, statuses (comma-separated), from, to, sortBy, and sortOrder.',
  },
  {
    name: 'grade_get_payout_breakdown', title: 'Get payout breakdown', method: 'GET', path: 'payouts/:payoutId/breakdown', pathParams: ['payoutId'],
    description: 'Get line-item, fee, and media calculation breakdown for a CCPAY payout ID. Requires payouts:read.',
  },
  {
    name: 'grade_get_payout_status', title: 'Get payout status', method: 'POST', path: 'payouts/status', body: 'required',
    description: 'Get statuses for up to 100 payout IDs. Body: { payout_ids: string[] }.',
  },
  {
    name: 'grade_list_pending_payouts', title: 'List pending payouts', method: 'GET', path: 'payouts/pending', query: true,
    description: 'List unconfirmed payouts. Query supports page, limit, includeExpired, and includeConfirmed.',
  },
  {
    name: 'grade_get_pending_payout', title: 'Get pending payout', method: 'POST', path: 'payouts/pending', body: 'required',
    description: 'Get one pending payout preview and status. Body: { pending_payout_id: string }.',
  },
  {
    name: 'grade_get_pending_payouts', title: 'Get pending payouts', method: 'POST', path: 'payouts/pending-bulk', body: 'required',
    description: 'Get previews and statuses for multiple pending payouts. Body: { pending_payout_ids: string[] }.',
  },
  {
    name: 'grade_get_submitted_payout_approval', title: 'Get submitted payout approval', method: 'GET', path: 'payouts/approvals/:approvalId', pathParams: ['approvalId'],
    description: 'Get the state of an approval request this application created when a payout tool returned status PENDING_APPROVAL: PENDING, APPROVING, APPROVED (with payoutId), REJECTED, or CANCELLED. payouts:read is enough.',
  },
  {
    name: 'grade_trigger_payout', title: 'Trigger payout', method: 'POST', path: 'payouts/trigger', body: 'required', write: true, destructive: true, idempotency: true,
    description: `Create one payout. Body requires payoutRecipientEmail, payoutCurrency, and either payoutAmount or lineItems. Prefer requireConfirmation: true. With requireConfirmation: false, HTTP 202 with status PENDING_APPROVAL means agency approvals are on and the payout was queued, not paid; follow approvalId with grade_get_submitted_payout_approval. THRESHOLD_CONFIRMATION_REQUIRED means it is above the agency threshold: confirm the amount with the user, then resend with confirmHighValuePayout: true. ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_trigger_bulk_payouts', title: 'Trigger bulk payouts', method: 'POST', path: 'payouts/trigger-bulk', body: 'required', write: true, destructive: true, idempotency: true,
    description: `Create up to 100 payouts. Body: { payouts: Payout[] }; every item must use the same requireConfirmation value. With requireConfirmation: false, read each result: status PENDING_APPROVAL is queued for approval, not paid; code THRESHOLD_CONFIRMATION_REQUIRED needs confirmHighValuePayout: true on that item. ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_confirm_payout', title: 'Confirm payout', method: 'POST', path: 'payouts/confirm', body: 'required', write: true, destructive: true, idempotency: true,
    description: `Confirm a pending payout. Body: { pending_payout_id: string, confirmHighValuePayout?: boolean }. HTTP 200 means paid. HTTP 202 with status PENDING_APPROVAL means agency approvals are on and it was queued, not paid; follow approvalId with grade_get_submitted_payout_approval. THRESHOLD_CONFIRMATION_REQUIRED means it is above the agency threshold: confirm the amount with the user, then resend with confirmHighValuePayout: true. ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_confirm_bulk_payouts', title: 'Confirm bulk payouts', method: 'POST', path: 'payouts/confirm-bulk', body: 'required', write: true, destructive: true, idempotency: true,
    description: `Confirm up to 100 pending payouts. Body: { pending_payout_ids: string[], confirmHighValuePayout?: boolean }. Read each row: status 200 is paid, 202 (status PENDING_APPROVAL) is queued for approval and not paid, 400 THRESHOLD_CONFIRMATION_REQUIRED needs confirmHighValuePayout: true. ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_cancel_payout', title: 'Cancel payout', method: 'POST', path: 'payouts/cancel', body: 'required', write: true, destructive: true, idempotency: true,
    description: `Cancel an in-flight payout. Body must contain either payoutId or payoutReferenceId. ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_list_transactions', title: 'List transactions', method: 'GET', path: 'transactions', query: true,
    description: 'List wallet transactions. Query supports pagination, sort fields, transactionTypes, transactionStatuses, from, and to.',
  },
  {
    name: 'grade_list_creator_receipts', title: 'List creator receipts', method: 'GET', path: 'creators/receipts', query: true,
    description: 'List receipt history for a creator. Query requires email and supports page, limit, search, sortBy, and sortOrder.',
  },
  {
    name: 'grade_get_creator_total_paid', title: 'Get creator total paid', method: 'GET', path: 'creators/total-paid', query: true,
    description: 'Get the total paid to a creator in USD and the agency preferred currency. Query requires email.',
  },
  {
    name: 'grade_list_creator_payouts', title: 'List creator payouts', method: 'GET', path: 'creators/payouts', query: true,
    description: 'List payouts for a creator. Query requires email and supports the same filters as grade_list_payouts.',
  },
  {
    name: 'grade_get_settings', title: 'Get SDK settings', method: 'GET', path: 'settings',
    description: 'Get agency SDK settings, including preferred display currency and TikTok scrape location options.',
  },
  {
    name: 'grade_list_timezones', title: 'List supported timezones', method: 'GET', path: 'timezones',
    description: 'List accepted IANA timezone names with display names and labels for campaign create and update requests.',
  },
  {
    name: 'grade_list_kyc_recipients', title: 'List KYC recipients', method: 'GET', path: 'kyc/recipients', query: true,
    description: 'List KYC connections. Query supports page and limit.',
  },
  {
    name: 'grade_invite_kyc_recipient', title: 'Invite KYC recipient', method: 'POST', path: 'kyc/invite', body: 'required', write: true,
    description: 'Send or refresh a KYC invite. Body requires email and may include idempotencyKey (maximum 128 characters).',
  },
  {
    name: 'grade_cancel_kyc_invite', title: 'Cancel KYC invite', method: 'POST', path: 'kyc/cancel', body: 'required', write: true, destructive: true,
    description: 'Cancel a pending KYC invite. Body must contain connectionId or email.',
  },
  {
    name: 'grade_delete_kyc_recipient', title: 'Delete KYC recipient', method: 'DELETE', path: 'kyc/recipients/:connectionId', pathParams: ['connectionId'], write: true, destructive: true,
    description: 'Permanently delete a KYC connection.',
  },
  {
    name: 'grade_list_campaigns', title: 'List campaigns', method: 'GET', path: 'campaigns', query: true,
    description: 'List campaigns with configured, agency, and effective IANA timezones. Query supports pagination, search, status filters, date filters, sortBy, and sortOrder.',
  },
  {
    name: 'grade_get_campaign', title: 'Get campaign', method: 'GET', path: 'campaigns/:campaignId', pathParams: ['campaignId'],
    description: 'Get one campaign with high-level analytics plus its configured, agency, and effective IANA timezones.',
  },
  {
    name: 'grade_create_campaign', title: 'Create campaign', method: 'POST', path: 'campaigns', body: 'required', write: true,
    description: 'Create an active campaign. Body requires campaignName and startDate; optional endDate, campaignDescription, brandId, timeZone (IANA name), tiktokScrapeCountryCode, briefing (Markdown string or null), and activate: true.',
  },
  {
    name: 'grade_update_campaign', title: 'Update campaign', method: 'PATCH', path: 'campaigns/:campaignId', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Update campaign fields such as campaignName, brandId, dates, description, briefing (Markdown string or null), tiktokScrapeCountryCode, or timeZone. Set timeZone to null to inherit the agency timezone.',
  },
  {
    name: 'grade_delete_campaign', title: 'Delete campaign', method: 'DELETE', path: 'campaigns/:campaignId', pathParams: ['campaignId'], write: true, destructive: true,
    description: 'Soft-delete a campaign owned by the authenticated agency.',
  },
  {
    name: 'grade_get_campaign_briefing', title: 'Get campaign briefing', method: 'GET', path: 'campaigns/:campaignId/briefing', pathParams: ['campaignId'],
    description: 'Get the Markdown briefing and revision metadata for a campaign. Requires campaigns:read.',
  },
  {
    name: 'grade_set_campaign_briefing', title: 'Set campaign briefing', method: 'PUT', path: 'campaigns/:campaignId/briefing', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Save the campaign Markdown briefing. Body requires markdown (string) and optional baseRevisionId for optimistic concurrency. Requires campaigns:write.',
  },
  {
    name: 'grade_delete_campaign_briefing', title: 'Delete campaign briefing', method: 'DELETE', path: 'campaigns/:campaignId/briefing', pathParams: ['campaignId'], query: true, write: true, destructive: true,
    description: 'Clear the campaign briefing. Query supports optional baseRevisionId. Requires campaigns:write.',
  },
  {
    name: 'grade_list_campaign_creator_briefings', title: 'List campaign creator briefings', method: 'GET', path: 'campaigns/:campaignId/creators/briefings', pathParams: ['campaignId'],
    description: 'List the campaign briefing and effective per-creator briefings for all creators in a campaign. Requires campaigns:read.',
  },
  {
    name: 'grade_set_campaign_creator_briefings', title: 'Set campaign creator briefings', method: 'PUT', path: 'campaigns/:campaignId/creators/briefings', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Set or clear creator-specific briefings on a campaign. Body requires briefings[] (target by campaignCreatorRecordId, creatorProfileId, or creatorEmail, with markdown string or null to inherit campaign briefing, optional name and baseRevisionId). Requires campaigns:write.',
  },
  {
    name: 'grade_list_campaign_onboarding_status', title: 'List campaign onboarding status', method: 'GET', path: 'campaigns/:campaignId/onboarding-status', pathParams: ['campaignId'], query: true,
    description: 'List creator onboarding status (contract acceptance, KYC, payout readiness) for a campaign. Query supports page and limit. Requires campaigns:read.',
  },
  {
    name: 'grade_list_campaign_creators', title: 'List campaign creators', method: 'GET', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], query: true,
    description: 'List creators on a campaign and return the campaign effectiveTimeZone. Query supports page, limit, search, includeHidden, sortBy, sortOrder, and paired startDate/endDate metric windows.',
  },
  {
    name: 'grade_add_campaign_creators', title: 'Add campaign creators', method: 'POST', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Add creators to a campaign. Body must contain creatorEmail or creatorEmails (an array), but not both, and may include inline briefing or briefings[]. Requires campaigns:write and agency business verification.',
  },
  {
    name: 'grade_remove_campaign_creators', title: 'Remove campaign creators', method: 'DELETE', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], query: true, write: true, destructive: true,
    description: 'Remove a creator record from a campaign. Query requires email. Creators with existing payments cannot be removed.',
  },
  {
    name: 'grade_get_tracking_move_options', title: 'Get Tracking move options', method: 'GET', path: 'campaign-tracking-moves/options', query: true,
    description: 'Pass query.campaignId to list standalone Tracking collections, allowed move types and unfinished memberships. Requires campaigns:read and analytics:read. Balance checks require payouts:read.',
  },
  {
    name: 'grade_preview_tracking_move', title: 'Review campaign creators for Tracking', method: 'POST', path: 'campaign-tracking-moves/preview', body: 'required', write: true,
    description: 'Review 1–200 memberships in one campaign before moving to standalone Tracking. Use campaign creator record IDs. No earnings or visibility change. For selected contracts repeat with reviewEarnings and a reason. Show cutoffs, final earnings, warnings and blocked rows. Requires campaigns:write and analytics:write, plus payouts:write for financial rows.',
  },
  {
    name: 'grade_get_tracking_move', title: 'Get Tracking move results', method: 'GET', path: 'campaign-tracking-moves/:batchId', pathParams: ['batchId'],
    description: 'Recover saved results for this SDK application, including after a timeout. Check every row. Requires campaigns:read and analytics:read, plus payouts:read for financial details.',
  },
  {
    name: 'grade_apply_tracking_move', title: 'Confirm a move to Tracking', method: 'POST', path: 'campaign-tracking-moves/:batchId/apply', pathParams: ['batchId'], body: 'required', write: true, destructive: true,
    description: 'Apply up to 10 reviewed rows after explicit user confirmation. Offboarding irreversibly ends future campaign earnings at the reviewed cutoff. Sends no money. A due result stays payable. Skip blocked, review, skipped and finish rows. Use only the recordId and version from this preview. Requires campaigns:write and analytics:write, plus payouts:write for financial rows.',
  },
  {
    name: 'grade_finish_tracking_move', title: 'Finish settled Tracking moves', method: 'POST', path: 'campaign-tracking-moves/:batchId/finish', pathParams: ['batchId'], body: 'required', write: true, destructive: true,
    description: 'After actual settlement, get a fresh preview and explicit confirmation. Submit only finish rows, up to 10, to hide the memberships. Requires campaigns:write, analytics:write and payouts:write. Never mark a balance paid to unblock a move.',
  },
  {
    name: 'grade_preview_creator_external_settlement', title: 'Review an external settlement', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/external-settlements/preview', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true,
    description: 'Only for an actual payment outside Grade. Preview amounts through the day before cutoffExclusive in campaign time. Show all amounts and the note before requesting separate confirmation. Requires payouts:write.',
  },
  {
    name: 'grade_confirm_creator_external_settlement', title: 'Record an external settlement', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/external-settlements/apply', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true, destructive: true,
    description: 'Record a payment made outside Grade after the user explicitly confirms that the previewed amounts were already paid. This changes the balance and sends no money. A move confirmation is not payment confirmation. Requires payouts:write.',
  },
  {
    name: 'grade_move_campaign_creator', title: 'Move campaign creator', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/move', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true, destructive: true,
    description: 'Move a campaign creator record to another ongoing campaign. Body requires destinationCampaignId. Requires campaigns:write.',
  },
  {
    name: 'grade_set_campaign_creator_visibility', title: 'Set campaign creator visibility', method: 'PATCH', path: 'campaign-creators/:campaignCreatorRecordId/visibility', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true,
    description: 'Hide or unhide a creator on a campaign. Body requires { hidden: boolean }. Requires campaigns:write.',
  },
  {
    name: 'grade_send_campaign_creator_onboarding_invite', title: 'Send campaign creator onboarding invite', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/onboarding-invite', pathParams: ['campaignCreatorRecordId'], write: true,
    description: 'Send or resend the onboarding invitation email to a campaign creator. Requires campaigns:write.',
  },
  {
    name: 'grade_query_campaign_creator_line_items', title: 'Query campaign creator line items', method: 'POST', path: 'campaign-creators/line-items/query', body: 'required',
    description: 'Read calculated line-item breakdowns for up to 500 campaignCreatorRecordIds or one campaignId (with page/limit). Optional startDate, endDate, and includeNonPayable. Requires campaigns:read.',
  },
  {
    name: 'grade_query_campaign_creator_payout_previews', title: 'Query campaign creator payout previews', method: 'POST', path: 'campaign-creators/payout-previews/query', body: 'required',
    description: 'Read payout previews (amounts, currencies, platform fees, eligibility) for up to 500 campaignCreatorRecordIds or one campaignId (with page/limit). Optional startDate, endDate, and includeNonPayable. Requires payouts:read.',
  },
  {
    name: 'grade_bulk_trigger_campaign_creator_payouts', title: 'Bulk trigger campaign creator payouts', method: 'POST', path: 'campaign-creators/payouts/bulk', body: 'required', write: true, destructive: true, idempotency: true, idempotencyMaxLength: 100,
    description: 'Execute up to 100 campaign creator payouts from accrued balances. Body requires payouts[] ({ campaignCreatorRecordId, amount, currency, startDate?, endDate?, confirmHighValuePayout?, platformFeePayerOverride?, additionalLineItems? }). Requires payouts:write and idempotencyKey (<= 100 chars); refused when agency approval mode is enabled.',
  },
  {
    name: 'grade_quick_pay_campaign_creator', title: 'Quick pay campaign creator', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/quick-pay', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true, destructive: true, idempotency: true, idempotencyMaxLength: 100,
    description: `Create a direct campaign payout from explicit lineItems[]. Body requires currency and lineItems[] ({ amount, description? }); optional requireApproval, confirmHighValuePayout, platformFeePayerOverride. HTTP 202 with status PENDING and approvalId means queued for approval, not paid; follow with grade_get_quick_pay_approval. THRESHOLD_CONFIRMATION_REQUIRED needs confirmHighValuePayout: true. Requires payouts:write and idempotencyKey (<= 100 chars). ${payoutReceiptRetry}`,
  },
  {
    name: 'grade_get_campaign_creator_external_settlements', title: 'Get creator external settlements', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/external-settlements', pathParams: ['campaignCreatorRecordId'],
    description: 'Get external settlement history for one campaign creator record. Requires payouts:read.',
  },
  {
    name: 'grade_get_campaign_creator_offboarding', title: 'Get creator offboarding status', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/offboarding', pathParams: ['campaignCreatorRecordId'],
    description: 'Get offboarding status and history for one campaign creator record. Requires payouts:read.',
  },
  {
    name: 'grade_get_quick_pay_approval', title: 'Get quick pay approval', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/quick-pay/approvals/:approvalId', pathParams: ['campaignCreatorRecordId', 'approvalId'],
    description: 'Get the approval status (PENDING, APPROVING, APPROVED with payoutId, REJECTED, or CANCELLED) for a Quick Pay request created by this application. Requires payouts:read.',
  },
  {
    name: 'grade_get_campaign_creator_payout_report_data', title: 'Get creator payout report data', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/payout-report/data', pathParams: ['campaignCreatorRecordId'], query: true,
    description: 'Get JSON payout report data for a campaign creator. Query requires startDate and endDate. Requires payouts:read.',
  },
  {
    name: 'grade_get_payment_terms_acceptance', title: 'Get payment terms acceptance', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/payment-terms-acceptance', pathParams: ['campaignCreatorRecordId'],
    description: 'Get a campaign creator payment terms acceptance status and history. Requires campaigns:read.',
  },
  {
    name: 'grade_get_campaign_creator_contract_history', title: 'Get creator contract history', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/contract-history', pathParams: ['campaignCreatorRecordId'],
    description: 'Get one campaign creator unified contract timeline. Save the governing versionId before proposing an update.',
  },
  {
    name: 'grade_create_campaign_creator_contract_version', title: 'Create creator contract version', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/contract-history', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true,
    description: 'Create or same-date replace a unified contract version (classic model or Simplified type: "RULES" with paymentRules[], including MINIMUM minimumViews/excludeMinimumViews). Body requires effectiveDate, basedOnVersionId, and the complete contract fields returned by history. Use basedOnVersionId: null only on an empty timeline. Requires campaigns:write and business verification.',
  },
  {
    name: 'grade_list_campaign_media', title: 'List campaign media', method: 'GET', path: 'campaigns/:campaignId/media', pathParams: ['campaignId'], query: true,
    description: 'List all tracked media for a campaign. Query supports query and platform filters.',
  },
  {
    name: 'grade_list_campaign_creator_media', title: 'List creator media', method: 'GET', path: 'campaigns/:campaignId/creators/media', pathParams: ['campaignId'], query: true,
    description: 'List media submissions for one campaign creator. Query requires email and supports includeGroups, page, and limit.',
  },
  {
    name: 'grade_add_campaign_creator_media', title: 'Add creator media', method: 'POST', path: 'campaigns/:campaignId/creators/media', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Add or update tracked URLs. Body requires email and media[]. Each media item requires mediaUrl and may include platform, startDate, trackForValue/unit, or captionFilter.',
  },
  {
    name: 'grade_remove_campaign_creator_media', title: 'Remove creator media', method: 'DELETE', path: 'campaigns/:campaignId/creators/media', pathParams: ['campaignId'], body: 'required', write: true, destructive: true,
    description: 'Remove tracked media from a campaign creator. Body requires email and campaignCreatorMediaId.',
  },
  {
    name: 'grade_list_discovered_posts', title: 'List discovered posts', method: 'GET', path: 'campaigns/:campaignId/media/discovered-posts', pathParams: ['campaignId'], query: true,
    description: 'List posts discovered for campaign account media. Query supports media selectors, pagination, paired startDate/endDate, or performanceWindowDays.',
  },
  {
    name: 'grade_list_bonus_templates', title: 'List bonus templates', method: 'GET', path: 'bonus-templates', query: true,
    description: 'List tiered view bonus templates. Query supports includeHidden.',
  },
  {
    name: 'grade_get_bonus_template', title: 'Get bonus template', method: 'GET', path: 'bonus-templates/:templateId', pathParams: ['templateId'], query: true,
    description: 'Get one bonus template. Query supports includeHidden.',
  },
  {
    name: 'grade_create_bonus_template', title: 'Create bonus template', method: 'POST', path: 'bonus-templates', body: 'required', write: true,
    description: 'Create a tiered view bonus template. Body requires name, colorCode, currency, and tiers[]; optional description, metric, tierScope, and isDefault.',
  },
  {
    name: 'grade_update_bonus_template', title: 'Update bonus template', method: 'PATCH', path: 'bonus-templates/:templateId', pathParams: ['templateId'], body: 'required', write: true,
    description: 'Update or restore a bonus template. Body follows the bonus template API.',
  },
  {
    name: 'grade_hide_bonus_template', title: 'Hide bonus template', method: 'DELETE', path: 'bonus-templates/:templateId', pathParams: ['templateId'], write: true, destructive: true,
    description: 'Hide a bonus template from normal list results.',
  },
  {
    name: 'grade_list_tracked_media', title: 'List tracked media', method: 'GET', path: 'analytics/tracked-media', query: true,
    description: 'List standalone tracked accounts and posts. Query supports type (accounts or posts), page, limit, and q.',
  },
  {
    name: 'grade_get_tracked_media', title: 'Get tracked media', method: 'GET', path: 'analytics/tracked-media/:trackedMediaId', pathParams: ['trackedMediaId'],
    description: 'Get one standalone tracked account or post with current metrics and freshness.',
  },
  {
    name: 'grade_list_tracked_media_posts', title: 'List tracked media posts', method: 'GET', path: 'analytics/tracked-media/:trackedMediaId/posts', pathParams: ['trackedMediaId'], query: true,
    description: 'List posts discovered from a standalone tracked account. Query supports page and limit.',
  },
  {
    name: 'grade_get_tracking_allowance', title: 'Get tracking allowance', method: 'GET', path: 'analytics/tracking-allowance', query: true,
    description: 'Read the organization\'s Tracking allowance: how many tracked posts get the free daily update, how many count toward it, how many are above it (a paid daily update from the wallet, or paused while the organization can\'t pay), and whether the wallet has been topped up. Query supports optional scope (account:<id>, post:<id>, or collection:<id>) for scopePausedPosts. Campaign posts never count. trackingAllowance is null when the plan has no allowance.',
  },
  {
    name: 'grade_track_media', title: 'Track media', method: 'POST', path: 'analytics/tracked-media', body: 'required', write: true,
    description: 'Track one standalone account or post. Body requires url and may include tracking window, caption filter, collection IDs, and forceScrape. Refused with 409 TRACKING_PAYMENT_REQUIRED (reason, message, remedy) when the organization can\'t pay and the add would go past its Tracking allowance.',
  },
  {
    name: 'grade_track_media_bulk', title: 'Track media in bulk', method: 'POST', path: 'analytics/tracked-media/bulk', body: 'required', write: true,
    description: 'Track up to 200 standalone URLs. Body requires urls and may include shared tracking options and collection IDs. A URL refused because the organization can\'t pay past its Tracking allowance carries TRACKING_PAYMENT_REQUIRED in its error.',
  },
  {
    name: 'grade_update_tracked_media_window', title: 'Update tracking window', method: 'PATCH', path: 'analytics/tracked-media/:trackedMediaId/track-window', pathParams: ['trackedMediaId'], body: 'required', write: true,
    description: 'Update a standalone target tracking start, relative window, or account caption filter.',
  },
  {
    name: 'grade_scrape_tracked_media_now', title: 'Scrape tracked media now', method: 'POST', path: 'analytics/tracked-media/:trackedMediaId/scrape-now', pathParams: ['trackedMediaId'], write: true,
    description: 'Queue an immediate scrape, subject to refresh cooldown and lifetime limits.',
  },
  {
    name: 'grade_wake_tracked_media', title: 'Wake tracked media', method: 'PATCH', path: 'analytics/tracked-media/:trackedMediaId/tracking-tier', pathParams: ['trackedMediaId'], body: 'required', write: true,
    description: 'Wake a sleeping standalone tracked target. Body: { trackingTier: 1 }.',
  },
  {
    name: 'grade_delete_tracked_media', title: 'Delete tracked media', method: 'DELETE', path: 'analytics/tracked-media/:trackedMediaId', pathParams: ['trackedMediaId'], write: true, destructive: true,
    description: 'Stop tracking a standalone account or post. Account deletion also soft-deletes discovered child posts.',
  },
  {
    name: 'grade_list_analytics_collections', title: 'List analytics collections', method: 'GET', path: 'analytics/collections', query: true,
    description: 'List analytics collections. Query supports page, limit, q, kind, and source (tracked or all).',
  },
  {
    name: 'grade_get_analytics_collection', title: 'Get analytics collection', method: 'GET', path: 'analytics/collections/:collectionId', pathParams: ['collectionId'],
    description: 'Get one analytics collection by ID, including kind, filterQuery, surface, and campaign metadata. Requires analytics:read.',
  },
  {
    name: 'grade_list_analytics_collection_members', title: 'List collection members', method: 'GET', path: 'analytics/collections/:collectionId/members', pathParams: ['collectionId'], query: true,
    description: 'List tracked media in an analytics collection. Query supports page, limit, q, and source (tracked or all).',
  },
  {
    name: 'grade_create_analytics_collection', title: 'Create analytics collection', method: 'POST', path: 'analytics/collections', body: 'required', write: true,
    description: 'Create a static or live analytics collection. Body requires name; live collections also take kind: "live", filterQuery, and surface ("accounts" or "media").',
  },
  {
    name: 'grade_rename_analytics_collection', title: 'Rename or update analytics collection', method: 'PATCH', path: 'analytics/collections/:collectionId', pathParams: ['collectionId'], body: 'required', write: true,
    description: 'Rename an analytics collection or update filterQuery on a live collection. Body accepts name and/or filterQuery.',
  },
  {
    name: 'grade_delete_analytics_collection', title: 'Delete analytics collection', method: 'DELETE', path: 'analytics/collections/:collectionId', pathParams: ['collectionId'], write: true, destructive: true,
    description: 'Delete a collection and its member associations without deleting tracked media.',
  },
  {
    name: 'grade_add_analytics_collection_member', title: 'Add collection member', method: 'POST', path: 'analytics/collections/:collectionId/members', pathParams: ['collectionId'], body: 'required', write: true,
    description: 'Add tracked media to a collection. Body takes trackedMediaId (or campaignCreatorMediaId when campaigns:read is granted).',
  },
  {
    name: 'grade_remove_analytics_collection_member', title: 'Remove collection member', method: 'DELETE', path: 'analytics/collections/:collectionId/members/:memberId', pathParams: ['collectionId', 'memberId'], write: true, destructive: true,
    description: 'Remove one member association from a standalone analytics collection.',
  },
  ...(['summary', 'series', 'top', 'posting-activity', 'posting-schedule', 'video-lengths'] as const).map((report) => ({
    name: `grade_get_analytics_${report.replace(/-/g, '_')}` as `grade_${string}`,
    title: `Get analytics ${report}`,
    method: 'GET' as const,
    path: `analytics/${report}`,
    query: true,
    description: `Get the analytics ${report} report; direct campaign scopes additionally require campaigns:read. Query supports optional startDate/endDate (default 30 days), scope, platform, tracked IDs, collection IDs, includeHidden (summary/series/top), page/cursor (top), and bucketPreset (video-lengths).`,
  })),
  {
    name: 'grade_get_tracked_media_analytics', title: 'Get tracked media analytics', method: 'GET', path: 'analytics/media/tracked/:trackedMediaId', pathParams: ['trackedMediaId'], query: true,
    description: 'Get detailed analytics for one standalone tracked target. Query supports the documented date range and aggregation options.',
  },
  {
    name: "grade_freeze_campaign_media_performance", title: "Freeze campaign media performance", method: "POST", path: "campaign-media/:campaignCreatorMediaId/freeze-performance", pathParams: ["campaignCreatorMediaId"], body: "optional", write: true, destructive: true,
    description: "Open a CPM/bonus freeze window. campaigns:write. Optional pausedAt (ISO instant) and notes. Tracking continues.",
  },
  {
    name: "grade_unfreeze_campaign_media_performance", title: "Unfreeze campaign media performance", method: "POST", path: "campaign-media/:campaignCreatorMediaId/unfreeze-performance", pathParams: ["campaignCreatorMediaId"], body: "optional", write: true, destructive: true,
    description: "Close the CPM/bonus freeze window. campaigns:write. Optional unpausedAt; pause history remains.",
  },
  {
    name: "grade_restore_campaign_media", title: "Restore campaign media", method: "POST", path: "campaign-media/:campaignCreatorMediaId/restore", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Restore a soft-deleted media row and eligible account children with their original IDs. campaigns:write.",
  },
  {
    name: "grade_refresh_campaign_media", title: "Refresh campaign media", method: "POST", path: "campaign-media/:campaignCreatorMediaId/refresh", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Queue an async scrape refresh for a campaign media post or account (subject to cooldown limits). Requires campaigns:write.",
  },
  {
    name: "grade_restart_campaign_account_tracking", title: "Restart campaign account tracking", method: "POST", path: "campaign-media/:campaignCreatorMediaId/restart-tracking", pathParams: ["campaignCreatorMediaId"], body: "required", write: true, destructive: true,
    description: "Restart account tracking from effectiveFrom (ISO instant), preserving protected payment history. campaigns:write.",
  },
  {
    name: "grade_set_campaign_account_status", title: "Set campaign account status", method: "PATCH", path: "campaign-media/:campaignCreatorMediaId/account-status", pathParams: ["campaignCreatorMediaId"], body: "required", write: true,
    description: "Send status (active or inactive) in the body to resume or stop discovery on one campaign account URL. Existing posts, views and payout rules are preserved. Requires campaigns:write.",
  },
  {
    name: "grade_update_campaign_account_tracking_settings", title: "Update campaign account tracking settings", method: "PATCH", path: "campaign-media/:campaignCreatorMediaId/tracking-settings", pathParams: ["campaignCreatorMediaId"], body: "required", write: true,
    description: "Set trackStartAt (YYYY-MM-DD), trackForValue and trackForUnit (DAYS or MONTHS). campaigns:write.",
  },
  {
    name: "grade_set_campaign_media_manual_analytics", title: "Set campaign media manual analytics", method: "PUT", path: "campaign-media/:campaignCreatorMediaId/manual-analytics", pathParams: ["campaignCreatorMediaId"], body: "required", write: true,
    description: "Enter nonnegative integer views, likes, comments, shares or bookmarks for a post. campaigns:write.",
  },
  {
    name: "grade_set_campaign_media_review_status", title: "Set campaign media review status", method: "PATCH", path: "campaign-media/:campaignCreatorMediaId/review-status", pathParams: ["campaignCreatorMediaId"], body: "required", write: true,
    description: "Set status APPROVED, REJECTED or UNREVIEWED. campaigns:write; content review must be enabled.",
  },
  {
    name: "grade_exclude_campaign_media_fixed_rate", title: "Exclude campaign media fixed rate", method: "POST", path: "campaign-media/:campaignCreatorMediaId/exclude-fixed-rate", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Change payment eligibility while keeping tracking active. campaigns:write.",
  },
  {
    name: "grade_unexclude_campaign_media_fixed_rate", title: "Unexclude campaign media fixed rate", method: "POST", path: "campaign-media/:campaignCreatorMediaId/unexclude-fixed-rate", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Change payment eligibility while keeping tracking active. campaigns:write.",
  },
  {
    name: "grade_exclude_campaign_media_performance", title: "Exclude campaign media performance", method: "POST", path: "campaign-media/:campaignCreatorMediaId/exclude-performance", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Change payment eligibility while keeping tracking active. campaigns:write.",
  },
  {
    name: "grade_unexclude_campaign_media_performance", title: "Unexclude campaign media performance", method: "POST", path: "campaign-media/:campaignCreatorMediaId/unexclude-performance", pathParams: ["campaignCreatorMediaId"], write: true,
    description: "Change payment eligibility while keeping tracking active. campaigns:write.",
  },
  {
    name: "grade_list_content_review", title: "List content review", method: "GET", path: "content-review", query: true,
    description: "List the agency content review queue. campaigns:read.",
  },
  {
    name: "grade_get_content_review_filters", title: "Get content review filters", method: "GET", path: "content-review/filters", query: true,
    description: "Get content review filter options. campaigns:read.",
  },
  {
    name: "grade_list_creators", title: "List creators", method: "GET", path: "creators", query: true,
    description: "Search the agency creator directory. payouts:read.",
  },
  {
    name: "grade_get_creator", title: "Get creator", method: "GET", path: "creators/:creatorProfileId", pathParams: ["creatorProfileId"], query: true,
    description: "Get an agency creator profile including financial summaries. payouts:read.",
  },
  {
    name: "grade_get_creator_onboarding_status", title: "Get creator onboarding status", method: "GET", path: "creators/:creatorProfileId/onboarding-status", pathParams: ["creatorProfileId"],
    description: "Get onboarding status across campaigns for a creator profile. Requires campaigns:read.",
  },
  {
    name: "grade_set_campaign_scoring", title: "Set campaign scoring", method: "PATCH", path: "campaigns/:campaignId/scoring", pathParams: ["campaignId"], body: "required", write: true,
    description: "Set enabled (boolean). campaigns:write. Completed campaigns are read-only.",
  },
  {
    name: "grade_set_campaign_creator_scoring", title: "Set campaign creator scoring", method: "PATCH", path: "campaign-creators/:campaignCreatorRecordId/scoring", pathParams: ["campaignCreatorRecordId"], body: "required", write: true,
    description: "Set enabled (boolean). campaigns:write. Completed campaigns are read-only.",
  },
  {
    name: "grade_complete_campaign", title: "Complete campaign", method: "POST", path: "campaigns/:campaignId/complete", pathParams: ["campaignId"], write: true,
    description: "Change campaign lifecycle under the platform validation rules. campaigns:write.",
  },
  {
    name: "grade_reopen_campaign", title: "Reopen campaign", method: "POST", path: "campaigns/:campaignId/reopen", pathParams: ["campaignId"], write: true,
    description: "Change campaign lifecycle under the platform validation rules. campaigns:write.",
  },
  {
    name: "grade_set_pending_creator_bonus", title: "Set pending creator bonus", method: "PUT", path: "campaign-creators/:campaignCreatorRecordId/pending-bonus", pathParams: ["campaignCreatorRecordId"], body: "required", write: true,
    description: "Set amount and optional currency. Amount 0 clears the pending bonus. payouts:write. Does not send a payout.",
  },
  {
    name: "grade_waive_creator_pay_cycle", title: "Waive creator pay cycle", method: "POST", path: "campaign-creators/:campaignCreatorRecordId/pay-cycle-windows/waive", pathParams: ["campaignCreatorRecordId"], body: "required", write: true, destructive: true,
    description: "Requires cycleStartAt (exact ISO instant) and reason. payouts:write. Preserves payout/approval protections.",
  },
  {
    name: "grade_restore_creator_pay_cycle", title: "Restore creator pay cycle", method: "POST", path: "campaign-creators/:campaignCreatorRecordId/pay-cycle-windows/restore", pathParams: ["campaignCreatorRecordId"], body: "required", write: true,
    description: "Requires cycleStartAt (exact ISO instant) and reason. payouts:write. Preserves payout/approval protections.",
  },
  {
    name: "grade_list_payment_templates", title: "List payment templates", method: "GET", path: "payment-templates", query: true,
    description: "List agency payment templates. campaigns:read.",
  },
  {
    name: "grade_create_payment_template", title: "Create payment template", method: "POST", path: "payment-templates", body: "required", write: true,
    description: "Create a BONUS, CONTRACT or enabled SIMPLIFIED template using the documented platform schema. campaigns:write.",
  },
  {
    name: "grade_update_payment_template", title: "Update payment template", method: "PATCH", path: "payment-templates/:templateId", pathParams: ["templateId"], body: "required", write: true,
    description: "Edit provided template fields under protected-history rules. campaigns:write.",
  },
  {
    name: "grade_delete_payment_template", title: "Delete payment template", method: "DELETE", path: "payment-templates/:templateId", pathParams: ["templateId"], write: true, destructive: true,
    description: "Remove a template from selection, preserving existing history. campaigns:write.",
  },
  {
    name: "grade_apply_payment_template", title: "Apply payment template", method: "POST", path: "payment-templates/apply", body: 'required', write: true, destructive: true,
    description: "Apply templateId to campaignCreatorRecordId (or campaignId + creatorProfileId); optional applicablePostsUploadedOnOrAfter. Does not apply SIMPLIFIED templates (use grade_create_campaign_creator_contract_version with type: \"RULES\"). campaigns:write.",
  },
  {
    name: "grade_list_general_payment_template_candidates", title: "List general payment template candidates", method: "GET", path: "payment-templates/apply-candidates", query: true,
    description: "List creators eligible to receive a payment template across campaigns. Query supports campaignId, search, page, pageSize, and includeSocialAvatars. Requires campaigns:read.",
  },
  {
    name: "grade_list_payment_template_candidates", title: "List payment template candidates", method: "GET", path: "payment-templates/:templateId/apply-candidates", pathParams: ["templateId"], query: true,
    description: "Preview eligible/ineligible creators for a contract template. campaigns:read.",
  },
  {
    name: "grade_bulk_apply_payment_template", title: "Bulk apply payment template", method: "POST", path: "payment-templates/:templateId/apply-bulk", pathParams: ["templateId"], body: "required", write: true, destructive: true,
    description: "Apply a contract template to campaignCreatorRecordIds or campaignId; optional applicablePostsUploadedOnOrAfter. Inspect every result. campaigns:write.",
  },
  {
    name: "grade_get_campaign_media_analytics", title: "Get campaign media analytics", method: "GET", path: "analytics/media/campaign/:campaignCreatorMediaId", pathParams: ["campaignCreatorMediaId"], query: true,
    description: "Get media analytics. Requires analytics:read and campaigns:read.",
  },
  {
    name: "grade_bulk_add_collection_members", title: "Bulk add collection members", method: "POST", path: "analytics/collections/:collectionId/members/bulk", pathParams: ["collectionId"], body: "required", write: true,
    description: "Add trackedMediaIds and optional campaignCreatorMediaIds; max 1000 combined. analytics:write and campaigns:read for campaign rows. forFreeze enables harvest into a live collection.",
  },
  {
    name: "grade_freeze_collection", title: "Freeze collection", method: "POST", path: "analytics/collections/:collectionId/freeze", pathParams: ["collectionId"], write: true, destructive: true,
    description: "Convert a live collection to fixed using previously harvested members. Does not harvest automatically and has no undo. analytics:write.",
  },
  {
    name: "grade_list_payout_approvals", title: "List payout approvals", method: "GET", path: "payout-approvals", query: true,
    description: "Read agency approval requests. Requires approvals:read, separately from payouts:read.",
  },
  {
    name: "grade_get_payout_approval", title: "Get payout approval", method: "GET", path: "payout-approvals/:id", pathParams: ["id"], query: true,
    description: "Read agency approval requests. Requires approvals:read, separately from payouts:read.",
  },
  {
    name: "grade_get_pending_approval_count", title: "Get pending approval count", method: "GET", path: "payout-approvals/pending-count", query: true,
    description: "Read agency approval requests. Requires approvals:read, separately from payouts:read.",
  },
  {
    name: "grade_preview_payout_approval_selection", title: "Preview payout approval selection", method: "GET", path: "payout-approvals/selection-preview", query: true,
    description: "Read agency approval requests. Requires approvals:read, separately from payouts:read.",
  },
  {
    name: "grade_approve_payout_requests", title: "Approve payout requests", method: "POST", path: "payout-approvals/:id/approve", pathParams: ["id"], body: "optional", write: true, destructive: true,
    description: "Approve one pending request; this can execute a payout. Requires approvals:write. Empty body.",
  },
  {
    name: "grade_bulk_approve_payout_requests", title: "Bulk approve payout requests", method: "POST", path: "payout-approvals/bulk-approve", body: "required", write: true, destructive: true, idempotency: true,
    description: "Approve pending requests; this can execute payouts. Requires approvals:write. Body: approvalIds. Use a stable idempotency key and inspect per-row outcomes.",
  },
  {
    name: "grade_reject_payout_requests", title: "Reject payout requests", method: "POST", path: "payout-approvals/:id/reject", pathParams: ["id"], body: "optional", write: true, destructive: true,
    description: "Reject one pending request. Requires approvals:write. Optional rejectionNote in the body.",
  },
  {
    name: "grade_bulk_reject_payout_requests", title: "Bulk reject payout requests", method: "POST", path: "payout-approvals/bulk-reject", body: "required", write: true, destructive: true,
    description: "Reject pending requests. Requires approvals:write. Body: approvalIds and optional rejectionNote. Inspect per-row outcomes.",
  },
  {
    name: "grade_cancel_payout_requests", title: "Cancel payout requests", method: "POST", path: "payout-approvals/:id/cancel", pathParams: ["id"], body: "optional", write: true, destructive: true,
    description: "Cancel a pending request submitted by this application. Requires approvals:write. Empty body.",
  },
  {
    name: "grade_bulk_cancel_payout_requests", title: "Bulk cancel payout requests", method: "POST", path: "payout-approvals/bulk-cancel", body: "required", write: true, destructive: true,
    description: "Cancel pending requests submitted by this application. Requires approvals:write. Body: approvalIds. Inspect per-row outcomes.",
  },
  {
    name: "grade_inspect_partner_sources", title: "Inspect partner program sources", method: "GET", path: "programs/sources",
    description: "Inspect connected commerce and tracking sources (Shopify, Stripe, RevenueCat, Social, custom_api), access modes (read_only vs read_write), recent 90d order baselines, and partner link base domain. Requires programs:read.",
  },
  {
    name: "grade_get_partner_programs_overview", title: "Get partner programs overview", method: "GET", path: "programs/overview", query: true,
    description: "Get live operational analytics across partner programs: attributed customers, active partners, clawbacks/disputes, daily series, attribution breakdowns, and per-program summaries. Query supports days (7, 30, 90) and source (shopify, stripe, revenuecat, social, custom_api). Requires programs:read.",
  },
  {
    name: "grade_list_partner_programs", title: "List partner programs", method: "GET", path: "programs",
    description: "List all affiliate and partner programs for the organization. Requires programs:read.",
  },
  {
    name: "grade_get_partner_program", title: "Get partner program", method: "GET", path: "programs/:programId", pathParams: ["programId"],
    description: "Get one partner program with its current draft spec, compiled harness plan, and status. Requires programs:read.",
  },
  {
    name: "grade_list_partner_program_enrollments", title: "List partner program enrollments", method: "GET", path: "programs/:programId/partners", pathParams: ["programId"], query: true,
    description: "List enrolled partners for a partner program. Query supports optional status (pending, active, paused, removed). Requires programs:read.",
  },
  {
    name: "grade_simulate_partner_program", title: "Simulate partner program", method: "POST", path: "programs/drafts/:programId/simulate", pathParams: ["programId"], body: "required",
    description: "Run a read-only dry-run simulation against synthetic or replayed events (paid orders, UGC posts, views_snapshot, custom_event, refunds, disputes) with zero database writes. Requires programs:read. Body: events (optional specOverride, asOf, focusPartnerId).",
  },
  {
    name: "grade_get_partner_ledger", title: "Get partner ledger", method: "GET", path: "programs/:programId/partners/:partnerId/ledger", pathParams: ["programId", "partnerId"], query: true,
    description: "Get one partner's earned, settled, reserved, pending hold, carry-forward clawback offset, and net payable balances. Query supports optional asOf (ISO instant). Requires programs:read.",
  },
  {
    name: "grade_draft_partner_program", title: "Draft partner program", method: "POST", path: "programs/drafts", body: "required", write: true,
    description: "Create or update a draft partner program from a ProgramSpecV1 body (slug optional). Compiles guardrails and attribution plan without going live. Requires programs:write.",
  },
  {
    name: "grade_publish_partner_program", title: "Publish partner program", method: "POST", path: "programs/:programId/publish", pathParams: ["programId"], write: true, destructive: true,
    description: "Publish a draft partner program into an immutable live version. Fails with 422 PUBLISH_BLOCKED_BY_GUARDRAIL if any compliance guardrail blocks launch. Requires programs:write.",
  },
  {
    name: "grade_enroll_partner", title: "Enroll partner in program", method: "POST", path: "programs/:programId/partners", pathParams: ["programId"], body: "required", write: true,
    description: "Idempotently enroll a partner on Day 0 and issue their share link (and auto-code handle when configured). Requires programs:write.",
  },
  {
    name: "grade_update_partner_enrollment_status", title: "Update partner enrollment status", method: "PATCH", path: "programs/:programId/partners/:partnerId/status", pathParams: ["programId", "partnerId"], body: "required", write: true,
    description: "Approve, pause, resume, or remove a partner enrollment. Body requires status (active, paused, removed) and optional reason. Requires programs:write.",
  },
  {
    name: "grade_record_partner_evidence", title: "Record partner attribution evidence", method: "POST", path: "programs/:programId/evidence", pathParams: ["programId"], body: "required", write: true, idempotency: true, idempotencyMaxLength: 160,
    description: "Idempotently record a verified conversion, refund clawback, dispute, or manual ledger adjustment for a partner. Supply a unique idempotencyKey (<= 160 chars) for safe retries. Requires programs:write.",
  },
  {
    name: "grade_record_partner_event", title: "Record partner custom event", method: "POST", path: "programs/:programId/events", pathParams: ["programId"], body: "required", write: true, idempotency: true, idempotencyMaxLength: 128,
    description: "Idempotently record a custom_event for fixed-reward partner rules. Body requires eventName, partnerId, customerKey, and occurredAt (ISO-8601); supply idempotencyKey (<= 128 chars). Requires programs:write.",
  },
  {
    name: "grade_list_campaign_media_eligibility_scores", title: "List media eligibility scores", method: "GET", path: "campaign-media/eligibility-scores", query: true,
    description: "List campaign media eligibility scores. Query supports optional campaignId, page, and limit (max 500). Requires campaigns:read.",
  },
  {
    name: "grade_bulk_set_campaign_media_eligibility_scores", title: "Bulk set media eligibility scores", method: "POST", path: "campaign-media/eligibility-scores/bulk", body: "required", write: true,
    description: "Set eligibility scores for up to 500 campaign media items. Body requires scores[]. Requires campaigns:write.",
  },
  {
    name: "grade_list_crosspost_groups", title: "List crosspost groups", method: "GET", path: "campaign-creators/:campaignCreatorRecordId/crosspost-groups", pathParams: ["campaignCreatorRecordId"], query: true,
    description: "List crosspost groups for a campaign creator. Query supports page and limit (max 100). Requires campaigns:read.",
  },
  {
    name: "grade_list_crosspost_group_posts", title: "List crosspost group posts", method: "GET", path: "campaign-creators/:campaignCreatorRecordId/crosspost-groups/:crosspostGroupId/posts", pathParams: ["campaignCreatorRecordId", "crosspostGroupId"], query: true,
    description: "List posts belonging to one crosspost group for a campaign creator. Query supports page and limit (max 100). Requires campaigns:read.",
  },
  {
    name: "grade_create_crosspost_group", title: "Create crosspost group", method: "POST", path: "campaign-creators/:campaignCreatorRecordId/crosspost-groups", pathParams: ["campaignCreatorRecordId"], body: "required", write: true, idempotency: true,
    description: "Group campaignCreatorMediaIds[] into a crosspost group (optional expectedMembershipVersion). Requires campaigns:write and idempotencyKey.",
  },
  {
    name: "grade_update_crosspost_memberships", title: "Update crosspost memberships", method: "PATCH", path: "campaign-creators/:campaignCreatorRecordId/crosspost-groups/memberships", pathParams: ["campaignCreatorRecordId"], body: "required", write: true, idempotency: true,
    description: "Assign or unassign media items in crosspost groups (assignments[] with mode MANUAL or AUTO, optional expectedMembershipVersion). Requires campaigns:write and idempotencyKey.",
  },
  {
    name: "grade_recompute_crosspost_groups", title: "Recompute crosspost groups", method: "POST", path: "campaign-creators/:campaignCreatorRecordId/crosspost-groups/recompute", pathParams: ["campaignCreatorRecordId"], body: "optional", write: true, idempotency: true,
    description: "Recompute automatic crosspost grouping for a campaign creator (optional expectedMembershipVersion in body). Requires campaigns:write and idempotencyKey.",
  },
  {
    name: "grade_get_payout_program_catalog", title: "Get programmable payout catalog", method: "GET", path: "payout-platform/programs/catalog",
    description: "Inspect connected organization data sources (social posts/videos, Meta Ads, Shopify, Stripe, RevenueCat, Superwall, Adapty, Apple Ads, Partner Events, Evidence) and supported Typed Payout IR primitives. Always call this before drafting a programmable payout rule. Requires payouts:read.",
  },
  {
    name: "grade_preview_payout_program", title: "Preview programmable payout rule", method: "POST", path: "payout-platform/programs/preview", body: "required",
    description: "Read-only dry-run of a Typed Payout IR program against live organization data with zero database writes. Returns deterministic English summary, matched recipients, exact rational amounts, org metrics, and guardrail warnings. Body: { program, at?, creatorProfileIds? }. Requires payouts:read.",
  },
  {
    name: "grade_create_payout_program", title: "Create programmable payout rule", method: "POST", path: "payout-platform/programs", body: "required", write: true, idempotency: true,
    description: "Save and optionally activate a one-time or recurring programmable payout instruction from a validated Typed Payout IR (supports static creators, campaign rosters, dynamic partner filters, TOP_N leaderboards, rolling EVERY_N_DAYS / MONTHLY / WEEKLY / DAILY / ONCE windows, cross-source joins, exact rational math, carryover state, and guardrails). Body: { requestKey, program, firstOccurrence?, activate? }. Requires payouts:write.",
  },
  {
    name: "grade_get_payout_program_pending", title: "Get live programmable payout pending", method: "GET", path: "payout-platform/programs/pending", query: true,
    description: "Read lazy dirty-flagged live pending balances for active programmable payout instructions. Query supports creatorProfileIds (comma-separated), campaignId, instructionId, and forceRefresh. Requires payouts:read.",
  },
  {
    name: "grade_list_recurring_payouts", title: "List recurring payouts", method: "GET", path: "payout-platform/recurring",
    description: "List recurring payout instructions for the organization. Requires payouts:read.",
  },
  {
    name: "grade_get_recurring_payout", title: "Get recurring payout", method: "GET", path: "payout-platform/recurring/:id", pathParams: ["id"], query: true,
    description: "Get one recurring payout instruction and its run history. Requires payouts:read.",
  },
  {
    name: "grade_set_recurring_payout_status", title: "Pause or resume recurring payout", method: "POST", path: "payout-platform/recurring/:id/status", pathParams: ["id"], body: "required", write: true,
    description: "Pause or resume a recurring payout instruction. Body: { status: 'ACTIVE' | 'PAUSED', resume: 'catch_up' | 'skip' }. Requires payouts:write.",
  },
  {
    name: "grade_list_payout_evaluations", title: "List payout evaluations", method: "GET", path: "payout-platform/evaluations", query: true,
    description: "List recorded flexible payout evaluations. Query supports campaignId, creatorId, and offset. Requires payouts:read.",
  },
  {
    name: "grade_record_payout_evidence", title: "Record payout evidence snapshot", method: "POST", path: "payout-platform/evidence", body: "required", write: true,
    description: "Record an immutable structured JSON evidence snapshot that programmable payout rules can read via the evidence.records stream. Requires payouts:write.",
  },
  {
    name: "grade_get_view_bot_settings", title: "Get view bot detection settings", method: "GET", path: "view-bot-detection/settings",
    description: "Read the organization's view bot detection settings (enabled, mode warn/block_payout, allowCampaignOverrides, allowCreatorOverrides, allowPaidAds). Requires campaigns:read.",
  },
  {
    name: "grade_update_view_bot_settings", title: "Update view bot detection settings", method: "PATCH", path: "view-bot-detection/settings", body: "required", write: true,
    description: "Update the organization's view bot detection settings. Body: { enabled?, mode?: 'warn' | 'block_payout', allowCampaignOverrides?, allowCreatorOverrides?, allowPaidAds? }. Requires campaigns:write.",
  },
  {
    name: "grade_list_view_bot_assessments", title: "List view bot assessments", method: "GET", path: "view-bot-detection/assessments", query: true,
    description: "List view bot detection assessments with separated estimatedOrganicViews, estimatedBottedViews, bottedShare, riskScore, crosspost blocking, and review decisions. Query supports campaignId, campaignCreatorRecordId, status, minRiskScore, limit, offset. Requires campaigns:read.",
  },
  {
    name: "grade_lookup_view_bot_assessments", title: "Lookup view bot assessments", method: "POST", path: "view-bot-detection/assessments/lookup", body: "required",
    description: "Look up view bot assessments (including unassessed crosspost siblings) for up to 500 campaignCreatorMediaIds or 200 campaignCreatorRecordIds. Requires campaigns:read.",
  },
  {
    name: "grade_get_view_bot_assessment", title: "Get view bot assessment detail", method: "GET", path: "view-bot-detection/assessments/:mediaId", pathParams: ["mediaId"],
    description: "Get full view bot spike investigation for one video including burstWindows, timelinePoints (organic vs botted deltas), reasonCodes, signals, and review history. Requires campaigns:read.",
  },
  {
    name: "grade_get_view_bot_override", title: "Get view bot override", method: "GET", path: "view-bot-detection/overrides/:scopeType/:scopeId", pathParams: ["scopeType", "scopeId"],
    description: "Read a campaign or creator view bot detection override. scopeType is 'campaign' or 'creator'. Requires campaigns:read.",
  },
  {
    name: "grade_set_view_bot_override", title: "Set view bot override", method: "PUT", path: "view-bot-detection/overrides/:scopeType/:scopeId", pathParams: ["scopeType", "scopeId"], body: "required", write: true,
    description: "Set a campaign or creator view bot detection override. Body: { enabled: boolean }. Requires campaigns:write and the matching organization override toggle enabled.",
  },
  {
    name: "grade_delete_view_bot_override", title: "Delete view bot override", method: "DELETE", path: "view-bot-detection/overrides/:scopeType/:scopeId", pathParams: ["scopeType", "scopeId"], write: true, destructive: true,
    description: "Remove a campaign or creator view bot detection override so it inherits the organization setting. Requires campaigns:write.",
  },
  {
    name: "grade_override_view_bot_pay_anyway", title: "Remove view bot flag and pay anyway", method: "POST", path: "view-bot-detection/assessments/:mediaId/override", pathParams: ["mediaId"], body: "optional", write: true,
    description: "Apply an override_pay_anyway review to unblock a flagged video (and its crosspost siblings unless independently flagged). Body: { notes? }. Requires payouts:write.",
  },
  {
    name: "grade_review_view_bot_assessment", title: "Review view bot assessment", method: "POST", path: "view-bot-detection/assessments/:mediaId/review", pathParams: ["mediaId"], body: "required", write: true,
    description: "Record a human review decision on a video assessment. Body: { decision: 'confirmed_bot' | 'confirmed_organic' | 'brand_paid_ad' | 'dismissed' | 'override_pay_anyway', notes? }. Requires payouts:write.",
  },
  {
    name: "grade_trigger_view_bot_scan", title: "Trigger view bot detection scan", method: "POST", path: "view-bot-detection/scan", body: "optional", write: true,
    description: "Scan every eligible video across the organization (or one campaign) with no arbitrary cap. Body: { campaignId?, lookbackDays?, minPeakViews?, limit? }. Requires campaigns:write.",
  },
] as const;

export const READ_OPERATIONS = OPERATIONS.filter((operation) => !operation.write);

export function buildOperationPath(operation: Operation, args: Record<string, unknown>): string {
  let path = operation.path;
  for (const parameter of operation.pathParams || []) {
    const value = args[parameter];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${parameter} is required.`);
    }
    const trimmed = value.trim();
    if (
      trimmed === '.'
      || trimmed === '..'
      || trimmed.includes('..')
      || trimmed.includes('\\')
      || /[\u0000-\u001f\u007f]/.test(trimmed)
      || /%2e/i.test(trimmed)
    ) {
      throw new Error(`${parameter} contains invalid path characters.`);
    }
    path = path.replace(`:${parameter}`, encodeURIComponent(trimmed));
  }
  return path;
}
