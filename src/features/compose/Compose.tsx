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
import { AuthField } from '../auth/AuthField';
import { Sidebar } from '../shell/Sidebar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { TITLE } from './composeDraft';
import { FromPicker } from './FromPicker';
import { useCompose } from './useCompose';
import '../auth/auth.css';
import './compose.css';

/** Write a message: new, reply, or forward. Sends from one of the connected
 * mailboxes; the quoted original sits under the cursor like any mail client. */
export function Compose() {
  const c = useCompose();
  const title = TITLE[c.draft.kind];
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
        <form className="compose" onSubmit={(e) => e.preventDefault()}>
          <FromPicker
            mailboxes={c.mailboxes}
            value={c.draft.mailboxId}
            onChange={(id) => c.set('mailboxId', id)}
          />
          <AuthField
            label="To"
            type="text"
            inputMode="email"
            autoComplete="off"
            value={c.draft.to}
            onChange={(v) => c.set('to', v)}
          />
          <AuthField
            label="Subject"
            type="text"
            autoComplete="off"
            value={c.draft.subject}
            onChange={(v) => c.set('subject', v)}
          />
          <label className="auth__field compose__body">
            <span className="auth__label">Message</span>
            <textarea
              className="auth__input compose__text"
              value={c.draft.body}
              onChange={(e) => c.set('body', e.target.value)}
              rows={12}
              data-testid="compose-body"
            />
          </label>
          {(c.error || c.problem) && (
            <p
              className="auth__error"
              role={c.error ? 'alert' : undefined}
              data-testid="compose-problem"
            >
              {c.error ?? c.problem}
            </p>
          )}
        </form>
      </IonContent>
    </IonPage>
  );
}
