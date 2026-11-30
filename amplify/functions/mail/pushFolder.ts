import type { MailProvider, MessageRow, Store } from './types';

const key = (r: MessageRow) => `${r.remoteFolder ?? ''}\u0000${r.folder ?? ''}`;
const ids = (rows: MessageRow[]) => rows.map((r) => r.id);

/** Rows whose folder differs from what the provider has, batched per (from → to).
 * Archived rows are the archive's business, not a folder's. */
function pending(rows: MessageRow[]): MessageRow[][] {
  const changed = rows.filter(
    (r) => !r.archivedAt && (r.folder ?? null) !== (r.remoteFolder ?? null),
  );
  const groups = new Map<string, MessageRow[]>();
  for (const r of changed) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  return [...groups.values()];
}

/** One batch at the provider. A target it refuses (deleted or renamed there)
 * sends the mail home instead of failing this sync forever. */
async function moveBatch(batch: MessageRow[], provider: MailProvider, store: Store) {
  const to = batch[0].folder ?? null;
  try {
    await provider.move(
      batch.map((r) => r.externalId as string),
      batch[0].remoteFolder ?? null,
      to,
    );
  } catch {
    // The source is gone too (a folder renamed at the provider): nothing to move
    // from; the rows stay in the inbox here and the provider keeps its copy.
    return store.unfile(ids(batch));
  }
  await store.markRemoteFolder(ids(batch), to);
}

/** Where the user filed a message reaches the provider once; `remoteFolder`
 * records what was pushed. */
export async function pushFolder(rows: MessageRow[], provider: MailProvider, store: Store) {
  for (const batch of pending(rows)) await moveBatch(batch, provider, store);
}
