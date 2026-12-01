import { IonButton, IonButtons, IonIcon } from '@ionic/react';
import { chevronDown, chevronUp } from 'ionicons/icons';

/** Up / down through the list from a message, Apple Mail's chevrons at the
 * right of the toolbar. A missing neighbour leaves its chevron disabled. */
export function StepButtons({
  prev,
  next,
  onStep,
}: {
  prev: string | null;
  next: string | null;
  onStep: (to: string | null) => void;
}) {
  return (
    <IonButtons slot="end">
      <IonButton
        disabled={!prev}
        aria-disabled={prev ? 'false' : 'true'}
        onClick={() => onStep(prev)}
        aria-label="Previous message"
        data-testid="message-prev"
      >
        <IonIcon slot="icon-only" icon={chevronUp} />
      </IonButton>
      <IonButton
        disabled={!next}
        aria-disabled={next ? 'false' : 'true'}
        onClick={() => onStep(next)}
        aria-label="Next message"
        data-testid="message-next"
      >
        <IonIcon slot="icon-only" icon={chevronDown} />
      </IonButton>
    </IonButtons>
  );
}
