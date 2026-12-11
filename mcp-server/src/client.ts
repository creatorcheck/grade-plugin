import type { GradeMcpConfig } from './config.js';
import { PACKAGE_VERSION } from './version.js';

export type QueryValue = string | number | boolean | null | undefined | readonly (string | number | boolean)[];
export type Query = Record<string, QueryValue>;

export type GradeApiRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  query?: Query | undefined;
  body?: Record<string, unknown> | undefined;
  idempotencyKey?: string | undefined;
};

export type GradeApiResult = {
  status: number;
  data: unknown;
  requestId?: string | undefined;
  retryAfter?: string | undefined;
};

export class GradeApiError extends Error {
  readonly status: number | undefined;
  readonly details: unknown;
  readonly requestId: string | undefined;
  readonly retryAfter: string | undefined;

  constructor(
    message: string,
    options: {
      status?: number | undefined;
      details?: unknown;
      requestId?: string | undefined;
      retryAfter?: string | undefined;
    } = {},
  ) {
    super(message);
    this.name = 'GradeApiError';
    this.status = options.status;
    this.details = options.details;
    this.requestId = options.requestId;
    this.retryAfter = options.retryAfter;
  }
}

function appendQuery(url: URL, query: Query | undefined): void {
  if (!query) return;
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    const serialized = Array.isArray(value) ? value.join(',') : String(value);
    url.searchParams.set(key, serialized);
  }
}

function parseResponseBody(text: string, contentType: string | null): unknown {
  if (!text) return null;
  if (contentType?.includes('application/json')) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return { message: 'Grade returned malformed JSON.' };
    }
  }
  return text;
}

export class GradeApiClient {
  constructor(
    private readonly config: GradeMcpConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async request(request: GradeApiRequest): Promise<GradeApiResult> {
    const relativePath = request.path.replace(/^\/+/, '');
    const url = new URL(relativePath, this.config.apiBaseUrl);
    appendQuery(url, request.query);

    const headers = new Headers({
      Accept: 'application/json',
      'X-Application-Id': this.config.applicationId,
      'X-Api-Key': this.config.apiKey,
      'User-Agent': `@usegrade/mcp-server/${PACKAGE_VERSION}`,
    });
    if (request.idempotencyKey) headers.set('X-Idempotency-Key', request.idempotencyKey);
    if (request.body) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      const init: RequestInit = {
        method: request.method,
        headers,
        signal: AbortSignal.timeout(this.config.requestTimeoutMs),
      };
      if (request.body) init.body = JSON.stringify(request.body);
      response = await this.fetchImpl(url, init);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new GradeApiError(`Could not reach the Grade API: ${reason}`);
    }

    const contentLength = Number(response.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > this.config.maxResponseBytes) {
      await response.body?.cancel();
      throw new GradeApiError(
        `Grade response exceeded the configured ${this.config.maxResponseBytes}-byte limit. Narrow the query or raise GRADE_MCP_MAX_RESPONSE_BYTES.`,
        { status: response.status },
      );
    }

    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > this.config.maxResponseBytes) {
      throw new GradeApiError(
        `Grade response exceeded the configured ${this.config.maxResponseBytes}-byte limit. Narrow the query or raise GRADE_MCP_MAX_RESPONSE_BYTES.`,
        { status: response.status },
      );
    }

    const requestId = response.headers.get('x-request-id') || undefined;
    const retryAfter = response.headers.get('retry-after') || undefined;
    const data = parseResponseBody(text, response.headers.get('content-type'));

    if (!response.ok) {
      throw new GradeApiError(`Grade API request failed with HTTP ${response.status}.`, {
        status: response.status,
        details: data,
        requestId,
        retryAfter,
      });
    }
    return { status: response.status, data, requestId, retryAfter };
  }
}
