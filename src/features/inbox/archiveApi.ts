/** The Archive view's server state: what the sweep took, and un-archiving. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { triagePatch, triageTransition } from '../../state/message';
import { INBOX_KEY, listWhere, patchMessage } from './inboxApi';
import { sortByReceived, withoutIds, type InboxMessage } from './triage';
import { unsee } from './seenSession';

export const ARCHIVE_KEY = ['archive'] as const;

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
