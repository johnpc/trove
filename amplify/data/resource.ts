import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { gmailConnect } from '../functions/gmail-connect/resource';
import { imapConnect } from '../functions/imap-connect/resource';
import { mailSync } from '../functions/mail-sync/resource';
import { nukeMailbox } from '../functions/nuke-mailbox/resource';
import { mailSend } from '../functions/mail-send/resource';
import { mcpServer } from '../functions/mcp-server/resource';

/**
 * TROVE data schema.
 *
 * Every model is PER-USER (`allow.owner()`, userPool). There is no guest read
 * surface: an inbox is private by definition, so the client always talks to
 * AppSync with `authMode: 'userPool'` and the owner filter scopes each read.
 *
 * - Mailbox:     one connected account (DEMO today; GMAIL/OUTLOOK/ICLOUD/IMAP
 *                once provider sync lands). Messages belong to a mailbox.
 * - Message:     one email. `read` mirrors the provider's read state;
 *                `kept` is the explicit "don't archive this" mark; `archivedAt`
 *                set = archived (hidden from the inbox, restorable by undo).
 * - KnownSender: an address the user has written to. Mail from a known sender
 *                defaults to kept at ingest — the multiswipe never sweeps it.
 * - PushDevice:  a phone's APNs token and what it wants told (Keeps / All / Off).
 * - MailboxSecret: provider credentials (Gmail refresh token, IMAP password).
 *                Readable by the sync functions ONLY — never by a client.
 *
 * The sync functions write rows on the user's behalf over IAM, stamping the
 * user's `owner` so the owner rule still scopes every client read.
 */
const workers = [gmailConnect, imapConnect, mailSync, nukeMailbox, mailSend, mcpServer];
const schema = a
  .schema({
    Mailbox: a
      .model({
        // Declared so the sync functions (IAM) can stamp rows for a user;
        // clients may read it but never set it.
        owner: a.string().authorization((allow) => [allow.owner().to(['read'])]),
        provider: a.enum(['DEMO', 'GMAIL', 'OUTLOOK', 'ICLOUD', 'IMAP']),
        address: a.string().required(),
        displayName: a.string().required(),
        color: a.string(),
        messages: a.hasMany('Message', 'mailboxId'),
        // Provider sync state: where the next pull resumes, and how it went.
        syncCursor: a.string(),
        lastSyncedAt: a.datetime(),
        // When the Sent folder was last read for known senders (hourly is plenty).
        knownSendersAt: a.datetime(),
        syncStatus: a.enum(['CONNECTING', 'SYNCING', 'READY', 'ERROR']),
        syncError: a.string(),
      })
      // Functions check ownership by QUERYING this index. A filtered list is a
      // scan, and DynamoDB applies `limit` BEFORE the filter: `limit: 1` with an
      // owner filter answered "not found" to every owner (seen live).
      .secondaryIndexes((index) => [index('owner')])
      .authorization((allow) => [allow.owner()]),

    Message: a
      .model({
        mailboxId: a.id().required(),
        mailbox: a.belongsTo('Mailbox', 'mailboxId'),
        // Declared so the sync functions (IAM) can stamp rows for a user;
        // clients may read it but never set it.
        owner: a.string().authorization((allow) => [allow.owner().to(['read'])]),
        fromName: a.string().required(),
        fromAddress: a.string().required(),
        subject: a.string().required(),
        snippet: a.string().required(),
        // The text body USED to live here. It now lives in MessageBody (same id):
        // a list read is a DynamoDB scan in 1 MB pages, and 150 KB bodies made a
        // 150-row inbox six pages deep. Empty here once the sync has moved it.
        body: a.string(),
        // The To and Cc lines as received ("Ann <ann@x.io>, bob@y.io"), so a
        // reply-all knows who else was on the thread.
        to: a.string(),
        cc: a.string(),
        // The sender's own HTML, when they sent any. Rendered sanitized, with
        // remote images held back until the reader asks for them.
        bodyHtml: a.string(),
        receivedAt: a.datetime().required(),
        // The provider's read state (Gmail UNREAD / IMAP \Seen), kept by sync.
        // "Seen" — glanced at in the list — is client-side and per session.
        read: a.boolean().default(false),
        kept: a.boolean().default(false),
        archivedAt: a.datetime(),
        // Provider identity of this message and what the provider currently
        // reflects, so the sync can push archive/restore without re-reading.
        externalId: a.string(),
        remoteArchived: a.boolean(),
        // What the provider currently shows for read, so the sync can push a
        // read / unread decision exactly once.
        remoteRead: a.boolean(),
        // Threading: the RFC 5322 Message-ID (In-Reply-To of a reply) and, for
        // Gmail, the thread the reply must join.
        messageId: a.string(),
        threadId: a.string(),
        // The References header as received, so a reply can carry the whole
        // chain and strict clients keep threading it.
        references: a.string(),
        // Where the user filed it (a Folder.externalId; absent = inbox) and
        // where the provider currently has it, so the sync moves it once.
        folder: a.string(),
        remoteFolder: a.string(),
        // Mailing-list headers as received: the way out of a list, Mail's "Unsubscribe".
        unsubscribe: a.string(),
        unsubscribePost: a.string(),
        // The files that came with it, as JSON text [{name, size, mime, part}];
        // the bytes stay at the provider until `attachmentUrl` is asked for one.
        attachments: a.string(),
      })
      .secondaryIndexes((index) => [index('mailboxId'), index('externalId')])
      .authorization((allow) => [allow.owner()]),

    // One message's text and HTML, keyed by the Message's own id. Fetched by the
    // message page alone, so the lists stay light. The sync writes it with the
    // Message and moves older rows' bodies here as it goes.
    MessageBody: a
      .model({
        owner: a.string().authorization((allow) => [allow.owner().to(['read'])]),
        body: a.string().required(),
        bodyHtml: a.string(),
        // HTML past 150 KB, gzipped (`gz:` + base64; see mail/storedHtml.ts). Its
        // own field so builds that predate it ignore it and show the text body
        // rather than the packed string.
        bodyHtmlPacked: a.string(),
      })
      .authorization((allow) => [allow.owner()]),

    // A folder (Gmail: user label) of one mailbox, refreshed by every sync.
    // `externalId` is the provider's id; messages file under it by that id.
    Folder: a
      .model({
        mailboxId: a.id().required(),
        owner: a.string().authorization((allow) => [allow.owner().to(['read'])]),
        externalId: a.string().required(),
        name: a.string().required(),
        // "sent": the mailbox's Sent folder, shown addressed to the recipient.
        role: a.string(),
        // Where this folder's own pull resumes (mail can arrive straight here),
        // and when it last ran, so every folder gets its turn.
        syncCursor: a.string(),
        lastPulledAt: a.datetime(),
      })
      .secondaryIndexes((index) => [index('mailboxId')])
      .authorization((allow) => [allow.owner()]),

    KnownSender: a
      .model({
        // Declared so the sync functions (IAM) can stamp rows for a user;
        // clients may read it but never set it.
        owner: a.string().authorization((allow) => [allow.owner().to(['read'])]),
        address: a.string().required(),
        name: a.string(),
        lastSentAt: a.datetime(),
      })
      // The sync reads a user's known senders every tick: by index, or it is a
      // scan of every user's rows (the top table read in the account, seen live).
      .secondaryIndexes((index) => [index('address'), index('owner')])
      .authorization((allow) => [allow.owner()]),

    /** One phone that asked for notifications, and what it asked for. The
     * device registers itself (its APNs token is the id, so a re-register is
     * an update); the sync function reads a person's devices and forgets a
     * token Apple says is gone. Per device, not per person: an iPad and a
     * phone may want different things. */
    PushDevice: a
      .model({
        token: a.string().required(),
        platform: a.enum(['IOS']),
        notify: a.enum(['KEEPS', 'ALL', 'OFF']),
        badge: a.enum(['KEEPS', 'ALL', 'OFF']),
      })
      .authorization((allow) => [allow.owner()]),

    MailboxSecret: a
      .model({
        mailboxId: a.id().required(),
        owner: a.string().required(),
        provider: a.enum(['GMAIL', 'IMAP']),
        refreshToken: a.string(),
        imapHost: a.string(),
        imapPort: a.integer(),
        imapUser: a.string(),
        imapPassword: a.string(),
      })
      .secondaryIndexes((index) => [index('mailboxId')])
      // Every model needs a client-side rule; this group has no members, so no
      // signed-in user can ever read a secret. The functions use IAM (below).
      .authorization((allow) => [allow.group('mail-workers-none')]),

    /** One MCP client a person let in (the connector, amplify/functions/mcp):
     * the code it trades for tokens, the tokens it holds (all as hashes), and
     * the person's Trove session the connector acts with. Function-only, like
     * MailboxSecret: no signed-in user can read a grant, even their own. */
    McpGrant: a
      .model({
        owner: a.string().required(),
        label: a.string(),
        clientId: a.string(),
        redirectUri: a.string(),
        codeHash: a.string(),
        codeChallenge: a.string(),
        codeExpiresAt: a.datetime(),
        accessHash: a.string(),
        accessExpiresAt: a.datetime(),
        refreshHash: a.string(),
        refreshExpiresAt: a.datetime(),
        cognitoRefreshToken: a.string(),
        lastUsedAt: a.datetime(),
      })
      .secondaryIndexes((index) => [
        index('codeHash'),
        index('accessHash'),
        index('refreshHash'),
        index('owner'),
      ])
      .authorization((allow) => [allow.group('mail-workers-none')]),

    /** The connect page's Approve: lets an MCP client act as the caller.
     * Returns the authorization code to send back to the client. */
    approveMcp: a
      .mutation()
      .arguments({
        clientId: a.string().required(),
        redirectUri: a.string().required(),
        codeChallenge: a.string().required(),
        refreshToken: a.string().required(),
        label: a.string(),
      })
      .returns(a.string())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mcpServer)),

    /** Finish a Gmail connect: the OAuth code from Google becomes a Mailbox. */
    connectGmail: a
      .mutation()
      .arguments({ code: a.string().required(), redirectUri: a.string().required() })
      .returns(a.ref('Mailbox'))
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(gmailConnect)),

    /** Connect an IMAP account (iCloud, Fastmail, …) with an app password. */
    connectImap: a
      .mutation()
      .arguments({
        host: a.string().required(),
        port: a.integer().required(),
        username: a.string().required(),
        password: a.string().required(),
        displayName: a.string().required(),
      })
      .returns(a.ref('Mailbox'))
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(imapConnect)),

    /** Check for mail now, in the caller's mailboxes: what the scheduled sync
     * does for everyone every quarter hour, the moment someone pulls to
     * refresh. Answers how many messages arrived. */
    syncNow: a
      .mutation()
      .returns(a.integer())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSync)),
    /** Archive everything in one mailbox's inbox received before a date,
     * except kept mail. Returns the ids it archived, so the client can undo. */
    nukeMailbox: a
      .mutation()
      .arguments({ mailboxId: a.id().required(), before: a.datetime().required() })
      .returns(a.string().array())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(nukeMailbox)),
    /** Disconnect a mailbox: its mail, folders and credentials leave Trove.
     * Nothing changes at the provider. */
    removeMailbox: a
      .mutation()
      .arguments({ mailboxId: a.id().required() })
      .returns(a.boolean())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(nukeMailbox)),
    /** Delete the caller's account: every mailbox with its mail, folders and
     * credentials, and their known senders leave Trove. The sign-in itself is
     * deleted by the client right after (Cognito's own DeleteUser). */
    deleteAccount: a
      .mutation()
      .returns(a.boolean())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(nukeMailbox)),
    /** How many the clean-up would archive — the provider's own count. */
    countNuke: a
      .query()
      .arguments({ mailboxId: a.id().required(), before: a.datetime().required() })
      .returns(a.integer())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(nukeMailbox)),

    /** Leave the mailing list a message came from: a one-click POST or an
     * unsubscribe email, done here; else the list's web page, returned for the
     * client to open ("" when done). */
    unsubscribe: a
      .mutation()
      .arguments({ messageId: a.id().required() })
      .returns(a.string())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSend)),

    /** One attachment's bytes, fetched from the provider and parked in S3 for
     * an hour: returns a link the browser opens or saves. */
    attachmentUrl: a
      .query()
      .arguments({ messageId: a.id().required(), part: a.string().required() })
      .returns(a.string())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSend)),

    /** A message's HTML when it was too large to keep on its body row (body row
     * `bodyHtmlPacked` = 'at-provider:'): fetched from the provider for its
     * owner and parked in S3 for an hour; returns the link, or null. */
    messageHtmlUrl: a
      .query()
      .arguments({ messageId: a.id().required() })
      .returns(a.string())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSend)),

    /** Search at the mail server — Gmail's own search, IMAP TEXT — in every
     * mailbox of the caller's, or the one named. Hits Trove never pulled are
     * imported (archived or filed as the provider has them) and come back as
     * rows like any other, so the list can open, keep and archive them. */
    searchMail: a
      .query()
      .arguments({ query: a.string().required(), mailboxId: a.id() })
      .returns(a.ref('Message').array())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSend)),

    /** Send one message from a connected mailbox (reply, forward, or new). */
    sendMail: a
      .mutation()
      .arguments({
        mailboxId: a.id().required(),
        to: a.string().required(),
        cc: a.string(),
        bcc: a.string(),
        // The files to send along, as JSON text [{key, name, mime, size}]:
        // keys under outgoing/ in the storage bucket, put there by the client.
        attachments: a.string(),
        subject: a.string().required(),
        body: a.string().required(),
        inReplyTo: a.string(),
        references: a.string(),
        threadId: a.string(),
      })
      .returns(a.boolean())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(mailSend)),
  })
  // The sync workers get IAM access to every model (there is no per-model
  // function grant in Gen2); MailboxSecret has no owner rule, so they are the
  // only principals that can ever read it.
  .authorization((allow) => workers.map((w) => allow.resource(w)));

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
