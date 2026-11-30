/** The Archive view's server state: what the sweep took, and un-archiving. */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { triagePatch, triageTransition } from '../../state/message';
import { INBOX_KEY, listWhere, patchMessage } from './inboxApi';
import { sortByReceived, withoutIds, type InboxMessage } from './triage';
import { unsee } from './seenSession';

import { ARCHIVE_KEY } from './cacheKeys';

export { ARCHIVE_KEY } from './cacheKeys';

/** Everything archived, newest first — the place to find what a sweep took. */
export const listArchived = () => listWhere({ archivedAt: { attributeExists: true } });

/** The archive, fetched fresh each time the view opens (sweeps happen often). */
export function useArchivedMessages(enabled = true) {
  return useQuery({
    queryKey: ARCHIVE_KEY,
    queryFn: listArchived,
    enabled,
    refetchOnMount: 'always',
  });
}

/** Un-archive from the Archive view: the row leaves the archive and rejoins the
 * inbox at press time, in both caches; a failed write puts both back. */
/** Keep the archive cache honest without a refetch: rows that were just
 * archived join it; rows that came back leave it. */
export function archiveCacheAdd(qc: QueryClient, rows: InboxMessage[], archivedAt: string) {
  const ids = new Set(rows.map((r) => r.id));
  qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, (list) =>
    list
      ? sortByReceived([...withoutIds(list, ids), ...rows.map((r) => ({ ...r, archivedAt }))])
      : list,
  );
}
export function archiveCacheRemove(qc: QueryClient, ids: string[]) {
  qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, (list) =>
    list ? withoutIds(list, new Set(ids)) : list,
  );
}

export function useRestoreFromArchive() {
  const qc = useQueryClient();
  const restore = triagePatch({ type: 'RESTORE' });
  return useMutation({
    mutationFn: async (row: InboxMessage) => patchMessage(row.id, restore),
    onMutate: async (row) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: ARCHIVE_KEY }),
        qc.cancelQueries({ queryKey: INBOX_KEY }),
      ]);
      const prev = {
        archive: qc.getQueryData<InboxMessage[]>(ARCHIVE_KEY),
        inbox: qc.getQueryData<InboxMessage[]>(INBOX_KEY),
      };
      qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, (list) =>
        withoutIds(list ?? [], new Set([row.id])),
      );
      qc.setQueryData<InboxMessage[]>(INBOX_KEY, (list) =>
        sortByReceived([...(list ?? []), triageTransition(row, { type: 'RESTORE' })]),
      );
      // Back as unseen, like Undo: the next sweep must not retake it by habit.
      unsee([row.id]);
      return prev;
    },
    onError: (_e, _row, prev) => {
      if (prev?.archive) qc.setQueryData(ARCHIVE_KEY, prev.archive);
      if (prev?.inbox) qc.setQueryData(INBOX_KEY, prev.inbox);
    },
  });
}
