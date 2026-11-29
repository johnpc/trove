import { IonContent, IonPage } from '@ionic/react';
import './errorFallback.css';

/** Shown when a render crash is caught by ErrorBoundary. A full reload is the
 * honest recovery (SPA state is gone); the inbox link gets people back fast. */
export function ErrorFallback({ onReload }: { onReload: () => void }) {
  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div className="error-fallback" data-testid="error-fallback">
          <span className="error-fallback__emoji" aria-hidden="true">
            📭
          </span>
          <h2 className="tv-heading error-fallback__title">Something went sideways</h2>
          <p className="tv-muted">This screen hit a snag. Reloading usually clears it.</p>
          <button
            type="button"
            className="error-fallback__reload"
            data-testid="error-reload"
            onClick={onReload}
          >
            Reload
          </button>
          <a className="error-fallback__home" href="/inbox" data-testid="error-home">
            Back to inbox
          </a>
        </div>
      </IonContent>
    </IonPage>
  );
}
