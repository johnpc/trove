import { mailOpenOutline } from 'ionicons/icons';
import type { MessageStatus } from '../../state/message';
import { MessageActions, MessageArticle } from '../message/MessageView';
import { useMessageView } from '../message/useMessageView';
import { EmptyState } from '../shell/EmptyState';
import { LoadState } from '../shell/LoadState';
import '../message/messageDetail.css';

interface Props {
  id: string | null;
  /** The open row's triage state, or null when it is not in this list. */
  status: MessageStatus | null;
  onArchived: () => void;
  onRestore: (id: string) => void;
}

const STATE_LINE: Record<MessageStatus, string> = {
  fresh: '',
  seen: 'Seen · the next sweep archives this unless you keep it.',
  kept: 'Kept · the sweep leaves this alone.',
  filed: 'Filed in a folder · the sweep never sees it.',
  archived: 'In the Archive.',
};

/** The right-hand pane on wide screens: the open message, or an invitation. */
export function ReadingPane({ id, status, onArchived, onRestore }: Props) {
  return (
    <section className="inbox__pane" aria-label="Message" data-testid="reading-pane">
      {id ? (
        <OpenMessage id={id} status={status} onArchived={onArchived} onRestore={onRestore} />
      ) : (
        <EmptyState
          icon={mailOpenOutline}
          title="No message selected"
          message="Pick one on the left to read it here."
          testId="pane-empty"
        />
      )}
    </section>
  );
}

function OpenMessage({ id, status, onArchived, onRestore }: Props & { id: string }) {
  const {
    message: m,
    status: load,
    refetch,
    keep,
    archive,
    toggleRead,
    folders,
    moveTo,
    selves,
    canReplyAll,
  } = useMessageView(id, onArchived);
  const line = status ? STATE_LINE[status] : '';
  return (
    <LoadState status={load} onRetry={() => void refetch()} emptyTitle="This email is gone">
      {m && (
        <>
          <div className="inbox__pane-actions">
            <MessageActions
              m={m}
              onKeep={keep}
              onArchive={archive}
              onRestore={() => onRestore(id)}
              onToggleRead={toggleRead}
              folders={folders}
              onMove={moveTo}
              canReplyAll={canReplyAll}
            />
            {line && (
              <p className="inbox__pane-state tv-muted" data-testid="pane-state">
                {line}
              </p>
            )}
          </div>
          <MessageArticle m={m} selves={selves} />
        </>
      )}
    </LoadState>
  );
}
