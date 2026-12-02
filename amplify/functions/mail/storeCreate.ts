import { fail, type Client } from './data';
import { putBody } from './storeBodies';
import type { IncomingMessage, MailboxRow } from './types';

/** A pulled message becomes two rows: the Message (small — every list read
 * scans these) and its body beside it under the same id. The row carries the
 * user's `owner` so the owner rule scopes client reads. */
export async function createMessageRow(
  client: Client,
  mailbox: MailboxRow,
  m: IncomingMessage,
  kept: boolean,
) {
  const { body, bodyHtml, ...rest } = m;
  const input = {
    mailboxId: mailbox.id,
    owner: mailbox.owner,
    ...rest,
    body: '',
    bodyHtml: null,
    kept,
    remoteArchived: false,
    remoteRead: m.read,
    // Already where the provider has it: nothing for the sync to push.
    remoteFolder: m.folder ?? null,
  };
  const created = await client.models.Message.create(input);
  fail(created.errors);
  if (!created.data) return null;
  await putBody(client, created.data.id, mailbox.owner, body, bodyHtml);
  return created.data.id;
}
