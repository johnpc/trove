import type { FreshMail } from './fresh';
import type { IncomingMessage, MailProvider, MailboxRow, Store } from './types';

/** What the provider has that we do not, stored; the cursor to resume from,
 * and what arrived (for the notifier). */
export async function pullNew(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  known: Set<string>,
): Promise<{ cursor: string; fresh: FreshMail[] }> {
  const have = await store.existingExternalIds(mailbox.id);
  const { messages, cursor } = await provider.pullInbox(mailbox.syncCursor, have);
  const fresh: FreshMail[] = [];
  for (const m of messages) {
    if (have.has(m.externalId)) continue;
    const kept = known.has(m.fromAddress);
    const id = await createOrTrim(store, mailbox, m, kept);
    have.add(m.externalId);
    if (id)
      fresh.push({
        id,
        owner: mailbox.owner,
        fromName: m.fromName,
        subject: m.subject,
        kept,
        read: m.read,
        receivedAt: m.receivedAt,
      });
  }
  return { cursor, fresh };
}

/** A row the table refuses (too large) is stored again without its HTML and
 * with the text cut, so one oversized message cannot wedge the whole mailbox. */
export async function createOrTrim(
  store: Store,
  mailbox: MailboxRow,
  m: IncomingMessage,
  kept: boolean,
) {
  try {
    return await store.createMessage(mailbox, m, kept);
  } catch {
    return store.createMessage(
      mailbox,
      { ...m, bodyHtml: null, body: m.body.slice(0, 50_000) },
      kept,
    );
  }
}
