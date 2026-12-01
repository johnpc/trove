import { useCallback, useEffect, useReducer } from 'react';
import { useLocation } from 'react-router-dom';
import {
  composeTransition,
  initialCompose,
  isOnScreen,
  isSending,
  isWritable,
  sendError,
} from '../../state/compose';
import type { LoadStatus } from '../../state/load';
import { useSendMail } from './composeApi';
import { draftProblem } from './draftProblem';
import { useDraftId } from './useDraftId';
import { sendDraft } from './sendDraft';
import { useDraft } from './useDraft';
import { useIdentities } from './useIdentities';
import { useLeave } from './useLeave';
import { useQuoted } from './useQuoted';

/** The compose screen: the draft, the mailbox to send from, and one send that
 * toasts and leaves. The lifecycle is the `compose` machine; this hook only
 * dispatches to it and derives the draft's text. */
export function useCompose() {
  const { search } = useLocation();
  useDraftId();
  const draftId = new URLSearchParams(search).get('draft') ?? '';
  const [state, dispatch] = useReducer(composeTransition, initialCompose);
  const me = useIdentities();
  const send = useSendMail();
  const quote = useQuoted(new URLSearchParams(search).get('quote'));
  const ready = quote.done && me.known;
  const { draft, set, dirty, forget } = useDraft(
    search,
    quote.quoted,
    ready,
    me.first,
    me.addresses,
  );

  useEffect(() => {
    if (quote.failed) dispatch({ type: 'QUOTE_FAILED' });
    else if (ready) dispatch({ type: 'READY' });
  }, [quote.failed, ready]);

  const edit = useCallback<typeof set>(
    (field, value) => {
      dispatch({ type: 'EDIT' });
      set(field, value);
    },
    [set],
  );

  const problem = draft ? draftProblem(draft) : 'Loading…';
  const back = useLeave();
  /** Sent or deleted: the end of this draft. */
  const leave = useCallback(() => {
    forget();
    back();
  }, [forget, back]);
  /** Put down for later: it stays in Drafts, saved as it was typed. */
  const park = back;

  const submit = useCallback(async () => {
    if (!draft || problem || !isWritable(state)) return;
    await sendDraft(draft, {
      send: (d) => send.mutateAsync(d),
      // mutateAsync resolves with the draft it sent.
      mailboxes: me.mailboxes,
      dispatch,
      leave,
    });
  }, [draft, problem, state, send, me.mailboxes, leave]);

  const status: LoadStatus =
    state.status === 'unavailable' ? 'error' : draft && isOnScreen(state) ? 'ready' : 'loading';
  return {
    draft,
    set: edit,
    dirty,
    /** The draft's lifecycle, for decisions made beside it (state/pane.ts). */
    lifecycle: state,
    draftId,
    leave,
    park,
    mailboxes: me.mailboxes,
    problem,
    error: sendError(state),
    busy: isSending(state),
    submit,
    status,
    retry: quote.refetch,
  };
}
