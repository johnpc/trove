import { IonActionSheet, IonIcon } from '@ionic/react';
import { chevronDown } from 'ionicons/icons';
import { useState } from 'react';
import type { MailboxRecord } from '../../lib/dataClient';
import './mailboxPicker.css';

interface Props {
  title: string;
  mailboxes: MailboxRecord[];
  selected: string | null;
  onSelect: (mailboxId: string | null) => void;
}

/** The phone's mailbox filter lives in the TITLE, the way Apple Mail names
 * the mailbox you are in ("All Inboxes" / "iCloud"): tap it for a sheet of
 * mailboxes. A row of chips under the search field cost every screen 48px and
 * matched nothing the owner's hands knew. With one mailbox it is just the title. */
export function MailboxPicker({ title, mailboxes, selected, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const current = mailboxes.find((m) => m.id === selected);
  const label = current?.displayName ?? title;
  if (mailboxes.length < 2) return <span>{title}</span>;
  return (
    <>
      <button
        type="button"
        className="mbpick"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${label}. Choose a mailbox`}
        data-testid="mailbox-picker"
      >
        {label}
        <IonIcon icon={chevronDown} aria-hidden="true" />
      </button>
      <IonActionSheet
        isOpen={open}
        header="Mailbox"
        onDidDismiss={() => setOpen(false)}
        buttons={[
          { text: 'All', handler: () => onSelect(null), data: { testId: 'pick-all' } },
          ...mailboxes.map((mb) => ({
            text: mb.displayName,
            handler: () => onSelect(mb.id),
            data: { testId: `pick-${mb.id}` },
          })),
          { text: 'Cancel', role: 'cancel' },
        ]}
        data-testid="mailbox-sheet"
      />
    </>
  );
}
