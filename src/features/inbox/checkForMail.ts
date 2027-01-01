import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { dataClient, unwrap } from '../../lib/dataClient';
import { MAILBOXES_KEY } from '../settings/mailboxApi';

/** Ask the mail server for new mail in every one of the caller's mailboxes,
 * now. Answers how many messages arrived. */
export async function syncNow(): Promise<number> {
  return unwrap(await dataClient.mutations.syncNow()) ?? 0;
}

/** Pull-to-refresh (and the wide screen's refresh button): the server checks
 * the provider first, THEN the list is read, so what just arrived is in it.
 * The background sync only runs every quarter hour; this is how "check now"
 * means now. A check that fails (offline, the provider busy, a mailbox the
 * schedule has mid-pull) still re-reads the list: the spinner must settle on
 * what there is, not hang on what there is not. The mailbox list is re-read
 * too, for its "Updated just now". */
export function useCheckForMail<T>(refetch: () => Promise<T>) {
  const queryClient = useQueryClient();
  const check = useMutation({ mutationFn: syncNow });
  const { mutateAsync } = check;
  const run = useCallback(async () => {
    await mutateAsync().catch(() => undefined);
    await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: MAILBOXES_KEY })]);
  }, [mutateAsync, refetch, queryClient]);
  return { run, pending: check.isPending };
}
