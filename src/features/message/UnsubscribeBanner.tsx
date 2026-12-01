import { IonButton } from '@ionic/react';
import type { InboxMessage } from '../inbox/triage';
import { useUnsubscribe } from './unsubscribeApi';

/** Mail's line above a mailing-list message: it names the fact and offers the
 * way out. Shown only when the sender said how (List-Unsubscribe). */
export function UnsubscribeBanner({ m }: { m: InboxMessage }) {
  // A message with no way out mounts nothing — not even the mutation.
  return m.unsubscribe ? <UnsubscribeOffer m={m} /> : null;
}

function UnsubscribeOffer({ m }: { m: InboxMessage }) {
  const leave = useUnsubscribe(m);
  return (
    <div className="mail__list" data-testid="message-unsubscribe">
      <span className="tv-muted">
        {leave.isSuccess ? 'You left this mailing list.' : 'This message is from a mailing list.'}
      </span>
      {!leave.isSuccess && (
        <IonButton
          size="small"
          fill="clear"
          color="primary"
          disabled={leave.isPending}
          onClick={() => leave.mutate()}
          data-testid="message-unsubscribe-button"
        >
          {leave.isPending ? 'Unsubscribing…' : 'Unsubscribe'}
        </IonButton>
      )}
    </div>
  );
}
