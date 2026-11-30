/** Folders (Gmail labels / IMAP folders) and the mail filed under them. */
import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap, type FolderRecord } from '../../lib/dataClient';
import { FOLDERS_KEY, folderKey } from './cacheKeys';
import { listWhere } from './inboxApi';

export async function listFolders(): Promise<FolderRecord[]> {
  const rows: FolderRecord[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await dataClient.models.Folder.list({
      limit: 500,
      nextToken: nextToken ?? undefined,
    });
    rows.push(...unwrap(res));
    nextToken = res.nextToken;
  } while (nextToken);
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

/** Every folder of every mailbox, alphabetical; the sync keeps them current. */
export function useFolders() {
  return useQuery({ queryKey: FOLDERS_KEY, queryFn: listFolders, refetchInterval: 60_000 });
}

/** One mailbox's folders, for a Move menu or the mailbox page. */
export const foldersOf = (folders: FolderRecord[] | undefined, mailboxId: string) =>
  (folders ?? []).filter((f) => f.mailboxId === mailboxId);

/** What is filed under one folder (by the provider's id), newest first. */
export const listFiled = (mailboxId: string, folderId: string) =>
  listWhere({ mailboxId: { eq: mailboxId }, folder: { eq: folderId } });

export function useFolderMessages(mailboxId: string, folderId: string, enabled: boolean) {
  return useQuery({
    queryKey: folderKey(mailboxId, folderId),
    queryFn: () => listFiled(mailboxId, folderId),
    enabled: enabled && !!mailboxId && !!folderId,
    refetchOnMount: 'always',
  });
}
