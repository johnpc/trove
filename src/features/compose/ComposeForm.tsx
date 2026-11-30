import { useEffect, useRef } from 'react';
import type { MailboxRecord } from '../../lib/dataClient';
import { AuthField } from '../auth/AuthField';
import type { Draft } from './composeDraft';
import { FromPicker } from './FromPicker';

interface Props {
  draft: Draft;
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'address'>[];
  set: <K extends keyof Draft>(key: K, value: Draft[K]) => void;
  /** Why Send is off, in the user's words (a hint, not an error). */
  problem: string | null;
  /** The last send's failure. */
  error: string | null;
}

/** The fields. Focus lands where the typing starts: To for a new message, the
 * top of the body (above the quote) for a reply or forward. */
export function ComposeForm({ draft, mailboxes, set, problem, error }: Props) {
  const body = useRef<HTMLTextAreaElement>(null);
  const to = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (draft.kind === 'new') to.current?.querySelector('input')?.focus();
    else {
      body.current?.focus();
      body.current?.setSelectionRange(0, 0);
    }
  }, [draft.kind]);
  return (
    <form className="compose" onSubmit={(e) => e.preventDefault()}>
      <FromPicker
        mailboxes={mailboxes}
        value={draft.mailboxId}
        onChange={(id) => set('mailboxId', id)}
      />
      <div ref={to}>
        <AuthField
          label="To"
          type="text"
          inputMode="email"
          autoComplete="off"
          value={draft.to}
          onChange={(v) => set('to', v)}
        />
      </div>
      <AuthField
        label="Subject"
        type="text"
        autoComplete="off"
        value={draft.subject}
        onChange={(v) => set('subject', v)}
      />
      <label className="auth__field compose__body">
        <span className="auth__label">Message</span>
        <textarea
          ref={body}
          className="auth__input compose__text"
          value={draft.body}
          onChange={(e) => set('body', e.target.value)}
          rows={12}
          data-testid="compose-body"
        />
      </label>
      {error ? (
        <p className="auth__error compose__note" role="alert" data-testid="compose-problem">
          {error}
        </p>
      ) : (
        problem && (
          <p className="tv-muted compose__note" data-testid="compose-problem">
            {problem}
          </p>
        )
      )}
    </form>
  );
}
