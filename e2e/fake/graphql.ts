/** Resolves the handful of operations the Trove client issues against the
 * in-memory store: list* (with the archivedAt attributeExists filter), get*,
 * update*. Rows are scoped to the caller's `owner`, like AppSync owner auth. */
import { obj, str, type JsonObject } from './json';
import { searchMail } from './search';
import type { Row, Store } from './store';

type Model = Exclude<keyof Store, 'origin' | 'sent' | 'atProvider' | 'remote'>;
const MODELS: Model[] = ['MessageBody', 'Message', 'Mailbox', 'Folder', 'KnownSender'];

export interface GraphqlReply {
  data: JsonObject | null;
  errors?: { message: string }[];
}

const PLURAL: Record<Model, string> = {
  MessageBody: 'MessageBodies',
  Message: 'Messages',
  Mailbox: 'Mailboxes',
  Folder: 'Folders',
  KnownSender: 'KnownSenders',
};

const operation = (query: string): { kind: 'list' | 'get' | 'update'; model: Model } | null => {
  const m = query.match(
    /\b(list|get|update)(MessageBody|Message|Mailbox|Folder|KnownSender)(?:e?s)?\b/,
  );
  if (!m) return null;
  return { kind: m[1] as 'list' | 'get' | 'update', model: m[2] as Model };
};

const fieldName = (kind: string, model: Model) =>
  kind === 'list' ? `${kind}${PLURAL[model]}` : `${kind}${model}`;

/** The filter shapes the client uses (inboxApi `ListFilter`): per field,
 * `{ attributeExists }` and/or `{ eq }`, all of which must hold. As in
 * DynamoDB, a null that was WRITTEN is a NULL attribute and exists; only an
 * attribute never written is absent (Dec 22: a create sending `folder: null`
 * hid every new inbox row in production while this fake said null = absent). */
function passesFilter(row: Row, filter: JsonObject): boolean {
  return Object.entries(filter).every(([field, cond]) => {
    const c = obj(cond);
    const value = row[field];
    const exists = value !== undefined;
    if ('attributeExists' in c && exists !== c.attributeExists) return false;
    if ('eq' in c && value !== c.eq) return false;
    return true;
  });
}

/** The caller's unkept inbox rows in one mailbox received before the cutoff. */
function nukeRows(variables: JsonObject, owner: string, store: Store) {
  const mailboxId = str(variables.mailboxId);
  const cutoff = Date.parse(str(variables.before));
  if (Number.isNaN(cutoff)) return null;
  return store.Message.filter(
    (r) =>
      r.owner === owner &&
      r.mailboxId === mailboxId &&
      !r.archivedAt &&
      !r.folder &&
      r.kept !== true &&
      Date.parse(String(r.receivedAt)) < cutoff,
  );
}

/** nukeMailbox(mailboxId, before): archive them; reply with their ids, like the Lambda. */
function nuke(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const targets = nukeRows(variables, owner, store);
  if (!targets) return { data: null, errors: [{ message: 'Bad cutoff' }] };
  const archivedAt = new Date().toISOString();
  for (const r of targets) r.archivedAt = archivedAt;
  return { data: { nukeMailbox: targets.map((r) => String(r.id)) } };
}

/** countNuke(mailboxId, before): how many that would be (a demo mailbox has no
 * provider, so the rows ARE the mailbox). */
function countNuke(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const targets = nukeRows(variables, owner, store);
  if (!targets) return { data: null, errors: [{ message: 'Bad cutoff' }] };
  return { data: { countNuke: targets.length } };
}

/** sendMail(...): the demo mailboxes send nowhere; the recipients become known
 * senders, exactly like the Lambda. */
function send(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const mailboxId = str(variables.mailboxId);
  if (!store.Mailbox.some((m) => m.owner === owner && m.id === mailboxId))
    return { data: null, errors: [{ message: 'Mailbox not found' }] };
  const to = str(variables.to);
  if (!to.includes('@'))
    return { data: null, errors: [{ message: 'Add at least one recipient.' }] };
  const odd = str(variables.cc)
    .split(',')
    .map((p) => (p.match(/<([^>]+)>/)?.[1] ?? p).trim())
    .find((a) => a && !a.includes('@'));
  if (odd) return { data: null, errors: [{ message: `That address does not look right: ${odd}` }] };
  for (const part of `${to},${str(variables.cc)}`.split(',')) {
    if (!part.includes('@')) continue;
    const address = (part.match(/<([^>]+)>/)?.[1] ?? part).trim().toLowerCase();
    if (!store.KnownSender.some((k) => k.owner === owner && k.address === address))
      store.KnownSender.push({
        ...store.KnownSender[0],
        id: `known-${store.KnownSender.length}`,
        owner,
        address,
        name: null,
      });
  }
  // What the draft attached (the real backend reads the bytes from S3; the
  // fake only proves the argument travelled).
  store.sent.push({ to, attachments: str(variables.attachments) });
  return { data: { sendMail: true } };
}

/** removeMailbox(mailboxId): the mailbox and everything of its leaves the store. */
function remove(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const mailboxId = str(variables.mailboxId);
  if (!store.Mailbox.some((m) => m.owner === owner && m.id === mailboxId))
    return { data: null, errors: [{ message: 'Mailbox not found' }] };
  const gone = new Set(store.Message.filter((m) => m.mailboxId === mailboxId).map((m) => m.id));
  store.Message = store.Message.filter((m) => !gone.has(m.id));
  store.MessageBody = store.MessageBody.filter((b) => !gone.has(b.id));
  store.Folder = store.Folder.filter((f) => f.mailboxId !== mailboxId);
  store.Mailbox = store.Mailbox.filter((m) => m.id !== mailboxId);
  return { data: { removeMailbox: true } };
}

/** deleteAccount(): everything of the caller's leaves the store. The fake's one
 * user can still sign in (Cognito's DeleteUser is a stub here), to an empty Trove. */
function wipe(owner: string, store: Store): GraphqlReply {
  for (const model of MODELS) store[model] = store[model].filter((r) => r.owner !== owner);
  return { data: { deleteAccount: true } };
}

/** The custom mutations the Lambdas back in production. */
function customMutation(
  query: string,
  variables: JsonObject,
  owner: string,
  store: Store,
): GraphqlReply | null {
  if (/\bnukeMailbox\b/.test(query)) return nuke(variables, owner, store);
  if (/\bcountNuke\b/.test(query)) return countNuke(variables, owner, store);
  if (/\bsendMail\b/.test(query)) return send(variables, owner, store);
  if (/\bremoveMailbox\b/.test(query)) return remove(variables, owner, store);
  if (/\bdeleteAccount\b/.test(query)) return wipe(owner, store);
  // syncNow(): a demo mailbox has no provider to ask, so nothing ever arrives — as in production.
  if (/\bsyncNow\b/.test(query)) return { data: { syncNow: 0 } };
  // The demo lists are left silently (a one-click or an email), as a real list with a mailto is.
  // `unsubscribe(` — the field with arguments: every list read also SELECTS a field
  // of that name, and matching the bare word turned the inbox into an empty mutation.
  if (/\bunsubscribe\s*\(/.test(query)) return { data: { unsubscribe: '' } };
  if (/\battachmentUrl\s*\(/.test(query)) return attachment(variables, owner, store);
  if (/\bmessageHtmlUrl\s*\(/.test(query)) return providerHtml(variables, owner, store);
  if (/\bsearchMail\s*\(/.test(query)) return searchMail(variables, owner, store);
  if (/\bapproveMcp\s*\(/.test(query)) return approveMcp(variables);
  return null;
}

/** approveMcp(...): the connector records a grant and answers with the code.
 * The fake checks what the Lambda checks about the request and mints a code. */
function approveMcp(variables: JsonObject): GraphqlReply {
  const redirect = str(variables.redirectUri);
  if (!/^https:\/\/claude\.(ai|com)\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(redirect))
    return { data: null, errors: [{ message: 'That redirect address is not allowed.' }] };
  if (!str(variables.refreshToken))
    return { data: null, errors: [{ message: 'No session to grant.' }] };
  return { data: { approveMcp: `fake-code-${str(variables.codeChallenge).slice(0, 8)}` } };
}

/** messageHtmlUrl(messageId): a link to the HTML the body row could not hold
 * (the owner's message only), or null when it has none at the provider. */
function providerHtml(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const id = str(variables.messageId);
  const m = store.Message.find((r) => r.owner === owner && r.id === id);
  if (!m) return { data: null, errors: [{ message: 'Message not found' }] };
  const html = store.atProvider[id];
  return { data: { messageHtmlUrl: html ? `${store.origin}/__html/${id}` : null } };
}

/** attachmentUrl(messageId, part): a link to the fake server's copy of the file. */
function attachment(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const m = store.Message.find((r) => r.owner === owner && r.id === str(variables.messageId));
  const files: { part: string; name: string }[] = JSON.parse(str(m?.attachments) || '[]');
  const file = files.find((f) => f.part === str(variables.part));
  if (!file)
    return { data: null, errors: [{ message: 'That attachment is not on this message.' }] };
  return {
    data: { attachmentUrl: `${store.origin}/__attachment/${encodeURIComponent(file.name)}` },
  };
}

export function handleGraphql(
  query: string,
  variables: JsonObject,
  owner: string,
  store: Store,
): GraphqlReply {
  const custom = customMutation(query, variables, owner, store);
  if (custom) return custom;
  const op = operation(query);
  if (!op || !MODELS.includes(op.model))
    return { data: null, errors: [{ message: `Unsupported operation` }] };
  const rows = store[op.model].filter((r) => r.owner === owner);
  const field = fieldName(op.kind, op.model);
  if (op.kind === 'list') {
    const items = rows.filter((r) => passesFilter(r, obj(variables.filter)));
    return { data: { [field]: { items, nextToken: null } } };
  }
  const id = op.kind === 'get' ? str(variables.id) : str(obj(variables.input).id);
  const row = rows.find((r) => r.id === id);
  if (!row)
    return {
      data: { [field]: null },
      errors: op.kind === 'update' ? [{ message: 'Not found' }] : undefined,
    };
  if (op.kind === 'update') {
    const input = obj(variables.input);
    for (const [k, v] of Object.entries(input)) {
      if (k === 'id') continue;
      // Amplify's update resolver REMOVES an attribute set to null (a create stores it).
      if (v === null) delete row[k];
      else
        row[k] =
          typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? v : String(v);
    }
    row.updatedAt = new Date().toISOString();
  }
  return { data: { [field]: row } };
}
