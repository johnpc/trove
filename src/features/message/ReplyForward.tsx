import { IonButton, IonIcon } from '@ionic/react';
import {
  arrowRedoOutline,
  arrowUndoOutline,
  mailOpenOutline,
  mailOutline,
  returnUpBackOutline,
} from 'ionicons/icons';
import { composeHref } from '../compose/composeDraft';
import type { InboxMessage } from '../inbox/triage';

/** Reply and Forward lead to the compose screen with the message quoted; Mark
 * unread hands the message back to the provider as new. On narrow phones the
 * labels hide (CSS) and the icons carry the meaning. */
export function ReplyForward({
  m,
  onToggleRead,
  canReplyAll = false,
}: {
  m: InboxMessage;
  onToggleRead?: () => void;
  /** Others were on the thread (decided with every address we own in hand). */
  canReplyAll?: boolean;
}) {
  return (
    <>
      <IonButton
        className="mail__rf"
        fill="clear"
        color="primary"
        routerLink={composeHref('reply', m)}
        aria-label="Reply"
        title="Reply"
        data-testid="detail-reply"
      >
        <span className="mail__rf-stack">
          <IonIcon icon={returnUpBackOutline} aria-hidden="true" />
          <span className="mail__rf-label">Reply</span>
        </span>
      </IonButton>
      {canReplyAll && (
        <IonButton
          className="mail__rf mail__rf--reply-all"
          fill="clear"
          color="primary"
          routerLink={composeHref('replyAll', m)}
          aria-label="Reply all"
          title="Reply all"
          data-testid="detail-reply-all"
        >
          {/* A different glyph from Reply; the word is always on screen, so no
              "all" has to ride a bare arrow. */}
          <span className="mail__rf-stack">
            <IonIcon icon={arrowUndoOutline} aria-hidden="true" />
            <span className="mail__rf-label mail__rf-label--long">Reply all</span>
            {/* Where seven buttons share 344px (an iPad in portrait) the word shortens. */}
            <span className="mail__rf-label mail__rf-label--short" aria-hidden="true">
              All
            </span>
          </span>
        </IonButton>
      )}
      <IonButton
        className="mail__rf"
        fill="clear"
        color="primary"
        routerLink={composeHref('forward', m)}
        aria-label="Forward"
        title="Forward"
        data-testid="detail-forward"
      >
        <span className="mail__rf-stack">
          <IonIcon icon={arrowRedoOutline} aria-hidden="true" />
          <span className="mail__rf-label">Forward</span>
        </span>
      </IonButton>
      {onToggleRead && (
        <IonButton
          className="mail__rf mail__rf--read"
          fill="clear"
          color="primary"
          onClick={onToggleRead}
          aria-label={m.read ? 'Mark unread' : 'Mark read'}
          title={m.read ? 'Mark unread' : 'Mark read'}
          data-testid="detail-toggle-read"
        >
          <span className="mail__rf-stack">
            {/* A closed envelope to mark unread, an open one to mark read. */}
            <IonIcon icon={m.read ? mailOutline : mailOpenOutline} aria-hidden="true" />
            {/* The word under the icon; the full "Mark unread" is the button's name. */}
            <span className="mail__rf-label">{m.read ? 'Unread' : 'Read'}</span>
          </span>
        </IonButton>
      )}
    </>
  );
}
