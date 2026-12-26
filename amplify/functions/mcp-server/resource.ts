import { defineFunction } from '@aws-amplify/backend';

/** Trove's MCP connector: an HTTPS endpoint (Function URL) that speaks MCP
 * over HTTP behind OAuth 2.1, plus the `approveMcp` mutation the connect page
 * calls to let a client in. */
export const mcpServer = defineFunction({
  name: 'mcp-server',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 60,
  memoryMB: 512,
  environment: {
    TROVE_WEB_URL: 'https://trove.jpc.io',
  },
});
