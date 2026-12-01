/** The sendMail job: owner check, provider send, recipients remembered. */

import { ownedMailbox } from './ownedMailbox';
import { recipientsOf, toMime, type MailSender } from './send';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
export interface SendArgs {
  mailboxId: string;
  to: string;
  cc?: string | null;
  bcc?: string | null;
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

/** Who the message actually goes to: each address once, and nobody on two
 * lines — a person in To is not Cc'd, and nobody already named is blind-copied. */
export function audienceOf(args: Pick<SendArgs, 'to' | 'cc' | 'bcc'>) {
  const to = dedupe(recipientsOf(args.to));
  const fresh = (seen: { address: string }[], line: string | null | undefined) =>
    dedupe(recipientsOf(line ?? '', true)).filter(
      (c) => !seen.some((s) => s.address === c.address),
    );
  const cc = fresh(to, args.cc);
  return { to, cc, bcc: fresh([...to, ...cc], args.bcc) };
}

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
  const { to, cc, bcc } = audienceOf(args);
  const msg = {
    from: { name: mailbox.displayName, address: mailbox.address },
    to,
    cc,
    bcc,
    subject: args.subject,
    body: args.body,
    inReplyTo: args.inReplyTo ?? null,
    references: args.references ?? null,
  };
  const sender = await deps.sender();
  await sender.send(msg, await toMime(msg));
  for (const r of [...to, ...cc, ...bcc]) await deps.noteRecipient(owner, r.address, r.name);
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
