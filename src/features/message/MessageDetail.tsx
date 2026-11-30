import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import { LoadState } from '../shell/LoadState';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { MessageActions, MessageArticle } from './MessageView';
import { useMessageDetail } from './useMessageDetail';
import './messageDetail.css';

/** A single email on its own page (phones; deep links everywhere). */
export function MessageDetail() {
  const { message: m, status, refetch, keep, archive } = useMessageDetail();
  useDocumentTitle(m?.subject);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/inbox" text="Inbox" />
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState status={status} onRetry={() => void refetch()} emptyTitle="This email is gone">
          {m && <MessageArticle m={m} />}
        </LoadState>
      </IonContent>
      {/* Wide screens keep the sidebar; phones keep the footer actions and the back button. */}
      <div className="mail__rail">
        <TabBar active="Mail" />
      </div>
      {m && (
        <IonFooter className="mail__footer">
          <IonToolbar>
            <MessageActions m={m} onKeep={keep} onArchive={archive} />
          </IonToolbar>
        </IonFooter>
      )}
    </IonPage>
  );
}
