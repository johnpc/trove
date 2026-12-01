import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LoadState } from '../shell/LoadState';
import { CancelButton } from './CancelButton';
import { TITLE } from './composeDraft';
import { ComposeForm } from './ComposeForm';
import { SendButton } from './SendButton';
import { useCompose } from './useCompose';
import { useReturnFocus } from './useReturnFocus';
import '../auth/auth.css';
import './compose.css';

/** The compose screen as the wide layout's right-hand pane: the same draft
 * hook and form as the phone page, with its own Cancel / title / Send bar. */
export function ComposePane() {
  const c = useCompose();
  useReturnFocus();
  const title = TITLE[c.draft?.kind ?? 'new'];
  // A row was tapped beside an untouched draft: that message is what the reader
  // wants, so the draft steps aside (nothing typed is nothing lost).
  const wanted = !!new URLSearchParams(useLocation().search).get('m');
  const { dirty, leave } = c;
  useEffect(() => {
    if (wanted && !dirty) leave();
  }, [wanted, dirty, leave]);
  return (
    <section className="inbox__pane compose-pane" aria-label={title} data-testid="compose-pane">
      <div className="compose-pane__bar">
        {/* On the form's own column, so Cancel and Send stand on the same
            edges as From / To / Subject under them. */}
        <div className="compose-pane__bar-inner">
          <CancelButton dirty={c.dirty} onLeave={c.leave} onSave={c.park} escape busy={c.busy} />
          <h2 className="compose-pane__title" data-testid="compose-title">
            {title}
          </h2>
          <SendButton busy={c.busy} problem={c.problem} onSend={() => void c.submit()} />
        </div>
      </div>
      <LoadState status={c.status} onRetry={c.retry} emptyTitle="">
        {c.draft && (
          <ComposeForm
            draft={c.draft}
            mailboxes={c.mailboxes}
            set={c.set}
            problem={c.problem}
            error={c.error}
            draftId={c.draftId}
          />
        )}
      </LoadState>
    </section>
  );
}
