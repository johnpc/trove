import { useIonRouter } from '@ionic/react';
import { useEffect } from 'react';
import { badgeCount } from '../../state/notify';
import { useAuth } from '../auth/useAuth';
import { isNativeShell } from '../auth/nativeSocial';
import { useInboxMessages } from '../inbox/inboxApi';
import { startNotifications, useNotify } from './notifyStore';
import { onPushTap, setAppBadge } from './pushClient';

/** The app's side of notifications, beside the router: once signed in, find
 * where permission stands (and register if it was granted); open the message
 * a banner was about; keep the icon's number right while Trove is open. */
export function PushBridge() {
  const { status } = useAuth();
  const router = useIonRouter();
  useEffect(() => {
    if (status === 'authenticated' && isNativeShell())
      void startNotifications().catch(() => undefined);
  }, [status]);
  // A banner about one message opens it; a banner about several opens the inbox.
  useEffect(() => onPushTap((id) => router.push(id ? `/mail/${id}` : '/inbox')), [router]);
  // Only once the person said yes: the badge plugin asks iOS for permission
  // itself the first time it sets a number, and on the simulator that put
  // iOS's prompt up the moment someone signed in, before they had touched
  // Settings. The prompt belongs to "Turn on notifications".
  const { permission } = useNotify();
  return status === 'authenticated' && isNativeShell() && permission === 'granted' ? (
    <BadgeSync />
  ) : null;
}

/** Reading mail in the app moves the badge at once; the server's number only
 * arrives with the next notification. */
function BadgeSync() {
  const inbox = useInboxMessages();
  const { prefs } = useNotify();
  const count = badgeCount(prefs.badge, inbox.data ?? []);
  useEffect(() => {
    if (inbox.data) void setAppBadge(count).catch(() => undefined);
  }, [count, inbox.data]);
  return null;
}
