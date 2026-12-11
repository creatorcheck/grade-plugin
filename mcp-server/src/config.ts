const TRUE_VALUES = new Set(['1', 'true', 'yes', 'on']);
export const DEFAULT_GRADE_API_BASE_URL = 'https://infra.usegrade.com/api/email';

export type GradeMcpConfig = {
  apiBaseUrl: URL;
  applicationId: string;
  apiKey: string;
  allowWrites: boolean;
  requestTimeoutMs: number;
  maxResponseBytes: number;
};

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) {
    throw new ConfigurationError(`${name} is required.`);
  }
  return value;
}

function positiveInteger(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new ConfigurationError(`${name} must be a positive integer.`);
  }
  return value;
}

function isLoopback(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '[::1]' || normalized === '::1';
}

export function normalizeApiBaseUrl(raw: string, allowInsecureHttp = false): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ConfigurationError('GRADE_API_BASE_URL must be a valid absolute URL.');
  }

  if (url.username || url.password) {
    throw new ConfigurationError('GRADE_API_BASE_URL must not contain credentials.');
  }
  if (url.search || url.hash) {
    throw new ConfigurationError('GRADE_API_BASE_URL must not contain a query string or fragment.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new ConfigurationError('GRADE_API_BASE_URL must use http or https.');
  }
  if (url.protocol === 'http:' && !allowInsecureHttp && !isLoopback(url.hostname)) {
    throw new ConfigurationError(
      'GRADE_API_BASE_URL must use https outside localhost. Set GRADE_MCP_ALLOW_INSECURE_HTTP=true only for a trusted development environment.',
    );
  }

  const path = url.pathname.replace(/\/+$/, '');
  if (path === '' || path === '/') {
    url.pathname = '/sdk/v1/';
  } else if (path.endsWith('/sdk/v1')) {
    url.pathname = `${path}/`;
  } else {
    url.pathname = `${path}/sdk/v1/`.replace(/\/{2,}/g, '/');
  }
  return url;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): GradeMcpConfig {
  const allowInsecureHttp = TRUE_VALUES.has((env.GRADE_MCP_ALLOW_INSECURE_HTTP || '').trim().toLowerCase());
  return {
    apiBaseUrl: normalizeApiBaseUrl(env.GRADE_API_BASE_URL?.trim() || DEFAULT_GRADE_API_BASE_URL, allowInsecureHttp),
    applicationId: requiredEnv(env, 'GRADE_APPLICATION_ID'),
    apiKey: requiredEnv(env, 'GRADE_API_KEY'),
    allowWrites: TRUE_VALUES.has((env.GRADE_MCP_ENABLE_WRITES || '').trim().toLowerCase()),
    requestTimeoutMs: positiveInteger(env, 'GRADE_MCP_TIMEOUT_MS', 15_000),
    maxResponseBytes: positiveInteger(env, 'GRADE_MCP_MAX_RESPONSE_BYTES', 1_000_000),
  };
}
