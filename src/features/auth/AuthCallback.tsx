import { IonContent, IonPage, IonSpinner } from '@ionic/react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { showToast } from '../shell/toastBus';
import { useAuth } from './useAuth';
import { consumeGoogleCallback } from './webSocial';
import { signInWithIdToken } from './tokenSignIn';

/** Landing page for the Google web redirect: exchanges the token in the URL
 * fragment for a Cognito session, then goes home. Anything odd goes back to
 * sign-in with a toast; nothing here is user-visible for more than a moment. */
export function AuthCallback() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  // The router re-renders this page (and hands out a new `navigate`) while the
  // exchange is in flight; the one-time state would read as "not ours" on a
  // second pass and bounce to sign-in mid-flow. Run exactly once per mount.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const back = () => navigate('/signin', { replace: true });
    const identity = consumeGoogleCallback(hash);
    if (!identity) {
      back();
      return;
    }
    signInWithIdToken(identity)
      .then(refresh)
      .then(() => navigate('/inbox', { replace: true }))
      .catch((e: Error) => {
        showToast(e.message || 'Sign-in failed.');
        back();
      });
  }, [hash, navigate, refresh]);

  return (
    <IonPage>
      <IonContent fullscreen className="auth">
        <div className="auth__body auth__body--center" data-testid="auth-callback">
          <IonSpinner name="crescent" />
          <p className="tv-muted">Signing you in…</p>
        </div>
      </IonContent>
    </IonPage>
  );
}
