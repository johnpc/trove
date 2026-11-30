import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ARCHIVE_KEY } from '../inbox/archiveApi';
import { INBOX_KEY } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { getMessage, messageKey } from '../message/messageApi';

/** The message a reply or forward quotes: from whichever cache holds it (inbox,
 * archive, or the message page's own), otherwise fetched. `done` turns true
 * once there is an answer either way, so the draft can be seeded exactly once. */
export function useQuoted(id: string | null): { quoted: InboxMessage | undefined; done: boolean } {
  const qc = useQueryClient();
  const inList = (key: readonly string[]) =>
    qc.getQueryData<InboxMessage[]>(key)?.find((m) => m.id === id);
  const cached = id
    ? (inList(INBOX_KEY) ?? inList(ARCHIVE_KEY) ?? qc.getQueryData<InboxMessage>(messageKey(id)))
    : undefined;
  const q = useQuery({
    queryKey: messageKey(id ?? ''),
    queryFn: () => getMessage(id ?? ''),
    enabled: !!id && !cached,
  });
  if (!id) return { quoted: undefined, done: true };
  if (cached) return { quoted: cached, done: true };
  return { quoted: q.data ?? undefined, done: q.isSuccess || q.isError };
}
