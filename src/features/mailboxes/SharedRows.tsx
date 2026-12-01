import { IonBadge, IonIcon, IonItem, IonLabel } from '@ionic/react';
import { archiveOutline, documentTextOutline } from 'ionicons/icons';

/** The lists every account shares, under the mailboxes: the Archive (what the
 * sweep took) and Drafts (what was put down for later), as Mail orders them. */
export function SharedRows({ drafts }: { drafts: number }) {
  return (
    <>
      <IonItem routerLink="/archive" detail data-testid="mailboxes-archive">
        <span className="mbx__slot" slot="start" aria-hidden="true">
          <IonIcon icon={archiveOutline} />
        </span>
        <IonLabel>Archive</IonLabel>
      </IonItem>
      <IonItem routerLink="/drafts" detail data-testid="mailboxes-drafts">
        <span className="mbx__slot" slot="start" aria-hidden="true">
          <IonIcon icon={documentTextOutline} />
        </span>
        <IonLabel>Drafts</IonLabel>
        {!!drafts && <IonBadge slot="end">{drafts}</IonBadge>}
      </IonItem>
    </>
  );
}
