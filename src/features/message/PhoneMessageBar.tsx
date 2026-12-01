import {
  IonActionSheet,
  IonButton,
  IonButtons,
  IonFooter,
  IonIcon,
  IonToolbar,
} from '@ionic/react';
import {
  archiveOutline,
  arrowUndoOutline,
  createOutline,
  folderOutline,
  returnUpBackOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';
import { moveButtons } from './moveButtons';
import { replyButtons } from './replyButtons';
import '../mailboxes/mailboxesScreen.css';

interface Props {
  m: InboxMessage;
  onArchive: () => void;
  onRestore: () => void;
  onKeep: () => void;
  onToggleRead: () => void;
  folders: FolderRecord[];
  onMove: (to: FolderRecord | null) => void;
  canReplyAll: boolean;
}

/** Apple Mail's message toolbar: Archive · Move · Reply · Compose, icons only.
 * Reply opens the sheet Mail opens — Reply, Reply All, Forward, Mark as
 * Unread — with Keep where Mail has Flag. Nothing Trove-flavoured is on the
 * bar itself; that is the point of this page. */
export function PhoneMessageBar(p: Props) {
  const [sheet, setSheet] = useState<'reply' | 'move' | null>(null);
  const navigate = useNavigate();
  const gone = !!p.m.archivedAt;
  const reply = replyButtons(p.m, p.canReplyAll, navigate, p.onToggleRead, p.onKeep);
  return (
    <IonFooter className="phone-bar">
      <IonToolbar>
        <IonButtons slot="start">
          {gone ? (
            <IonButton onClick={p.onRestore} aria-label="Restore" data-testid="detail-restore">
              <IonIcon slot="icon-only" icon={arrowUndoOutline} />
            </IonButton>
          ) : (
            <IonButton onClick={p.onArchive} aria-label="Archive" data-testid="detail-archive">
              <IonIcon slot="icon-only" icon={archiveOutline} />
            </IonButton>
          )}
          {!gone && (
            <IonButton onClick={() => setSheet('move')} aria-label="Move" data-testid="detail-move">
              <IonIcon slot="icon-only" icon={folderOutline} />
            </IonButton>
          )}
        </IonButtons>
        <IonButtons slot="end">
          <IonButton
            onClick={() => setSheet('reply')}
            aria-label="Reply"
            data-testid="detail-reply"
          >
            <IonIcon slot="icon-only" icon={returnUpBackOutline} />
          </IonButton>
          <IonButton routerLink="/compose" aria-label="New message" data-testid="detail-compose">
            <IonIcon slot="icon-only" icon={createOutline} />
          </IonButton>
        </IonButtons>
      </IonToolbar>
      <IonActionSheet
        isOpen={sheet === 'reply'}
        onDidDismiss={() => setSheet(null)}
        buttons={reply}
        data-testid="reply-sheet"
      />
      <IonActionSheet
        isOpen={sheet === 'move'}
        header="Move to"
        onDidDismiss={() => setSheet(null)}
        buttons={moveButtons(p.m, p.folders, p.onMove)}
        data-testid="move-sheet"
      />
    </IonFooter>
  );
}
