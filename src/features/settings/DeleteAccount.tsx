import { IonAlert, IonItem, IonLabel, IonNote } from '@ionic/react';
import { useDeleteAccount } from './useDeleteAccount';

/** The way out of Trove entirely. Asks first: every mailbox and its mail
 * leave Trove and the sign-in is removed. Mail at the providers stays. */
export function DeleteAccount({ email }: { email: string }) {
  const { state, ask, cancel, confirm } = useDeleteAccount();
  const deleting = state.status === 'deleting';
  return (
    <>
      <IonItem
        button
        detail={false}
        disabled={deleting}
        onClick={ask}
        data-testid="settings-delete-account"
      >
        <IonLabel color="danger">
          <h3>{deleting ? 'Deleting…' : 'Delete account'}</h3>
          <p className="tv-sub">
            Your mailboxes and their mail leave Trove, and so does your sign-in. Mail at your
            providers stays as it is.
          </p>
        </IonLabel>
      </IonItem>
      {state.status === 'failed' && (
        <IonItem lines="none">
          <IonNote color="danger" data-testid="settings-delete-error">
            {state.error}
          </IonNote>
        </IonItem>
      )}
      <IonAlert
        isOpen={state.status === 'confirming'}
        header="Delete your account?"
        message={`${email} and everything Trove holds for it are deleted. Your mail at the providers stays as it is. This cannot be undone.`}
        onDidDismiss={cancel}
        buttons={[
          { text: 'Cancel', role: 'cancel' },
          { text: 'Delete', role: 'destructive', handler: () => void confirm() },
        ]}
        data-testid="settings-delete-confirm"
      />
    </>
  );
}
