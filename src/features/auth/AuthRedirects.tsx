import { useEffect } from 'react';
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
  useEffect(() => {
    if (status === 'unauthenticated') {
      forgetScreen();
      forgetBeneath();
      forgetCache();
    }
    // Resuming a launch is NOT done here: it happens before the router mounts
    // (state/resume.ts), because Ionic dropped this navigation at boot.
    const target = redirectFor(status, pathname, phone, recallScreen());
    if (target) navigate(target, { replace: true });
  }, [status, pathname, navigate, phone]);
  return null;
}
