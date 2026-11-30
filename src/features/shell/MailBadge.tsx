import { QueryClientContext } from '@tanstack/react-query';
import { useContext } from 'react';
import { useInboxMessages } from '../inbox/inboxApi';
import { unreadCounts } from './unreadCounts';

/** Unread count on the phone's Mail tab. Rendered only under a QueryClient
 * (the tab bar also appears in screens tested without one). */
export function MailBadge() {
  return useContext(QueryClientContext) ? <LiveBadge /> : null;
}

function LiveBadge() {
  const inbox = useInboxMessages();
  const n = unreadCounts(inbox.data ?? []).total;
  if (!n) return null;
  return (
    <span className="tab-bar__badge" aria-label={`${n} unread`} data-testid="tab-mail-badge">
      {n > 99 ? '99+' : n}
    </span>
  );
}
