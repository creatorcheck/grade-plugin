import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ConfigurationError,
  DEFAULT_GRADE_API_BASE_URL,
  loadConfig,
  normalizeApiBaseUrl,
} from '../src/config.js';

test('normalizes a host URL to the SDK v1 base path', () => {
  assert.equal(normalizeApiBaseUrl('https://api.example.com').toString(), 'https://api.example.com/sdk/v1/');
  assert.equal(
    normalizeApiBaseUrl('https://api.example.com/sdk/v1/').toString(),
    'https://api.example.com/sdk/v1/',
  );
});

test('rejects insecure non-local URLs by default', () => {
  assert.throws(
    () => normalizeApiBaseUrl('http://api.example.com'),
    (error: unknown) => error instanceof ConfigurationError && error.message.includes('https'),
  );
  assert.equal(normalizeApiBaseUrl('http://localhost:4005').toString(), 'http://localhost:4005/sdk/v1/');
});

test('loads credentials and keeps writes disabled by default', () => {
  const config = loadConfig({
    GRADE_APPLICATION_ID: 'app_customer',
    GRADE_API_KEY: 'sk_customer',
  });
  assert.equal(config.apiBaseUrl.toString(), `${DEFAULT_GRADE_API_BASE_URL}/sdk/v1/`);
  assert.equal(config.applicationId, 'app_customer');
  assert.equal(config.allowWrites, false);
  assert.equal(config.requestTimeoutMs, 15_000);
});

test('requires both credential environment variables', () => {
  assert.throws(
    () => loadConfig({}),
    /GRADE_APPLICATION_ID is required/,
  );
});
