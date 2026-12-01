import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonListHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useParams } from 'react-router-dom';
import { loadStatus } from '../../state/load';
import { useMailboxes } from '../settings/mailboxApi';
import { LoadState } from '../shell/LoadState';
import { Sidebar } from '../shell/Sidebar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { FolderList } from './FolderList';
import { MailboxFacts } from './MailboxFacts';
import { NukePanel } from './NukePanel';
import { RemoveMailbox } from './RemoveMailbox';
import { useNuke } from './useNuke';
import '../settings/settings.css';
import './mailboxPage.css';

/** One mailbox: what it is, how its sync is doing, and the clean-up that
 * archives everything older than a date in one go. */
export function MailboxPage() {
  const { id = '' } = useParams();
  const mailboxes = useMailboxes();
  const mb = mailboxes.data?.find((m) => m.id === id);
  const nuke = useNuke(id, mailboxes.data?.find((m) => m.id === id)?.provider ?? null);
  useDocumentTitle(mb?.displayName ?? 'Mailbox');
  const status = loadStatus({
    isLoading: mailboxes.isLoading,
    isError: mailboxes.isError,
    isEmpty: mailboxes.isSuccess && !mb,
  });

  return (
    <IonPage className="mailbox-page">
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="You" />
          </IonButtons>
          <IonTitle data-testid="screen-title">{mb?.displayName ?? 'Mailbox'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState
          status={status}
          onRetry={() => void mailboxes.refetch()}
          emptyTitle="No such mailbox"
          emptyMessage="It may have been disconnected."
        >
          {mb && (
            <div className="settings mailbox" data-testid="mailbox-page">
              <IonListHeader>Mailbox</IonListHeader>
              <MailboxFacts mb={mb} />
              <FolderList mailboxId={mb.id} />
              <IonListHeader>Clean up</IonListHeader>
              <NukePanel nuke={nuke} />
              <RemoveMailbox mb={mb} />
            </div>
          )}
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
