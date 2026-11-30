import { useCallback } from 'react';
import { messageStatus } from '../../state/message';
import { showToast } from '../shell/toastBus';
import { useArchiveMessages, useRestoreMessages, useTriageMessage } from './inboxApi';
import { archivedLabel, restoredLabel, type InboxMessage } from './triage';

/** How long the Undo toast stays up after an archive. */
export const UNDO_MS = 10_000;

/** The three triage verbs, over message objects, shared by the inbox list and
 * the detail screen. Every write is optimistic; archive offers Undo. */
export function useTriageActions() {
  const triage = useTriageMessage();
  const archive = useArchiveMessages();
  const restore = useRestoreMessages();

  const markSeen = useCallback(
    (m: InboxMessage) => {
      if (messageStatus(m) === 'fresh') triage.mutate({ id: m.id, event: { type: 'SEEN' } });
    },
    [triage],
  );

  const toggleKept = useCallback(
    (m: InboxMessage) => triage.mutate({ id: m.id, event: { type: m.kept ? 'UNKEEP' : 'KEEP' } }),
    [triage],
  );

  const archiveMany = useCallback(
    (rows: InboxMessage[], now: Date = new Date()) => {
      if (rows.length === 0) return;
      // Undo must not race the archive writes: the restore waits for them to
      // settle (success or failure) before writing, or a late archive could
      // land after the restore and the row would vanish on the next load.
      const settled = archive
        .mutateAsync({ ids: rows.map((r) => r.id), at: now.toISOString() })
        .then(
          () => undefined,
          () => undefined,
        );
      const undo = {
        label: 'Undo',
        run: () => {
          restore.mutate({ rows, after: settled });
          showToast(restoredLabel(rows.length), undefined, 4000);
        },
      };
      showToast(archivedLabel(rows.length), undo, UNDO_MS);
    },
    [archive, restore],
  );

  return { markSeen, toggleKept, archiveMany };
}
