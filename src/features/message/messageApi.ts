import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { INBOX_KEY } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';

const messageKey = (id: string) => ['message', id] as const;

export async function getMessage(id: string): Promise<InboxMessage | null> {
  return unwrap(await dataClient.models.Message.get({ id }));
}

/** One message by id. Reads straight from the inbox cache when the row is
 * there (instant open, and triage patches show immediately); otherwise fetches. */
export function useMessage(id: string) {
  const qc = useQueryClient();
  const fromInbox = qc.getQueryData<InboxMessage[]>(INBOX_KEY)?.find((m) => m.id === id);
  const q = useQuery({
    queryKey: messageKey(id),
    queryFn: () => getMessage(id),
    enabled: !fromInbox,
  });
  const inboxNow = useQuery({
    queryKey: INBOX_KEY,
    enabled: false,
    queryFn: () => [] as InboxMessage[],
  }).data?.find((m) => m.id === id);
  return {
    message: inboxNow ?? q.data ?? null,
    isLoading: !fromInbox && q.isLoading,
    isError: !fromInbox && q.isError,
    refetch: q.refetch,
  };
}
