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
import { useMessageDetail } from './useMessageDetail';
import './messageDetail.css';

/** The list a message belongs to: the Archive, its folder, or the inbox. */
const listPathFor = (
  m: { archivedAt?: string | null; folder?: string | null; mailboxId: string } | null,
) => {
  if (m?.archivedAt) return '/archive';
  if (m?.folder) return `/folder/${m.mailboxId}/${encodeURIComponent(m.folder)}`;
  return '/inbox';
};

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
          {m && <MessageArticle m={m} />}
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
              onToggleRead={toggleRead}
              folders={folders}
              onMove={moveTo}
            />
          </IonToolbar>
        </IonFooter>
      )}
    </IonPage>
  );
}
