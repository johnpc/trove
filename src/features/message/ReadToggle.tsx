import { IonButton, IonIcon } from '@ionic/react';
import { mailOpenOutline, mailOutline } from 'ionicons/icons';

/** Hand the message back to the provider as new, or take it as read. The verb
 * is spelled in full ("Mark unread"): "Unread" alone sat among six verbs as a
 * noun. Where seven buttons share 344px (an iPad in portrait) it shortens. */
export function ReadToggle({ read, onToggle }: { read: boolean; onToggle: () => void }) {
  const name = read ? 'Mark unread' : 'Mark read';
  return (
    <IonButton
      className="mail__rf mail__rf--read"
      fill="clear"
      color="primary"
      onClick={onToggle}
      aria-label={name}
      title={name}
      data-testid="detail-toggle-read"
    >
      <span className="mail__rf-stack">
        {/* A closed envelope to mark unread, an open one to mark read. */}
        <IonIcon icon={read ? mailOutline : mailOpenOutline} aria-hidden="true" />
        <span className="mail__rf-label mail__rf-label--long">{name}</span>
        <span className="mail__rf-label mail__rf-label--short" aria-hidden="true">
          {read ? 'Unread' : 'Read'}
        </span>
      </span>
    </IonButton>
  );
}
