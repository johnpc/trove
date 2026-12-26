/** Every tool: its words, its input schema, and how it runs. One place, so
 * the tool list and the dispatch cannot disagree. */
import type { z } from 'zod/v4';
import {
  INBOX,
  inputSchema,
  LIST,
  NONE,
  READ,
  SEARCH,
  SEND,
  TRIAGE,
  type JsonLike,
} from './schemas';
import * as tools from './tools';
import * as writes from './toolsWrite';

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, JsonLike>;
  /** Checks the arguments against the schema (throws on a bad call), then runs. */
  call(ctx: tools.Ctx, raw: JsonLike | undefined): Promise<string>;
}

function tool<S extends z.ZodObject>(
  name: string,
  title: string,
  description: string,
  schema: S,
  run: (ctx: tools.Ctx, args: z.output<S>) => Promise<string>,
): Tool {
  return {
    name,
    title,
    description,
    inputSchema: inputSchema(schema),
    call: (ctx, raw) => run(ctx, schema.parse(raw ?? {})),
  };
}

export const TOOLS: Tool[] = [
  tool(
    'trove_mailboxes',
    'Mailboxes',
    'The connected mailboxes, their sync state and any error.',
    NONE,
    (ctx) => tools.listMailboxes(ctx),
  ),
  tool(
    'trove_inbox',
    'Inbox',
    'The inbox as Trove holds it (what the sweep works on), newest first.',
    INBOX,
    tools.listInbox,
  ),
  tool(
    'trove_archive_list',
    'Archive',
    'What the sweep has archived, newest first.',
    LIST,
    tools.listArchive,
  ),
  tool(
    'trove_search',
    'Search mail',
    'Search at the mail server — bodies too, across Inbox, Archive, Sent and folders; every mailbox or one. Slow (seconds): the server is asked.',
    SEARCH,
    tools.searchMail,
  ),
  tool(
    'trove_read',
    'Read a message',
    'One message: headers, body as text, links, attachments, and what a reply needs.',
    READ,
    tools.readMessage,
  ),
  tool(
    'trove_triage',
    'Archive / restore / keep / mark',
    'Apply one verb to messages: archive, restore, keep, unkeep, read, unread. Trove mirrors it to the mail server on its next sync.',
    TRIAGE,
    writes.triage,
  ),
  tool(
    'trove_send',
    'Send mail',
    'Send from one connected mailbox. For a reply, pass inReplyTo/threadId from trove_read and keep the subject.',
    SEND,
    writes.sendMail,
  ),
];
