import { useCallback, useMemo, useReducer } from 'react';
import { initialNuke, nukeTransition, type NukePreset } from '../../state/nuke';
import { useInboxMessages, useRestoreMessages } from '../inbox/inboxApi';
import { unsee } from '../inbox/seenSession';
import { restoredLabel } from '../inbox/triage';
import { UNDO_MS } from '../inbox/useTriageActions';
import { showToast } from '../shell/toastBus';
import { nukeCutoff, nukeDoneLabel, nukeSummary } from './nukeRange';
import { nukeCountKey, useNukeCount, useNukeMailbox, type NukeResult } from './nukeApi';
import { useQueryClient } from '@tanstack/react-query';

const FAILED = 'The clean-up did not finish. The inbox has been refreshed to show what happened.';

/** The clean-up screen's orchestration: the nuke machine, the live summary of
 * what the chosen cutoff would take from this mailbox, and Undo afterwards.
 * For a connected mailbox the count is the PROVIDER's — Trove holds a slice of
 * a Gmail inbox, and counting that slice said "0" to a person with years of
 * mail older than the cutoff. */
export function useNuke(mailboxId: string, provider: string | null = null) {
  const [state, dispatch] = useReducer(nukeTransition, initialNuke);
  const inbox = useInboxMessages();
  const nuke = useNukeMailbox();
  const restore = useRestoreMessages();
  const qc = useQueryClient();

  const cutoff = useMemo(() => nukeCutoff(state.preset, state.date), [state.preset, state.date]);
  const remote = provider === 'GMAIL' || provider === 'IMAP';
  const upstream = useNukeCount(mailboxId, cutoff, remote);
  const summary = useMemo(() => {
    if (!cutoff) return null;
    // The provider's answer stands on its own; the local rows only add how many
    // kept messages it will leave (and are the whole answer for a demo mailbox).
    const local = inbox.data ? nukeSummary(inbox.data, mailboxId, cutoff) : null;
    if (remote && upstream.isSuccess)
      return { keptStays: local?.keptStays ?? 0, count: upstream.data };
    if (remote && !upstream.isError) return null;
    return local;
  }, [inbox.data, mailboxId, cutoff, remote, upstream]);

  const announce = useCallback(
    ({ ids, rows }: NukeResult) => {
      dispatch({ type: 'DONE', archived: ids.length });
      // The provider's count is now known without asking: nothing older is left.
      if (cutoff) qc.setQueryData(nukeCountKey(mailboxId, cutoff), 0);
      const undo = {
        label: 'Undo',
        run: () => {
          unsee(ids);
          restore.mutate({ rows, after: Promise.resolve() });
          if (cutoff) qc.setQueryData(nukeCountKey(mailboxId, cutoff), rows.length);
          dispatch({ type: 'RESET' });
          showToast(restoredLabel(rows.length), undefined, 4000);
        },
      };
      showToast(nukeDoneLabel(ids.length), rows.length ? undo : undefined, UNDO_MS);
    },
    [restore, qc, mailboxId, cutoff],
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
