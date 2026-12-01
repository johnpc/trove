import { IonSelect, IonSelectOption } from '@ionic/react';
import type { ReactNode } from 'react';
import type { MailboxRecord } from '../../lib/dataClient';

/** Mail's second header line: who it goes out from, and at its end the way to
 * Cc / Bcc. With one mailbox the sender is simply named; with more it is a
 * choice. The line is there whenever either half has something to show.
 *
 * The line shows the ADDRESS, as Mail's does: it is the one fact that decides
 * which account the mail leaves from. "Personal · john@trove.demo" left 197px
 * on a phone and was cut to "Personal · john@trov…" — on an iPad in portrait
 * to "Personal · john@t…", which cannot tell two accounts at one provider
 * apart. The choices keep both, so picking still reads by name. */
export function FromPicker({
  mailboxes,
  value,
  onChange,
  trailing,
}: {
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'address'>[];
  value: string;
  onChange: (mailboxId: string) => void;
  /** The Cc/Bcc pill, until those lines are open. */
  trailing?: ReactNode;
}) {
  const only = mailboxes.length < 2 ? mailboxes[0] : null;
  if (mailboxes.length < 2 && !trailing) return null;
  return (
    <div className="compose__row">
      <span className="compose__label" aria-hidden="true">
        From
      </span>
      {only ? (
        <span
          className="compose__from compose__from--one"
          title={`${only.displayName} · ${only.address}`}
          data-testid="compose-from-one"
        >
          {only.address}
        </span>
      ) : (
        <IonSelect
          className="compose__from"
          aria-label="From"
          value={value}
          selectedText={mailboxes.find((mb) => mb.id === value)?.address}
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
      )}
      {trailing}
    </div>
  );
}
