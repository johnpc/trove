import type { IncomingMessage, MailProvider, MailboxRow, Store } from './types';

/** What the provider has that we do not, stored; the cursor to resume from. */
export async function pullNew(
  mailbox: MailboxRow,
  provider: MailProvider,
  store: Store,
  known: Set<string>,
) {
  const have = await store.existingExternalIds(mailbox.id);
  const { messages, cursor } = await provider.pullInbox(mailbox.syncCursor, have);
  for (const m of messages) {
    if (have.has(m.externalId)) continue;
    await createOrTrim(store, mailbox, m, known.has(m.fromAddress));
    have.add(m.externalId);
  }
  return cursor;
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
    await store.createMessage(mailbox, m, kept);
  } catch {
    await store.createMessage(
      mailbox,
      { ...m, bodyHtml: null, body: m.body.slice(0, 50_000) },
      kept,
    );
  }
}
