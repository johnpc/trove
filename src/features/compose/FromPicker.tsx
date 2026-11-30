import { IonSelect, IonSelectOption } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';

/** Which connected mailbox a draft goes out from. Shown only when there is a
 * choice; one mailbox is simply the sender. */
export function FromPicker({
  mailboxes,
  value,
  onChange,
}: {
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'address'>[];
  value: string;
  onChange: (mailboxId: string) => void;
}) {
  if (mailboxes.length < 2) return null;
  return (
    <label className="auth__field">
      <span className="auth__label">From</span>
      <IonSelect
        className="compose__from"
        aria-label="From"
        value={value}
        interface="popover"
        onIonChange={(e) => onChange(String(e.detail.value))}
        data-testid="compose-mailbox"
      >
        {mailboxes.map((mb) => (
          <IonSelectOption key={mb.id} value={mb.id}>
            {mb.displayName} · {mb.address}
          </IonSelectOption>
        ))}
      </IonSelect>
    </label>
  );
}
