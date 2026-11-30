import { IonAlert, IonButton } from '@ionic/react';
import { useState } from 'react';

/** Cancel leaves at once when nothing was typed; otherwise it asks first — a
 * draft is the one thing here that cannot be undone. */
export function CancelButton({ dirty, onLeave }: { dirty: boolean; onLeave: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IonButton
        fill="clear"
        onClick={() => (dirty ? setAsking(true) : onLeave())}
        data-testid="compose-cancel"
      >
        Cancel
      </IonButton>
      <IonAlert
        isOpen={asking}
        header="Discard this message?"
        message="What you typed will be lost."
        buttons={[
          { text: 'Keep writing', role: 'cancel' },
          { text: 'Discard', role: 'destructive', handler: onLeave },
        ]}
        onDidDismiss={() => setAsking(false)}
        data-testid="compose-discard"
      />
    </>
  );
}
