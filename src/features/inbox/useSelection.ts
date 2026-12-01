import { useCallback, useMemo, useReducer } from 'react';
import { chosenCount, initialSelect, selectTitle, selectTransition } from '../../state/select';
import { showToast } from '../shell/toastBus';
// The hook's own argument is named `messages`; the noun helper takes another name.
import { messages as countOf, type InboxMessage } from './triage';
import { unsee } from './seenSession';
import { useTriageActions } from './useTriageActions';
import { useTriageMessage } from './triageApi';

/** Choosing several messages and acting on all of them at once. The verbs are
 * the row's own, applied to every chosen message; each leaves select mode,
 * because the list under it has changed. */
export function useSelection(messages: readonly InboxMessage[]) {
  const [state, dispatch] = useReducer(selectTransition, initialSelect);
  const { archiveMany } = useTriageActions();
  const triage = useTriageMessage();
  const chosen = useMemo(() => messages.filter((m) => state.ids.has(m.id)), [messages, state.ids]);
  const done = useCallback(() => dispatch({ type: 'EXIT' }), []);

  /** One triage event on every chosen message that needs it, then back to
   * reading: the list under select mode has changed, so the mode is spent. */
  const each = useCallback(
    (type: 'KEEP' | 'UNREAD', needs: (m: InboxMessage) => boolean, said: (n: number) => string) => {
      const rows = chosen.filter(needs);
      // Unread is also un-seen, or the next sweep would take them by habit.
      if (type === 'UNREAD') unsee(rows.map((r) => r.id));
      for (const m of rows) triage.mutate({ id: m.id, event: { type } });
      if (rows.length) showToast(said(rows.length));
      done();
    },
    [chosen, triage, done],
  );

  return {
    active: state.active,
    count: chosenCount(state),
    title: selectTitle(chosenCount(state)),
    has: useCallback((id: string) => state.ids.has(id), [state.ids]),
    /** Every chosen row is picked, so "All" would clear the list. */
    allChosen: messages.length > 0 && messages.every((m) => state.ids.has(m.id)),
    edit: useCallback(() => dispatch({ type: 'ENTER' }), []),
    done,
    toggle: useCallback((id: string) => dispatch({ type: 'TOGGLE', id }), []),
    all: useCallback(() => dispatch({ type: 'ALL', ids: messages.map((m) => m.id) }), [messages]),
    archive: useCallback(() => {
      archiveMany(chosen);
      done();
    }, [chosen, archiveMany, done]),
    keep: useCallback(
      () =>
        each(
          'KEEP',
          (m) => !m.kept,
          (n) => `Kept ${countOf(n)}`,
        ),
      [each],
    ),
    unread: useCallback(
      () =>
        each(
          'UNREAD',
          (m) => !!m.read,
          (n) => (n === 1 ? 'Marked 1 unread' : `Marked ${n} unread`),
        ),
      [each],
    ),
  };
}

export type Selection = ReturnType<typeof useSelection>;
