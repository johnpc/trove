import { allPages, fail, type Client } from './data';
import { folderRows, replaceFolders, setFolderCursor, stampFolder } from './storeFolders';
import { patchEach, toRow } from './storeRows';
import type { IncomingMessage, MailboxRow, Store } from './types';

export type { Client } from './data';

const PAGE = { limit: 500 } as const;

function messagesOf(client: Client, mailboxId: string) {
  return allPages(
    () => client.models.Message.listMessageByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
}

function knownSendersOf(client: Client, owner: string) {
  const filter = { owner: { eq: owner } };
  return allPages(
    () => client.models.KnownSender.list({ filter, ...PAGE }),
    (nextToken) => client.models.KnownSender.list({ filter, ...PAGE, nextToken }),
  );
}

/** The Store the sync needs, on top of the data client. Rows written for a
 * user carry that user's `owner` so the owner rule scopes client reads. */
export function makeStore(client: Client): Store {
  return {
    async listMessages(mailboxId) {
      return (await messagesOf(client, mailboxId)).map(toRow);
    },
    async existingExternalIds(mailboxId) {
      const ids = (await messagesOf(client, mailboxId)).map((m) => m.externalId);
      return new Set(ids.filter((x): x is string => Boolean(x)));
    },
    async knownSenderAddresses(owner) {
      return new Set((await knownSendersOf(client, owner)).map((r) => r.address.toLowerCase()));
    },
    async createMessage(mailbox: MailboxRow, m: IncomingMessage, kept: boolean) {
      const input = {
        mailboxId: mailbox.id,
        owner: mailbox.owner,
        ...m,
        kept,
        remoteArchived: false,
        remoteRead: m.read,
        // Already where the provider has it: nothing for the sync to push.
        remoteFolder: m.folder ?? null,
      };
      fail((await client.models.Message.create(input)).errors);
    },
    async upsertKnownSender(owner, address, name) {
      const input = {
        owner,
        address,
        name: name ?? undefined,
        lastSentAt: new Date().toISOString(),
      };
      fail((await client.models.KnownSender.create(input)).errors);
    },
    async deleteMessages(messageIds) {
      for (const id of messageIds) fail((await client.models.Message.delete({ id })).errors);
    },
    markRemote: (ids, remoteArchived) => patchEach(client, ids, { remoteArchived }),
    markRemoteRead: (ids, remoteRead) => patchEach(client, ids, { remoteRead }),
    setRead: (ids, read) => patchEach(client, ids, { read, remoteRead: read }),
    markRemoteFolder: (ids, remoteFolder) => patchEach(client, ids, { remoteFolder }),
    unfile: (ids) => patchEach(client, ids, { folder: null, remoteFolder: null }),
    replaceFolders: (mailbox, folders) => replaceFolders(client, mailbox, folders),
    folderRows: (mailboxId) => folderRows(client, mailboxId),
    updateFolderCursor: (id, cursor, at) => setFolderCursor(client, id, cursor, at),
    touchFolder: (id, at) => stampFolder(client, id, at),
    mergeInto: (id, patch) => patchEach(client, [id], patch),
    async updateMailbox(id, patch) {
      fail((await client.models.Mailbox.update({ id, ...patch })).errors);
    },
  };
}
