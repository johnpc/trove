import { IonButton, IonIcon } from '@ionic/react';
import { arrowUpCircle } from 'ionicons/icons';
import { PROBLEM_ID } from './draftProblem';

/** Send. While the draft is not sendable the button stays in the tab order and
 * points at the line that says why: a `disabled` button is skipped by the
 * keyboard and tells a screen reader nothing. It only truly disables while the
 * send is in flight, where a second press must be impossible. */
export function SendButton({
  busy,
  problem,
  onSend,
  solid = false,
}: {
  busy: boolean;
  problem: string | null;
  onSend: () => void;
  /** The phone header's arrow-in-a-circle (Mail's); the pane's bar spells Send. */
  solid?: boolean;
}) {
  const blocked = !!problem;
  return (
    <IonButton
      strong
      /* The toolbar sets its own text colour, which a bare solid button takes
         as its fill: Send came out charcoal on the phone while the pane's was
         purple. Say which colour it is. */
      color="primary"
      fill={solid ? 'clear' : undefined}
      className={solid ? 'compose__send-arrow' : undefined}
      aria-label={busy ? 'Sending' : 'Send'}
      disabled={busy}
      /* A string, not a boolean: React hands a custom element `true` as "". */
      aria-disabled={blocked ? 'true' : undefined}
      aria-describedby={blocked ? PROBLEM_ID : undefined}
      onClick={() => {
        if (!blocked) onSend();
      }}
      data-testid="compose-send"
    >
      {busy ? (
        'Sending…'
      ) : solid ? (
        // Mail's send: the arrow in a filled circle.
        <IonIcon slot="icon-only" icon={arrowUpCircle} aria-hidden="true" />
      ) : (
        'Send'
      )}
    </IonButton>
  );
}
