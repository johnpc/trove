import { createOrTrim } from './pullNew';
import type { MailProvider, MailboxRow, Store } from './types';

/** Mail can arrive straight into a folder: a provider rule files it and it
 * never passes through the inbox. Each folder keeps its own cursor, so this
 * pulls only what is new there, and every row lands already filed (`folder`
 * and `remoteFolder` both set — nothing to push back). */
export async function pullFolders(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  known: Set<string>,
) {
  const have = await store.existingExternalIds(mailbox.id);
  for (const folder of await store.folderRows(mailbox.id)) {
    const { messages, cursor } = await provider.pullFolder(folder.externalId, folder.syncCursor);
    for (const m of messages) {
      if (have.has(m.externalId)) continue;
      await createOrTrim(
        store,
        mailbox,
        { ...m, folder: folder.externalId },
        known.has(m.fromAddress),
      );
      have.add(m.externalId);
    }
    await store.updateFolderCursor(folder.id, cursor);
  }
}
