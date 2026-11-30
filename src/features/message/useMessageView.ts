import { useCallback, useEffect, useRef } from 'react';
import { loadStatus } from '../../state/load';
import { useTriageActions } from '../inbox/useTriageActions';
import { useMessage } from './messageApi';

/** Reading one message, wherever it is shown (its own page or the reading
 * pane): load it, mark it seen + read on open, expose Keep / Archive. Archive
 * hands control back through `onArchived` so the host decides where to go. */
export function useMessageView(id: string, onArchived: () => void) {
  const { message, isLoading, isError, refetch } = useMessage(id);
  const { markSeen, markRead, toggleRead, toggleKept, archiveMany } = useTriageActions();

  // Once per open: a later "mark unread" must not be undone by this effect.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!message || opened.current === message.id) return;
    opened.current = message.id;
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

  const flipRead = useCallback(() => {
    if (message) toggleRead(message);
  }, [message, toggleRead]);

  const status = loadStatus({ isLoading, isError, isEmpty: !message });
  return { message, status, refetch, keep, archive, toggleRead: flipRead };
}
