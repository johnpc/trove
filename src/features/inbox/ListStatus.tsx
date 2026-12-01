import { useMailboxes } from '../settings/mailboxApi';
import { lastSyncOf, statusLine } from './listFoot';

/** Mail's line at the foot of a list: how much mail is here, and when it last
 * arrived. Quiet, and the only place the app says the sync is alive. */
export function ListStatus({ count }: { count: number }) {
  const mailboxes = useMailboxes().data ?? [];
  if (mailboxes.length === 0) return null;
  return (
    <p className="inbox__status tv-muted" role="status" data-testid="list-status">
      {statusLine(count, lastSyncOf(mailboxes))}
    </p>
  );
}
