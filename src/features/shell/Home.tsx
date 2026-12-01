import { Navigate } from 'react-router-dom';
import { recallScreen } from '../../state/lastScreen';
import { Inbox } from '../inbox/Inbox';
import { MailboxesScreen } from '../mailboxes/MailboxesScreen';
import { useRailLayout } from './useWideLayout';

/** The root. A launch resumes where you left off (Mail does not start you
 * over); failing that, a phone opens on Mailboxes (Apple Mail's shape) and a
 * screen with a sidebar opens on the inbox, the sidebar being its mailbox list. */
export function Home() {
  const rail = useRailLayout();
  const back = takeResume();
  if (back) return <Navigate to={back} replace />;
  return rail ? <Inbox /> : <MailboxesScreen />;
}

/** The remembered screen, once per launch: a launch resumes there; going back
 * to "/" later must land on the root itself, or Back would bounce forward. */
function takeResume(): string | null {
  try {
    if (sessionStorage.getItem('trove.resumed')) return null;
    sessionStorage.setItem('trove.resumed', '1');
  } catch {
    return null;
  }
  return recallScreen();
}

/** `/mailboxes`: the phone's screen; redundant beside a sidebar. */
export function MailboxesRoute() {
  return useRailLayout() ? <Navigate to="/inbox" replace /> : <MailboxesScreen />;
}
