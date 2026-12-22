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
  const { body, bodyHtml, folder: incomingFolder, ...rest } = m;
  const folder = place?.folder ?? incomingFolder ?? null;
  // A row NOT in a folder carries no `folder` attribute at all. A create with
  // `folder: null` stores a DynamoDB NULL, which `attributeExists` counts as
  // present — and the inbox reads `folder: { attributeExists: false }`, so
  // every such row vanished from the inbox (Dec 22: 120 messages, all users).
  const filed = folder ? { folder, remoteFolder: folder } : {};
  const archived = place?.archived
    ? { archivedAt: new Date().toISOString(), remoteArchived: true }
    : { remoteArchived: false };
  const input = {
    mailboxId: mailbox.id,
    owner: mailbox.owner,
    ...rest,
    body: '',
    bodyHtml: null,
    kept,
    remoteRead: m.read,
    // Already where the provider has it: nothing for the sync to push.
    ...filed,
    ...archived,
  };
  const created = await client.models.Message.create(withoutNulls(input));
  fail(created.errors);
  if (!created.data) return null;
  await putBody(client, created.data.id, mailbox.owner, body, bodyHtml);
  return created.data.id;
}

/** A create never needs an explicit null: an absent attribute IS null to every
 * reader, while a null sent is stored as a DynamoDB NULL that `attributeExists`
 * counts as present. (Dec 22: `folder: null` hid every new inbox row.) */
export function withoutNulls<T extends object>(input: T): T {
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== null)) as T;
}
