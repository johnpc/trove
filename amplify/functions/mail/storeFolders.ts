import { allPages, fail, type Client } from './data';
import type { Folder, MailboxRow } from './types';

const PAGE = { limit: 500 } as const;
interface FolderRow {
  id: string;
  externalId: string;
  name: string;
}

function foldersOf(client: Client, mailboxId: string): Promise<FolderRow[]> {
  return allPages(
    () => client.models.Folder.listFolderByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Folder.listFolderByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
}

/** Rows the provider no longer lists go; renamed ones follow. */
async function reconcileExisting(client: Client, have: FolderRow[], want: Map<string, string>) {
  for (const row of have) {
    const name = want.get(row.externalId);
    if (name === undefined) fail((await client.models.Folder.delete({ id: row.id })).errors);
    else if (name !== row.name)
      fail((await client.models.Folder.update({ id: row.id, name })).errors);
    want.delete(row.externalId);
  }
}

/** Make the mailbox's Folder rows match what the provider lists: new folders
 * appear, renamed ones follow, deleted ones go. Ids are the provider's. */
export async function replaceFolders(client: Client, mailbox: MailboxRow, folders: Folder[]) {
  const want = new Map(folders.map((f) => [f.id, f.name]));
  await reconcileExisting(client, await foldersOf(client, mailbox.id), want);
  for (const [externalId, name] of want) {
    const input = { mailboxId: mailbox.id, owner: mailbox.owner, externalId, name };
    fail((await client.models.Folder.create(input)).errors);
  }
}
