import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import type { ReactNode } from 'react';
import './auth.css';

/** Page chrome shared by the auth screens: back button + centered column. */
export function AuthShell({
  title,
  subtext,
  children,
}: {
  title: string;
  subtext: string;
  children: ReactNode;
}) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/welcome" />
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="auth">
        <div className="auth__body">
          <h1 className="auth__title tv-heading">{title}</h1>
          <p className="auth__subtext tv-muted">{subtext}</p>
          {children}
        </div>
      </IonContent>
    </IonPage>
  );
}

/** Primary submit button with busy label + error line, shared by every form. */
export function AuthSubmit({
  label,
  busyLabel,
  busy,
  error,
  onClick,
  disabled = false,
}: {
  label: string;
  busyLabel: string;
  busy: boolean;
  error: string | null;
  onClick: () => void;
  /** Form not yet valid: the button waits without pretending to be busy. */
  disabled?: boolean;
}) {
  return (
    <>
      {error && (
        <p className="auth__error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="auth__cta" disabled={busy || disabled} onClick={onClick}>
        {busy ? busyLabel : label}
      </button>
    </>
  );
}
