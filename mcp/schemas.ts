/** What each tool takes, with the words a caller sees. zod's v4 API (shipped
 * inside zod 3.25 as `zod/v4`) — it renders JSON Schema itself, so the tool
 * list and the argument check come from one definition. */
import { z } from 'zod/v4';

const mailboxId = z
  .string()
  .optional()
  .describe('One mailbox id (from trove_mailboxes); omit for every mailbox');
const limit = z.number().int().min(1).max(500).optional().describe('Rows to show (default 50)');

export const INBOX = z.object({
  mailboxId,
  kind: z.enum(['all', 'unread', 'kept']).optional(),
  limit,
});
export const LIST = z.object({ mailboxId, limit });
export const SEARCH = z.object({
  query: z.string().min(2).describe('Words to find; all must match'),
  mailboxId,
});
export const READ = z.object({ id: z.string().describe('A message id from a list or search') });
export const TRIAGE = z.object({
  ids: z.array(z.string()).min(1),
  verb: z.enum(['archive', 'restore', 'keep', 'unkeep', 'read', 'unread']),
});
export const SEND = z.object({
  mailboxId: z.string().describe('The mailbox to send from'),
  to: z.string(),
  cc: z.string().optional(),
  subject: z.string(),
  body: z.string().describe('Plain text'),
  inReplyTo: z.string().optional().describe('The Message-ID being answered (from trove_read)'),
  references: z.string().optional(),
  threadId: z.string().optional().describe("Gmail's thread id (from trove_read)"),
});
export const NONE = z.object({});

/** The schema as MCP wants it: a plain JSON Schema object, no `$schema` key. */
export function inputSchema(schema: z.ZodObject): Record<string, JsonLike> {
  const { $schema: _dropped, ...rest } = z.toJSONSchema(schema) as Record<string, JsonLike>;
  return rest;
}
export type JsonLike = string | number | boolean | null | JsonLike[] | { [k: string]: JsonLike };
