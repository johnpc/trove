import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import type { FolderRecord } from '../../lib/dataClient';
import { loadStatus } from '../../state/load';
import { othersOn } from '../compose/addressLine';
import { useRestoreFromArchive } from '../inbox/archiveApi';
import { foldersOf, useFolders } from '../inbox/folderApi';
import { restoredLabel } from '../inbox/triage';
import { showToast } from '../shell/toastBus';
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
  const restoreOne = useRestoreFromArchive();

  // Once per OPEN, not once per mount: Ionic keeps a page the reader left
  // mounted, so coming back to it is a new open and must mark it read again —
  // while a "mark unread" within one open is never undone by this effect.
  const opened = useRef<string | null>(null);
  const [visit, reopened] = useReducer((n: number) => n + 1, 0);
  const reopen = useCallback(() => reopened(), [reopened]);
  useEffect(() => {
    const open = message && `${message.id}:${visit}`;
    if (!open || opened.current === open) return;
    opened.current = open;
    markSeen(message);
    markRead(message);
  }, [message, visit, markSeen, markRead]);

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

  /** Back from the Archive to the inbox; it leaves this list like an archive. */
  const restore = useCallback(() => {
    if (!message) return;
    restoreOne.mutate(message);
    showToast(restoredLabel(1));
    onArchived();
  }, [message, restoreOne, onArchived]);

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
    restore,
    selves,
    canReplyAll,
    /** The host says when this view is entered again (Ionic page events). */
    reopen,
  };
}
