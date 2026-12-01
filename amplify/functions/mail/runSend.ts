/** The sendMail job: owner check, provider send, recipients remembered. */

import { ownedMailbox } from './ownedMailbox';
import { recipientsOf, toMime, type MailSender } from './send';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
export interface SendArgs {
  mailboxId: string;
  to: string;
  cc?: string | null;
  subject: string;
  body: string;
  inReplyTo?: string | null;
  /** The quoted message's References plus its Message-ID. */
  references?: string | null;
  /** Gmail: the thread the reply joins. */
  threadId?: string | null;
}
/** The slice of the data client sending needs; tests fake it. */
export interface SendClient {
  models: {
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Reply<{ id: string; displayName: string; address: string }[]>;
    };
  };
}
export interface SendDeps {
  /** Builds the sender from the mailbox's stored credentials. Called ONLY after
   * the owner check passes, so a stranger's mailboxId never reaches a secret. */
  sender(): Promise<MailSender>;
  /** Remember someone the user wrote to. */
  noteRecipient(owner: string, address: string, name: string | null): Promise<void>;
}

/** Each address once (a Cc repeated, or in To as well, would be delivered twice). */
const dedupe = <T extends { address: string }>(list: T[]) =>
  list.filter((a, i) => list.findIndex((b) => b.address === a.address) === i);

/** Send from the caller's mailbox, then note the recipients as people they have
 * written to, so their replies are kept by default. */
export async function runSend(
  client: SendClient,
  owner: string,
  args: SendArgs,
  deps: SendDeps,
): Promise<boolean> {
  const mailbox = await ownedMailbox(client, owner, args.mailboxId);
  if (!mailbox) throw new Error('Mailbox not found');
  const to = dedupe(recipientsOf(args.to));
  const cc = dedupe(recipientsOf(args.cc ?? '', true)).filter(
    (c) => !to.some((t) => t.address === c.address),
  );
  const msg = {
    from: { name: mailbox.displayName, address: mailbox.address },
    to,
    cc,
    subject: args.subject,
    body: args.body,
    inReplyTo: args.inReplyTo ?? null,
    references: args.references ?? null,
  };
  const sender = await deps.sender();
  await sender.send(msg, await toMime(msg));
  for (const r of [...to, ...cc]) await deps.noteRecipient(owner, r.address, r.name);
  return true;
}

/** Remember new recipients once each; people already known stay as they are. */
export function rememberRecipients(
  known: Set<string>,
  upsert: (owner: string, address: string, name: string | null) => Promise<void>,
): SendDeps['noteRecipient'] {
  return async (owner, address, name) => {
    const key = address.toLowerCase();
    if (known.has(key)) return;
    known.add(key);
    await upsert(owner, address, name);
  };
}
