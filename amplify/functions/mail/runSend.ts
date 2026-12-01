/** The sendMail job: owner check, provider send, recipients remembered. */

import { ownedMailbox } from './ownedMailbox';
import { audienceOf } from './audience';
import type { MailFile } from './outgoing';
import { toMime, type MailSender } from './send';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
export interface SendArgs {
  mailboxId: string;
  to: string;
  cc?: string | null;
  bcc?: string | null;
  /** JSON text naming the files put under outgoing/ (outgoing.ts). */
  attachments?: string | null;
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
  /** The bytes of the files the draft attached, and their removal once sent. */
  files?: {
    fetch(text: string | null | undefined): Promise<MailFile[]>;
    drop(text: string | null | undefined): Promise<void>;
  };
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
    attachments: (await deps.files?.fetch(args.attachments)) ?? [],
  };
  const sender = await deps.sender();
  await sender.send(msg, await toMime(msg));
  await deps.files?.drop(args.attachments);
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
