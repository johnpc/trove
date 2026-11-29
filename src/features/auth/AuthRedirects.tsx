import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { redirectFor } from '../../state/route';
import { useAuth } from './useAuth';

/** The one component that moves you when the session and the URL disagree:
 * sign in → inbox, sign out → welcome. Lives beside the router outlet, so it
 * renders once and never from inside a (possibly hidden) page. */
export function AuthRedirects() {
  const { status } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const target = redirectFor(status, pathname);
    if (target) navigate(target, { replace: true });
  }, [status, pathname, navigate]);
  return null;
}
