import { IonAlert, IonButton } from '@ionic/react';
import { useCallback, useEffect, useState } from 'react';

/** Cancel leaves at once when nothing was typed; otherwise it asks first — a
 * draft is the one thing here that cannot be undone. */
export function CancelButton({
  dirty,
  onLeave,
  escape = false,
}: {
  dirty: boolean;
  onLeave: () => void;
  /** Escape cancels too (the pane: Esc closes it like it closes a message). */
  escape?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const cancel = useCallback(() => (dirty ? setAsking(true) : onLeave()), [dirty, onLeave]);
  useEffect(() => {
    if (!escape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [escape, cancel]);
  return (
    <>
      <IonButton fill="clear" onClick={cancel} data-testid="compose-cancel">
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
