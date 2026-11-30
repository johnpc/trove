import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ARCHIVE_KEY } from '../inbox/archiveApi';
import { INBOX_KEY } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { getMessage, messageKey } from '../message/messageApi';

interface Quoted {
  quoted: InboxMessage | undefined;
  /** There is an answer either way, so the draft can be seeded exactly once. */
  done: boolean;
  /** The fetch failed: a reply with nothing to quote must say so, not degrade
   * into an empty new message. */
  failed: boolean;
  refetch: () => void;
}

/** The message as some cache already holds it: the inbox list, the archive
 * list, or the message page's own query. */
function cachedMessage(qc: QueryClient, id: string | null): InboxMessage | undefined {
  if (!id) return undefined;
  const inList = (key: readonly string[]) =>
    qc.getQueryData<InboxMessage[]>(key)?.find((m) => m.id === id);
  return inList(INBOX_KEY) ?? inList(ARCHIVE_KEY) ?? qc.getQueryData<InboxMessage>(messageKey(id));
}

/** The message a reply or forward quotes: from whichever cache holds it (inbox,
 * archive, or the message page's own), otherwise fetched. */
export function useQuoted(id: string | null): Quoted {
  const qc = useQueryClient();
  const cached = cachedMessage(qc, id);
  const q = useQuery({
    queryKey: messageKey(id ?? ''),
    queryFn: () => getMessage(id ?? ''),
    enabled: !!id && !cached,
  });
  const refetch = () => void q.refetch();
  if (!id) return { quoted: undefined, done: true, failed: false, refetch };
  if (cached) return { quoted: cached, done: true, failed: false, refetch };
  const missing = q.isError || (q.isSuccess && !q.data);
  return { quoted: q.data ?? undefined, done: q.isSuccess || q.isError, failed: missing, refetch };
}
