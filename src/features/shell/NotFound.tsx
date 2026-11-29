import { IonContent, IonPage } from '@ionic/react';
import { Link } from 'react-router-dom';
import './errorFallback.css';

/** 404 for any unmatched route — a friendly dead-end back to the inbox. */
export function NotFound() {
  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="error-fallback" data-testid="not-found">
          <span className="error-fallback__emoji" aria-hidden="true">
            🗺️
          </span>
          <h2 className="tv-heading error-fallback__title">Nothing here</h2>
          <p className="tv-muted">That page doesn’t exist. Let’s get you back to your mail.</p>
          <Link className="error-fallback__reload" to="/inbox" data-testid="not-found-home">
            Back to inbox
          </Link>
        </div>
      </IonContent>
    </IonPage>
  );
}
