import { mailOpenOutline } from 'ionicons/icons';
import { MessageActions, MessageArticle } from '../message/MessageView';
import { useMessageView } from '../message/useMessageView';
import { EmptyState } from '../shell/EmptyState';
import { LoadState } from '../shell/LoadState';
import '../message/messageDetail.css';

/** The right-hand pane on wide screens: the open message, or an invitation. */
export function ReadingPane({ id, onClose }: { id: string | null; onClose: () => void }) {
  return (
    <section className="inbox__pane" aria-label="Message" data-testid="reading-pane">
      {id ? (
        <OpenMessage id={id} onClose={onClose} />
      ) : (
        <EmptyState
          icon={mailOpenOutline}
          title="Nothing open"
          message="Pick a message on the left to read it here."
          testId="pane-empty"
        />
      )}
    </section>
  );
}

function OpenMessage({ id, onClose }: { id: string; onClose: () => void }) {
  const { message: m, status, refetch, keep, archive } = useMessageView(id, onClose);
  return (
    <LoadState status={status} onRetry={() => void refetch()} emptyTitle="This email is gone">
      {m && (
        <>
          <div className="inbox__pane-actions">
            <MessageActions m={m} onKeep={keep} onArchive={archive} />
          </div>
          <MessageArticle m={m} />
        </>
      )}
    </LoadState>
  );
}
