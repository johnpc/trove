import { cachedStore } from './cachedStore';
import { dropDuplicates } from './dedupe';
import { fillAttachments } from './fillAttachments';
import { pushBatches } from './pushBatches';
import { pushFolder } from './pushFolder';
import { RateLimited } from './gmailTypes';
import { pullFolders } from './pullFolders';
import { refreshKnownSenders } from './knownSenders';
import { pullNew } from './pullNew';
import { pullRead } from './pullRead';
import { pushRead } from './pushRead';
import type { FreshMail } from './fresh';
import type { MailProvider, MailboxRow, Store } from './types';

/** One sync pass for one mailbox: pull what is new, keep mail from people the
 * user has written to, then push the user's archive / restore decisions back.
 * Every step is idempotent, so a crash mid-way just repeats work next time. */
export async function syncMailbox(
  mailbox: MailboxRow,
  provider: MailProvider,
  rawStore: Store,
  log: (s: string) => void = console.log,
): Promise<FreshMail[]> {
  const store = cachedStore(rawStore);
  await store.updateMailbox(mailbox.id, { syncStatus: 'SYNCING' });
  try {
    const known = await refreshKnownSenders(mailbox, provider, store, new Date());
    await store.replaceFolders(mailbox, await provider.folders());
    await dropDuplicates(mailbox, store);
    const { cursor, fresh } = await pullNew(mailbox, provider, store, known);
    // What was pulled is in; nothing below may make us pull it again. (A
    // cursor that did not move has nothing to save, and most ticks it does not.)
    if (cursor !== mailbox.syncCursor)
      await store.updateMailbox(mailbox.id, { syncCursor: cursor, syncStatus: 'SYNCING' });
    await pullFolders(mailbox, provider, store, known, log);
    await pushDecisions(mailbox, provider, store);
    // Rows from before bodies had their own table: a few per pass, until none.
    const moved = await store.splitBodies(mailbox.id, 40);
    if (moved) log(`moved ${moved} bodies off Message rows`);
    // Rows from before attachments were kept: a few per pass, until none.
    const filled = await fillAttachments(mailbox, provider, store, 25);
    if (filled) log(`looked up attachments on ${filled} rows`);
    await store.updateMailbox(mailbox.id, {
      syncCursor: cursor,
      lastSyncedAt: new Date().toISOString(),
      syncStatus: 'READY',
      syncError: null,
    });
    // A mailbox's first pull is an import of what was already there, not news.
    return mailbox.syncCursor ? fresh : [];
  } catch (e) {
    // The mailbox is fine, the provider is busy: stay READY and come back.
    if (e instanceof RateLimited) {
      await store.updateMailbox(mailbox.id, { syncStatus: 'READY', syncError: null });
      throw e;
    }
    const message = plainError(e instanceof Error ? e.message : String(e));
    // Recording the failure must not hide it: if even this write fails (the
    // table or the schema is the problem), the original error still travels.
    await store
      .updateMailbox(mailbox.id, { syncStatus: 'ERROR', syncError: message.slice(0, 500) })
      .catch((also) => log(`could not record the failure: ${String(also)}`));
    throw e;
  }
}

/** A provider's error as a sentence. Gmail answers with a JSON body whose
 * `error.message` is the one line worth keeping ("Mail service not enabled"). */
export function plainError(message: string): string {
  const json = message.indexOf('{');
  if (json < 0) return message;
  const inner = message.slice(json).match(/"message"\s*:\s*"([^"]+)"/);
  return inner ? `${message.slice(0, json).trim()} ${inner[1]}`.trim() : message;
}

/** Local truth wins: what the user archived leaves the provider's inbox, what
 * they restored (undo) comes back. `remoteArchived` records what was pushed. */
export async function pushDecisions(mailbox: MailboxRow, provider: MailProvider, store: Store) {
  const rows = (await store.listMessages(mailbox.id)).filter((r) => r.externalId);
  // Read first: it must find the message where the provider still has it.
  await pushRead(rows, provider, store);
  const toArchive = rows.filter((r) => r.archivedAt && r.remoteArchived !== true);
  const toRestore = rows.filter((r) => !r.archivedAt && r.remoteArchived === true);
  await pushBatches(
    toArchive,
    (ids) => provider.archive(ids),
    (ids) => store.markRemote(ids, true),
  );
  await pushBatches(
    toRestore,
    (ids) => provider.restore(ids),
    (ids) => store.markRemote(ids, false),
  );
  await pushFolder(rows, provider, store);
  // Ours pushed; now what the provider knows that we do not.
  await pullRead(rows, provider, store);
}
