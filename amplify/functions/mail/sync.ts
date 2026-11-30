import { pushFolder } from './pushFolder';
import { RateLimited } from './gmailTypes';
import { pullFolders } from './pullFolders';
import { pullNew } from './pullNew';
import { pullRead } from './pullRead';
import { pushRead } from './pushRead';
import type { MailProvider, MailboxRow, Store } from './types';

/** One sync pass for one mailbox: pull what is new, keep mail from people the
 * user has written to, then push the user's archive / restore decisions back.
 * Every step is idempotent, so a crash mid-way just repeats work next time. */
export async function syncMailbox(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  log: (s: string) => void = console.log,
): Promise<void> {
  await store.updateMailbox(mailbox.id, { syncStatus: 'SYNCING' });
  try {
    const known = await refreshKnownSenders(mailbox, provider, store);
    await store.replaceFolders(mailbox, await provider.folders());
    await dropDuplicates(mailbox, store);
    const cursor = await pullNew(mailbox, provider, store, known);
    // What was pulled is in; nothing below may make us pull it again.
    await store.updateMailbox(mailbox.id, { syncCursor: cursor, syncStatus: 'SYNCING' });
    await pullFolders(mailbox, provider, store, known, log);
    await pushDecisions(mailbox, provider, store);
    await store.updateMailbox(mailbox.id, {
      syncCursor: cursor,
      lastSyncedAt: new Date().toISOString(),
      syncStatus: 'READY',
      syncError: null,
    });
  } catch (e) {
    // The mailbox is fine, the provider is busy: stay READY and come back.
    if (e instanceof RateLimited) {
      await store.updateMailbox(mailbox.id, { syncStatus: 'READY', syncError: null });
      throw e;
    }
    const message = e instanceof Error ? e.message : String(e);
    await store.updateMailbox(mailbox.id, {
      syncStatus: 'ERROR',
      syncError: message.slice(0, 500),
    });
    throw e;
  }
}

/** Two syncs overlapping once (connect + schedule) can insert the same message
 * twice; keep the first row per external id and drop the rest. */
export async function dropDuplicates(mailbox: MailboxRow, store: Store) {
  const seen = new Set<string>();
  const extra: string[] = [];
  for (const r of await store.listMessages(mailbox.id)) {
    if (!r.externalId) continue;
    if (seen.has(r.externalId)) extra.push(r.id);
    else seen.add(r.externalId);
  }
  if (extra.length) await store.deleteMessages(extra);
}

async function refreshKnownSenders(mailbox: MailboxRow, provider: MailProvider, store: Store) {
  const known = await store.knownSenderAddresses(mailbox.owner);
  for (const r of await provider.sentRecipients()) {
    if (known.has(r.address)) continue;
    await store.upsertKnownSender(mailbox.owner, r.address, r.name);
    known.add(r.address);
  }
  return known;
}

/** Local truth wins: what the user archived leaves the provider's inbox, what
 * they restored (undo) comes back. `remoteArchived` records what was pushed. */
export async function pushDecisions(mailbox: MailboxRow, provider: MailProvider, store: Store) {
  const rows = (await store.listMessages(mailbox.id)).filter((r) => r.externalId);
  // Read first: it must find the message where the provider still has it.
  await pushRead(rows, provider, store);
  const toArchive = rows.filter((r) => r.archivedAt && r.remoteArchived !== true);
  const toRestore = rows.filter((r) => !r.archivedAt && r.remoteArchived === true);
  if (toArchive.length) {
    await provider.archive(toArchive.map((r) => r.externalId as string));
    await store.markRemote(
      toArchive.map((r) => r.id),
      true,
    );
  }
  if (toRestore.length) {
    await provider.restore(toRestore.map((r) => r.externalId as string));
    await store.markRemote(
      toRestore.map((r) => r.id),
      false,
    );
  }
  await pushFolder(rows, provider, store);
  // Ours pushed; now what the provider knows that we do not.
  await pullRead(rows, provider, store);
}
