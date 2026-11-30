import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonList,
  IonListHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { mailUnreadOutline } from 'ionicons/icons';
import { useParams } from 'react-router-dom';
import { useMailboxes } from '../settings/mailboxApi';
import { mailboxTag } from '../settings/mailboxTag';
import { EmptyState } from '../shell/EmptyState';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { NukePanel } from './NukePanel';
import { useNuke } from './useNuke';
import '../settings/settings.css';
import './mailboxPage.css';

/** One mailbox: what it is, how its sync is doing, and the clean-up that
 * archives everything older than a date in one go. */
export function MailboxPage() {
  const { id = '' } = useParams();
  const mailboxes = useMailboxes();
  const mb = mailboxes.data?.find((m) => m.id === id);
  const nuke = useNuke(id);
  useDocumentTitle(mb?.displayName ?? 'Mailbox');

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="You" />
          </IonButtons>
          <IonTitle data-testid="screen-title">{mb?.displayName ?? 'Mailbox'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {mailboxes.isSuccess && !mb ? (
          <EmptyState
            icon={mailUnreadOutline}
            title="No such mailbox"
            message="It may have been disconnected."
          />
        ) : (
          <div className="settings mailbox" data-testid="mailbox-page">
            <IonListHeader>Account</IonListHeader>
            <IonList inset>
              <div className="mailbox__facts">
                <p className="mailbox__address" data-testid="mailbox-address">
                  {mb?.address ?? '…'}
                </p>
                <p className="tv-sub">{mb ? mailboxTag(mb) : ''}</p>
              </div>
            </IonList>
            <IonListHeader>Clean up</IonListHeader>
            <NukePanel nuke={nuke} />
          </div>
        )}
      </IonContent>
      <TabBar active="You" />
    </IonPage>
  );
}
