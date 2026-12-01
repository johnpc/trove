import { IonButton, IonIcon, IonSpinner } from '@ionic/react';
import { refreshOutline } from 'ionicons/icons';

/** The way to ask for new mail where there is no pull-down: beside a sidebar
 * the list column scrolls on its own, so Ionic's refresher never fires there,
 * and a wide screen had no refresh at all. Spins while the read is in flight. */
export function RefreshButton({
  fetching,
  onRefresh,
}: {
  fetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <IonButton
      fill="clear"
      onClick={onRefresh}
      disabled={fetching}
      /* Ionic's `disabled` is a property on the custom element; the aria state
         is what a screen reader hears, so it is said explicitly. */
      aria-disabled={fetching ? 'true' : 'false'}
      aria-label={fetching ? 'Checking for mail' : 'Check for mail'}
      title="Check for mail"
      data-testid="list-refresh"
    >
      {fetching ? (
        <IonSpinner name="crescent" className="list-refresh__spinner" />
      ) : (
        <IonIcon slot="icon-only" icon={refreshOutline} aria-hidden="true" />
      )}
    </IonButton>
  );
}
