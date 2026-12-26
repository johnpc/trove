/** What each tool takes, with the words a caller sees. */
import { z } from 'zod';

const mailboxId = z
  .string()
  .optional()
  .describe('One mailbox id (from trove_mailboxes); omit for every mailbox');
const limit = z.number().int().min(1).max(500).optional().describe('Rows to show (default 50)');

export const INBOX = { mailboxId, kind: z.enum(['all', 'unread', 'kept']).optional(), limit };
export const LIST = { mailboxId, limit };
export const SEARCH = {
  query: z.string().min(2).describe('Words to find; all must match'),
  mailboxId,
};
export const READ = { id: z.string().describe('A message id from a list or search') };
export const TRIAGE = {
  ids: z.array(z.string()).min(1),
  verb: z.enum(['archive', 'restore', 'keep', 'unkeep', 'read', 'unread']),
};
export const SEND = {
  mailboxId: z.string().describe('The mailbox to send from'),
  to: z.string(),
  cc: z.string().optional(),
  subject: z.string(),
  body: z.string().describe('Plain text'),
  inReplyTo: z.string().optional().describe('The Message-ID being answered (from trove_read)'),
  references: z.string().optional(),
  threadId: z.string().optional().describe("Gmail's thread id (from trove_read)"),
};
