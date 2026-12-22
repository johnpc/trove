import { attachmentBytes } from '../mail/attachmentBytes';
import { searchMail } from '../mail/search';
import { providerSearch } from '../mail/providerSearch';
import { createMessageRow } from '../mail/storeCreate';
import { attachmentUrl } from '../mail/attachmentUrl';
import { htmlUrl } from '../mail/htmlUrl';
import { providerHtml } from '../mail/providerHtml';
import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import type { SendArgs } from '../mail/runSend';
import { S3Client } from '@aws-sdk/client-s3';
import { decodeOutgoing, dropOutgoing, fetchOutgoing } from '../mail/outgoing';
import { bucketName, park, parkHtml, sample } from '../mail/s3Park';
import { senderFor } from '../mail/senders';
import { sendOrLeave } from '../mail/sendOrLeave';
import { makeStore } from '../mail/store';
import { oneClickPost } from '../mail/unsubscribe';

/** AppSync names the field at the top level (see the nuke handler). */
export interface SendEvent {
  arguments: Partial<SendArgs> & { messageId?: string; part?: string; query?: string };
  identity: { sub: string; username: string };
  fieldName?: string;
  info?: { fieldName?: string };
}

/** sendMail(...): send from the caller's mailbox over its provider, then
 * remember new recipients. unsubscribe(messageId): leave the list a message
 * came from, the way Mail does. attachmentUrl(messageId, part): one file's
 * bytes from the provider, parked in S3 behind a signed link; messageHtmlUrl
 * does the same for a message's oversized HTML; searchMail(query, mailboxId?)
 * runs the provider's own search. The dispatch is in `sendOrLeave`. */
export const handler = async (event: SendEvent): Promise<boolean | string | null | object[]> => {
  const env = runtimeEnv();
  const client = await dataClient(env);
  const store = makeStore(client);
  const google = googleApp(env);
  const s3 = new S3Client({});
  return sendOrLeave(
    event.fieldName ?? event.info?.fieldName,
    event.arguments,
    ownerOf(event.identity),
    client,
    google,
    {
      senderFor,
      post: oneClickPost,
      knownSenderAddresses: (owner) => store.knownSenderAddresses(owner),
      upsertKnownSender: (o, a, n) => store.upsertKnownSender(o, a, n),
      attachment: (owner, messageId, part) =>
        attachmentUrl(
          client,
          owner,
          { messageId, part },
          {
            bytes: (secret, place, p) => attachmentBytes(secret, google, place, p),
            park,
            sample,
          },
        ),
      html: (owner, messageId) =>
        htmlUrl(
          client,
          owner,
          { messageId },
          {
            html: (secret, place) => providerHtml(secret, google, place),
            park: (key, html) => parkHtml(key, html, s3),
          },
        ),
      files: {
        fetch: (text) => fetchOutgoing(decodeOutgoing(text), s3, bucketName()),
        drop: (text) => dropOutgoing(decodeOutgoing(text), s3, bucketName()),
      },
      search: (owner, query, mailboxId) =>
        searchMail(
          client,
          owner,
          { query, mailboxId },
          {
            search: (secret, words, folders, collect) =>
              providerSearch(secret, google, words, folders, collect),
            importOne: (mb, m, place, kept) => createMessageRow(client, mb, m, kept, place),
            knownSenders: (owner) => store.knownSenderAddresses(owner),
          },
        ),
    },
  );
};
