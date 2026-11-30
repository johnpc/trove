import { IonActionSheet, IonButton, IonIcon } from '@ionic/react';
import { folderOutline } from 'ionicons/icons';
import { useState } from 'react';
import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';

interface Props {
  m: InboxMessage;
  /** The folders of this message's mailbox. */
  folders: FolderRecord[];
  onMove: (to: FolderRecord | null) => void;
}

/** "Move": a sheet listing the mailbox's folders (and the Inbox, when the
 * message is filed). Nothing to show when the mailbox has no folders. */
export function MoveMenu({ m, folders, onMove }: Props) {
  const [open, setOpen] = useState(false);
  const targets = folders.filter((f) => f.externalId !== m.folder);
  if (targets.length === 0 && !m.folder) return null;
  return (
    <>
      <IonButton
        className="mail__rf mail__rf--move"
        fill="clear"
        color="primary"
        onClick={() => setOpen(true)}
        aria-label="Move"
        title="Move"
        data-testid="detail-move"
      >
        <span className="mail__rf-stack">
          <IonIcon icon={folderOutline} aria-hidden="true" />
          <span className="mail__rf-label">Move</span>
        </span>
      </IonButton>
      <IonActionSheet
        isOpen={open}
        header="Move to"
        onDidDismiss={() => setOpen(false)}
        buttons={[
          ...(m.folder
            ? [{ text: 'Inbox', handler: () => onMove(null), data: { testId: 'move-to-inbox' } }]
            : []),
          ...targets.map((f) => ({
            text: f.name,
            handler: () => onMove(f),
            data: { testId: `move-to-${f.externalId}` },
          })),
          { text: 'Cancel', role: 'cancel' },
        ]}
        data-testid="move-sheet"
      />
    </>
  );
}
