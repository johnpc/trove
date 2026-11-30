import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAsyncForm } from '../auth/useAsyncForm';
import { INBOX_KEY } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { useMailboxes } from '../settings/mailboxApi';
import { showToast } from '../shell/toastBus';
import { draftFor, draftProblem, type Draft } from './composeDraft';
import { useSendMail } from './composeApi';

/** The compose screen: a draft seeded from the URL (reply / forward quote the
 * message from the inbox cache), the mailbox to send from, and one send. */
export function useCompose() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const mailboxes = useMailboxes();
  const send = useSendMail();
  const { error, busy, run } = useAsyncForm('Could not send that message.');

  const [draft, setDraft] = useState<Draft>(() => {
    const quoteId = new URLSearchParams(search).get('quote');
    const quoted = qc.getQueryData<InboxMessage[]>(INBOX_KEY)?.find((m) => m.id === quoteId);
    return draftFor(search, quoted, mailboxes.data?.[0]?.id ?? '');
  });
  // The mailbox list may land after the first render: fill the blank once.
  const mailboxId = draft.mailboxId || (mailboxes.data?.[0]?.id ?? '');
  const current: Draft = { ...draft, mailboxId };

  const set = useCallback(
    <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value })),
    [],
  );
  const problem = draftProblem(current);
  const submit = useCallback(
    () =>
      run(async () => {
        if (problem) throw new Error(problem);
        await send.mutateAsync(current);
        showToast('Sent', undefined, 4000);
        navigate(-1);
      }),
    [run, problem, send, current, navigate],
  );

  return { draft: current, set, mailboxes: mailboxes.data ?? [], problem, error, busy, submit };
}
