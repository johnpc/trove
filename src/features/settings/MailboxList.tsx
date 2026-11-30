import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';
import { loadStatus } from '../../state/load';
import { LoadState } from '../shell/LoadState';

const PROVIDER_LABEL: Record<NonNullable<MailboxRecord['provider']>, string> = {
  DEMO: 'Demo',
  GMAIL: 'Gmail',
  OUTLOOK: 'Outlook',
  ICLOUD: 'iCloud',
  IMAP: 'IMAP',
};

interface Props {
  mailboxes: MailboxRecord[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** The connected accounts, plus the (not yet live) door to add another. */
export function MailboxList({ mailboxes, isLoading, isError, onRetry }: Props) {
  return (
    <LoadState
      status={loadStatus({ isLoading, isError, isEmpty: mailboxes?.length === 0 })}
      onRetry={onRetry}
      emptyTitle="No mailboxes yet"
    >
      <IonList inset data-testid="mailbox-list">
        {(mailboxes ?? []).map((mb) => (
          <IonItem key={mb.id} data-testid="mailbox-row">
            <IonLabel>
              <h3>{mb.displayName}</h3>
              <p className="tv-sub">{mb.address}</p>
            </IonLabel>
            <IonNote slot="end">{PROVIDER_LABEL[mb.provider ?? 'DEMO']}</IonNote>
          </IonItem>
        ))}
        <IonItem disabled data-testid="mailbox-connect">
          <IonLabel>Connect another account</IonLabel>
          <IonNote slot="end">Coming soon</IonNote>
        </IonItem>
      </IonList>
    </LoadState>
  );
}
