import { makeStore, type Client } from './store';
import { gmailProvider } from './gmail';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { imapProvider } from './imap';
import { openImap } from './imapSession';
import { syncMailbox } from './sync';
import type { MailboxRow, MailProvider } from './types';

/** Provider credentials as stored in MailboxSecret (function-only model). */
export interface SecretRow {
  mailboxId: string;
  owner: string;
  provider: 'GMAIL' | 'IMAP' | null;
  refreshToken?: string | null;
  imapHost?: string | null;
  imapPort?: number | null;
  imapUser?: string | null;
  imapPassword?: string | null;
}
export type SecretInput = Pick<
  SecretRow,
  'refreshToken' | 'imapHost' | 'imapPort' | 'imapUser' | 'imapPassword'
>;

/** Builds the provider for a mailbox from its stored credentials. */
export async function providerFor(secret: SecretRow, google: GoogleApp): Promise<MailProvider> {
  if (secret.provider === 'GMAIL' && secret.refreshToken) {
    return gmailProvider(await refreshAccessToken(google, secret.refreshToken));
  }
  if (secret.provider === 'IMAP' && secret.imapHost && secret.imapUser && secret.imapPassword) {
    const acct = {
      host: secret.imapHost,
      port: secret.imapPort ?? 993,
      username: secret.imapUser,
      password: secret.imapPassword,
    };
    return imapProvider(() => openImap(acct));
  }
  throw new Error(`mailbox ${secret.mailboxId}: incomplete credentials`);
}

/** The owner stamp Amplify's owner rule compares against: `sub::username`. */
export const ownerOf = (identity: { sub: string; username: string }) =>
  `${identity.sub}::${identity.username}`;

/** Every connected mailbox, synced in turn; one failure never blocks the rest. */
export async function syncAll(
  client: Client,
  google: GoogleApp,
  log: (s: string) => void = console.log,
): Promise<void> {
  const secrets = await client.models.MailboxSecret.list({ limit: 500 });
  for (const secret of secrets.data) {
    const mb = await client.models.Mailbox.get({ id: secret.mailboxId });
    const provider = mb.data?.provider;
    if (!mb.data || (provider !== 'GMAIL' && provider !== 'IMAP')) continue;
    const row: MailboxRow = {
      id: mb.data.id,
      owner: secret.owner,
      provider,
      syncCursor: mb.data.syncCursor ?? null,
    };
    try {
      await syncMailbox(row, await providerFor(secret, google), makeStore(client));
      log(`synced ${provider} ${row.id}`);
    } catch (e) {
      log(`sync failed ${row.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
