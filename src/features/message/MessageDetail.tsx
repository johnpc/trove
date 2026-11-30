import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import { Navigate, useParams } from 'react-router-dom';
import { LoadState } from '../shell/LoadState';
import { Sidebar } from '../shell/Sidebar';
import { TabBar } from '../shell/TabBar';
import { useWideLayout } from '../shell/useWideLayout';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { MessageActions, MessageArticle } from './MessageView';
import { listPathFor } from './listPath';
import { StateLine } from './StateLine';
import { useMessageDetail } from './useMessageDetail';
import './messageDetail.css';

/** A single email on its own page (phones). A wide screen reads it in the
 * inbox's pane instead, so a deep link lands there. */
export function MessageDetail() {
  const wide = useWideLayout();
  const { id = '' } = useParams<{ id: string }>();
  const {
    message: m,
    status,
    refetch,
    keep,
    archive,
    toggleRead,
    folders,
    moveTo,
    restore,
    selves,
    canReplyAll,
  } = useMessageDetail();
  useDocumentTitle(m?.subject);
  if (wide) {
    // Which list holds it decides the pane; wait for the message to know.
    if (status === 'loading') return null;
    return <Navigate to={`${listPathFor(m)}?m=${id}`} replace />;
  }

  return (
    <IonPage>
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/inbox" text="Inbox" />
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState status={status} onRetry={() => void refetch()} emptyTitle="This email is gone">
          {m && (
            <>
              <StateLine m={m} />
              <MessageArticle m={m} selves={selves} />
            </>
          )}
        </LoadState>
      </IonContent>
      <div className="mail__rail">
        <TabBar active="Mail" />
      </div>
      {m && (
        <IonFooter className="mail__footer">
          <IonToolbar>
            <MessageActions
              m={m}
              onKeep={keep}
              onArchive={archive}
              onRestore={restore}
              onToggleRead={toggleRead}
              folders={folders}
              onMove={moveTo}
              canReplyAll={canReplyAll}
            />
          </IonToolbar>
        </IonFooter>
      )}
    </IonPage>
  );
}
