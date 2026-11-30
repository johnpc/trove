/** Moving mail between the inbox and folders: one optimistic write across the
 * inbox list and both folder lists, rolled back together on failure. */
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { triagePatch, triageTransition } from '../../state/message';
import { INBOX_KEY, folderKey, messageKey } from './cacheKeys';
import { patchMessage } from './inboxApi';
import { sortByReceived, withoutIds, type InboxMessage } from './triage';
import { forget, remember } from './writeLedger';

export interface MoveInput {
  rows: InboxMessage[];
  /** A Folder.externalId, or null for the inbox. */
  to: string | null;
  /** Wait for an earlier write to the same rows (an Undo waits for its move),
   * or the two can land out of order and the row ends up in the wrong list. */
  after?: Promise<void>;
}

/** The list a message sits in: the inbox, or its folder's list. */
const listKeyFor = (m: InboxMessage, folder: string | null) =>
  folder ? folderKey(m.mailboxId, folder) : INBOX_KEY;

/** Rows leave the list they were in and join the one they are going to (when
 * that list is cached), as moved rows. */
function applyMove(qc: QueryClient, { rows, to }: MoveInput) {
  const ids = new Set(rows.map((r) => r.id));
  const moved = rows.map((r) => triageTransition(r, { type: 'MOVE', folder: to }));
  for (const r of rows)
    qc.setQueryData<InboxMessage[]>(listKeyFor(r, r.folder ?? null), (list) =>
      list ? withoutIds(list, ids) : list,
    );
  for (const r of moved) {
    qc.setQueryData<InboxMessage[]>(listKeyFor(r, to), (list) =>
      list ? sortByReceived([...withoutIds(list, ids), r]) : list,
    );
    // The message page's own query (how a filed message is read) follows too.
    qc.setQueryData<InboxMessage | null>(messageKey(r.id), (m) => (m ? r : m));
  }
}

type Key = readonly string[];
type Cached = InboxMessage[] | InboxMessage | null | undefined;

/** Every cache a move touches: the lists it leaves and joins, and each row's own query. */
function keysTouched({ rows, to }: MoveInput): Key[] {
  const seen = new Set<string>();
  return rows
    .flatMap((r) => [listKeyFor(r, r.folder ?? null), listKeyFor(r, to), messageKey(r.id)])
    .filter((k) => !seen.has(k.join('/')) && seen.add(k.join('/')));
}

/** Cancel in-flight reads of those caches (a cancel reverts to pre-fetch state,
 * so it must settle before any patch) and remember what they held. */
async function snapshot(qc: QueryClient, keys: Key[]): Promise<[Key, Cached][]> {
  await Promise.all(keys.map((queryKey) => qc.cancelQueries({ queryKey })));
  return keys.map((k) => [k, qc.getQueryData<Cached>(k)]);
}

export function useMoveMessages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ rows, to, after }: MoveInput) => {
      await after;
      const patch = triagePatch({ type: 'MOVE', folder: to });
      await Promise.all(rows.map((r) => patchMessage(r.id, patch)));
    },
    onMutate: async (input) => {
      const prev = await snapshot(qc, keysTouched(input));
      remember(
        input.rows.map((r) => r.id),
        triagePatch({ type: 'MOVE', folder: input.to }),
      );
      applyMove(qc, input);
      return { prev };
    },
    onError: (_e, v, ctx) => {
      forget(v.rows.map((r) => r.id));
      for (const [k, data] of ctx?.prev ?? []) qc.setQueryData(k, data);
    },
  });
}
