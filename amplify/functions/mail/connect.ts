import { allPages } from './data';
import { makeStore, type Client } from './store';
import type { GoogleApp } from './gmailAuth';
import type { SecretInput, SecretRow } from './handlers';
import { providerFor } from './providerFor';
import { syncMailbox } from './sync';
import type { MailboxRow } from './types';

const errorsOf = (r: { errors?: readonly { message: string }[] }) =>
  r.errors?.map((e) => e.message).join('; ');

/** The user's existing mailbox for this address, if they are reconnecting.
 * Through the owner index: a filtered list is a scan that applies its limit
 * before the filter, and would have missed it. */
async function existingMailbox(client: Client, owner: string, address: string) {
  const mine = await allPages(
    () => client.models.Mailbox.listMailboxByOwner({ owner }, { limit: 100 }),
    (nextToken) => client.models.Mailbox.listMailboxByOwner({ owner }, { limit: 100, nextToken }),
  );
  return mine.find((m) => m.address === address) ?? null;
}

/** New credentials for a reconnected mailbox replace the stored ones. */
async function upsertSecret(
  client: Client,
  priorMailboxId: string | null,
  input: SecretInput & { mailboxId: string; owner: string; provider: 'GMAIL' | 'IMAP' },
) {
  const prior = priorMailboxId
    ? (
        await client.models.MailboxSecret.listMailboxSecretByMailboxId({
          mailboxId: priorMailboxId,
        })
      ).data[0]
    : null;
  const sec = prior
    ? await client.models.MailboxSecret.update({ id: prior.id, ...input })
    : await client.models.MailboxSecret.create(input);
  if (!sec.data) throw new Error(errorsOf(sec) || 'secret create failed');
  return sec.data;
}

/** The first pull. One that fails (an account with mail disabled, a bad
 * password) leaves the mailbox in ERROR with the reason on it — the person
 * sees that on the mailbox's own page, and can remove it. Thrown, the error
 * was a wall of JSON in a toast and nothing to do about it. */
async function firstPull(client: Client, row: MailboxRow, sec: SecretRow, google: GoogleApp) {
  try {
    await syncMailbox(row, await providerFor(sec, google), makeStore(client));
  } catch {
    /* recorded on the mailbox by syncMailbox */
  }
}

/** Creates the Mailbox + its secret for a user and runs the first pull. An
 * address already connected is RECONNECTED instead: same mailbox, same mail,
 * new credentials (and, for Gmail, new scopes). */
export async function connectMailbox(
  client: Client,
  owner: string,
  mailbox: { provider: 'GMAIL' | 'IMAP'; address: string; displayName: string },
  secret: SecretInput,
  google: GoogleApp,
) {
  const prior = await existingMailbox(client, owner, mailbox.address);
  const created = prior
    ? await client.models.Mailbox.update({
        id: prior.id,
        syncStatus: 'CONNECTING',
        syncError: null,
      })
    : await client.models.Mailbox.create({ ...mailbox, owner, syncStatus: 'CONNECTING' });
  if (!created.data) throw new Error(errorsOf(created) || 'mailbox create failed');
  const sec = await upsertSecret(client, prior?.id ?? null, {
    mailboxId: created.data.id,
    owner,
    provider: mailbox.provider,
    ...secret,
  });
  const row: MailboxRow = {
    id: created.data.id,
    owner,
    provider: mailbox.provider,
    syncCursor: prior?.syncCursor ?? null,
  };
  await firstPull(client, row, sec, google);
  const fresh = await client.models.Mailbox.get({ id: created.data.id });
  return fresh.data ?? created.data;
}
