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
});
