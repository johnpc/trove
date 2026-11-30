import { IonButton, IonIcon } from '@ionic/react';
import { archiveOutline, arrowUndoOutline, bookmark, bookmarkOutline } from 'ionicons/icons';
import { formatFull } from '../inbox/triage';
import type { InboxMessage } from '../inbox/triage';
import type { FolderRecord } from '../../lib/dataClient';
import { HtmlBody } from './HtmlBody';
import { MoveMenu } from './MoveMenu';
import { ReplyForward } from './ReplyForward';

/** The message itself: subject, sender, time, body. */
export function MessageArticle({ m }: { m: InboxMessage }) {
  return (
    <article className="mail" data-testid="message-detail">
      <h1 className="mail__subject tv-heading" data-testid="message-subject">
        {m.subject}
      </h1>
      <p className="mail__meta">
        <span className="mail__from">{m.fromName}</span>
        <span className="tv-muted"> · {m.fromAddress}</span>
      </p>
      <time className="mail__time tv-muted" dateTime={m.receivedAt}>
        {formatFull(m.receivedAt)}
      </time>
      {m.bodyHtml ? (
        // Keyed: the "Show images" choice belongs to ONE message, never the next.
        <HtmlBody key={m.id} html={m.bodyHtml} />
      ) : (
        <pre className="mail__body" data-testid="message-body">
          {m.body}
        </pre>
      )}
    </article>
  );
}

interface ActionProps {
  m: InboxMessage;
  onKeep: () => void;
  onArchive: () => void;
  onRestore?: () => void;
  onToggleRead?: () => void;
  /** Folders of the message's mailbox, and where to file it. */
  folders?: FolderRecord[];
  onMove?: (to: FolderRecord | null) => void;
}

/** Keep and Archive: the two decisions on a message; Move files it instead. An
 * archived message offers Restore; a filed one offers Move (back to the inbox,
 * or elsewhere) but not Archive — the folder is where it lives now. */
export function MessageActions({ m, onKeep, onArchive, onRestore, ...rest }: ActionProps) {
  if (m.archivedAt && onRestore) {
    return (
      <div className="mail__actions">
        <IonButton fill="outline" color="primary" onClick={onRestore} data-testid="detail-restore">
          <IonIcon slot="start" icon={arrowUndoOutline} />
          Restore
        </IonButton>
        <Secondary m={m} {...rest} />
      </div>
    );
  }
  return (
    <div className="mail__actions">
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
}: Pick<ActionProps, 'm' | 'onToggleRead' | 'folders' | 'onMove'>) {
  return (
    <>
      <ReplyForward m={m} onToggleRead={onToggleRead} />
      {onMove && !m.archivedAt && <MoveMenu m={m} folders={folders ?? []} onMove={onMove} />}
    </>
  );
}
