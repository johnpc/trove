import { useCallback } from 'react';
import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';
import { useMove } from '../inbox/useMove';
import { useTriageActions } from '../inbox/useTriageActions';

/** The three verbs that take an open message OUT of the list it is in —
 * Archive, Restore (from the Archive), Move — each handing control back
 * through `onLeft`, so the host decides where to go next. */
export function useLeaveActions(message: InboxMessage | null | undefined, onLeft: () => void) {
  const { archiveMany, restoreMany } = useTriageActions();
  const move = useMove();

  const archive = useCallback(() => {
    if (!message) return;
    archiveMany([message]);
    onLeft();
  }, [message, archiveMany, onLeft]);

  /** Back from the Archive to the inbox; it leaves this list like an archive. */
  const restore = useCallback(() => {
    if (!message) return;
    restoreMany([message]);
    onLeft();
  }, [message, restoreMany, onLeft]);

  /** File it (or send it back to the inbox); it leaves this list like an archive. */
  const moveTo = useCallback(
    (to: FolderRecord | null) => {
      if (!message) return;
      move([message], to);
      onLeft();
    },
    [message, move, onLeft],
  );

  return { archive, restore, moveTo };
}
