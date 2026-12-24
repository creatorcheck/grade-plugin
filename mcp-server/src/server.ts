import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { GradeApiClient, GradeApiError, type Query } from './client.js';
import type { GradeMcpConfig } from './config.js';
import { OPERATIONS, buildOperationPath, type Operation } from './operations.js';
import { trackingMoveShapes } from './tracking-moves.js';
import { PACKAGE_VERSION } from './version.js';

const queryScalar = z.union([z.string(), z.number(), z.boolean()]);
const querySchema = z.record(z.union([queryScalar, z.array(queryScalar)]));
const bodySchema = z.record(z.unknown());

function inputShapeFor(operation: Operation): z.ZodRawShape {
  const trackingShape = trackingMoveShapes.get(operation.name);
  if (trackingShape) return trackingShape;
  const shape: z.ZodRawShape = {};
  for (const parameter of operation.pathParams || []) {
    shape[parameter] = z.string().min(1).describe(`Path parameter: ${parameter}.`);
  }
  if (operation.query) {
    shape.query = querySchema.optional().describe('Public API query parameters. Arrays are sent as comma-separated values.');
  }
  if (operation.body === 'required') {
    shape.body = bodySchema.describe('JSON request body. See the tool description and Grade SDK v1 documentation for fields.');
  } else if (operation.body === 'optional') {
    shape.body = bodySchema.optional().describe('Optional JSON request body.');
  }
  if (operation.idempotency) {
    const maxLen = operation.idempotencyMaxLength ?? 255;
    const lengthNote = maxLen < 255 ? ` (8-${maxLen} chars)` : '';
    shape.idempotencyKey = z.string().min(8).max(maxLen).describe(
      `Required unique key${lengthNote} for this business operation. Reuse it when retrying the exact same request.`,
    );
  }
  return shape;
}

function toolError(error: unknown) {
  if (error instanceof GradeApiError) {
    const payload = {
      error: error.message,
      status: error.status,
      requestId: error.requestId,
      retryAfter: error.retryAfter,
      details: error.details,
    };
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
      isError: true,
    };
  }

  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: 'text' as const, text: JSON.stringify({ error: message }, null, 2) }],
    isError: true,
  };
}

export function registerOperation(server: McpServer, client: GradeApiClient, operation: Operation): void {
  server.registerTool(
    operation.name,
    {
      title: operation.title,
      description: operation.description,
      inputSchema: inputShapeFor(operation),
      annotations: {
        title: operation.title,
        readOnlyHint: !operation.write,
        destructiveHint: operation.destructive ?? false,
        idempotentHint: operation.idempotency ?? (!operation.write || operation.method === 'GET'),
        openWorldHint: true,
      },
    },
    async (args) => {
      try {
        const values = args as Record<string, unknown>;
        const result = await client.request({
          method: operation.method,
          path: buildOperationPath(operation, values),
          query: values.query as Query | undefined,
          body: values.body as Record<string, unknown> | undefined,
          idempotencyKey: values.idempotencyKey as string | undefined,
        });
        const payload = {
          status: result.status,
          requestId: result.requestId,
          data: result.data,
        };
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
        };
      } catch (error) {
        return toolError(error);
      }
    },
  );
}

export function createGradeMcpServer(config: GradeMcpConfig, client = new GradeApiClient(config)): McpServer {
  const server = new McpServer(
    { name: 'grade', version: PACKAGE_VERSION },
    {
      instructions: [
        'Use Grade tools to inspect and manage the authenticated agency account.',
        'Read tools are always available. Write tools are only present when the customer explicitly enables them.',
        'Before any payout, cancellation, deletion, or other irreversible action, show the exact proposed change and obtain user confirmation.',
        'For campaign moves to standalone Tracking, preview first. Confirm any offboarding separately from recording an external payment. Read the batch after an uncertain response and never report rejected or due rows as completed.',
        'For payouts, prefer requireConfirmation=true, then show the returned preview before calling a confirm tool.',
        'Never ask the user to paste API credentials into a tool call; credentials come from the MCP process environment.',
      ].join(' '),
    },
  );

  for (const operation of OPERATIONS) {
    if (operation.write && !config.allowWrites) continue;
    registerOperation(server, client, operation);
  }
  return server;
}
