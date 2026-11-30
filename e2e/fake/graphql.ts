/** Resolves the handful of operations the Trove client issues against the
 * in-memory store: list* (with the archivedAt attributeExists filter), get*,
 * update*. Rows are scoped to the caller's `owner`, like AppSync owner auth. */
import { obj, str, type JsonObject } from './json';
import type { Row, Store } from './store';

type Model = keyof Store;
const MODELS: Model[] = ['Message', 'Mailbox', 'KnownSender'];

export interface GraphqlReply {
  data: JsonObject | null;
  errors?: { message: string }[];
}

const PLURAL: Record<Model, string> = {
  Message: 'Messages',
  Mailbox: 'Mailboxes',
  KnownSender: 'KnownSenders',
};

const operation = (query: string): { kind: 'list' | 'get' | 'update'; model: Model } | null => {
  const m = query.match(/\b(list|get|update)(Message|Mailbox|KnownSender)(?:e?s)?\b/);
  if (!m) return null;
  return { kind: m[1] as 'list' | 'get' | 'update', model: m[2] as Model };
};

const fieldName = (kind: string, model: Model) =>
  kind === 'list' ? `${kind}${PLURAL[model]}` : `${kind}${model}`;

/** Only the filter shape the client uses: `{ archivedAt: { attributeExists } }`. */
function passesFilter(row: Row, filter: JsonObject): boolean {
  const archived = obj(filter.archivedAt);
  if ('attributeExists' in archived) {
    const exists = row.archivedAt !== null && row.archivedAt !== undefined;
    return exists === archived.attributeExists;
  }
  return true;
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
  for (const part of to.split(',')) {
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
