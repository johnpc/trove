import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { INBOX_KEY, listInbox } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { settleOne } from '../inbox/writeLedger';

import { messageKey } from '../inbox/cacheKeys';
import { htmlAtProvider, unpackHtml } from '../../../amplify/functions/mail/storedHtml';

export { messageKey } from '../inbox/cacheKeys';

/** A message as the page opens it: `htmlAtProvider` when its HTML was too large
 * to keep and waits at the provider (useBodyHtml fetches it). */
export type OpenMessage = InboxMessage & { htmlAtProvider?: boolean };

/** The message and its body row (same id), in one round trip. A row written
 * before bodies had their own table still carries its own; the body row wins. */
export async function getMessage(id: string): Promise<OpenMessage | null> {
  const [m, b] = await Promise.all([
    dataClient.models.Message.get({ id }),
    dataClient.models.MessageBody.get({ id }),
  ]);
  const message = unwrap(m);
  const body = b.data;
  if (!message) return null;
  const settled = settleOne({
    ...message,
    body: body?.body ?? message.body ?? '',
    bodyHtml: unpackHtml(body?.bodyHtmlPacked) ?? body?.bodyHtml ?? message.bodyHtml ?? null,
  });
  return settled && { ...settled, htmlAtProvider: htmlAtProvider(body?.bodyHtmlPacked) };
}

/** One message by id. The inbox row (when there) opens the page at once with
 * the header and the live triage state; the body — which list reads leave out
 * — comes from its own fetch, cached per message. */
export function useMessage(id: string) {
  const qc = useQueryClient();
  const fromInbox = qc.getQueryData<InboxMessage[]>(INBOX_KEY)?.find((m) => m.id === id);
  const q = useQuery({
    queryKey: messageKey(id),
    queryFn: () => getMessage(id),
    staleTime: 10 * 60 * 1000,
  });
  // Observe the inbox cache for live triage patches. Disabled, but with the
  // REAL queryFn: an observer's options become the query's, so a placeholder
  // here would answer the next invalidate with an empty inbox.
  const inboxNow = useQuery({
    queryKey: INBOX_KEY,
    enabled: false,
    queryFn: listInbox,
  }).data?.find((m) => m.id === id);
  const row = inboxNow ?? null;
  const full = q.data ?? null;
  // The row's triage state (optimistic, instant) over the fetched body.
  const message = row
    ? {
        ...row,
        body: full?.body ?? row.body,
        bodyHtml: full?.bodyHtml ?? row.bodyHtml,
        htmlAtProvider: full?.htmlAtProvider,
      }
    : full;
  return {
    message,
    isLoading: !fromInbox && q.isLoading,
    isError: !fromInbox && q.isError,
    refetch: q.refetch,
  };
}
