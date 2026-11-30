import type { MailProvider, MessagePlace, MessageRow, Store } from './types';

const placeOf = (r: MessageRow): MessagePlace => ({
  archived: r.remoteArchived === true,
  folder: r.remoteFolder ?? null,
});
const key = (r: MessageRow) => `${r.read}|${placeOf(r).archived}|${placeOf(r).folder ?? ''}`;
const ids = (rows: MessageRow[]) => rows.map((r) => r.id);

/** Rows synced before `remoteRead` existed are stamped with what they have:
 * the provider agreed with it at ingest, so nothing is pushed. */
async function backfill(rows: MessageRow[], store: Store) {
  const legacy = rows.filter((r) => r.remoteRead == null && r.read != null);
  for (const read of [true, false]) {
    const batch = legacy.filter((r) => r.read === read);
    if (batch.length) await store.markRemoteRead(ids(batch), read);
  }
}

/** Rows whose local read state differs from what the provider last showed,
 * batched by direction and by where the provider holds them. */
function pending(rows: MessageRow[]): MessageRow[][] {
  const changed = rows.filter(
    (r) => r.read != null && r.remoteRead != null && r.read !== r.remoteRead,
  );
  const groups = new Map<string, MessageRow[]>();
  for (const r of changed) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  return [...groups.values()];
}

/** Read / unread the user set here (open, "mark unread") reaches the provider
 * once; `remoteRead` records what was pushed. */
export async function pushRead(rows: MessageRow[], provider: MailProvider, store: Store) {
  await backfill(rows, store);
  for (const batch of pending(rows)) {
    const read = batch[0].read === true;
    const externalIds = batch.map((r) => r.externalId as string);
    await provider.markRead(externalIds, read, placeOf(batch[0]));
    await store.markRemoteRead(ids(batch), read);
  }
}
