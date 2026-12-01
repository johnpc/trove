import { IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from '../shell/Sidebar';
import { useWideLayout } from '../shell/useWideLayout';
import { composeInPane } from './composeInPane';
import { LoadState } from '../shell/LoadState';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { TITLE } from './composeDraft';
import { CancelButton } from './CancelButton';
import { ComposeForm } from './ComposeForm';
import { SendButton } from './SendButton';
import { useCompose } from './useCompose';
import '../auth/auth.css';
import './compose.css';

/** Write a message: new, reply, or forward. Sends from one of the connected
 * mailboxes; the quoted original sits under the cursor like any mail client. */
export function Compose() {
  const c = useCompose();
  const wide = useWideLayout();
  const { search } = useLocation();
  const title = TITLE[c.draft?.kind ?? 'new'];
  useDocumentTitle(title);
  // Wide screens write in the reading pane, beside the list, like a mail client.
  if (wide) return <Navigate to={composeInPane(search)} replace />;
  return (
    <IonPage className="compose-page">
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <CancelButton dirty={c.dirty} onLeave={c.leave} onSave={c.park} busy={c.busy} />
          </IonButtons>
          <IonTitle data-testid="screen-title">{title}</IonTitle>
          <IonButtons slot="end">
            <SendButton solid busy={c.busy} problem={c.problem} onSend={() => void c.submit()} />
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState status={c.status} onRetry={c.retry} emptyTitle="">
          {c.draft && (
            <ComposeForm
              draft={c.draft}
              mailboxes={c.mailboxes}
              set={c.set}
              problem={c.problem}
              error={c.error}
              draftId={c.draftId}
            />
          )}
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
