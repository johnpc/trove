import { fail, type Client } from './data';
import { putBody } from './storeBodies';
import type { MessagePlace } from './places';
import type { IncomingMessage } from './types';

/** What a row needs of its mailbox: whose it is. */
export type RowMailbox = { id: string; owner: string };

/** A pulled message becomes two rows: the Message (small — every list read
 * scans these) and its body beside it under the same id. The row carries the
 * user's `owner` so the owner rule scopes client reads. */
export async function createMessageRow(
  client: Client,
  mailbox: RowMailbox,
  m: IncomingMessage,
  kept: boolean,
  /** Where the provider has it, when known (a search hit): the row starts
   * there, archived or filed, with nothing for the sync to push. */
  place?: MessagePlace,
) {
  const { body, bodyHtml, ...rest } = m;
  const folder = place?.folder ?? m.folder ?? null;
  const input = {
    mailboxId: mailbox.id,
    owner: mailbox.owner,
    ...rest,
    body: '',
    bodyHtml: null,
    kept,
    archivedAt: place?.archived ? new Date().toISOString() : undefined,
    remoteArchived: Boolean(place?.archived),
    remoteRead: m.read,
    // Already where the provider has it: nothing for the sync to push.
    folder,
    remoteFolder: folder,
  };
  const created = await client.models.Message.create(input);
  fail(created.errors);
  if (!created.data) return null;
  await putBody(client, created.data.id, mailbox.owner, body, bodyHtml);
  return created.data.id;
}
