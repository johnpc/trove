/** Server state for the inbox: the one list query + optimistic list mutations.
 * Every write is a triage EVENT; the message machine turns it into both the
 * cache patch and the fields sent to AppSync, so the two can never disagree. */
import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { useListMutation } from '../../lib/listMutation';
import {
  triagePatch,
  triageTransition,
  type TriageEvent,
  type TriagePatch,
} from '../../state/message';
import { sortByReceived, withoutIds, type InboxMessage } from './triage';

export const INBOX_KEY = ['inbox'] as const;

export async function listWhere(filter: {
  archivedAt: { attributeExists: boolean };
}): Promise<InboxMessage[]> {
  const out: InboxMessage[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await dataClient.models.Message.list({
      filter,
      limit: 500,
      nextToken: nextToken ?? undefined,
    });
    out.push(...unwrap(res));
    nextToken = res.nextToken;
  } while (nextToken);
  return sortByReceived(out);
}

/** Every non-archived message the user owns, newest first (all pages). */
export const listInbox = () => listWhere({ archivedAt: { attributeExists: false } });

export async function patchMessage(id: string, patch: TriagePatch): Promise<void> {
  unwrap(await dataClient.models.Message.update({ id, ...patch }));
}

export function useInboxMessages() {
  // New mail lands server-side every couple of minutes; poll slowly to show it.
  return useQuery({ queryKey: INBOX_KEY, queryFn: listInbox, refetchInterval: 60_000 });
}

/** Optimistic single-row event (SEEN / KEEP / UNKEEP). */
export function useTriageMessage() {
  return useListMutation<{ id: string; event: TriageEvent }, InboxMessage>(
    INBOX_KEY,
    ({ id, event }) => patchMessage(id, triagePatch(event)),
    (list, { id, event }) =>
      (list ?? []).map((m) => (m.id === id ? triageTransition(m, event) : m)),
  );
}

/** Optimistic archive: rows leave the inbox at press time. */
export function useArchiveMessages() {
  return useListMutation<{ ids: string[]; at: string }, InboxMessage>(
    INBOX_KEY,
    async ({ ids, at }) => {
      const patch = triagePatch({ type: 'ARCHIVE', at });
      await Promise.all(ids.map((id) => patchMessage(id, patch)));
    },
    (list, v) => withoutIds(list ?? [], new Set(v.ids)),
  );
}

export interface RestoreInput {
  rows: InboxMessage[];
  /** Resolves once the archive writes being undone have settled. */
  after?: Promise<void>;
}

/** Undo: the archived rows come back in place (optimistically at once; the
 * write waits for the archive it reverses so the two can't land out of order). */
export function useRestoreMessages() {
  const restore = triagePatch({ type: 'RESTORE' });
  return useListMutation<RestoreInput, InboxMessage>(
    INBOX_KEY,
    async ({ rows, after }) => {
      await after;
      await Promise.all(rows.map((r) => patchMessage(r.id, restore)));
    },
    (list, { rows }) =>
      sortByReceived([
        ...(list ?? []),
        ...rows.map((r) => triageTransition(r, { type: 'RESTORE' })),
      ]),
  );
}
