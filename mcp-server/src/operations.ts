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
    description: 'Get agency SDK settings, including platform fee and settlement configuration.',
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
    description: 'Create an active campaign. Body requires campaignName and startDate; optional endDate, campaignDescription, brandId, timeZone (IANA name), and activate: true.',
  },
  {
    name: 'grade_update_campaign', title: 'Update campaign', method: 'PATCH', path: 'campaigns/:campaignId', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Update campaign fields such as campaignName, dates, description, or timeZone. Set timeZone to null to inherit the agency timezone.',
  },
  {
    name: 'grade_delete_campaign', title: 'Delete campaign', method: 'DELETE', path: 'campaigns/:campaignId', pathParams: ['campaignId'], write: true, destructive: true,
    description: 'Soft-delete a campaign owned by the authenticated agency.',
  },
  {
    name: 'grade_list_campaign_creators', title: 'List campaign creators', method: 'GET', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], query: true,
    description: 'List creators on a campaign and return the campaign effectiveTimeZone. Query supports page, limit, search filters, and paired startDate/endDate metric windows.',
  },
  {
    name: 'grade_add_campaign_creators', title: 'Add campaign creators', method: 'POST', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], body: 'required', write: true,
    description: 'Add creators to a campaign. Body must contain creatorEmail or creatorEmails (an array), but not both.',
  },
  {
    name: 'grade_remove_campaign_creators', title: 'Remove campaign creators', method: 'DELETE', path: 'campaigns/:campaignId/creators', pathParams: ['campaignId'], query: true, write: true, destructive: true,
    description: 'Remove a creator record from a campaign. Query requires email. Creators with existing payments cannot be removed.',
  },
  {
    name: 'grade_get_campaign_creator_contract_history', title: 'Get creator contract history', method: 'GET', path: 'campaign-creators/:campaignCreatorRecordId/contract-history', pathParams: ['campaignCreatorRecordId'],
    description: 'Get one campaign creator unified contract timeline. Save the governing versionId before proposing an update.',
  },
  {
    name: 'grade_create_campaign_creator_contract_version', title: 'Create creator contract version', method: 'POST', path: 'campaign-creators/:campaignCreatorRecordId/contract-history', pathParams: ['campaignCreatorRecordId'], body: 'required', write: true,
    description: 'Create or same-date replace a unified contract version. Body requires effectiveDate, basedOnVersionId, and every field in the complete human-readable contract returned by the history tool. Use basedOnVersionId: null only when that tool returns an empty timeline.',
  },
  {
    name: 'grade_list_campaign_media', title: 'List campaign media', method: 'GET', path: 'campaigns/:campaignId/media', pathParams: ['campaignId'], query: true,
    description: 'List all tracked media for a campaign. Query supports pagination and filtering.',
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
    name: 'grade_get_tracking_allowance', title: 'Get tracking allowance', method: 'GET', path: 'analytics/tracking-allowance',
    description: 'Read the organization\'s Tracking allowance: how many tracked posts get the free daily update, how many count toward it, how many are above it (a paid daily update from the wallet, or paused while the organization can\'t pay), and whether the wallet has been topped up. Campaign posts never count. trackingAllowance is null when the plan has no allowance.',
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
    description: 'List standalone analytics collections. Query supports page, limit, and q.',
  },
  {
    name: 'grade_list_analytics_collection_members', title: 'List collection members', method: 'GET', path: 'analytics/collections/:collectionId/members', pathParams: ['collectionId'], query: true,
    description: 'List tracked media in a standalone analytics collection. Query supports page and limit.',
  },
  {
    name: 'grade_create_analytics_collection', title: 'Create analytics collection', method: 'POST', path: 'analytics/collections', body: 'required', write: true,
    description: 'Create a standalone analytics collection. Body: { name: string }.',
  },
  {
    name: 'grade_rename_analytics_collection', title: 'Rename analytics collection', method: 'PATCH', path: 'analytics/collections/:collectionId', pathParams: ['collectionId'], body: 'required', write: true,
    description: 'Rename a standalone analytics collection. Body: { name: string }.',
  },
  {
    name: 'grade_delete_analytics_collection', title: 'Delete analytics collection', method: 'DELETE', path: 'analytics/collections/:collectionId', pathParams: ['collectionId'], write: true, destructive: true,
    description: 'Delete a collection and its member associations without deleting tracked media.',
  },
  {
    name: 'grade_add_analytics_collection_member', title: 'Add collection member', method: 'POST', path: 'analytics/collections/:collectionId/members', pathParams: ['collectionId'], body: 'required', write: true,
    description: 'Add standalone tracked media to a collection. Body: { trackedMediaId: string }.',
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
    description: `Get the analytics ${report} report; direct campaign scopes additionally require campaigns:read. Query requires the report's documented date range and supports scope, platform, tracked IDs, and collection IDs.`,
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
    name: "grade_restart_campaign_account_tracking", title: "Restart campaign account tracking", method: "POST", path: "campaign-media/:campaignCreatorMediaId/restart-tracking", pathParams: ["campaignCreatorMediaId"], body: "required", write: true, destructive: true,
    description: "Restart account tracking from effectiveFrom (ISO instant), preserving protected payment history. campaigns:write.",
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
    name: "grade_apply_payment_template", title: "Apply payment template", method: "POST", path: "payment-templates/apply", body: "required", write: true, destructive: true,
    description: "Apply templateId to campaignCreatorRecordId; optional applicablePostsUploadedOnOrAfter. campaigns:write.",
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
    description: "Inspect connected commerce and tracking sources (Shopify, Stripe, RevenueCat, Social), access modes (read_only vs read_write), recent 90d order baselines, and partner link base domain. Requires programs:read.",
  },
  {
    name: "grade_get_partner_programs_overview", title: "Get partner programs overview", method: "GET", path: "programs/overview", query: true,
    description: "Get live operational analytics across partner programs: attributed customers, active partners, clawbacks/disputes, daily series, attribution breakdowns, and per-program summaries. Query supports days (7, 30, 90) and source (shopify, stripe, revenuecat, social). Requires programs:read.",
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
    name: "grade_simulate_partner_program", title: "Simulate partner program", method: "POST", path: "programs/drafts/:programId/simulate", pathParams: ["programId"], body: "required",
    description: "Run a read-only dry-run simulation against synthetic or replayed events (paid orders, UGC posts, refunds, disputes) with zero database writes. Requires programs:read. Body: events (optional specOverride, asOf, focusPartnerId).",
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
    name: "grade_record_partner_evidence", title: "Record partner attribution evidence", method: "POST", path: "programs/:programId/evidence", pathParams: ["programId"], body: "required", write: true, idempotency: true,
    description: "Idempotently record a verified conversion, refund clawback, dispute, or manual ledger adjustment for a partner. Supply a unique idempotencyKey for safe retries. Requires programs:write.",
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
