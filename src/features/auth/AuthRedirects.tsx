import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { forgetCache } from '../../lib/persist';
import { forgetScreen, recallScreen } from '../../state/lastScreen';
import { forgetBeneath } from '../../state/resume';
import { redirectFor } from '../../state/route';
import { useRailLayout } from '../shell/useWideLayout';
import { useAuth } from './useAuth';

/** The one component that moves you when the session and the URL disagree:
 * sign in from an entry screen → where you left off (else the inbox, or
 * Mailboxes on a phone),
 * sign out → welcome, with the remembered screen and the cached mail gone.
 * Lives beside the router outlet, so it renders once and never from inside a
 * (possibly hidden) page. */
export function AuthRedirects() {
  const { status } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const phone = !useRailLayout();
  const previous = useRef(status);
  useEffect(() => {
    const ended = previous.current === 'authenticated' && status === 'unauthenticated';
    previous.current = status;
    if (status === 'unauthenticated') {
      forgetScreen();
      forgetBeneath();
      forgetCache();
    }
    // A session that ENDS here (sign out, account deleted) goes to the welcome
    // screen by navigation: the protected page does swap to Welcome in place,
    // but Ionic's outlet leaves that swapped page `ion-page-invisible` on a
    // phone (a blank screen, seen in the native shell and WebKit). A launch
    // that is merely signed out never navigates — see state/resume.ts.
    if (ended) return navigate('/welcome', { replace: true });
    // Resuming a launch is NOT done here: it happens before the router mounts
    // (state/resume.ts), because Ionic dropped this navigation at boot.
    const target = redirectFor(status, pathname, phone, recallScreen());
    if (target) navigate(target, { replace: true });
  }, [status, pathname, navigate, phone]);
  return null;
}
