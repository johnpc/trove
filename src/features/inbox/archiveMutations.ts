/** Archive and its Undo: one write that moves rows between the inbox list and
 * the archive list in the same breath, so the two caches can never disagree —
 * and rolls back only the rows it touched if the write fails. */
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { putBack, rowsOf } from '../../lib/listMutation';
import { triagePatch, triageTransition } from '../../state/message';
import { ARCHIVE_KEY, INBOX_KEY } from './cacheKeys';
import { patchMessage } from './inboxApi';
import { sortByReceived, withoutIds, type InboxMessage } from './triage';
import { forget, remember } from './writeLedger';

type Snapshot = { inbox: InboxMessage[]; archive: InboxMessage[]; ids: string[] };

/** Rows leave one list and join the other (when that list is cached), transformed. */
function moveRows(qc: QueryClient, rows: InboxMessage[], at: string | null) {
  const ids = new Set(rows.map((r) => r.id));
  const [from, to] = at ? [INBOX_KEY, ARCHIVE_KEY] : [ARCHIVE_KEY, INBOX_KEY];
  const event = at ? ({ type: 'ARCHIVE', at } as const) : ({ type: 'RESTORE' } as const);
  qc.setQueryData<InboxMessage[]>(from, (list) => (list ? withoutIds(list, ids) : list));
  qc.setQueryData<InboxMessage[]>(to, (list) =>
    list
      ? sortByReceived([...withoutIds(list, ids), ...rows.map((r) => triageTransition(r, event))])
      : list,
  );
}

async function begin(qc: QueryClient, rows: InboxMessage[], at: string | null): Promise<Snapshot> {
  await Promise.all([INBOX_KEY, ARCHIVE_KEY].map((queryKey) => qc.cancelQueries({ queryKey })));
  const ids = rows.map((r) => r.id);
  const before = {
    inbox: rowsOf(qc.getQueryData<InboxMessage[]>(INBOX_KEY), ids),
    archive: rowsOf(qc.getQueryData<InboxMessage[]>(ARCHIVE_KEY), ids),
    ids,
  };
  // Ours until the server echoes it, so a read already in flight cannot put an
  // archived row back in the inbox (or take a restored one out of it).
  remember(ids, triagePatch(at ? { type: 'ARCHIVE', at } : { type: 'RESTORE' }));
  moveRows(qc, rows, at);
  return before;
}

function undo(qc: QueryClient, s: Snapshot) {
  forget(s.ids);
  putBack(qc, INBOX_KEY, s.ids, s.inbox, sortByReceived);
  putBack(qc, ARCHIVE_KEY, s.ids, s.archive, sortByReceived);
}

/** Optimistic archive: rows leave the inbox and join the archive at press time. */
export function useArchiveMessages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ rows, at }: { rows: InboxMessage[]; at: string }) => {
      const patch = triagePatch({ type: 'ARCHIVE', at });
      await Promise.all(rows.map((r) => patchMessage(r.id, patch)));
    },
    onMutate: ({ rows, at }) => begin(qc, rows, at),
    onError: (_e, _v, s) => s && undo(qc, s),
  });
}

export interface RestoreInput {
  rows: InboxMessage[];
  /** Resolves once the archive writes being undone have settled. */
  after?: Promise<void>;
}

/** Undo: the rows come back to the inbox at once; the write waits for the
 * archive it reverses so the two can never land out of order. */
export function useRestoreMessages() {
  const qc = useQueryClient();
  const restore = triagePatch({ type: 'RESTORE' });
  return useMutation({
    mutationFn: async ({ rows, after }: RestoreInput) => {
      await after;
      await Promise.all(rows.map((r) => patchMessage(r.id, restore)));
    },
    onMutate: ({ rows }) => begin(qc, rows, null),
    onError: (_e, _v, s) => s && undo(qc, s),
  });
}
