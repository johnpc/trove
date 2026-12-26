#!/usr/bin/env -S npx tsx
/** Trove over MCP: a mail client for agents. Read the inbox and the archive,
 * search at the mail server, open a message, keep / archive / mark it, send.
 * Credentials and endpoints come from the environment (auth.ts, config.ts).
 * The low-level Server is used on purpose: the tool list is plain JSON Schema
 * (schemas.ts), so this does not depend on which zod the SDK's types expect. */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { credentialsFrom, tokenSource } from './auth';
import { endpointsFrom } from './config';
import { gqlClient } from './gql';
import type { JsonLike } from './schemas';
import { TOOLS } from './toolList';
import type { Ctx } from './tools';

const reply = (text: string, isError = false) => ({
  content: [{ type: 'text' as const, text }],
  isError,
});

export function buildServer(ctx: Ctx): Server {
  const server = new Server({ name: 'trove', version: '1.0.0' }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS.map(({ name, title, description, inputSchema }) => ({
      name,
      title,
      description,
      inputSchema,
    })),
  }));
  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const tool = TOOLS.find((t) => t.name === req.params.name);
    if (!tool) return reply(`No such tool: ${req.params.name}`, true);
    try {
      return reply(await tool.call(ctx, req.params.arguments as JsonLike | undefined));
    } catch (e) {
      return reply(e instanceof Error ? e.message : String(e), true);
    }
  });
  return server;
}

/** The process entry: stdio transport, credentials from the environment. */
export async function main(env: NodeJS.ProcessEnv = process.env) {
  const ep = endpointsFrom(env);
  const gql = gqlClient(ep.graphqlUrl, tokenSource(ep, credentialsFrom(env)));
  await buildServer({ gql }).connect(new StdioServerTransport());
}

if (process.argv[1]?.endsWith('server.ts')) void main();
