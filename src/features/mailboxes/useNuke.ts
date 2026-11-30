import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useReducer } from 'react';
import { initialNuke, nukeTransition, type NukePreset } from '../../state/nuke';
import { archiveCacheRemove } from '../inbox/archiveApi';
import { useInboxMessages, useRestoreMessages } from '../inbox/inboxApi';
import { unsee } from '../inbox/seenSession';
import { restoredLabel } from '../inbox/triage';
import { UNDO_MS } from '../inbox/useTriageActions';
import { showToast } from '../shell/toastBus';
import { nukeCutoff, nukeDoneLabel, nukeSummary } from './nukeRange';
import { useNukeMailbox, type NukeResult } from './nukeApi';

const FAILED = 'The clean-up did not finish. The inbox has been refreshed to show what happened.';

/** The clean-up screen's orchestration: the nuke machine, the live summary of
 * what the chosen cutoff would take from this mailbox, and Undo afterwards. */
export function useNuke(mailboxId: string) {
  const [state, dispatch] = useReducer(nukeTransition, initialNuke);
  const qc = useQueryClient();
  const inbox = useInboxMessages();
  const nuke = useNukeMailbox();
  const restore = useRestoreMessages();

  const cutoff = useMemo(() => nukeCutoff(state.preset, state.date), [state.preset, state.date]);
  const summary = useMemo(
    () => (cutoff && inbox.isSuccess ? nukeSummary(inbox.data, mailboxId, cutoff) : null),
    [inbox.isSuccess, inbox.data, mailboxId, cutoff],
  );

  const announce = useCallback(
    ({ ids, rows }: NukeResult) => {
      dispatch({ type: 'DONE', archived: ids.length });
      const undo = {
        label: 'Undo',
        run: () => {
          unsee(ids);
          archiveCacheRemove(qc, ids);
          restore.mutate({ rows, after: Promise.resolve() });
          dispatch({ type: 'RESET' });
          showToast(restoredLabel(rows.length), undefined, 4000);
        },
      };
      showToast(nukeDoneLabel(ids.length), rows.length ? undo : undefined, UNDO_MS);
    },
    [restore, qc],
  );

  const confirm = useCallback(() => {
    if (state.status !== 'confirming' || !cutoff) return;
    dispatch({ type: 'CONFIRM' });
    nuke.mutate(
      { mailboxId, before: cutoff },
      { onSuccess: announce, onError: () => dispatch({ type: 'FAILED', error: FAILED }) },
    );
  }, [state.status, cutoff, mailboxId, nuke, announce]);

  return {
    state,
    cutoff,
    summary,
    count: summary?.count ?? 0,
    setPreset: (preset: NukePreset) => dispatch({ type: 'PRESET', preset }),
    setDate: (date: string | null) => dispatch({ type: 'DATE', date }),
    ask: () => dispatch({ type: 'ASK' }),
    cancel: () => dispatch({ type: 'CANCEL' }),
    confirm,
  };
}
