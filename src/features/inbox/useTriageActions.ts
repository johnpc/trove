import { useCallback } from 'react';
import { showToast } from '../shell/toastBus';
import { useArchiveMessages, useRestoreMessages } from './inboxApi';
import { useTriageMessage } from './triageApi';
import { markSeen as sessionMarkSeen, unsee } from './seenSession';
import { archivedLabel, restoredLabel, type InboxMessage } from './triage';
import { UNDO_MS } from '../../state/undo';
import { dispatchUndo, getUndo } from './undoStore';

export { UNDO_MS } from '../../state/undo';

/** The triage verbs, over message objects, shared by the inbox list and the
 * detail screen. Seen is a session-only mark (no network); the rest are
 * optimistic server writes; archive offers Undo (the `undo` machine). */
export function useTriageActions() {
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

  /** "Mark unread" / "Mark read": the provider follows on the next sync. A
   * message marked unread is also un-seen: the next sweep must not take it. */
  const toggleRead = useCallback(
    (m: InboxMessage) => {
      if (m.read) unsee([m.id]);
      triage.mutate({ id: m.id, event: { type: m.read ? 'UNREAD' : 'READ' } });
    },
    [triage],
  );

  const toggleKept = useCallback(
    (m: InboxMessage) => triage.mutate({ id: m.id, event: { type: m.kept ? 'UNKEEP' : 'KEEP' } }),
    [triage],
  );

  /** The toast's Undo: whatever the batch holds at the moment it is pressed. */
  const undoBatch = useCallback(() => {
    const batch = getUndo();
    if (batch.status !== 'open') return;
    dispatchUndo({ type: 'UNDONE' });
    const ids = batch.rows.map((r) => r.id);
    // Back as unseen, so the very next sweep cannot take them by habit.
    unsee(ids);
    restore.mutate({ rows: [...batch.rows], after: batch.settled });
    showToast(restoredLabel(ids.length), undefined, 4000);
  }, [restore]);

  const archiveMany = useCallback(
    (rows: InboxMessage[], now: Date = new Date()) => {
      if (rows.length === 0) return;
      // Undo must not race the archive writes: the restore waits for them to
      // settle (success or failure) before writing, or a late archive could
      // land after the restore and the row would vanish on the next load.
      const at = now.toISOString();
      const settled = archive.mutateAsync({ rows, at }).then(
        () => undefined,
        () => undefined,
      );
      // A second archive inside the Undo window joins the first: one toast,
      // one Undo, every row it covers — a swipe never silently loses the sweep's way back.
      const batch = dispatchUndo({ type: 'ARCHIVED', rows, at: now.getTime(), settled });
      const count = batch.status === 'open' ? batch.rows.length : rows.length;
      showToast(archivedLabel(count), { label: 'Undo', run: undoBatch }, UNDO_MS);
    },
    [archive, undoBatch],
  );

  /** Back to the inbox from the Archive (not Undo): the same write Undo makes,
   * so it goes through the ledger and rolls back only its own rows. The rows
   * leave the Undo batch, so a later Undo neither counts nor restores them. */
  const restoreMany = useCallback(
    (rows: InboxMessage[]) => {
      if (rows.length === 0) return;
      const ids = rows.map((r) => r.id);
      dispatchUndo({ type: 'RESTORED', ids });
      // Back as unseen, like Undo: the next sweep must not retake it by habit.
      unsee(ids);
      restore.mutate({ rows });
      // Replaces a lingering "Archived · Undo": undoing now would be a no-op.
      showToast(restoredLabel(rows.length));
    },
    [restore],
  );

  return { markSeen, markRead, toggleRead, toggleKept, archiveMany, restoreMany };
}
