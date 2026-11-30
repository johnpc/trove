import type { TriagePatch } from '../../state/message';
import type { InboxMessage } from './triage';

/**
 * Decisions we have written that the server has not echoed back yet.
 *
 * Reads and writes race. The inbox polls every minute and refetches whenever a
 * new observer appears, so a read that STARTED before our write landed can
 * answer with the old row and undo a decision the person has already watched
 * take effect — CI caught a message marked read coming back as unread, and the
 * row then stayed wrong until the next poll. Every fetch passes its rows
 * through here first: our value stands until the server's own answer agrees.
 */
const pending = new Map<string, TriagePatch>();

/** This write is ours until proven landed. */
export function remember(ids: string[], patch: TriagePatch): void {
  for (const id of ids) pending.set(id, { ...pending.get(id), ...patch });
}

/** The write failed and has been rolled back: the server's word goes again. */
export function forget(ids: string[]): void {
  for (const id of ids) pending.delete(id);
}

/** Only for tests: no scenario should inherit another's pending writes. */
export function clearLedger(): void {
  pending.clear();
}

const echoed = (row: InboxMessage, p: TriagePatch) =>
  (p.kept === undefined || !!row.kept === p.kept) &&
  (p.read === undefined || !!row.read === p.read) &&
  (p.archivedAt === undefined || (row.archivedAt ?? null) === p.archivedAt) &&
  (p.folder === undefined || (row.folder ?? null) === p.folder);

/** Rows as the server sent them, with our un-echoed decisions still on them.
 * A row that comes back agreeing with us leaves the ledger. */
export function settle<T extends InboxMessage>(rows: T[]): T[] {
  if (pending.size === 0) return rows;
  return rows.map((row) => {
    const p = pending.get(row.id);
    if (!p) return row;
    if (echoed(row, p)) {
      pending.delete(row.id);
      return row;
    }
    return { ...row, ...p };
  });
}

/** The same for a single row (the message page's own query). */
export const settleOne = <T extends InboxMessage>(row: T | null): T | null =>
  row ? settle([row])[0] : row;

/** The inbox list is a filter as much as a list: a row we have archived or
 * filed does not belong in it, whatever a stale read answered. */
export const inInbox = (row: InboxMessage): boolean => !row.archivedAt && !row.folder;
