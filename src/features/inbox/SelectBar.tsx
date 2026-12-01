import { IonButton, IonFooter, IonToolbar } from '@ionic/react';
import type { Selection } from './useSelection';

/** Mail's bar under a list being edited: what the chosen messages can be told
 * to do. Every verb is off until something is picked, so the bar is the same
 * shape the moment Edit is tapped as it is with ten rows chosen. */
export function SelectBar({ selection }: { selection: Selection }) {
  const none = selection.count === 0;
  return (
    <IonFooter className="phone-bar select-bar">
      <IonToolbar>
        <div className="phone-bar__row phone-bar__row--spread">
          <IonButton
            fill="clear"
            disabled={none}
            aria-disabled={none ? 'true' : 'false'}
            onClick={selection.keep}
            data-testid="select-keep"
          >
            Keep
          </IonButton>
          <IonButton
            fill="clear"
            disabled={none}
            aria-disabled={none ? 'true' : 'false'}
            onClick={selection.unread}
            data-testid="select-unread"
          >
            Unread
          </IonButton>
          <IonButton
            fill="clear"
            disabled={none}
            aria-disabled={none ? 'true' : 'false'}
            onClick={selection.archive}
            data-testid="select-archive"
          >
            Archive
          </IonButton>
        </div>
      </IonToolbar>
    </IonFooter>
  );
}
