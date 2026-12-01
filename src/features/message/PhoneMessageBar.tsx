import { IonButton, IonFooter, IonIcon, IonToolbar } from '@ionic/react';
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
import { BarSheets } from './BarSheets';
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
        <div className="phone-bar__row phone-bar__row--spread">
          {gone ? (
            <IonButton
              fill="clear"
              onClick={p.onRestore}
              aria-label="Restore"
              data-testid="detail-restore"
            >
              <IonIcon slot="icon-only" icon={arrowUndoOutline} />
            </IonButton>
          ) : (
            <IonButton
              fill="clear"
              onClick={p.onArchive}
              aria-label="Archive"
              data-testid="detail-archive"
            >
              <IonIcon slot="icon-only" icon={archiveOutline} />
            </IonButton>
          )}
          {!gone && (
            <IonButton
              fill="clear"
              onClick={() => setSheet('move')}
              aria-label="Move"
              data-testid="detail-move"
            >
              <IonIcon slot="icon-only" icon={folderOutline} />
            </IonButton>
          )}
          <IonButton
            fill="clear"
            onClick={() => setSheet('reply')}
            aria-label="Reply"
            data-testid="detail-reply"
          >
            <IonIcon slot="icon-only" icon={returnUpBackOutline} />
          </IonButton>
          <IonButton
            fill="clear"
            routerLink="/compose"
            aria-label="New message"
            data-testid="detail-compose"
          >
            <IonIcon slot="icon-only" icon={createOutline} />
          </IonButton>
        </div>
      </IonToolbar>
      <BarSheets
        open={sheet}
        onClose={() => setSheet(null)}
        reply={reply}
        subject={p.m.subject}
        move={moveButtons(p.m, p.folders, p.onMove)}
      />
    </IonFooter>
  );
}
