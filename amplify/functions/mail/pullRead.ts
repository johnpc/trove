import type { MailProvider, MessageRow, Store } from './types';

/** Reading a message in Gmail or Apple Mail clears Trove's unread bar too. Only
 * rows with nothing of ours pending (`read === remoteRead`) listen; a local
 * decision not yet pushed always wins. Only the inbox is compared: that is the
 * only list the provider is asked about. */
export async function pullRead(rows: MessageRow[], provider: MailProvider, store: Store) {
  const listening = rows.filter(
    (r) => !r.archivedAt && !r.folder && r.read != null && r.read === r.remoteRead,
  );
  if (listening.length === 0) return;
  const remote = await provider.inboxReadStates();
  for (const read of [true, false]) {
    const ids = listening
      .filter((r) => remote.get(r.externalId as string) === read && r.read !== read)
      .map((r) => r.id);
    if (ids.length) await store.setRead(ids, read);
  }
}
