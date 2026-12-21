import type { GoogleApp } from './gmailAuth';
import type { SecretRow } from './handlers';
import { providerFor } from './providerFor';
import type { MailProvider } from './types';

type Reply<T> = Promise<{ data: T }>;
/** The two reads this needs; the data client has them, tests fake them. */
export interface ProviderLookup {
  models: {
    Mailbox: { get(input: { id: string }): Reply<{ provider?: string | null } | null> };
    MailboxSecret: {
      listMailboxSecretByMailboxId(key: { mailboxId: string }): Reply<SecretRow[]>;
    };
  };
}

/** The connected provider behind a mailbox, or null for a demo one (or one
 * whose credentials are gone). */
export async function providerOf(
  client: ProviderLookup,
  mailboxId: string,
  google: GoogleApp,
): Promise<MailProvider | null> {
  const mb = await client.models.Mailbox.get({ id: mailboxId });
  const kind = mb.data?.provider;
  if (kind !== 'GMAIL' && kind !== 'IMAP') return null;
  const secret = (await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId }))
    .data[0];
  return secret ? providerFor(secret, google) : null;
}
