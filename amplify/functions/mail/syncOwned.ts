import type { GoogleApp } from './gmailAuth';
import { syncOne, type SecretRow } from './handlers';
import type { FreshMail } from './fresh';
import { ownedMailboxes } from './ownedMailboxes';
import type { Client } from './store';

/** A person pulled to refresh: their mailboxes, synced now, in turn. The
 * scheduled pass does the same for everyone every quarter hour; this is how
 * mail arrives the moment someone asks. A mailbox the schedule has mid-pull
 * sits this one out (busy.ts), and a demo mailbox has no provider to ask.
 * Hands back what arrived, so the caller can say how many. */
export async function syncOwned(
  client: Client,
  google: GoogleApp,
  owner: string,
  log: (s: string) => void = console.log,
): Promise<FreshMail[]> {
  const fresh: FreshMail[] = [];
  for (const mailbox of await ownedMailboxes<{ id: string }>(client, owner)) {
    const secret = (
      await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId: mailbox.id })
    ).data[0] as SecretRow | undefined;
    if (!secret) continue;
    fresh.push(...(await syncOne(client, google, secret, log)));
  }
  return fresh;
}
