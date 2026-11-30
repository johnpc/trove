/** The sendMail job: owner check, provider send, recipients remembered. */
import { fail } from './data';
import { recipientsOf, type MailSender } from './send';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
export interface SendArgs {
  mailboxId: string;
  to: string;
  subject: string;
  body: string;
  inReplyTo?: string | null;
}
/** The slice of the data client sending needs; tests fake it. */
export interface SendClient {
  models: {
    Mailbox: {
      get(input: {
        id: string;
      }): Reply<{ owner?: string | null; displayName: string; address: string } | null>;
    };
  };
}
export interface SendDeps {
  /** The sender for the mailbox (built from its stored credentials). */
  sender: MailSender;
  /** Remember someone the user wrote to. */
  noteRecipient(owner: string, address: string, name: string | null): Promise<void>;
}

/** Send from the caller's mailbox, then note the recipients as people they have
 * written to, so their replies are kept by default. */
export async function runSend(
  client: SendClient,
  owner: string,
  args: SendArgs,
  deps: SendDeps,
): Promise<boolean> {
  const mb = await client.models.Mailbox.get({ id: args.mailboxId });
  fail(mb.errors);
  if (!mb.data || mb.data.owner !== owner) throw new Error('Mailbox not found');
  const to = recipientsOf(args.to);
  await deps.sender.send({
    from: { name: mb.data.displayName, address: mb.data.address },
    to,
    subject: args.subject,
    body: args.body,
    inReplyTo: args.inReplyTo ?? null,
  });
  for (const r of to) await deps.noteRecipient(owner, r.address, r.name);
  return true;
}
