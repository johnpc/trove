import { IonIcon } from '@ionic/react';
import { cloudOfflineOutline } from 'ionicons/icons';
import { useOnline } from '../../lib/useOnline';

/** One quiet line under the header while there is no network: the list is
 * what was last synced, and a change made now will be rolled back with a
 * toast. Said once, in place, instead of a surprise on the first tap. */
export function OfflineNote() {
  const online = useOnline();
  if (online) return null;
  return (
    <p className="offline-note" role="status" data-testid="offline-note">
      <IonIcon icon={cloudOfflineOutline} aria-hidden="true" />
      You&rsquo;re offline. This is your mail as of the last sync.
    </p>
  );
}
