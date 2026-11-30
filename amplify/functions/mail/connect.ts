import { makeStore, type Client } from './store';
import type { GoogleApp } from './gmailAuth';
import { providerFor, type SecretInput } from './handlers';
import { syncMailbox } from './sync';
import type { MailboxRow } from './types';

const errorsOf = (r: { errors?: readonly { message: string }[] }) =>
  r.errors?.map((e) => e.message).join('; ');

/** Creates the Mailbox + its secret for a user and runs the first pull. */
export async function connectMailbox(
  client: Client,
  owner: string,
  mailbox: { provider: 'GMAIL' | 'IMAP'; address: string; displayName: string },
  secret: SecretInput,
  google: GoogleApp,
) {
  const created = await client.models.Mailbox.create({
    ...mailbox,
    owner,
    syncStatus: 'CONNECTING',
  });
  if (!created.data) throw new Error(errorsOf(created) || 'mailbox create failed');
  const sec = await client.models.MailboxSecret.create({
    mailboxId: created.data.id,
    owner,
    provider: mailbox.provider,
    ...secret,
  });
  if (!sec.data) throw new Error(errorsOf(sec) || 'secret create failed');
  const row: MailboxRow = {
    id: created.data.id,
    owner,
    provider: mailbox.provider,
    syncCursor: null,
  };
  await syncMailbox(row, await providerFor(sec.data, google), makeStore(client));
  const fresh = await client.models.Mailbox.get({ id: created.data.id });
  return fresh.data ?? created.data;
}
