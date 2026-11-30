import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { FolderRecord } from '../../lib/dataClient';
import { loadStatus } from '../../state/load';
import { othersOn } from '../compose/addressLine';
import { foldersOf, useFolders } from '../inbox/folderApi';
import { useMailboxes } from '../settings/mailboxApi';
import { useMove } from '../inbox/useMove';
import { useTriageActions } from '../inbox/useTriageActions';
import { useMessage } from './messageApi';

/** Reading one message, wherever it is shown (its own page or the reading
 * pane): load it, mark it seen + read on open, expose Keep / Archive. Archive
 * hands control back through `onArchived` so the host decides where to go. */
export function useMessageView(id: string, onArchived: () => void) {
  const { message, isLoading, isError, refetch } = useMessage(id);
  const mailboxes = useMailboxes();
  const { markSeen, markRead, toggleRead, toggleKept, archiveMany } = useTriageActions();
  const folders = foldersOf(useFolders().data, message?.mailboxId ?? '');
  /** Every address we own: "me" on the recipients line, never a reply-all recipient. */
  const selves = useMemo(() => (mailboxes.data ?? []).map((m) => m.address), [mailboxes.data]);
  const canReplyAll = !!message && othersOn(message, selves).length > 0;
  const move = useMove();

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

  /** File it (or send it back to the inbox); it leaves this list like an archive. */
  const moveTo = useCallback(
    (to: FolderRecord | null) => {
      if (!message) return;
      move([message], to);
      onArchived();
    },
    [message, move, onArchived],
  );

  const status = loadStatus({ isLoading, isError, isEmpty: !message });
  return {
    message,
    status,
    refetch,
    keep,
    archive,
    toggleRead: flipRead,
    folders,
    moveTo,
    selves,
    canReplyAll,
  };
}
