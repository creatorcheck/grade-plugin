import assert from 'node:assert/strict';
import test from 'node:test';
import { GradeApiClient, GradeApiError } from '../src/client.js';
import type { GradeMcpConfig } from '../src/config.js';

const config: GradeMcpConfig = {
  apiBaseUrl: new URL('https://api.example.com/sdk/v1/'),
  applicationId: 'app_customer',
  apiKey: 'sk_customer',
  allowWrites: false,
  requestTimeoutMs: 1_000,
  maxResponseBytes: 10_000,
};

test('adds auth, query, JSON, and idempotency headers', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  const mockFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-request-id': 'req_123' },
    });
  };

  const client = new GradeApiClient(config, mockFetch);
  const result = await client.request({
    method: 'POST',
    path: 'payouts/status',
    query: { statuses: ['sent', 'claimed'], includeExpired: false },
    body: { payout_ids: ['pay_1'] },
    idempotencyKey: 'same-operation-123',
  });

  assert.equal(capturedUrl, 'https://api.example.com/sdk/v1/payouts/status?statuses=sent%2Cclaimed&includeExpired=false');
  const headers = new Headers(capturedInit?.headers);
  assert.equal(headers.get('x-application-id'), 'app_customer');
  assert.equal(headers.get('x-api-key'), 'sk_customer');
  assert.equal(headers.get('x-idempotency-key'), 'same-operation-123');
  assert.equal(capturedInit?.body, JSON.stringify({ payout_ids: ['pay_1'] }));
  assert.deepEqual(result, {
    status: 200,
    data: { success: true },
    requestId: 'req_123',
    retryAfter: undefined,
  });
});

test('returns structured upstream errors without adding credentials', async () => {
  const mockFetch: typeof fetch = async () => new Response(
    JSON.stringify({ success: false, message: 'not found' }),
    { status: 404, headers: { 'content-type': 'application/json' } },
  );
  const client = new GradeApiClient(config, mockFetch);

  await assert.rejects(
    client.request({ method: 'GET', path: 'campaigns/missing' }),
    (error: unknown) => {
      assert.ok(error instanceof GradeApiError);
      assert.equal(error.status, 404);
      assert.deepEqual(error.details, { success: false, message: 'not found' });
      assert.doesNotMatch(JSON.stringify(error), /sk_customer/);
      return true;
    },
  );
});

test('rejects responses larger than the configured limit', async () => {
  const mockFetch: typeof fetch = async () => new Response('x'.repeat(20), {
    status: 200,
    headers: { 'content-length': '20' },
  });
  const client = new GradeApiClient({ ...config, maxResponseBytes: 10 }, mockFetch);
  await assert.rejects(
    client.request({ method: 'GET', path: 'campaigns' }),
    /exceeded the configured 10-byte limit/,
  );
});
