import assert from 'node:assert/strict';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { GradeApiClient } from '../src/client.js';
import type { GradeMcpConfig } from '../src/config.js';
import { OPERATIONS, READ_OPERATIONS } from '../src/operations.js';
import { createGradeMcpServer } from '../src/server.js';
import { PACKAGE_VERSION } from '../src/version.js';

const baseConfig: GradeMcpConfig = {
  apiBaseUrl: new URL('https://api.example.com/sdk/v1/'),
  applicationId: 'app_protocol_test',
  apiKey: 'sk_protocol_test',
  allowWrites: false,
  requestTimeoutMs: 1_000,
  maxResponseBytes: 10_000,
};

async function connectClient(config: GradeMcpConfig, apiClient: GradeApiClient) {
  const server = createGradeMcpServer(config, apiClient);
  const client = new Client({ name: 'grade-protocol-test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return { client, server };
}

test('negotiates MCP, exposes only read tools by default, and calls the Grade API', async (t) => {
  let capturedUrl = '';
  let capturedHeaders = new Headers();
  const apiClient = new GradeApiClient(baseConfig, async (input, init) => {
    capturedUrl = String(input);
    capturedHeaders = new Headers(init?.headers);
    return new Response(JSON.stringify({ available: 12500, currency: 'USD' }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-request-id': 'req_protocol' },
    });
  });
  const { client, server } = await connectClient(baseConfig, apiClient);
  t.after(async () => {
    await Promise.allSettled([client.close(), server.close()]);
  });

  assert.equal(client.getServerVersion()?.version, PACKAGE_VERSION);
  const tools = (await client.listTools()).tools;
  assert.equal(tools.length, READ_OPERATIONS.length);
  assert.ok(tools.every((tool) => tool.annotations?.readOnlyHint === true));
  assert.ok(tools.every((tool) => tool.annotations?.idempotentHint === true));
  const checkBalanceTool = tools.find((tool) => tool.name === 'grade_check_payout_balance');
  assert.ok(checkBalanceTool);
  assert.equal(checkBalanceTool.annotations?.readOnlyHint, true);
  assert.equal(checkBalanceTool.annotations?.idempotentHint, true);
  const queryLineItemsTool = tools.find((tool) => tool.name === 'grade_query_campaign_creator_line_items');
  assert.ok(queryLineItemsTool);
  assert.equal(queryLineItemsTool.annotations?.readOnlyHint, true);
  assert.equal(queryLineItemsTool.annotations?.idempotentHint, true);
  assert.ok(!tools.some((tool) => tool.name === 'grade_trigger_payout'));

  const result = await client.callTool({ name: 'grade_get_wallet_balance', arguments: {} });
  assert.equal(result.isError, undefined);
  assert.equal(capturedUrl, 'https://api.example.com/sdk/v1/wallet/balance');
  assert.equal(capturedHeaders.get('x-application-id'), 'app_protocol_test');
  assert.equal(capturedHeaders.get('x-api-key'), 'sk_protocol_test');
  assert.equal(capturedHeaders.get('user-agent'), `@usegrade/mcp-server/${PACKAGE_VERSION}`);
  assert.equal(result.content[0]?.type, 'text');
  if (result.content[0]?.type === 'text') {
    assert.deepEqual(JSON.parse(result.content[0].text), {
      status: 200,
      requestId: 'req_protocol',
      data: { available: 12500, currency: 'USD' },
    });
  }
});

test('exposes annotated write tools only when explicitly enabled', async (t) => {
  const writableConfig = { ...baseConfig, allowWrites: true };
  const apiClient = new GradeApiClient(writableConfig, async () => new Response('{}'));
  const { client, server } = await connectClient(writableConfig, apiClient);
  t.after(async () => {
    await Promise.allSettled([client.close(), server.close()]);
  });

  const tools = (await client.listTools()).tools;
  assert.equal(tools.length, OPERATIONS.length);
  const payoutTool = tools.find((tool) => tool.name === 'grade_trigger_payout');
  assert.ok(payoutTool);
  assert.equal(payoutTool.annotations?.readOnlyHint, false);
  assert.equal(payoutTool.annotations?.destructiveHint, true);
  assert.equal(payoutTool.annotations?.idempotentHint, true);

  for (const [name, expectedMax] of [
    ['grade_quick_pay_campaign_creator', 100],
    ['grade_bulk_trigger_campaign_creator_payouts', 100],
    ['grade_record_partner_event', 128],
    ['grade_record_partner_evidence', 160],
  ] as const) {
    const tool = tools.find((candidate) => candidate.name === name);
    assert.ok(tool, name);
    const idempotencyProp = tool.inputSchema.properties?.idempotencyKey as { maxLength?: number } | undefined;
    assert.equal(idempotencyProp?.maxLength, expectedMax, `${name} schema maxLength mismatch`);
  }
});

test('Tracking moves use bounded, explicit approvals and separate finish calls', async (t) => {
  const requests: { path: string; body: unknown }[] = [];
  const apiClient = new GradeApiClient(baseConfig, async (input, init) => {
    requests.push({
      path: new URL(String(input)).pathname,
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    return new Response(JSON.stringify({ success: true }), { headers: { 'content-type': 'application/json' } });
  });
  const { client, server } = await connectClient({ ...baseConfig, allowWrites: true }, apiClient);
  t.after(async () => {
    await client.close();
    await server.close();
  });
  const { tools } = await client.listTools();
  const write = [
    'grade_preview_tracking_move',
    'grade_apply_tracking_move',
    'grade_finish_tracking_move',
    'grade_preview_creator_external_settlement',
    'grade_confirm_creator_external_settlement',
  ];
  for (const name of write) {
    const tool = tools.find((item) => item.name === name);
    assert.equal(tool?.annotations?.readOnlyHint, false);
    assert.ok(!READ_OPERATIONS.some((item) => item.name === name));
    if (!name.includes('preview')) assert.equal(tool?.annotations?.destructiveHint, true);
  }
  const batchId = '73aa75de-e327-4b90-823d-d30b73bc1698';
  const version = '31f397a2-ff1b-4c65-9fa6-80a005740daa';
  const row = { recordId: 'ccr-one', version, confirmFinancial: true, acceptChanges: false };
  const body = { rows: [row] };
  const call = (name: string, args: Record<string, unknown>) => client.callTool({ name, arguments: args });
  for (const rows of [
    [{ recordId: 'ccr-one', version }],
    Array.from({ length: 11 }, () => row),
    [{ ...row, agencyId: 'other' }],
  ]) {
    assert.equal((await call('grade_apply_tracking_move', { batchId, body: { rows } })).isError, true);
  }
  assert.equal(requests.length, 0);
  const preview = {
    campaignId: 'spring',
    rows: [{ recordId: 'ccr-one', reviewEarnings: true }, { recordId: 'ccr-two' }],
    reason: 'Contract ended',
  };
  assert.equal((await call('grade_preview_tracking_move', { body: preview })).isError, undefined);
  for (const name of ['grade_apply_tracking_move', 'grade_finish_tracking_move']) {
    assert.equal((await call(name, { batchId, body })).isError, undefined);
  }
  assert.equal((await call('grade_get_tracking_move', { batchId })).isError, undefined);
  const campaignCreatorRecordId = 'ccr-one';
  const settlement = { cutoffExclusive: '2026-12-23', reason: 'Paid externally' };
  const approval = { previewId: 'creator-external-' + version, planHash: 'a'.repeat(64), confirmed: true };
  assert.equal(
    (await call('grade_preview_creator_external_settlement', { campaignCreatorRecordId, body: settlement }))
      .isError,
    undefined,
  );
  assert.equal(
    (
      await call('grade_confirm_creator_external_settlement', {
        campaignCreatorRecordId,
        body: { ...approval, confirmed: false },
      })
    ).isError,
    true,
  );
  assert.equal(
    (await call('grade_confirm_creator_external_settlement', { campaignCreatorRecordId, body: approval })).isError,
    undefined,
  );
  const root = '/sdk/v1/campaign-tracking-moves/';
  assert.deepEqual(requests, [
    { path: root + 'preview', body: preview },
    { path: root + batchId + '/apply', body },
    { path: root + batchId + '/finish', body },
    { path: root + batchId, body: null },
    { path: '/sdk/v1/campaign-creators/ccr-one/external-settlements/preview', body: settlement },
    { path: '/sdk/v1/campaign-creators/ccr-one/external-settlements/apply', body: approval },
  ]);
});
