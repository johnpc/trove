import { IonButton, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { useAuth } from '../auth/useAuth';
import { useConnectMcp } from './useConnectMcp';
import './connect.css';

/** "Let Claude use your Trove mail?" — the authorization page an MCP client
 * sends a person to. They are signed in (RequireAuth put the welcome screen
 * here otherwise), so this is one decision: Approve, or Not now. */
export function ConnectMcp() {
  const { email } = useAuth();
  const { request, state, onApprove, onRefuse, onRetry } = useConnectMcp();
  const name = 'error' in request ? '' : request.clientName;
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Connect to Trove</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="connect" data-testid="connect-mcp" data-status={state.status}>
          {'error' in request ? (
            <p className="connect__error">{request.error}</p>
          ) : state.status === 'refused' ? (
            <p>Nothing was shared. You can close this page.</p>
          ) : state.status === 'approved' ? (
            <p>Approved — sending you back to {name}…</p>
          ) : (
            <>
              <h2>Let {name} use your Trove mail?</h2>
              <p>
                It will be able to read, search, keep, archive and send mail from every mailbox
                connected to <strong data-testid="connect-account">{email}</strong>, until you
                remove it in Settings.
              </p>
              {state.status === 'failed' && <p className="connect__error">{state.error}</p>}
              <div className="connect__actions">
                <IonButton
                  expand="block"
                  disabled={state.status === 'approving'}
                  onClick={() => void (state.status === 'failed' ? onRetry() : onApprove())}
                  data-testid="connect-approve"
                >
                  {state.status === 'approving'
                    ? 'Approving…'
                    : state.status === 'failed'
                      ? 'Try again'
                      : 'Approve'}
                </IonButton>
                <IonButton
                  expand="block"
                  fill="clear"
                  onClick={onRefuse}
                  data-testid="connect-refuse"
                >
                  Not now
                </IonButton>
              </div>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
}
