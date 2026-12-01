/** Seed logic for the demo inbox: mailboxes → known senders → messages. */
import { client, USER } from './seedClient';
import { MAILBOXES, SENT_FOLDER } from './fixtures/mailboxes';
import { KNOWN_SENDERS } from './fixtures/knownSenders';
import { MESSAGES, type MessageFixture } from './fixtures/messages';

/** Wipe everything the signed-in user owns. A client may not DELETE rows of
 * these models (the read-only `owner` field rule turns every delete into "Not
 * Authorized"; seen live: three seeds, forty-six messages), so the purge is the
 * data side of `deleteAccount`, which the Lambda runs over IAM. The sign-in
 * stays: only the client's own deleteUser removes that. */
export async function clearAll(): Promise<void> {
  const { errors } = await client.mutations.deleteAccount(USER);
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
}

/** Mail from a known sender defaults to KEPT: the multiswipe never sweeps it. */
export function defaultKept(message: MessageFixture, knownAddresses: Set<string>): boolean {
  return knownAddresses.has(message.fromAddress.toLowerCase());
}

/** A mailbox's folders: Sent first (every mailbox has one), then its own. */
async function seedFolders(mailboxId: string, names: readonly string[]): Promise<void> {
  await client.models.Folder.create({ mailboxId, ...SENT_FOLDER }, USER);
  for (const name of names)
    await client.models.Folder.create({ mailboxId, externalId: name, name }, USER);
}

/** Create the demo mailboxes; returns fixture key → created id. */
export async function seedMailboxes(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  // A demo mailbox that already exists is reused: two seeds racing once left
  // "Personal" and "Work" twice each in the chips and the rail.
  const existing = (await client.models.Mailbox.list({ limit: 100 })).data;
  for (const m of MAILBOXES) {
    const prior = existing.find((x) => x.provider === 'DEMO' && x.address === m.address);
    if (prior) {
      ids.set(m.key, prior.id);
      continue;
    }
    const { data, errors } = await client.models.Mailbox.create(
      { provider: 'DEMO', address: m.address, displayName: m.displayName, color: m.color },
      USER,
    );
    if (!data) throw new Error(`Mailbox ${m.key} failed: ${errors?.[0]?.message}`);
    ids.set(m.key, data.id);
    await seedFolders(data.id, m.folders);
  }
  return ids;
}

async function seedKnownSenders(): Promise<Set<string>> {
  for (const s of KNOWN_SENDERS) {
    await client.models.KnownSender.create(
      { address: s.address, name: s.name, lastSentAt: s.lastSentAt },
      USER,
    );
  }
  return new Set(KNOWN_SENDERS.map((s) => s.address.toLowerCase()));
}

export async function seedMessages(
  mailboxIds: Map<string, string>,
  knownAddresses: Set<string>,
): Promise<number> {
  let created = 0;
  for (const msg of MESSAGES) {
    const mailboxId = mailboxIds.get(msg.mailbox);
    if (!mailboxId) throw new Error(`Unknown mailbox key ${msg.mailbox}`);
    const { mailbox: _mailbox, ...fields } = msg;
    // The body rides on the Message row here: a signed-in client may not create a
    // row with an id of its choosing (the owner rule answers "Unauthorized on
    // [id]"), so a MessageBody keyed by the message's id is the sync workers'
    // (IAM) to write. The message page reads Message.body when no body row
    // exists, and the demo mailboxes are small enough for the list to carry it.
    const { data, errors } = await client.models.Message.create(
      { ...fields, mailboxId, read: false, kept: defaultKept(msg, knownAddresses) },
      USER,
    );
    if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
    if (!data) continue;
    created += 1;
  }
  return created;
}

export async function seedInbox(): Promise<void> {
  const mailboxIds = await seedMailboxes();
  const known = await seedKnownSenders();
  const n = await seedMessages(mailboxIds, known);
  console.log(`Seeded ${mailboxIds.size} mailboxes, ${known.size} known senders, ${n} messages.`);
}
