import {
  IonAlert,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useState } from 'react';
import { Sidebar } from '../shell/Sidebar';
import { LoadState } from '../shell/LoadState';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { TITLE } from './composeDraft';
import { ComposeForm } from './ComposeForm';
import { useCompose } from './useCompose';
import '../auth/auth.css';
import './compose.css';

/** Write a message: new, reply, or forward. Sends from one of the connected
 * mailboxes; the quoted original sits under the cursor like any mail client. */
export function Compose() {
  const c = useCompose();
  const title = TITLE[c.draft?.kind ?? 'new'];
  useDocumentTitle(title);
  return (
    <IonPage>
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <CancelButton dirty={c.dirty} onLeave={c.leave} />
          </IonButtons>
          <IonTitle data-testid="screen-title">{title}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              strong
              disabled={c.busy || !!c.problem}
              onClick={() => void c.submit()}
              data-testid="compose-send"
            >
              {c.busy ? 'Sending…' : 'Send'}
            </IonButton>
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
            />
          )}
        </LoadState>
      </IonContent>
    </IonPage>
  );
}

/** Cancel leaves at once when nothing was typed; otherwise it asks first — a
 * draft is the one thing here that cannot be undone. */
function CancelButton({ dirty, onLeave }: { dirty: boolean; onLeave: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IonButton onClick={() => (dirty ? setAsking(true) : onLeave())} data-testid="compose-cancel">
        Cancel
      </IonButton>
      <IonAlert
        isOpen={asking}
        header="Discard this message?"
        message="What you typed will be lost."
        buttons={[
          { text: 'Keep writing', role: 'cancel' },
          { text: 'Discard', role: 'destructive', handler: onLeave },
        ]}
        onDidDismiss={() => setAsking(false)}
        data-testid="compose-discard"
      />
    </>
  );
}
