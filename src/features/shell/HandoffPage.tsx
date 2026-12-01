import { IonContent, IonPage, IonSpinner } from '@ionic/react';

/** What a hand-off page shows for the moment its exchange takes. */
export function HandoffPage({ text, testId }: { text: string; testId: string }) {
  return (
    <IonPage>
      <IonContent fullscreen className="auth">
        <div className="auth__body auth__body--center" data-testid={testId}>
          <IonSpinner name="crescent" />
          <p className="tv-muted">{text}</p>
        </div>
      </IonContent>
    </IonPage>
  );
}
