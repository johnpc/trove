import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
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
            <IonBackButton defaultHref="/inbox" text="Cancel" />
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
        <LoadState status={c.draft ? 'ready' : 'loading'} emptyTitle="">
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
