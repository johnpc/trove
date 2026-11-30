import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { showToast } from '../shell/toastBus';
import { archiveCacheAdd, archiveCacheRemove } from './archiveApi';
import { useArchiveMessages, useRestoreMessages } from './inboxApi';
import { useTriageMessage } from './triageApi';
import { markSeen as sessionMarkSeen, unsee } from './seenSession';
import { archivedLabel, restoredLabel, type InboxMessage } from './triage';

/** How long the Undo toast stays up after an archive. */
export const UNDO_MS = 10_000;

/** The triage verbs, over message objects, shared by the inbox list and the
 * detail screen. Seen is a session-only mark (no network); the rest are
 * optimistic server writes; archive offers Undo. */
export function useTriageActions() {
  const qc = useQueryClient();
  const triage = useTriageMessage();
  const archive = useArchiveMessages();
  const restore = useRestoreMessages();

  const markSeen = useCallback((m: InboxMessage) => sessionMarkSeen(m.id), []);

  const markRead = useCallback(
    (m: InboxMessage) => {
      if (!m.read) triage.mutate({ id: m.id, event: { type: 'READ' } });
    },
    [triage],
  );

  /** "Mark unread" / "Mark read": the provider follows on the next sync. */
  const toggleRead = useCallback(
    (m: InboxMessage) => triage.mutate({ id: m.id, event: { type: m.read ? 'UNREAD' : 'READ' } }),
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
      const at = now.toISOString();
      const settled = archive.mutateAsync({ ids: rows.map((r) => r.id), at }).then(
        () => undefined,
        () => undefined,
      );
      archiveCacheAdd(qc, rows, at);
      const undo = {
        label: 'Undo',
        run: () => {
          // Back as unseen, so the very next sweep cannot take them by habit.
          unsee(rows.map((r) => r.id));
          archiveCacheRemove(
            qc,
            rows.map((r) => r.id),
          );
          restore.mutate({ rows, after: settled });
          showToast(restoredLabel(rows.length), undefined, 4000);
        },
      };
      showToast(archivedLabel(rows.length), undo, UNDO_MS);
    },
    [archive, restore, qc],
  );

  return { markSeen, markRead, toggleRead, toggleKept, archiveMany };
}
