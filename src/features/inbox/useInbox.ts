import { useCallback, useMemo } from 'react';
import { loadStatus } from '../../state/load';
import { messageStatus, type MessageStatus } from '../../state/message';
import { useArchivedMessages, useRestoreFromArchive } from './archiveApi';
import { useFolderMessages } from './folderApi';
import { useFolderRoute } from './folderRoute';
import { useInboxMessages } from './inboxApi';
import { useMove } from './useMove';
import { useSeen } from './seenSession';
import { ofKind, type Kind } from './kinds';
import { type InboxMessage, inMailbox, matching, restoredLabel, sweepTargets } from './triage';
import { useTriageActions } from './useTriageActions';
import { showToast } from '../shell/toastBus';

export type InboxMode = 'inbox' | 'archive' | 'folder';

/** Inbox screen orchestration: the list (inbox, a folder, or the archive),
 * optionally one mailbox of it, what the sweep would archive, and the row/FAB
 * actions. Components only render what this returns. */
export function useInbox(
  mode: InboxMode = 'inbox',
  mailboxId: string | null = null,
  query: string = '',
  kind: Kind = 'all',
) {
  const live = useInboxMessages();
  const archived = useArchivedMessages(mode === 'archive');
  const route = useFolderRoute();
  const filed = useFolderMessages(route.mailboxId, route.folderId, mode === 'folder');
  const q = mode === 'archive' ? archived : mode === 'folder' ? filed : live;
  const seen = useSeen();
  const { markSeen, markRead, toggleRead, toggleKept, archiveMany } = useTriageActions();
  const restoreOne = useRestoreFromArchive();
  const move = useMove();

  // The sweep works on what is on screen: a search narrows it too.
  const messages = useMemo(
    () => ofKind(matching(inMailbox(q.data ?? [], mailboxId), query), kind, seen),
    [q.data, mailboxId, query, kind, seen],
  );
  const pending = useMemo(
    () => (mode === 'inbox' ? sweepTargets(messages, seen) : []),
    [messages, seen, mode],
  );
  const status = loadStatus({
    isLoading: q.isLoading,
    isError: q.isError,
    isEmpty: messages.length === 0,
  });

  /** The row's status, with this session's seen set folded in. */
  const statusOf = useCallback(
    (m: InboxMessage): MessageStatus => messageStatus(m, seen.has(m.id)),
    [seen],
  );
  const byId = useCallback((id: string) => messages.find((m) => m.id === id), [messages]);
  const withRow = useCallback(
    (fn: (m: InboxMessage) => void) => (id: string) => {
      const m = byId(id);
      if (m) fn(m);
    },
    [byId],
  );

  return {
    messages,
    pending,
    status,
    statusOf,
    refetch: q.refetch,
    /** A read is in flight: the refresh control spins on it. */
    fetching: q.isFetching,
    // Archived and filed rows are never "seen": those lists are for finding, not triage.
    markSeen: mode === 'inbox' ? withRow(markSeen) : () => undefined,
    /** A row was tapped: THIS is the open, so seen and read are decided here.
     * Leaving it to the message view meant a render while that view was the
     * current route, which a fast open-and-back never gives it (CI caught a
     * message staying unread, and a tablet showing "Mark read" on a message
     * just opened). */
    open: withRow((m) => {
      if (mode === 'inbox') markSeen(m);
      markRead(m);
    }),
    toggleKept: withRow(toggleKept),
    /** The row's own "Unread" swipe; a message marked unread is also un-seen. */
    toggleRead: withRow(toggleRead),
    archive: withRow((m) => archiveMany([m])),
    // In a folder, "restore" means back to the inbox (with its own Undo).
    restore: withRow((m) => {
      if (mode === 'folder') return move([m], null);
      restoreOne.mutate(m);
      // Replaces a lingering "Archived · Undo": undoing now would be a no-op.
      showToast(restoredLabel(1));
    }),
    sweep: useCallback(() => archiveMany(pending), [archiveMany, pending]),
  };
}
