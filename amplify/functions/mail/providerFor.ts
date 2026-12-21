import { gmailProvider } from './gmail';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { imapProvider } from './imap';
import { openImap } from './imapSession';
import type { SecretRow } from './handlers';
import type { MailProvider } from './types';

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
