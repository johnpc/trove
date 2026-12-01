import type { MailProvider, MailboxRow, MessageRow, Store } from './types';

const place = (r: MessageRow) => ({
  archived: r.remoteArchived === true,
  folder: r.remoteFolder ?? null,
});

/** Rows synced before attachments were kept have null there. A few per pass
 * are looked up at the provider — the inbox first, the archive after — and
 * stamped ("[]" when there are none), so every row is asked about once. */
export async function fillAttachments(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  limit: number,
): Promise<number> {
  const missing = (await store.listMessages(mailbox.id))
    .filter((r) => r.attachments == null && r.externalId)
    .sort((a, b) => Number(!!a.archivedAt) - Number(!!b.archivedAt))
    .slice(0, limit);
  if (!missing.length) return 0;
  const found = await provider.attachmentsOf(
    missing.map((r) => ({ externalId: r.externalId as string, place: place(r) })),
  );
  for (const r of missing)
    await store.setAttachments(r.id, found.get(r.externalId as string) ?? '[]');
  return missing.length;
}
