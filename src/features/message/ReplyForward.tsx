import { IonButton, IonIcon } from '@ionic/react';
import {
  arrowRedoOutline,
  mailOutline,
  mailUnreadOutline,
  returnUpBackOutline,
} from 'ionicons/icons';
import { composeHref } from '../compose/composeDraft';
import type { InboxMessage } from '../inbox/triage';

/** Reply and Forward lead to the compose screen with the message quoted; Mark
 * unread hands the message back to the provider as new. On narrow phones the
 * labels hide (CSS) and the icons carry the meaning. */
export function ReplyForward({ m, onToggleRead }: { m: InboxMessage; onToggleRead?: () => void }) {
  return (
    <>
      <IonButton
        className="mail__rf"
        fill="clear"
        color="primary"
        routerLink={composeHref('reply', m)}
        aria-label="Reply"
        data-testid="detail-reply"
      >
        <IonIcon slot="start" icon={returnUpBackOutline} />
        <span className="mail__rf-label">Reply</span>
      </IonButton>
      <IonButton
        className="mail__rf"
        fill="clear"
        color="primary"
        routerLink={composeHref('forward', m)}
        aria-label="Forward"
        data-testid="detail-forward"
      >
        <IonIcon slot="start" icon={arrowRedoOutline} />
        <span className="mail__rf-label">Forward</span>
      </IonButton>
      {onToggleRead && (
        <IonButton
          className="mail__rf"
          fill="clear"
          color="primary"
          onClick={onToggleRead}
          aria-label={m.read ? 'Mark unread' : 'Mark read'}
          data-testid="detail-toggle-read"
        >
          <IonIcon slot="start" icon={m.read ? mailUnreadOutline : mailOutline} />
          <span className="mail__rf-label">{m.read ? 'Mark unread' : 'Mark read'}</span>
        </IonButton>
      )}
    </>
  );
}
