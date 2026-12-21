import { allPages, fail, type Client } from './data';
import { folderRows, replaceFolders, setFolderCursor, stampFolder } from './storeFolders';
import { createMessageRow } from './storeCreate';
import { deleteBodies, splitBodies } from './storeBodies';
import { patchEach, toRow } from './storeRows';
import type { Store } from './types';

export type { Client } from './data';

const PAGE = { limit: 500 } as const;

function messagesOf(client: Client, mailboxId: string) {
  return allPages(
    () => client.models.Message.listMessageByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
}

/** By index, not by filter: a filtered list is a scan of every user's rows,
 * and this ran every tick for every mailbox. */
function knownSendersOf(client: Client, owner: string) {
  return allPages(
    () => client.models.KnownSender.listKnownSenderByOwner({ owner }, PAGE),
    (nextToken) =>
      client.models.KnownSender.listKnownSenderByOwner({ owner }, { ...PAGE, nextToken }),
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
    createMessage: (mailbox, m, kept) => createMessageRow(client, mailbox, m, kept),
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
      await deleteBodies(client, messageIds);
    },
    splitBodies: async (mailboxId, limit) =>
      splitBodies(client, await messagesOf(client, mailboxId), limit),
    setAttachments: (id, attachments) => patchEach(client, [id], { attachments }),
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
