import { allPages, fail, type Client } from './data';
import type { Folder, FolderRow } from './places';
import type { MailboxRow } from './types';

const PAGE = { limit: 500 } as const;
function foldersOf(client: Client, mailboxId: string): Promise<FolderRow[]> {
  return allPages(
    () => client.models.Folder.listFolderByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Folder.listFolderByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
}

/** A folder that vanished at the provider (deleted, or renamed — IMAP ids are
 * paths) must not strand the mail filed under it where no list can show it:
 * those rows return to the inbox here, and nothing is pushed for them. */
async function unfile(client: Client, mailboxId: string, folder: string) {
  const rows = await allPages(
    () =>
      client.models.Message.listMessageByMailboxId(
        { mailboxId },
        { ...PAGE, filter: { folder: { eq: folder } } },
      ),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId(
        { mailboxId },
        { ...PAGE, nextToken, filter: { folder: { eq: folder } } },
      ),
  );
  // `remoteFolder` stays: it still names where the provider has the mail, so the
  // next sync moves it home (or gives up gracefully if that place is gone too).
  for (const r of rows)
    fail((await client.models.Message.update({ id: r.id, folder: null })).errors);
}

/** Rows the provider no longer lists go (and their mail comes home); renamed ones follow. */
async function reconcileExisting(
  client: Client,
  mailboxId: string,
  have: FolderRow[],
  want: Map<string, string>,
) {
  for (const row of have) {
    const name = want.get(row.externalId);
    if (name === undefined) {
      await unfile(client, mailboxId, row.externalId);
      fail((await client.models.Folder.delete({ id: row.id })).errors);
    } else if (name !== row.name)
      fail((await client.models.Folder.update({ id: row.id, name })).errors);
    want.delete(row.externalId);
  }
}

/** Make the mailbox's Folder rows match what the provider lists: new folders
 * appear, renamed ones follow, deleted ones go. Ids are the provider's. */
export async function replaceFolders(client: Client, mailbox: MailboxRow, folders: Folder[]) {
  const want = new Map(folders.map((f) => [f.id, f.name]));
  await reconcileExisting(client, mailbox.id, await foldersOf(client, mailbox.id), want);
  for (const [externalId, name] of want) {
    const role = folders.find((f) => f.id === externalId)?.role ?? null;
    const input = { mailboxId: mailbox.id, owner: mailbox.owner, externalId, name, role };
    fail((await client.models.Folder.create(input)).errors);
  }
}

/** The mailbox's folders as the sync tracks them, cursors included. */
export const folderRows = (client: Client, mailboxId: string): Promise<FolderRow[]> =>
  foldersOf(client, mailboxId);

/** The folder was pulled now, up to `syncCursor`. */
export async function setFolderCursor(
  client: Client,
  id: string,
  syncCursor: string,
  lastPulledAt: string,
) {
  fail((await client.models.Folder.update({ id, syncCursor, lastPulledAt })).errors);
}

/** It had its turn and told us nothing new to resume from: stamped only, so it
 * stops counting as the most due folder. */
export async function stampFolder(client: Client, id: string, lastPulledAt: string) {
  fail((await client.models.Folder.update({ id, lastPulledAt })).errors);
}
