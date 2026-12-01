import { useEffect, useRef, useState } from 'react';
import { AddressField } from './AddressField';
import type { MailboxRecord } from '../../lib/dataClient';
import type { Draft } from './composeDraft';
import { ComposeNote } from './ComposeNote';
import { AttachButton } from './AttachButton';
import { DraftFiles } from './DraftFiles';
import { FromPicker } from './FromPicker';
import { useAttachFiles } from './useAttachFiles';
import { SubjectField } from './SubjectField';

interface Props {
  draft: Draft;
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'address'>[];
  set: <K extends keyof Draft>(key: K, value: Draft[K]) => void;
  /** Why Send is off, in the user's words (a hint, not an error). */
  problem: string | null;
  /** The last send's failure. */
  error: string | null;
  /** This draft's id (its `draft=` param): the folder its files upload to. */
  draftId: string;
}

/** The fields, Mail's: a label at the left of each line, a hairline under it,
 * nothing boxed. Focus lands where the typing starts: To while it is empty (a new
 * message, a forward), else the top of the body above the quote (a reply). */
export function ComposeForm({ draft, mailboxes, set, problem, error, draftId }: Props) {
  const body = useRef<HTMLTextAreaElement>(null);
  const to = useRef<HTMLDivElement>(null);
  const needsRecipient = draft.to.trim() === '';
  // Cc and Bcc stay folded until one has something to say or the writer asks;
  // Mail's "Cc/Bcc" opens both lines at once.
  const [showCc, setShowCc] = useState(draft.cc.trim() !== '' || draft.bcc.trim() !== '');
  const attach = useAttachFiles(draftId, draft.attachments, (text) => set('attachments', text));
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
        trailing={
          <>
            {!showCc && (
              <button
                type="button"
                className="compose__cc-toggle"
                onClick={() => setShowCc(true)}
                data-testid="compose-show-cc"
              >
                Cc/Bcc
              </button>
            )}
            <AttachButton busy={attach.busy} onPick={(picked) => void attach.add(picked)} />
          </>
        }
      />
      <div ref={to}>
        <AddressField label="To" value={draft.to} onChange={(v) => set('to', v)} />
      </div>
      {showCc && <AddressField label="Cc" value={draft.cc} onChange={(v) => set('cc', v)} />}
      {showCc && <AddressField label="Bcc" value={draft.bcc} onChange={(v) => set('bcc', v)} />}
      <SubjectField value={draft.subject} onChange={(v) => set('subject', v)} />
      <DraftFiles files={attach.files} onDrop={(key) => void attach.drop(key)} />
      {/* Mail's body: no box, no caption — the page is the sheet of paper. */}
      <textarea
        ref={body}
        className="compose__text"
        aria-label="Message"
        /* Only shows while empty, so a new message has a writing area that says
           so instead of a blank sheet; a reply already holds its quote. */
        placeholder="Message"
        value={draft.body}
        onChange={(e) => set('body', e.target.value)}
        rows={12}
        data-testid="compose-body"
      />
      <ComposeNote problem={problem} error={error} />
    </form>
  );
}
