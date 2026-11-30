import { useEffect, useRef, useState } from 'react';
import { AddressField } from './AddressField';
import type { MailboxRecord } from '../../lib/dataClient';
import { AuthField } from '../auth/AuthField';
import type { Draft } from './composeDraft';
import { PROBLEM_ID } from './draftProblem';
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

/** The fields. Focus lands where the typing starts: To while it is empty (a new
 * message, a forward), else the top of the body above the quote (a reply). */
export function ComposeForm({ draft, mailboxes, set, problem, error }: Props) {
  const body = useRef<HTMLTextAreaElement>(null);
  const to = useRef<HTMLDivElement>(null);
  const needsRecipient = draft.to.trim() === '';
  // Cc stays folded until it has something to say or the writer asks for it.
  const [showCc, setShowCc] = useState(draft.cc.trim() !== '');
  useEffect(() => {
    if (needsRecipient) to.current?.querySelector('textarea')?.focus();
    else {
      body.current?.focus();
      body.current?.setSelectionRange(0, 0);
    }
    // Once, when the draft kind is known: later typing must not steal focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.kind]);
  return (
    <form className="compose" onSubmit={(e) => e.preventDefault()}>
      <FromPicker
        mailboxes={mailboxes}
        value={draft.mailboxId}
        onChange={(id) => set('mailboxId', id)}
      />
      <div ref={to} className="compose__to">
        <AddressField label="To" value={draft.to} onChange={(v) => set('to', v)} />
        {!showCc && (
          <button
            type="button"
            className="compose__cc-toggle"
            onClick={() => setShowCc(true)}
            data-testid="compose-show-cc"
          >
            Cc
          </button>
        )}
      </div>
      {showCc && <AddressField label="Cc" value={draft.cc} onChange={(v) => set('cc', v)} />}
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
      {problem ? (
        <p
          id={PROBLEM_ID}
          className="tv-muted compose__note"
          aria-live="polite"
          data-testid="compose-problem"
        >
          {problem}
        </p>
      ) : (
        error && (
          <p
            id={PROBLEM_ID}
            className="auth__error compose__note"
            role="alert"
            data-testid="compose-problem"
          >
            {error}
          </p>
        )
      )}
    </form>
  );
}
