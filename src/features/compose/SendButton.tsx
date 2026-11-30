import { IonButton } from '@ionic/react';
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
  /** The phone header's filled treatment; the pane's bar uses the plain one. */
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
      fill={solid ? 'solid' : undefined}
      disabled={busy}
      /* A string, not a boolean: React hands a custom element `true` as "". */
      aria-disabled={blocked ? 'true' : undefined}
      aria-describedby={blocked ? PROBLEM_ID : undefined}
      onClick={() => {
        if (!blocked) onSend();
      }}
      data-testid="compose-send"
    >
      {busy ? 'Sending…' : 'Send'}
    </IonButton>
  );
}
