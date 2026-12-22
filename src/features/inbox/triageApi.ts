import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { triagePatch, triageTransition, type TriageEvent } from '../../state/message';
import { ARCHIVE_KEY, FOLDER_LISTS, INBOX_KEY, messageKey, SEARCH_LISTS } from './cacheKeys';
import { patchMessage } from './inboxApi';
import type { InboxMessage } from './triage';
import { forget, remember } from './writeLedger';

/** The row as each cache held it before the event (absent where it was absent). */
type Before = { key: readonly string[]; row: InboxMessage | undefined }[];

const listKeys = (qc: QueryClient) => [
  INBOX_KEY,
  ARCHIVE_KEY,
  ...[FOLDER_LISTS, SEARCH_LISTS].flatMap((prefix) =>
    qc
      .getQueryCache()
      .findAll({ queryKey: prefix })
      .map((q) => q.queryKey as readonly string[]),
  ),
];

/** Apply one event to the row wherever a cache holds it: the inbox list, the
 * archive list, every folder list, every search result, and the message page's own query. Absent
 * caches stay absent. */
function applyEverywhere(qc: QueryClient, id: string, event: TriageEvent) {
  const patchList = (list: InboxMessage[] | undefined) =>
    list?.map((m) => (m.id === id ? triageTransition(m, event) : m));
  for (const key of listKeys(qc)) qc.setQueryData<InboxMessage[]>(key, patchList);
  qc.setQueryData<InboxMessage | null>(messageKey(id), (m) => (m ? triageTransition(m, event) : m));
}

/** Cancel in-flight reads (a cancel reverts to pre-fetch state, so it must
 * settle before any patch) and remember this one row as every cache held it. */
async function snapshot(qc: QueryClient, id: string) {
  const lists = listKeys(qc);
  const keys = [...lists, messageKey(id)];
  await Promise.all(keys.map((queryKey) => qc.cancelQueries({ queryKey })));
  const before: Before = lists.map((key) => ({
    key,
    row: qc.getQueryData<InboxMessage[]>(key)?.find((m) => m.id === id),
  }));
  return { before, one: qc.getQueryData<InboxMessage | null>(messageKey(id)) };
}

/** Only THIS row goes back: other optimistic changes in flight stay. */
function putRowBack(qc: QueryClient, id: string, before: Before) {
  for (const { key, row } of before) {
    qc.setQueryData<InboxMessage[]>(key, (list) =>
      list?.map((m) => (m.id === id && row ? row : m)),
    );
  }
}

/** Optimistic single-row event (KEEP / UNKEEP / READ / UNREAD), written once
 * and reflected in every cache, with only that row rolled back on failure. */
export function useTriageMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, event }: { id: string; event: TriageEvent }) =>
      patchMessage(id, triagePatch(event)),
    onMutate: async ({ id, event }) => {
      const snap = await snapshot(qc, id);
      remember([id], triagePatch(event));
      applyEverywhere(qc, id, event);
      return snap;
    },
    onError: (_e, { id }, ctx) => {
      forget([id]);
      if (!ctx) return;
      putRowBack(qc, id, ctx.before);
      if (ctx.one !== undefined) qc.setQueryData(messageKey(id), ctx.one);
    },
  });
}
