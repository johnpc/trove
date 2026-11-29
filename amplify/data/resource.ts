import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * TROVE data schema.
 *
 * Every model is PER-USER (`allow.owner()`, userPool). There is no guest read
 * surface: an inbox is private by definition, so the client always talks to
 * AppSync with `authMode: 'userPool'` and the owner filter scopes each read.
 *
 * - Mailbox:     one connected account (DEMO today; GMAIL/OUTLOOK/ICLOUD/IMAP
 *                once provider sync lands). Messages belong to a mailbox.
 * - Message:     one email. `seen` flips when the row has been on screen;
 *                `kept` is the explicit "don't archive this" mark; `archivedAt`
 *                set = archived (hidden from the inbox, restorable by undo).
 * - KnownSender: an address the user has written to. Mail from a known sender
 *                defaults to kept at ingest — the multiswipe never sweeps it.
 */
const schema = a.schema({
  Mailbox: a
    .model({
      provider: a.enum(['DEMO', 'GMAIL', 'OUTLOOK', 'ICLOUD', 'IMAP']),
      address: a.string().required(),
      displayName: a.string().required(),
      color: a.string(),
      messages: a.hasMany('Message', 'mailboxId'),
    })
    .authorization((allow) => [allow.owner()]),

  Message: a
    .model({
      mailboxId: a.id().required(),
      mailbox: a.belongsTo('Mailbox', 'mailboxId'),
      fromName: a.string().required(),
      fromAddress: a.string().required(),
      subject: a.string().required(),
      snippet: a.string().required(),
      body: a.string().required(),
      receivedAt: a.datetime().required(),
      seen: a.boolean().default(false),
      kept: a.boolean().default(false),
      archivedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [index('mailboxId')])
    .authorization((allow) => [allow.owner()]),

  KnownSender: a
    .model({
      address: a.string().required(),
      name: a.string(),
      lastSentAt: a.datetime(),
    })
    .secondaryIndexes((index) => [index('address')])
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
