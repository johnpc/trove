import { Navigate } from 'react-router-dom';
import { Inbox } from '../inbox/Inbox';
import { MailboxesScreen } from '../mailboxes/MailboxesScreen';
import { useRailLayout } from './useWideLayout';

/** The root: a phone opens on Mailboxes (Apple Mail's shape); a screen with a
 * sidebar opens on the inbox, the sidebar being its mailbox list. (A launch
 * resumes where you left off first — AuthRedirects does that, once.) */
export function Home() {
  return useRailLayout() ? <Inbox /> : <MailboxesScreen />;
}

/** `/mailboxes`: the phone's screen; redundant beside a sidebar. */
export function MailboxesRoute() {
  return useRailLayout() ? <Navigate to="/inbox" replace /> : <MailboxesScreen />;
}
