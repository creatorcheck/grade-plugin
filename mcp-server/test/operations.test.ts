import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOperationPath, OPERATIONS, READ_OPERATIONS } from '../src/operations.js';

test('operation names are unique and all paths stay relative', () => {
  const names = OPERATIONS.map((operation) => operation.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(OPERATIONS.every((operation) => !operation.path.startsWith('/') && !operation.path.includes('://')));
});

test('fills and encodes declared path parameters', () => {
  const operation = OPERATIONS.find((candidate) => candidate.name === 'grade_get_campaign');
  assert.ok(operation);
  assert.equal(
    buildOperationPath(operation, { campaignId: 'campaign/with spaces' }),
    'campaigns/campaign%2Fwith%20spaces',
  );
});

test('rejects missing path parameters', () => {
  const operation = OPERATIONS.find((candidate) => candidate.name === 'grade_get_campaign');
  assert.ok(operation);
  assert.throws(() => buildOperationPath(operation, {}), /campaignId is required/);
});

test('lets a payouts:read key follow its own approval requests', () => {
  const operation = OPERATIONS.find((candidate) => candidate.name === 'grade_get_submitted_payout_approval');
  assert.ok(operation);
  assert.equal(operation.method, 'GET');
  assert.ok(READ_OPERATIONS.includes(operation));
  assert.equal(buildOperationPath(operation, { approvalId: 'approval-1' }), 'payouts/approvals/approval-1');
});

test('payout tools that can send money warn that approval mode queues instead of paying', () => {
  for (const name of ['grade_trigger_payout', 'grade_trigger_bulk_payouts', 'grade_confirm_payout', 'grade_confirm_bulk_payouts']) {
    const description = OPERATIONS.find((candidate) => candidate.name === name)?.description || '';
    assert.match(description, /PENDING_APPROVAL/, name);
    assert.match(description, /confirmHighValuePayout/, name);
  }
});

test('exposes the timezone catalog as a read operation', () => {
  const operation = OPERATIONS.find((candidate) => candidate.name === 'grade_list_timezones');
  assert.ok(operation);
  assert.equal(operation.method, 'GET');
  assert.equal(operation.path, 'timezones');
  assert.ok(READ_OPERATIONS.includes(operation));
});

test('exposes partner program reads by default and gates mutations behind write mode', () => {
  const readNames = [
    'grade_inspect_partner_sources',
    'grade_get_partner_programs_overview',
    'grade_list_partner_programs',
    'grade_get_partner_program',
    'grade_simulate_partner_program',
    'grade_get_partner_ledger',
  ];
  for (const name of readNames) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.ok(READ_OPERATIONS.includes(operation), `${name} should be a read operation`);
  }

  const writeNames = [
    'grade_draft_partner_program',
    'grade_publish_partner_program',
    'grade_enroll_partner',
    'grade_record_partner_evidence',
  ];
  for (const name of writeNames) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.equal(operation.write, true, `${name} should be write-gated`);
    assert.ok(!READ_OPERATIONS.includes(operation), `${name} must not be exposed in read-only mode`);
  }

  const ledger = OPERATIONS.find((candidate) => candidate.name === 'grade_get_partner_ledger')!;
  assert.equal(
    buildOperationPath(ledger, { programId: 'prog-1', partnerId: 'maya/chen' }),
    'programs/prog-1/partners/maya%2Fchen/ledger',
  );

  const evidence = OPERATIONS.find((candidate) => candidate.name === 'grade_record_partner_evidence')!;
  assert.equal(evidence.idempotency, true);

  const enrollments = OPERATIONS.find((candidate) => candidate.name === 'grade_list_partner_program_enrollments');
  assert.ok(enrollments);
  assert.ok(READ_OPERATIONS.includes(enrollments));
  assert.equal(enrollments.query, true);
  assert.equal(buildOperationPath(enrollments, { programId: 'prog-1' }), 'programs/prog-1/partners');

  const statusUpdate = OPERATIONS.find((candidate) => candidate.name === 'grade_update_partner_enrollment_status');
  assert.ok(statusUpdate);
  assert.equal(statusUpdate.write, true);
  assert.equal(
    buildOperationPath(statusUpdate, { programId: 'prog-1', partnerId: 'maya/chen' }),
    'programs/prog-1/partners/maya%2Fchen/status',
  );

  const eventTool = OPERATIONS.find((candidate) => candidate.name === 'grade_record_partner_event');
  assert.ok(eventTool);
  assert.equal(eventTool.write, true);
  assert.equal(eventTool.idempotency, true);
  assert.equal(buildOperationPath(eventTool, { programId: 'prog-1' }), 'programs/prog-1/events');
});

test('supports scoped tracking allowance queries and curated Tier 1 parity operations', () => {
  const allowance = OPERATIONS.find((candidate) => candidate.name === 'grade_get_tracking_allowance');
  assert.ok(allowance);
  assert.equal(allowance.query, true);

  const readParity = [
    ['grade_get_payout_breakdown', { payoutId: 'CCPAY_123' }, 'payouts/CCPAY_123/breakdown'],
    ['grade_query_campaign_creator_line_items', {}, 'campaign-creators/line-items/query'],
    ['grade_query_campaign_creator_payout_previews', {}, 'campaign-creators/payout-previews/query'],
    [
      'grade_get_quick_pay_approval',
      { campaignCreatorRecordId: 'ccr_1', approvalId: 'apr_1' },
      'campaign-creators/ccr_1/quick-pay/approvals/apr_1',
    ],
    ['grade_get_campaign_creator_payout_report_data', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/payout-report/data'],
    ['grade_get_payment_terms_acceptance', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/payment-terms-acceptance'],
    ['grade_get_campaign_briefing', { campaignId: 'camp_1' }, 'campaigns/camp_1/briefing'],
    ['grade_list_campaign_creator_briefings', { campaignId: 'camp_1' }, 'campaigns/camp_1/creators/briefings'],
    ['grade_list_campaign_onboarding_status', { campaignId: 'camp_1' }, 'campaigns/camp_1/onboarding-status'],
    ['grade_get_creator_onboarding_status', { creatorProfileId: 'cr_1' }, 'creators/cr_1/onboarding-status'],
    ['grade_get_analytics_collection', { collectionId: 'col_1' }, 'analytics/collections/col_1'],
    ['grade_list_general_payment_template_candidates', {}, 'payment-templates/apply-candidates'],
    ['grade_list_campaign_media_eligibility_scores', {}, 'campaign-media/eligibility-scores'],
    ['grade_get_campaign_creator_external_settlements', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/external-settlements'],
    ['grade_get_campaign_creator_offboarding', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/offboarding'],
    ['grade_list_crosspost_groups', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/crosspost-groups'],
    [
      'grade_list_crosspost_group_posts',
      { campaignCreatorRecordId: 'ccr_1', crosspostGroupId: 'grp_1' },
      'campaign-creators/ccr_1/crosspost-groups/grp_1/posts',
    ],
  ] as const;

  for (const [name, args, expectedPath] of readParity) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.ok(READ_OPERATIONS.includes(operation), `${name} should be a read operation`);
    assert.equal(buildOperationPath(operation, args), expectedPath);
  }

  const writeParity = [
    ['grade_bulk_trigger_campaign_creator_payouts', {}, 'campaign-creators/payouts/bulk', true],
    ['grade_quick_pay_campaign_creator', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/quick-pay', true],
    ['grade_move_campaign_creator', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/move', false],
    ['grade_set_campaign_creator_visibility', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/visibility', false],
    ['grade_set_campaign_briefing', { campaignId: 'camp_1' }, 'campaigns/camp_1/briefing', false],
    ['grade_delete_campaign_briefing', { campaignId: 'camp_1' }, 'campaigns/camp_1/briefing', false],
    ['grade_set_campaign_creator_briefings', { campaignId: 'camp_1' }, 'campaigns/camp_1/creators/briefings', false],
    ['grade_send_campaign_creator_onboarding_invite', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/onboarding-invite', false],
    ['grade_set_campaign_account_status', { campaignCreatorMediaId: 'ccm_1' }, 'campaign-media/ccm_1/account-status', false],
    ['grade_refresh_campaign_media', { campaignCreatorMediaId: 'ccm_1' }, 'campaign-media/ccm_1/refresh', false],
    ['grade_bulk_set_campaign_media_eligibility_scores', {}, 'campaign-media/eligibility-scores/bulk', false],
    ['grade_create_crosspost_group', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/crosspost-groups', true],
    ['grade_update_crosspost_memberships', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/crosspost-groups/memberships', true],
    ['grade_recompute_crosspost_groups', { campaignCreatorRecordId: 'ccr_1' }, 'campaign-creators/ccr_1/crosspost-groups/recompute', true],
  ] as const;

  for (const [name, args, expectedPath, idempotent] of writeParity) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.equal(operation.write, true, `${name} should be write-gated`);
    assert.ok(!READ_OPERATIONS.includes(operation), `${name} must not be exposed in read-only mode`);
    assert.equal(Boolean(operation.idempotency), idempotent, `${name} idempotency mismatch`);
    assert.equal(buildOperationPath(operation, args), expectedPath);
  }

  for (const [name, expectedMax] of [
    ['grade_quick_pay_campaign_creator', 100],
    ['grade_bulk_trigger_campaign_creator_payouts', 100],
    ['grade_record_partner_event', 128],
    ['grade_record_partner_evidence', 160],
  ] as const) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.equal(operation.idempotency, true, `${name} should require idempotencyKey`);
    assert.equal(operation.idempotencyMaxLength, expectedMax, `${name} idempotencyMaxLength mismatch`);
  }
});

test('exposes programmable payout engine reads by default and gates mutations behind write mode', () => {
  const readNames = [
    'grade_get_payout_program_catalog',
    'grade_preview_payout_program',
    'grade_get_payout_program_pending',
    'grade_list_recurring_payouts',
    'grade_get_recurring_payout',
    'grade_list_payout_evaluations',
  ];
  for (const name of readNames) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.ok(READ_OPERATIONS.includes(operation), `${name} should be a read operation`);
  }

  const writeNames = [
    'grade_create_payout_program',
    'grade_set_recurring_payout_status',
    'grade_record_payout_evidence',
  ];
  for (const name of writeNames) {
    const operation = OPERATIONS.find((candidate) => candidate.name === name);
    assert.ok(operation, name);
    assert.equal(operation.write, true, `${name} should be write-gated`);
    assert.ok(!READ_OPERATIONS.includes(operation), `${name} must not be exposed in read-only mode`);
  }
});
