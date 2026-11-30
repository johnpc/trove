import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';
import { loadStatus } from '../../state/load';
import { useGmailConnect } from '../mailboxes/useGmailConnect';
import { LoadState } from '../shell/LoadState';
import { mailboxTag } from './mailboxTag';

interface Props {
  mailboxes: MailboxRecord[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** The connected accounts, plus the doors to add Gmail or an IMAP account. */
export function MailboxList({ mailboxes, isLoading, isError, onRetry }: Props) {
  const gmail = useGmailConnect();
  return (
    <LoadState
      // Never "empty": the connect rows must show even before the first mailbox.
      status={loadStatus({ isLoading, isError, isEmpty: false })}
      onRetry={onRetry}
      emptyTitle="No mailboxes yet"
    >
      <IonList inset data-testid="mailbox-list">
        {mailboxes?.length === 0 && (
          <IonItem lines="full" data-testid="mailbox-empty">
            <IonLabel>
              <p className="tv-sub">No mailboxes yet. Connect one below.</p>
            </IonLabel>
          </IonItem>
        )}
        {(mailboxes ?? []).map((mb) => (
          <IonItem
            key={mb.id}
            button
            detail
            routerLink={`/mailboxes/${mb.id}`}
            data-testid="mailbox-row"
          >
            <IonLabel>
              <h3>{mb.displayName}</h3>
              <p className="tv-sub">
                {mb.syncStatus === 'ERROR' && mb.syncError ? mb.syncError : mb.address}
              </p>
            </IonLabel>
            <IonNote slot="end">{mailboxTag(mb)}</IonNote>
          </IonItem>
        ))}
        <IonItem
          button
          detail
          disabled={gmail.busy}
          onClick={() => void gmail.start()}
          data-testid="mailbox-connect-gmail"
        >
          <IonLabel>
            {gmail.busy ? 'Connecting Gmail…' : 'Connect Gmail'}
            {gmail.error && <p className="tv-sub">{gmail.error}</p>}
          </IonLabel>
        </IonItem>
        <IonItem button detail routerLink="/connect/imap" data-testid="mailbox-connect-imap">
          <IonLabel>Connect iCloud or IMAP</IonLabel>
        </IonItem>
      </IonList>
    </LoadState>
  );
}
