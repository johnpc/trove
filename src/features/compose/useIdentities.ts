import { useMemo } from 'react';
import { useMailboxes } from '../settings/mailboxApi';

/** Who the writer is: every connected address (a reply-all must exclude them
 * all), the mailbox a new draft sends from, and whether that is known yet —
 * seeding a reply-all before it is would Cc ourselves. */
export function useIdentities() {
  const mailboxes = useMailboxes();
  const addresses = useMemo(() => (mailboxes.data ?? []).map((m) => m.address), [mailboxes.data]);
  return {
    mailboxes: mailboxes.data ?? [],
    addresses,
    first: mailboxes.data?.[0]?.id ?? '',
    known: mailboxes.isSuccess || mailboxes.isError,
  };
}
