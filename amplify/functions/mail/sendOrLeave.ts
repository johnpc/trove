import type { GoogleApp } from './gmailAuth';
import { fail } from './data';
import type { SecretRow } from './handlers';
import {
  rememberRecipients,
  runSend,
  type SendArgs,
  type SendClient,
  type SendDeps,
} from './runSend';
import type { FoundRow } from './searchHits';
import type { MailSender } from './send';
import { unsubscribeFrom, type UnsubscribeClient } from './unsubscribe';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
/** The slice of the data client both jobs need; tests fake it. */
export interface SendOrLeaveClient extends SendClient, UnsubscribeClient {
  models: SendClient['models'] &
    UnsubscribeClient['models'] & {
      MailboxSecret: {
        listMailboxSecretByMailboxId(key: { mailboxId: string }): Reply<SecretRow[]>;
      };
    };
}
export interface SendOrLeaveDeps {
  senderFor(
    secret: SecretRow | null,
    google: GoogleApp,
    threadId: string | null,
  ): Promise<MailSender>;
  post(url: string): Promise<void>;
  knownSenderAddresses(owner: string): Promise<Set<string>>;
  upsertKnownSender(owner: string, address: string, name: string | null): Promise<void>;
  /** attachmentUrl(messageId, part): a signed link to one file (attachmentUrl.ts). */
  attachment(owner: string, messageId: string, part: string): Promise<string>;
  /** messageHtmlUrl(messageId): a signed link to an oversized message's HTML (htmlUrl.ts). */
  html(owner: string, messageId: string): Promise<string | null>;
  /** The files a draft attached (outgoing.ts). */
  files?: SendDeps['files'];
  /** searchMail(query, mailboxId?): the provider's own search, as rows (search.ts). */
  search(owner: string, query: string, mailboxId: string | null): Promise<FoundRow[]>;
}

/** The mail-send Lambda's jobs, by field: `unsubscribe(messageId)` leaves a
 * list the way Mail does; `attachmentUrl(messageId, part)` hands back a link to
 * a file, `messageHtmlUrl(messageId)` one to a message's oversized HTML,
 * `searchMail(query, mailboxId?)` the provider's search as rows;
 * anything else is `sendMail(...)`. */
export async function sendOrLeave(
  field: string | undefined,
  args: Partial<SendArgs> & { messageId?: string; part?: string; query?: string },
  owner: string,
  client: SendOrLeaveClient,
  google: GoogleApp,
  deps: SendOrLeaveDeps,
): Promise<boolean | string | null | FoundRow[]> {
  const sender = async (mailboxId: string, threadId: string | null = null) => {
    const secrets = await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId });
    fail(secrets.errors);
    return deps.senderFor(secrets.data[0] ?? null, google, threadId);
  };
  if (field === 'searchMail') return deps.search(owner, args.query ?? '', args.mailboxId ?? null);
  if (field === 'attachmentUrl')
    return deps.attachment(owner, args.messageId ?? '', args.part ?? '');
  if (field === 'messageHtmlUrl') return deps.html(owner, args.messageId ?? '');
  if (field === 'unsubscribe')
    return unsubscribeFrom(client, owner, args.messageId ?? '', {
      post: deps.post,
      sender: (mailboxId) => sender(mailboxId),
    });
  const send = args as SendArgs;
  return runSend(client, owner, send, {
    sender: () => sender(send.mailboxId, send.threadId ?? null),
    noteRecipient: rememberRecipients(
      await deps.knownSenderAddresses(owner),
      deps.upsertKnownSender,
    ),
    files: deps.files,
  });
}
