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
});
