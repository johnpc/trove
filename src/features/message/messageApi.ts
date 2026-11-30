import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { INBOX_KEY, listInbox } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { settleOne } from '../inbox/writeLedger';

import { messageKey } from '../inbox/cacheKeys';

export { messageKey } from '../inbox/cacheKeys';

export async function getMessage(id: string): Promise<InboxMessage | null> {
  return settleOne(unwrap(await dataClient.models.Message.get({ id })));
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
  // Observe the inbox cache for live triage patches. Disabled, but with the
  // REAL queryFn: an observer's options become the query's, so a placeholder
  // here would answer the next invalidate with an empty inbox.
  const inboxNow = useQuery({
    queryKey: INBOX_KEY,
    enabled: false,
    queryFn: listInbox,
  }).data?.find((m) => m.id === id);
  return {
    message: inboxNow ?? q.data ?? null,
    isLoading: !fromInbox && q.isLoading,
    isError: !fromInbox && q.isError,
    refetch: q.refetch,
  };
}
