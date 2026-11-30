/** Resolves the handful of operations the Trove client issues against the
 * in-memory store: list* (with the archivedAt attributeExists filter), get*,
 * update*. Rows are scoped to the caller's `owner`, like AppSync owner auth. */
import { obj, str, type JsonObject } from './json';
import type { Row, Store } from './store';

type Model = keyof Store;
const MODELS: Model[] = ['Message', 'Mailbox', 'Folder', 'KnownSender'];

export interface GraphqlReply {
  data: JsonObject | null;
  errors?: { message: string }[];
}

const PLURAL: Record<Model, string> = {
  Message: 'Messages',
  Mailbox: 'Mailboxes',
  Folder: 'Folders',
  KnownSender: 'KnownSenders',
};

const operation = (query: string): { kind: 'list' | 'get' | 'update'; model: Model } | null => {
  const m = query.match(/\b(list|get|update)(Message|Mailbox|Folder|KnownSender)(?:e?s)?\b/);
  if (!m) return null;
  return { kind: m[1] as 'list' | 'get' | 'update', model: m[2] as Model };
};

const fieldName = (kind: string, model: Model) =>
  kind === 'list' ? `${kind}${PLURAL[model]}` : `${kind}${model}`;

/** The filter shapes the client uses (inboxApi `ListFilter`): per field,
 * `{ attributeExists }` and/or `{ eq }`, all of which must hold. */
function passesFilter(row: Row, filter: JsonObject): boolean {
  return Object.entries(filter).every(([field, cond]) => {
    const c = obj(cond);
    const value = row[field];
    const exists = value !== null && value !== undefined;
    if ('attributeExists' in c && exists !== c.attributeExists) return false;
    if ('eq' in c && value !== c.eq) return false;
    return true;
  });
}

/** nukeMailbox(mailboxId, before): archive the caller's unkept inbox rows in
 * that mailbox received before the cutoff; reply with their ids, like the Lambda. */
function nuke(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const mailboxId = str(variables.mailboxId);
  const cutoff = Date.parse(str(variables.before));
  if (Number.isNaN(cutoff)) return { data: null, errors: [{ message: 'Bad cutoff' }] };
  const archivedAt = new Date().toISOString();
  const targets = store.Message.filter(
    (r) =>
      r.owner === owner &&
      r.mailboxId === mailboxId &&
      !r.archivedAt &&
      !r.folder &&
      r.kept !== true &&
      Date.parse(String(r.receivedAt)) < cutoff,
  );
  for (const r of targets) r.archivedAt = archivedAt;
  return { data: { nukeMailbox: targets.map((r) => String(r.id)) } };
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
  return { data: { sendMail: true } };
}

/** The custom mutations the Lambdas back in production. */
function customMutation(
  query: string,
  variables: JsonObject,
  owner: string,
  store: Store,
): GraphqlReply | null {
  if (/\bnukeMailbox\b/.test(query)) return nuke(variables, owner, store);
  if (/\bsendMail\b/.test(query)) return send(variables, owner, store);
  return null;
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
      row[k] =
        typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null
          ? v
          : String(v);
    }
    row.updatedAt = new Date().toISOString();
  }
  return { data: { [field]: row } };
}
