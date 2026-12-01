import { IonSelect, IonSelectOption } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';

/** Which connected mailbox a draft goes out from — one of Mail's header lines.
 * Shown only when there is a choice; one mailbox is simply the sender. */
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
    <div className="compose__row">
      <span className="compose__label" aria-hidden="true">
        From
      </span>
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
    </div>
  );
}
