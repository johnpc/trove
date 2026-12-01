import { IonContent, IonPage } from '@ionic/react';
import { Link } from 'react-router-dom';
import { SocialSignIn } from '../auth/SocialSignIn';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import './welcome.css';

/** Signed-out landing: the pitch and the two doors in. (AuthRedirects sends
 * signed-in users straight to the inbox.) */
export function Welcome() {
  useDocumentTitle('Trove');

  return (
    <IonPage>
      <IonContent fullscreen className="welcome">
        <div className="welcome__body" data-testid="welcome">
          <img className="welcome__mark" src="/icons/icon-192.png" alt="" width="96" height="96" />
          <h1 className="welcome__title tv-heading">Trove</h1>
          <p className="welcome__tagline">Email that clears itself.</p>
          <p className="welcome__pitch tv-muted">
            Every message you’ve seen is done. One sweep archives all of it; you keep only what
            matters.
          </p>
          <SocialSignIn />
          <Link className="welcome__cta" to="/signin" data-testid="welcome-signin">
            Sign in with email
          </Link>
          <Link className="welcome__alt" to="/signup" data-testid="welcome-signup">
            Create an account
          </Link>
        </div>
      </IonContent>
    </IonPage>
  );
}
