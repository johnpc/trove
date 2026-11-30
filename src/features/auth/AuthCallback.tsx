import { IonContent, IonPage, IonSpinner } from '@ionic/react';
import { useEffect } from 'react';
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

  useEffect(() => {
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
