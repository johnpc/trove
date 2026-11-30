import { makeStore, type Client } from './store';
import { gmailProvider } from './gmail';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { RateLimited } from './gmailTypes';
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

const BUSY_FOR_MS = 5 * 60_000;

/** A mailbox another run is syncing right now (connect's first pull, or a
 * previous tick still going). A stale "busy" (crash) clears after 5 minutes. */
export function isBusy(
  mb: { syncStatus?: string | null; updatedAt?: string | null },
  now = Date.now(),
): boolean {
  const busy = mb.syncStatus === 'CONNECTING' || mb.syncStatus === 'SYNCING';
  return busy && now - new Date(mb.updatedAt ?? 0).getTime() < BUSY_FOR_MS;
}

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
    if (isBusy(mb.data)) {
      log(`skipped busy ${provider} ${mb.data.id}`);
      continue;
    }
    const row: MailboxRow = {
      id: mb.data.id,
      owner: secret.owner,
      provider,
      syncCursor: mb.data.syncCursor ?? null,
    };
    try {
      await syncMailbox(row, await providerFor(secret, google), makeStore(client), log);
      log(`synced ${provider} ${row.id}`);
    } catch (e) {
      // Rate-limited is not broken: say so and leave the mailbox READY.
      if (e instanceof RateLimited) {
        log(`rate-limited ${provider} ${row.id}, retrying next tick`);
        continue;
      }
      log(`sync failed ${row.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
