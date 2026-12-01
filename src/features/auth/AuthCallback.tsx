import { useLocation } from 'react-router-dom';
import { HandoffPage } from '../shell/HandoffPage';
import { reason, useHandoff } from '../shell/useHandoff';
import { useAuth } from './useAuth';
import { consumeGoogleCallback } from './webSocial';
import { signInWithIdToken } from './tokenSignIn';

/** Landing page for the Google web redirect: exchanges the token in the URL
 * fragment for a Cognito session, then goes home. Anything odd goes back to
 * sign-in with a toast; nothing here is user-visible for more than a moment. */
export function AuthCallback() {
  const { hash } = useLocation();
  const { refresh } = useAuth();
  useHandoff(async () => {
    const identity = consumeGoogleCallback(hash);
    if (!identity) return { to: '/signin' };
    try {
      await signInWithIdToken(identity);
      await refresh();
      return { to: '/inbox' };
    } catch (e) {
      return { to: '/signin', note: reason(e instanceof Error ? e : null, 'Sign-in failed.') };
    }
  });
  return <HandoffPage text="Signing you in…" testId="auth-callback" />;
}
