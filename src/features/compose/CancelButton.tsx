import { IonAlert, IonButton } from '@ionic/react';
import { useCallback, useEffect, useState } from 'react';
import { overlayUp } from '../shell/overlayUp';

/** Cancel leaves at once when nothing was typed; otherwise it asks Mail's
 * question — Delete Draft, Save Draft, or keep writing — since a draft is the
 * one thing here that cannot be undone, and a saved one is never lost. */
export function CancelButton({
  dirty,
  onLeave,
  onSave,
  escape = false,
  busy = false,
}: {
  dirty: boolean;
  /** Delete the draft and go. */
  onLeave: () => void;
  /** Keep the draft (it is already saved as typed) and go. */
  onSave: () => void;
  /** Escape cancels too (the pane: Esc closes it like it closes a message). */
  escape?: boolean;
  /** A send is in flight: discarding now could discard a message that then sends. */
  busy?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const cancel = useCallback(() => {
    if (busy) return;
    if (dirty) setAsking(true);
    else onLeave();
  }, [busy, dirty, onLeave]);
  useEffect(() => {
    if (!escape) return;
    const onKey = (e: KeyboardEvent) => {
      // Escape inside the From popover closes the popover, not the draft.
      if (e.key === 'Escape' && !overlayUp()) cancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [escape, cancel]);
  return (
    <>
      <IonButton fill="clear" disabled={busy} onClick={cancel} data-testid="compose-cancel">
        Cancel
      </IonButton>
      <IonAlert
        isOpen={asking}
        header="Keep this draft?"
        message="Saved drafts wait in Drafts until you send or delete them."
        buttons={[
          { text: 'Delete Draft', role: 'destructive', handler: onLeave },
          { text: 'Save Draft', handler: onSave },
          { text: 'Cancel', role: 'cancel' },
        ]}
        onDidDismiss={() => setAsking(false)}
        data-testid="compose-discard"
      />
    </>
  );
}
