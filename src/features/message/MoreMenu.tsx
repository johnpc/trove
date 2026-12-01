import { IonActionSheet, IonButton, IonIcon } from '@ionic/react';
import { ellipsisHorizontal } from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FolderRecord } from '../../lib/dataClient';
import { composeHref } from '../compose/composeDraft';
import type { InboxMessage } from '../inbox/triage';

interface Props {
  m: InboxMessage;
  onToggleRead?: () => void;
  folders?: FolderRecord[];
  onMove?: (to: FolderRecord | null) => void;
  canReplyAll?: boolean;
}

/** The phone's fifth slot. A phone toolbar has room for five things and must
 * show the SAME five on every message (muscle memory); what varies — Reply
 * all, Mark unread, Move to… — lives behind one "More" sheet. Shown only
 * where the row of buttons would not fit (CSS). */
export function MoreMenu({ m, onToggleRead, folders = [], onMove, canReplyAll = false }: Props) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const targets = folders.filter((f) => f.externalId !== m.folder);
  const buttons = [
    ...(canReplyAll
      ? [
          {
            text: 'Reply all',
            handler: () => navigate(composeHref('replyAll', m)),
            data: { testId: 'more-reply-all' },
          },
        ]
      : []),
    ...(onToggleRead
      ? [
          {
            text: m.read ? 'Mark unread' : 'Mark read',
            handler: onToggleRead,
            data: { testId: 'more-toggle-read' },
          },
        ]
      : []),
    ...(onMove && !m.archivedAt && m.folder
      ? [{ text: 'Move to Inbox', handler: () => onMove(null), data: { testId: 'move-to-inbox' } }]
      : []),
    ...(onMove && !m.archivedAt
      ? targets.map((f) => ({
          text: `Move to ${f.name}`,
          handler: () => onMove(f),
          data: { testId: `move-to-${f.externalId}` },
        }))
      : []),
    { text: 'Cancel', role: 'cancel' },
  ];
  return (
    <>
      <IonButton
        className="mail__rf mail__rf--more"
        fill="clear"
        color="primary"
        onClick={() => setOpen(true)}
        aria-label="More actions"
        title="More"
        data-testid="detail-more"
      >
        <span className="mail__rf-stack">
          <IonIcon icon={ellipsisHorizontal} aria-hidden="true" />
          <span className="mail__rf-label">More</span>
        </span>
      </IonButton>
      <IonActionSheet
        isOpen={open}
        onDidDismiss={() => setOpen(false)}
        buttons={buttons}
        data-testid="more-sheet"
      />
    </>
  );
}
