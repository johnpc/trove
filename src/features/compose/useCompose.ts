import { useCallback } from 'react';
import type { LoadStatus } from '../../state/load';
import { useLocation, useNavigate } from 'react-router-dom';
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
  const { search, key: historyKey } = useLocation();
  const navigate = useNavigate();
  const mailboxes = useMailboxes();
  const send = useSendMail();
  const { error, busy, run } = useAsyncForm('Could not send that message.');
  const { quoted, done, failed, refetch } = useQuoted(new URLSearchParams(search).get('quote'));
  const self = mailboxes.data?.find((m) => m.id === quoted?.mailboxId)?.address ?? '';
  const { draft, set, dirty } = useDraft(search, quoted, done, mailboxes.data?.[0]?.id ?? '', self);
  const problem = draft ? draftProblem(draft) : 'Loading…';

  /** Leave without sending: back where the screen was opened from, or home. */
  const leave = useCallback(() => {
    if (historyKey === 'default') navigate('/inbox', { replace: true });
    else navigate(-1);
  }, [navigate, historyKey]);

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
