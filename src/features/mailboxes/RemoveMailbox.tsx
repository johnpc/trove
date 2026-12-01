import { IonAlert, IonItem, IonLabel, IonList } from '@ionic/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MailboxRecord } from '../../lib/dataClient';
import { showToast } from '../shell/toastBus';
import { useRemoveMailbox } from './connectApi';

/** The way out of a mailbox — one that will not connect, or one the person is
 * done with. Asks first: the mail leaves Trove (nothing changes at the
 * provider), and there is no undo for that. */
export function RemoveMailbox({ mb }: { mb: MailboxRecord }) {
  const [asking, setAsking] = useState(false);
  const remove = useRemoveMailbox();
  const navigate = useNavigate();
  return (
    <IonList inset className="remove-mailbox">
      <IonItem
        button
        detail={false}
        lines="none"
        disabled={remove.isPending}
        onClick={() => setAsking(true)}
        data-testid="mailbox-remove"
      >
        <IonLabel color="danger">
          <h3>{remove.isPending ? 'Removing…' : 'Remove this mailbox'}</h3>
          <p className="tv-sub">Its mail leaves Trove. Nothing changes at {mb.address}.</p>
        </IonLabel>
      </IonItem>
      <IonAlert
        isOpen={asking}
        header={`Remove ${mb.displayName}?`}
        message={`${mb.address} and every message Trove holds for it are removed from Trove. Your mail at the provider stays as it is.`}
        onDidDismiss={() => setAsking(false)}
        buttons={[
          { text: 'Cancel', role: 'cancel' },
          {
            text: 'Remove',
            role: 'destructive',
            handler: () => {
              remove.mutate(mb.id, {
                onSuccess: () => {
                  showToast(`Removed ${mb.address}.`);
                  navigate('/settings', { replace: true });
                },
              });
            },
          },
        ]}
        data-testid="mailbox-remove-confirm"
      />
    </IonList>
  );
}
