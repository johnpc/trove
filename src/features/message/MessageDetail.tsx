import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { LoadState } from '../shell/LoadState';
import { Sidebar } from '../shell/Sidebar';
import { useWideLayout } from '../shell/useWideLayout';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { MessageArticle } from './MessageView';
import { listNameFor, listPathFor } from './listPath';
import { MessagePageHeader } from './MessagePageHeader';
import { StateLine } from './StateLine';
import { PhoneMessageBar } from './PhoneMessageBar';
import { StepButtons } from './StepButtons';
import { useAdjacent } from './useAdjacent';
import { useMessageDetail } from './useMessageDetail';
import './messageDetail.css';

/** A single email on its own page, shaped like Apple Mail's: back to the list
 * at the left, up / down through the list at the right, the sender and the
 * subject, the body, and Mail's toolbar underneath. Nothing Trove-flavoured
 * lives here — Keep is in the Reply sheet where Mail keeps Flag. A wide screen
 * reads in the inbox's pane instead, so a deep link lands there. */
export function MessageDetail() {
  const wide = useWideLayout();
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { prev, next } = useAdjacent(id);
  const d = useMessageDetail();
  const m = d.message;
  useDocumentTitle(m?.subject);
  if (wide) {
    // Which list holds it decides the pane; wait for the message to know.
    if (d.status === 'loading') return null;
    return <Navigate to={`${listPathFor(m)}?m=${id}`} replace />;
  }
  const step = (to: string | null) => to && navigate(`/mail/${to}`, { replace: true });
  return (
    <IonPage className="message-page">
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={listPathFor(m)} text={listNameFor(m)} />
          </IonButtons>
          <StepButtons prev={prev} next={next} onStep={step} />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState
          status={d.status}
          onRetry={() => void d.refetch()}
          emptyTitle="This email is gone"
        >
          {m && (
            <>
              <MessagePageHeader m={m} selves={d.selves} />
              {/* Kept, seen, filed: the phone page said none of it, so a kept
                  message looked like any other (Keep itself lives in the Reply
                  sheet, where Mail keeps Flag). */}
              <StateLine m={m} />
              <MessageArticle m={m} selves={d.selves} hideHeader />
            </>
          )}
        </LoadState>
      </IonContent>
      {m && (
        <PhoneMessageBar
          m={m}
          onArchive={d.archive}
          onRestore={d.restore}
          onKeep={d.keep}
          onToggleRead={d.toggleRead}
          folders={d.folders}
          onMove={d.moveTo}
          canReplyAll={d.canReplyAll}
        />
      )}
    </IonPage>
  );
}
