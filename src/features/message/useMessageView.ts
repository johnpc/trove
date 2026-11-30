import { useCallback, useEffect } from 'react';
import { loadStatus } from '../../state/load';
import { useTriageActions } from '../inbox/useTriageActions';
import { useMessage } from './messageApi';

/** Reading one message, wherever it is shown (its own page or the reading
 * pane): load it, mark it seen + read on open, expose Keep / Archive. Archive
 * hands control back through `onArchived` so the host decides where to go. */
export function useMessageView(id: string, onArchived: () => void) {
  const { message, isLoading, isError, refetch } = useMessage(id);
  const { markSeen, markRead, toggleKept, archiveMany } = useTriageActions();

  useEffect(() => {
    if (!message) return;
    markSeen(message);
    markRead(message);
  }, [message, markSeen, markRead]);

  const keep = useCallback(() => {
    if (message) toggleKept(message);
  }, [message, toggleKept]);

  const archive = useCallback(() => {
    if (!message) return;
    archiveMany([message]);
    onArchived();
  }, [message, archiveMany, onArchived]);

  const status = loadStatus({ isLoading, isError, isEmpty: !message });
  return { message, status, refetch, keep, archive };
}
