import { allPages, fail, type Client } from './data';
import { replaceFolders } from './storeFolders';
import type { IncomingMessage, MailboxRow, MessageRow, Store } from './types';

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

const toRow = (m: {
  id: string;
  externalId?: string | null;
  archivedAt?: string | null;
  remoteArchived?: boolean | null;
  read?: boolean | null;
  remoteRead?: boolean | null;
  folder?: string | null;
  remoteFolder?: string | null;
}): MessageRow => ({
  id: m.id,
  externalId: m.externalId ?? null,
  archivedAt: m.archivedAt ?? null,
  remoteArchived: m.remoteArchived ?? null,
  read: m.read ?? null,
  remoteRead: m.remoteRead ?? null,
  folder: m.folder ?? null,
  remoteFolder: m.remoteFolder ?? null,
});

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
    async markRemote(messageIds, remoteArchived) {
      for (const id of messageIds)
        fail((await client.models.Message.update({ id, remoteArchived })).errors);
    },
    async markRemoteRead(messageIds, remoteRead) {
      for (const id of messageIds)
        fail((await client.models.Message.update({ id, remoteRead })).errors);
    },
    async markRemoteFolder(messageIds, remoteFolder) {
      for (const id of messageIds)
        fail((await client.models.Message.update({ id, remoteFolder })).errors);
    },
    replaceFolders: (mailbox, folders) => replaceFolders(client, mailbox, folders),
    async updateMailbox(id, patch) {
      fail((await client.models.Mailbox.update({ id, ...patch })).errors);
    },
  };
}
