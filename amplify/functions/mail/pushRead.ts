import type { MailProvider, MessageRow, Store } from './types';

/** Read / unread the user set here (open, "mark unread") reaches the provider
 * once; `remoteRead` records what was pushed. Rows never synced stay untouched. */
export async function pushRead(rows: MessageRow[], provider: MailProvider, store: Store) {
  const changed = rows.filter(
    (r) => r.read != null && r.remoteRead != null && r.read !== r.remoteRead,
  );
  for (const read of [true, false]) {
    const batch = changed.filter((r) => r.read === read);
    if (!batch.length) continue;
    await provider.markRead(
      batch.map((r) => r.externalId as string),
      read,
    );
    await store.markRemoteRead(
      batch.map((r) => r.id),
      read,
    );
  }
}
