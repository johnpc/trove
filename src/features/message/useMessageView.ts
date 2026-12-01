import { useCallback, useEffect, useMemo, useRef } from 'react';
import { loadStatus } from '../../state/load';
import { othersOn } from '../compose/addressLine';
import { foldersOf, useFolders } from '../inbox/folderApi';
import { useMailboxes } from '../settings/mailboxApi';
import { useTriageActions } from '../inbox/useTriageActions';
import { useMessage } from './messageApi';
import { useLeaveActions } from './useLeaveActions';

/** Reading one message, wherever it is shown (its own page or the reading
 * pane): load it, mark it seen + read on open, expose Keep / Archive. Archive
 * hands control back through `onArchived` so the host decides where to go. */
export function useMessageView(id: string, onArchived: () => void) {
  const { message, isLoading, isError, refetch } = useMessage(id);
  const mailboxes = useMailboxes();
  const { markSeen, markRead, toggleRead, toggleKept } = useTriageActions();
  const folders = foldersOf(useFolders().data, message?.mailboxId ?? '');
  /** Every address we own: "me" on the recipients line, never a reply-all recipient. */
  const selves = useMemo(() => (mailboxes.data ?? []).map((m) => m.address), [mailboxes.data]);
  const canReplyAll = !!message && othersOn(message, selves).length > 0;

  // Opening from a list is marked there (see `useInbox.open`): the row knows it
  // is being opened, so nothing depends on a render happening at the right
  // moment. This covers the other ways in — a link, a reload, a deep link —
  // once per mount, so a "mark unread" on this screen is never undone by it.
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

  const flipRead = useCallback(() => {
    if (message) toggleRead(message);
  }, [message, toggleRead]);

  const { archive, restore, moveTo } = useLeaveActions(message, onArchived);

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
    restore,
    selves,
    canReplyAll,
  };
}
