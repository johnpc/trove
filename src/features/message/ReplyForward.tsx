import { IonButton, IonIcon } from '@ionic/react';
import { arrowRedoOutline, returnUpBackOutline } from 'ionicons/icons';
import { composeHref } from '../compose/composeDraft';
import type { InboxMessage } from '../inbox/triage';

/** Reply and Forward lead to the compose screen with the message quoted. */
export function ReplyForward({ m }: { m: InboxMessage }) {
  return (
    <>
      <IonButton
        fill="clear"
        color="primary"
        routerLink={composeHref('reply', m)}
        data-testid="detail-reply"
      >
        <IonIcon slot="start" icon={returnUpBackOutline} />
        Reply
      </IonButton>
      <IonButton
        fill="clear"
        color="primary"
        routerLink={composeHref('forward', m)}
        data-testid="detail-forward"
      >
        <IonIcon slot="start" icon={arrowRedoOutline} />
        Forward
      </IonButton>
    </>
  );
}
