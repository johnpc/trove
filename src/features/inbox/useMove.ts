import { useCallback } from 'react';
import type { FolderRecord } from '../../lib/dataClient';
import { showToast } from '../shell/toastBus';
import { useMoveMessages } from './moveApi';
import type { InboxMessage } from './triage';
import { UNDO_MS } from './useTriageActions';

/** Toast copy after a move. */
export const movedLabel = (count: number, to: FolderRecord | null) => {
  const what = count === 1 ? '1 email' : `${count} emails`;
  return `Moved ${what} to ${to ? to.name : 'Inbox'}`;
};

/** File messages under a folder (or back to the inbox) with 10 s of Undo,
 * which puts them back where they came from. */
export function useMove() {
  const move = useMoveMessages();
  return useCallback(
    (rows: InboxMessage[], to: FolderRecord | null) => {
      if (rows.length === 0) return;
      const from = rows[0].folder ?? null;
      // The Undo waits for this write to settle (either way), so a slow move
      // cannot land after the move back and leave the row in the wrong list.
      const settled = move.mutateAsync({ rows, to: to?.externalId ?? null }).then(
        () => undefined,
        () => undefined,
      );
      const moved = rows.map((r) => ({ ...r, folder: to?.externalId ?? null, archivedAt: null }));
      const undo = {
        label: 'Undo',
        run: () => move.mutate({ rows: moved, to: from, after: settled }),
      };
      showToast(movedLabel(rows.length, to), undo, UNDO_MS);
    },
    [move],
  );
}
