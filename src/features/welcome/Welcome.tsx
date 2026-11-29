import { IonContent, IonPage } from '@ionic/react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import './welcome.css';

/** Signed-out landing: the pitch and the two doors in. Signed-in users skip it. */
export function Welcome() {
  const { status } = useAuth();
  useDocumentTitle('Trove');
  if (status === 'authenticated') return <Navigate to="/inbox" replace />;

  return (
    <IonPage>
      <IonContent fullscreen className="welcome">
        <div className="welcome__body" data-testid="welcome">
          <img className="welcome__mark" src="/icons/icon-192.png" alt="" width="96" height="96" />
          <h1 className="welcome__title tv-heading">Trove</h1>
          <p className="welcome__tagline">Email that clears itself.</p>
          <p className="welcome__pitch tv-muted">
            Every message you’ve read is done. Swipe once to archive all of it, and keep only what
            matters — across every inbox, on every device.
          </p>
          <Link className="welcome__cta" to="/signin" data-testid="welcome-signin">
            Sign in
          </Link>
          <Link className="welcome__alt" to="/signup" data-testid="welcome-signup">
            Create an account
          </Link>
        </div>
      </IonContent>
    </IonPage>
  );
}
