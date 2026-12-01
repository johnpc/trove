import { IonIcon } from '@ionic/react';
import { checkmarkCircle, ellipseOutline } from 'ionicons/icons';

/** What a row needs while the list is being edited: whether it is chosen,
 * and the one thing a tap does then. Absent outside select mode. */
export interface RowSelect {
  chosen: boolean;
  toggle: (id: string) => void;
}

/** The circle at the left of a row being edited: empty, or filled when chosen.
 * It is not a button — the whole row is the target, as in Mail. */
export function RowCheck({ chosen }: { chosen: boolean }) {
  return (
    <IonIcon
      className={`row__check${chosen ? ' row__check--on' : ''}`}
      icon={chosen ? checkmarkCircle : ellipseOutline}
      aria-hidden="true"
      data-testid={chosen ? 'row-check-on' : 'row-check'}
    />
  );
}
