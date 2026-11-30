import { useCallback, useMemo, useReducer } from 'react';
import { initialNuke, nukeTransition, type NukePreset } from '../../state/nuke';
import { useInboxMessages } from '../inbox/inboxApi';
import { showToast } from '../shell/toastBus';
import { countBefore, nukeCutoff, nukeDoneLabel } from './nukeRange';
import { useNukeMailbox } from './nukeApi';

/** The clean-up screen's orchestration: the nuke machine plus the live count
 * of what the chosen cutoff would take from this mailbox. */
export function useNuke(mailboxId: string) {
  const [state, dispatch] = useReducer(nukeTransition, initialNuke);
  const inbox = useInboxMessages();
  const nuke = useNukeMailbox();

  const cutoff = useMemo(() => nukeCutoff(state.preset, state.date), [state.preset, state.date]);
  const count = useMemo(
    () => (cutoff ? countBefore(inbox.data ?? [], mailboxId, cutoff) : 0),
    [inbox.data, mailboxId, cutoff],
  );

  const confirm = useCallback(() => {
    if (state.status !== 'confirming' || !cutoff) return;
    dispatch({ type: 'CONFIRM' });
    nuke.mutate(
      { mailboxId, before: cutoff },
      {
        onSuccess: (archived) => {
          dispatch({ type: 'DONE', archived });
          showToast(nukeDoneLabel(archived));
        },
        onError: (e) => dispatch({ type: 'FAILED', error: e.message }),
      },
    );
  }, [state.status, cutoff, mailboxId, nuke]);

  return {
    state,
    cutoff,
    count,
    setPreset: (preset: NukePreset) => dispatch({ type: 'PRESET', preset }),
    setDate: (date: string | null) => dispatch({ type: 'DATE', date }),
    ask: () => dispatch({ type: 'ASK' }),
    cancel: () => dispatch({ type: 'CANCEL' }),
    confirm,
  };
}
