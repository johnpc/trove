/** Seed logic for the demo inbox: mailboxes → known senders → messages. */
import { client, clearOneModel, USER } from './seedClient';
import { MAILBOXES, SENT_FOLDER } from './fixtures/mailboxes';
import { KNOWN_SENDERS } from './fixtures/knownSenders';
import { MESSAGES, type MessageFixture } from './fixtures/messages';

/** Wipe every model the signed-in user owns (children first). */
export async function clearAll(): Promise<void> {
  await clearOneModel(client.models.MessageBody);
  await clearOneModel(client.models.Message);
  await clearOneModel(client.models.Folder);
  await clearOneModel(client.models.KnownSender);
  await clearOneModel(client.models.Mailbox);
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
    const { mailbox: _mailbox, body, bodyHtml, ...fields } = msg;
    const { data } = await client.models.Message.create(
      { ...fields, body: '', mailboxId, read: false, kept: defaultKept(msg, knownAddresses) },
      USER,
    );
    if (!data) continue;
    await client.models.MessageBody.create({ id: data.id, body, bodyHtml: bodyHtml ?? null }, USER);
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
