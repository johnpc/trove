import { useCallback } from 'react';
import { showToast } from '../shell/toastBus';
import { useArchiveMessages, useRestoreMessages } from './inboxApi';
import { useTriageMessage } from './triageApi';
import { markSeen as sessionMarkSeen, unsee } from './seenSession';
import { archivedLabel, restoredLabel, type InboxMessage } from './triage';

/** How long the Undo toast stays up after an archive. */
export const UNDO_MS = 10_000;

/** The triage verbs, over message objects, shared by the inbox list and the
 * detail screen. Seen is a session-only mark (no network); the rest are
 * optimistic server writes; archive offers Undo. */
/** Archives made within one Undo window, joined; the toast speaks for all of them. */
let pending: { rows: InboxMessage[]; settled: Promise<void>; at: number } | null = null;
function joinBatch(rows: InboxMessage[], settled: Promise<void>, at: number) {
  const fresh = pending && at - pending.at < UNDO_MS ? pending : null;
  const joined = {
    rows: [...(fresh?.rows ?? []), ...rows],
    settled: Promise.all([fresh?.settled, settled]).then(() => undefined),
    at,
  };
  pending = joined;
  return joined;
}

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
      const batch = joinBatch(rows, settled, now.getTime());
      const undo = {
        label: 'Undo',
        run: () => {
          // This batch is spent. Without this, a later archive inside the same
          // ten seconds joined it — the toast counted rows that were already
          // back, and its Undo restored them a second time.
          if (pending === batch) pending = null;
          // Back as unseen, so the very next sweep cannot take them by habit.
          unsee(batch.rows.map((r) => r.id));
          restore.mutate({ rows: batch.rows, after: batch.settled });
          showToast(restoredLabel(batch.rows.length), undefined, 4000);
        },
      };
      showToast(archivedLabel(batch.rows.length), undo, UNDO_MS);
    },
    [archive, restore],
  );

  return { markSeen, markRead, toggleRead, toggleKept, archiveMany };
}
