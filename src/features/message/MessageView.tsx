import { IonButton, IonIcon } from '@ionic/react';
import { archiveOutline, arrowUndoOutline, bookmark, bookmarkOutline } from 'ionicons/icons';
import type { InboxMessage } from '../inbox/triage';
import type { FolderRecord } from '../../lib/dataClient';
import { MoveMenu } from './MoveMenu';
import { ReplyForward } from './ReplyForward';

interface ActionProps {
  m: InboxMessage;
  onKeep: () => void;
  onArchive: () => void;
  onRestore?: () => void;
  onToggleRead?: () => void;
  /** Folders of the message's mailbox, and where to file it. */
  folders?: FolderRecord[];
  onMove?: (to: FolderRecord | null) => void;
  canReplyAll?: boolean;
}

/** Keep and Archive: the two decisions on a message; Move files it instead. An
 * archived message offers Restore; a filed one offers Move (back to the inbox,
 * or elsewhere) but not Archive — the folder is where it lives now. */
export { MessageArticle } from './MessageArticle';

export function MessageActions({ m, onKeep, onArchive, onRestore, ...rest }: ActionProps) {
  if (m.archivedAt && onRestore) {
    return (
      <div className="mail__actions mail__actions--stackable">
        <IonButton fill="outline" color="primary" onClick={onRestore} data-testid="detail-restore">
          <IonIcon slot="start" icon={arrowUndoOutline} />
          Restore
        </IonButton>
        <Secondary m={m} {...rest} />
      </div>
    );
  }
  return (
    <div className="mail__actions mail__actions--stackable">
      <IonButton
        fill={m.kept ? 'solid' : 'outline'}
        color="primary"
        onClick={onKeep}
        aria-pressed={!!m.kept}
        data-testid="detail-keep"
      >
        <IonIcon slot="start" icon={m.kept ? bookmark : bookmarkOutline} />
        {m.kept ? 'Kept' : 'Keep'}
      </IonButton>
      {!m.folder && (
        <IonButton fill="outline" color="medium" onClick={onArchive} data-testid="detail-archive">
          <IonIcon slot="start" icon={archiveOutline} />
          Archive
        </IonButton>
      )}
      <Secondary m={m} {...rest} />
    </div>
  );
}

function Secondary({
  m,
  onToggleRead,
  folders,
  onMove,
  canReplyAll,
}: Pick<ActionProps, 'm' | 'onToggleRead' | 'folders' | 'onMove' | 'canReplyAll'>) {
  return (
    <>
      {/* Phones: the secondaries take their own row under Keep / Archive. */}
      <span className="mail__break" aria-hidden="true" />
      <ReplyForward m={m} onToggleRead={onToggleRead} canReplyAll={canReplyAll} />
      {onMove && !m.archivedAt && <MoveMenu m={m} folders={folders ?? []} onMove={onMove} />}
    </>
  );
}
