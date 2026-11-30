import { useCallback, useMemo } from 'react';
import type { LoadStatus } from '../../state/load';
import { useLocation } from 'react-router-dom';
import { useLeave } from './useLeave';
import { useAsyncForm } from '../auth/useAsyncForm';
import { useMailboxes } from '../settings/mailboxApi';
import { showToast } from '../shell/toastBus';
import { draftProblem } from './draftProblem';
import { useSendMail } from './composeApi';
import { useDraft } from './useDraft';
import { useQuoted } from './useQuoted';

const DEMO_SENT = 'Sent · demo mailbox, nothing left Trove';

/** The compose screen: the draft, the mailbox to send from, and one send that
 * toasts and goes back (or home, when the screen was opened directly). */
export function useCompose() {
  const { search } = useLocation();
  const mailboxes = useMailboxes();
  const send = useSendMail();
  const { error, busy, run } = useAsyncForm('Could not send that message.');
  const { quoted, done, failed, refetch } = useQuoted(new URLSearchParams(search).get('quote'));
  // Who we are (every connected address) must be known before a reply-all is
  // seeded, or it would Cc ourselves: the draft waits for the mailbox list.
  const selves = useMemo(() => (mailboxes.data ?? []).map((m) => m.address), [mailboxes.data]);
  const ready = done && (mailboxes.isSuccess || mailboxes.isError);
  const first = mailboxes.data?.[0]?.id ?? '';
  const { draft, set, dirty, forget } = useDraft(search, quoted, ready, first, selves);
  const problem = draft ? draftProblem(draft) : 'Loading…';

  const back = useLeave();
  /** Leaving, sent or not, is the end of this draft. */
  const leave = useCallback(() => {
    forget();
    back();
  }, [forget, back]);

  const submit = useCallback(
    () =>
      run(async () => {
        if (!draft || problem) throw new Error(problem ?? 'Loading…');
        await send.mutateAsync(draft);
        const from = mailboxes.data?.find((m) => m.id === draft.mailboxId);
        showToast(from?.provider === 'DEMO' ? DEMO_SENT : 'Sent', undefined, 4000);
        leave();
      }),
    [run, problem, send, draft, mailboxes.data, leave],
  );

  const status: LoadStatus = failed ? 'error' : draft ? 'ready' : 'loading';
  return {
    draft,
    set,
    dirty,
    leave,
    mailboxes: mailboxes.data ?? [],
    problem,
    error,
    busy,
    submit,
    status,
    retry: refetch,
  };
}
