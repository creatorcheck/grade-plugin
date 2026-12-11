#!/usr/bin/env node

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ConfigurationError, loadConfig } from './config.js';
import { createGradeMcpServer } from './server.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const server = createGradeMcpServer(config);
  const transport = new StdioServerTransport();

  const shutdown = async () => {
    await server.close();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  await server.connect(transport);
}

main().catch((error: unknown) => {
  if (error instanceof ConfigurationError) {
    console.error(`Grade MCP configuration error: ${error.message}`);
  } else {
    console.error('Grade MCP failed to start:', error instanceof Error ? error.message : String(error));
  }
  process.exit(1);
});
