import { allPages } from './data';
import { makeStore, type Client } from './store';
import { RateLimited } from './gmailTypes';
import { skipReason } from './busy';
import type { GoogleApp } from './gmailAuth';
import { providerFor } from './providerFor';
import { openOrRecord } from './openOrRecord';
import { describeError } from './plainError';
import { syncMailbox } from './sync';
import type { FreshMail } from './fresh';
import type { MailboxRow } from './types';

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

/** The owner stamp Amplify's owner rule compares against: `sub::username`. */
export const ownerOf = (identity: { sub: string; username: string }) =>
  `${identity.sub}::${identity.username}`;

/** Every connected mailbox, synced in turn; one failure never blocks the rest.
 * Hands back what arrived, for the notifier to tell people about. */
export async function syncAll(
  client: Client,
  google: GoogleApp,
  log: (s: string) => void = console.log,
): Promise<FreshMail[]> {
  const secrets = await allPages(
    () => client.models.MailboxSecret.list({ limit: 500 }),
    (nextToken) => client.models.MailboxSecret.list({ limit: 500, nextToken }),
  );
  const fresh: FreshMail[] = [];
  for (const secret of secrets) fresh.push(...(await syncOne(client, google, secret, log)));
  return fresh;
}

/** One mailbox's turn: skipped while another run has it or while it cools off
 * after a failure, otherwise synced; a failure is logged and the loop moves on.
 * Rate-limited is not broken. (Also a person's own mailboxes, on demand: syncOwned.) */
export async function syncOne(
  client: Client,
  google: GoogleApp,
  secret: SecretRow,
  log: (s: string) => void,
): Promise<FreshMail[]> {
  const mb = await client.models.Mailbox.get({ id: secret.mailboxId });
  const provider = mb.data?.provider;
  if (!mb.data || (provider !== 'GMAIL' && provider !== 'IMAP')) return [];
  const skip = skipReason(mb.data);
  if (skip) {
    log(`skipped ${skip} ${provider} ${mb.data.id}`);
    return [];
  }
  const row: MailboxRow = {
    id: mb.data.id,
    owner: secret.owner,
    provider,
    syncCursor: mb.data.syncCursor ?? null,
    knownSendersAt: mb.data.knownSendersAt ?? null,
  };
  const store = makeStore(client);
  try {
    const mail = await openOrRecord(() => providerFor(secret, google), store, row.id, log);
    const fresh = await syncMailbox(row, mail, store, log);
    log(`synced ${provider} ${row.id}`);
    return fresh;
  } catch (e) {
    if (e instanceof RateLimited) log(`rate-limited ${provider} ${row.id}, retrying next tick`);
    else log(`sync failed ${row.id}: ${describeError(e instanceof Error ? e : String(e))}`);
    return [];
  }
}
