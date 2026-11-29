import { useCallback, useMemo } from 'react';
import { loadStatus } from '../../state/load';
import { useInboxMessages } from './inboxApi';
import { keptOnly, sweepTargets } from './triage';
import { useTriageActions } from './useTriageActions';

export type InboxMode = 'inbox' | 'kept';

/** Inbox screen orchestration: the list, what the sweep would archive, and the
 * row/FAB actions. Components only render what this returns. */
export function useInbox(mode: InboxMode = 'inbox') {
  const q = useInboxMessages();
  const { markSeen, toggleKept, archiveMany } = useTriageActions();
  const messages = useMemo(() => {
    const all = q.data ?? [];
    return mode === 'kept' ? keptOnly(all) : all;
  }, [q.data, mode]);
  const pending = useMemo(() => sweepTargets(messages), [messages]);
  const status = loadStatus({
    isLoading: q.isLoading,
    isError: q.isError,
    isEmpty: messages.length === 0,
  });

  const byId = useCallback((id: string) => messages.find((m) => m.id === id), [messages]);

  const markSeenById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) markSeen(m);
    },
    [byId, markSeen],
  );

  const toggleKeptById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) toggleKept(m);
    },
    [byId, toggleKept],
  );

  const archiveById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) archiveMany([m]);
    },
    [byId, archiveMany],
  );

  const sweep = useCallback(() => archiveMany(pending), [archiveMany, pending]);

  return {
    messages,
    pending,
    status,
    refetch: q.refetch,
    markSeen: markSeenById,
    toggleKept: toggleKeptById,
    archive: archiveById,
    sweep,
  };
}
