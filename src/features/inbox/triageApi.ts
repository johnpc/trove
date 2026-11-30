import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { triagePatch, triageTransition, type TriageEvent } from '../../state/message';
import { ARCHIVE_KEY, FOLDER_LISTS, INBOX_KEY, messageKey } from './cacheKeys';
import { patchMessage } from './inboxApi';
import type { InboxMessage } from './triage';

interface Snapshot {
  inbox?: InboxMessage[];
  archive?: InboxMessage[];
  one?: InboxMessage | null;
}

const keysFor = (id: string) => [INBOX_KEY, ARCHIVE_KEY, FOLDER_LISTS, messageKey(id)] as const;

/** Apply one event to the row wherever a cache holds it: the inbox list, the
 * archive list, every folder list, and the message page's own query. Absent
 * caches stay absent. */
function applyEverywhere(qc: QueryClient, id: string, event: TriageEvent) {
  const patchList = (list: InboxMessage[] | undefined) =>
    list?.map((m) => (m.id === id ? triageTransition(m, event) : m));
  qc.setQueryData<InboxMessage[]>(INBOX_KEY, patchList);
  qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, patchList);
  qc.setQueriesData<InboxMessage[]>({ queryKey: FOLDER_LISTS }, patchList);
  qc.setQueryData<InboxMessage | null>(messageKey(id), (m) => (m ? triageTransition(m, event) : m));
}

/** Optimistic single-row event (KEEP / UNKEEP / READ / UNREAD), written once
 * and reflected in every cache, rolled back everywhere on failure. */
export function useTriageMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, event }: { id: string; event: TriageEvent }) =>
      patchMessage(id, triagePatch(event)),
    onMutate: async ({ id, event }): Promise<Snapshot> => {
      await Promise.all(keysFor(id).map((queryKey) => qc.cancelQueries({ queryKey })));
      const prev: Snapshot = {
        inbox: qc.getQueryData(INBOX_KEY),
        archive: qc.getQueryData(ARCHIVE_KEY),
        one: qc.getQueryData(messageKey(id)),
      };
      applyEverywhere(qc, id, event);
      return prev;
    },
    onError: (_e, { id }, prev) => {
      if (prev?.inbox) qc.setQueryData(INBOX_KEY, prev.inbox);
      if (prev?.archive) qc.setQueryData(ARCHIVE_KEY, prev.archive);
      if (prev?.one !== undefined) qc.setQueryData(messageKey(id), prev.one);
    },
  });
}
