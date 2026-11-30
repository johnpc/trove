import type { MailProvider, MessageRow, Store } from './types';

const key = (r: MessageRow) => `${r.remoteFolder ?? ''}\u0000${r.folder ?? ''}`;

/** Where the user filed a message reaches the provider once; `remoteFolder`
 * records what was pushed. Moves are batched per (from → to) pair. Archived
 * rows are the archive's business, not a folder's. */
export async function pushFolder(rows: MessageRow[], provider: MailProvider, store: Store) {
  const changed = rows.filter(
    (r) => !r.archivedAt && (r.folder ?? null) !== (r.remoteFolder ?? null),
  );
  const groups = new Map<string, MessageRow[]>();
  for (const r of changed) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  for (const batch of groups.values()) {
    const to = batch[0].folder ?? null;
    await provider.move(
      batch.map((r) => r.externalId as string),
      batch[0].remoteFolder ?? null,
      to,
    );
    await store.markRemoteFolder(
      batch.map((r) => r.id),
      to,
    );
  }
}
