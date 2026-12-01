import { IonButton, IonIcon } from '@ionic/react';
import { archiveOutline, arrowUndoOutline, bookmark, bookmarkOutline } from 'ionicons/icons';
import type { InboxMessage } from '../inbox/triage';
import type { FolderRecord } from '../../lib/dataClient';
import { Secondary } from './Secondary';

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
        <IonButton
          className="mail__decision"
          fill="outline"
          color="primary"
          onClick={onRestore}
          data-testid="detail-restore"
        >
          <span className="mail__rf-stack">
            <IonIcon icon={arrowUndoOutline} aria-hidden="true" />
            <span className="mail__rf-label">Restore</span>
          </span>
        </IonButton>
        <Secondary m={m} {...rest} />
      </div>
    );
  }
  return (
    <div className="mail__actions mail__actions--stackable">
      {/* A toggle: the word stays "Keep" and aria-pressed carries the state
          (a pressed button that renames itself is two buttons to a screen
          reader). The filled bookmark and a soft tint say "on"; the solid
          purple pill it used to become was the loudest thing on the page,
          and it was a state, not a verb. */}
      <IonButton
        className={`mail__decision${m.kept ? ' mail__decision--on' : ''}`}
        fill="outline"
        color="primary"
        onClick={onKeep}
        aria-pressed={m.kept ? 'true' : 'false'}
        data-testid="detail-keep"
      >
        <span className="mail__rf-stack">
          <IonIcon icon={m.kept ? bookmark : bookmarkOutline} aria-hidden="true" />
          <span className="mail__rf-label">Keep</span>
        </span>
      </IonButton>
      {!m.folder && (
        <IonButton
          className="mail__decision"
          fill="outline"
          color="primary"
          onClick={onArchive}
          data-testid="detail-archive"
        >
          <span className="mail__rf-stack">
            <IonIcon icon={archiveOutline} aria-hidden="true" />
            <span className="mail__rf-label">Archive</span>
          </span>
        </IonButton>
      )}
      <Secondary m={m} {...rest} />
    </div>
  );
}
