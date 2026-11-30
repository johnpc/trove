import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';
import { formatFull } from '../inbox/triage';
import { mailboxTag } from '../settings/mailboxTag';

/** The mailbox's account rows: address with its provider tag, the last sync,
 * and the sync error when there is one. Same shape as the You list. */
export function MailboxFacts({ mb }: { mb: MailboxRecord }) {
  return (
    <IonList inset>
      <IonItem>
        <IonLabel>
          <h3 data-testid="mailbox-address">{mb.address}</h3>
          <p className="tv-sub">{mb.displayName}</p>
        </IonLabel>
        <IonNote slot="end">{mailboxTag(mb)}</IonNote>
      </IonItem>
      {mb.lastSyncedAt && (
        <IonItem>
          <IonLabel>
            <h3>Last synced</h3>
            <p className="tv-sub">{formatFull(mb.lastSyncedAt)}</p>
          </IonLabel>
        </IonItem>
      )}
      {mb.syncStatus === 'ERROR' && mb.syncError && (
        <IonItem>
          <IonLabel>
            <h3>Needs attention</h3>
            <p className="tv-sub" data-testid="mailbox-sync-error">
              {mb.syncError}
            </p>
          </IonLabel>
        </IonItem>
      )}
    </IonList>
  );
}
