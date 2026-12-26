#!/usr/bin/env -S npx tsx
/** Trove over MCP: a mail client for agents. Read the inbox and the archive,
 * search at the mail server, open a message, keep / archive / mark it, send.
 * Credentials and endpoints come from the environment (auth.ts, config.ts). */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { credentialsFrom, tokenSource } from './auth';
import { endpointsFrom } from './config';
import { gqlClient } from './gql';
import { INBOX, LIST, READ, SEARCH, SEND, TRIAGE } from './schemas';
import * as tools from './tools';
import * as writes from './toolsWrite';

const text = (s: string) => ({ content: [{ type: 'text' as const, text: s }] });

export function buildServer(ctx: tools.Ctx): McpServer {
  const server = new McpServer({ name: 'trove', version: '1.0.0' });
  server.registerTool(
    'trove_mailboxes',
    { title: 'Mailboxes', description: 'The connected mailboxes, their sync state and any error.' },
    async () => text(await tools.listMailboxes(ctx)),
  );
  server.registerTool(
    'trove_inbox',
    {
      title: 'Inbox',
      description: 'The inbox as Trove holds it (what the sweep works on), newest first.',
      inputSchema: INBOX,
    },
    async (args) => text(await tools.listInbox(ctx, args)),
  );
  server.registerTool(
    'trove_archive_list',
    {
      title: 'Archive',
      description: 'What the sweep has archived, newest first.',
      inputSchema: LIST,
    },
    async (args) => text(await tools.listArchive(ctx, args)),
  );
  server.registerTool(
    'trove_search',
    {
      title: 'Search mail',
      description:
        'Search at the mail server — bodies too, across Inbox, Archive, Sent and folders; every mailbox or one. Slow (seconds): the server is asked.',
      inputSchema: SEARCH,
    },
    async (args) => text(await tools.searchMail(ctx, args)),
  );
  server.registerTool(
    'trove_read',
    {
      title: 'Read a message',
      description:
        'One message: headers, body as text, links, attachments, and what a reply needs.',
      inputSchema: READ,
    },
    async (args) => text(await tools.readMessage(ctx, args)),
  );
  server.registerTool(
    'trove_triage',
    {
      title: 'Archive / restore / keep / mark',
      description:
        'Apply one verb to messages: archive, restore, keep, unkeep, read, unread. Trove mirrors it to the mail server on its next sync.',
      inputSchema: TRIAGE,
    },
    async (args) => text(await writes.triage(ctx, args)),
  );
  server.registerTool(
    'trove_send',
    {
      title: 'Send mail',
      description:
        'Send from one connected mailbox. For a reply, pass inReplyTo/threadId from trove_read and keep the subject.',
      inputSchema: SEND,
    },
    async (args) => text(await writes.sendMail(ctx, args)),
  );
  return server;
}

/** The process entry: stdio transport, credentials from the environment. */
export async function main(env: NodeJS.ProcessEnv = process.env) {
  const ep = endpointsFrom(env);
  const gql = gqlClient(ep.graphqlUrl, tokenSource(ep, credentialsFrom(env)));
  await buildServer({ gql }).connect(new StdioServerTransport());
}

if (process.argv[1]?.endsWith('server.ts')) void main();
