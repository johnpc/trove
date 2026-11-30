import type { MailProvider, MailboxRow, Store } from './types';

/** Reading the Sent folder costs a request per message; people one has written
 * to change slowly. Once an hour is plenty, and never ahead of the inbox pull. */
const KNOWN_SENDERS_EVERY_MS = 60 * 60_000;

export async function refreshKnownSenders(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  now: Date,
) {
  const known = await store.knownSenderAddresses(mailbox.owner);
  const last = mailbox.knownSendersAt ? Date.parse(mailbox.knownSendersAt) : 0;
  if (now.getTime() - last < KNOWN_SENDERS_EVERY_MS) return known;
  for (const r of await provider.sentRecipients()) {
    if (known.has(r.address)) continue;
    await store.upsertKnownSender(mailbox.owner, r.address, r.name);
    known.add(r.address);
  }
  await store.updateMailbox(mailbox.id, {
    syncStatus: 'SYNCING',
    knownSendersAt: now.toISOString(),
  });
  return known;
}
