import { RateLimited } from './gmailTypes';
import { createOrTrim } from './pullNew';
import type { MailProvider, MailboxRow, Store } from './types';

/** How many folders one sync pulls, never-pulled first. A mailbox with twenty
 * labels would otherwise spend a whole provider quota on its first run (seen
 * live against a real Gmail account); the rest follow on the next ticks, a few
 * minutes apart, and a backfill finishes within the hour or two. */
const FOLDERS_PER_SYNC = 1;

/** Mail can arrive straight into a folder: a provider rule files it and it
 * never passes through the inbox. Each folder keeps its own cursor, so this
 * pulls only what is new there, and every row lands already filed (`folder`
 * and `remoteFolder` both set — nothing to push back). One folder's failure
 * (quota, a folder deleted mid-run) leaves its cursor alone and the rest of the
 * sync intact: the next tick picks it up. */
export async function pullFolders(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  known: Set<string>,
  log: (s: string) => void = console.log,
) {
  const all = await store.folderRows(mailbox.id);
  // Least recently pulled first (never pulled = most due): every folder gets its turn.
  const due = [...all].sort((a, b) => (a.lastPulledAt ?? '').localeCompare(b.lastPulledAt ?? ''));
  const have = await store.existingExternalIds(mailbox.id);
  for (const folder of due.slice(0, FOLDERS_PER_SYNC)) {
    try {
      const { messages, cursor } = await provider.pullFolder(folder.externalId, folder.syncCursor);
      for (const m of messages) {
        if (have.has(m.externalId)) continue;
        const incoming = { ...m, folder: folder.externalId };
        await createOrTrim(store, mailbox, incoming, known.has(m.fromAddress));
        have.add(m.externalId);
      }
      await store.updateFolderCursor(folder.id, cursor, new Date().toISOString());
    } catch (e) {
      log(`folder ${folder.externalId}: ${e instanceof Error ? e.message : String(e)}`);
      // The provider is out of budget for now: the rest of this run would only
      // make it worse, and the mailbox stays healthy either way. Its turn was
      // never really taken, so it stays first in line.
      if (e instanceof RateLimited) return;
      // A folder that fails for its own reason (deleted mid-run, one message
      // the table refuses) keeps its cursor but loses its place at the front,
      // or being "most due" forever would starve every other folder.
      await store.touchFolder(folder.id, new Date().toISOString());
    }
  }
}
