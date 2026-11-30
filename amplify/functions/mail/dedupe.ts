import type { MessageRow, MailboxRow, Store } from './types';

/** Only the store operations folding duplicates needs. */
export type DedupeStore = Pick<Store, 'listMessages' | 'mergeInto' | 'deleteMessages'>;

/** What the user has decided about a row. Two syncs overlapping once (connect
 * plus the schedule) can insert the same message twice, and the copy on screen
 * when they tapped Keep is not always the first one stored. */
const decisions = (r: MessageRow) =>
  (r.kept ? 1 : 0) + (r.archivedAt ? 1 : 0) + (r.folder ? 1 : 0) + (r.read ? 1 : 0);

/** The row that survives: the one carrying the most decisions, and among
 * equals the oldest, so every run of this makes the same choice. */
export function pickKeeper(rows: MessageRow[]): MessageRow {
  return [...rows].sort(
    (a, b) => decisions(b) - decisions(a) || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''),
  )[0];
}

const firstString = (values: (string | null | undefined)[]) => values.find((v): v is string => !!v);

/** Decisions spread across the duplicates, folded onto the keeper: a Keep or an
 * archive made on the copy about to be deleted must not disappear with it. */
export function mergedPatch(keeper: MessageRow, rows: MessageRow[]) {
  const patch: { kept?: boolean; archivedAt?: string; read?: boolean; folder?: string } = {};
  if (!keeper.kept && rows.some((r) => r.kept)) patch.kept = true;
  if (!keeper.read && rows.some((r) => r.read)) patch.read = true;
  const archivedAt = keeper.archivedAt ? null : firstString(rows.map((r) => r.archivedAt));
  if (archivedAt) patch.archivedAt = archivedAt;
  const folder = keeper.folder ? null : firstString(rows.map((r) => r.folder));
  if (folder) patch.folder = folder;
  return patch;
}

/** Keep one row per external id, with every copy's decisions on it, and delete
 * the rest. */
export async function dropDuplicates(mailbox: MailboxRow, store: DedupeStore) {
  const groups = new Map<string, MessageRow[]>();
  for (const r of await store.listMessages(mailbox.id)) {
    if (!r.externalId) continue;
    const group = groups.get(r.externalId);
    if (group) group.push(r);
    else groups.set(r.externalId, [r]);
  }
  const extra: string[] = [];
  for (const rows of groups.values()) {
    if (rows.length < 2) continue;
    const keeper = pickKeeper(rows);
    const patch = mergedPatch(keeper, rows);
    if (Object.keys(patch).length > 0) await store.mergeInto(keeper.id, patch);
    extra.push(...rows.filter((r) => r.id !== keeper.id).map((r) => r.id));
  }
  if (extra.length) await store.deleteMessages(extra);
}
