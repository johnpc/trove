import { useState } from 'react';
import { namesOn } from '../compose/addressLine';
import { formatFull, type InboxMessage } from '../inbox/triage';
import { MessageDetailsList } from './MessageDetailsList';

/** The reading pane's header: subject, sender, time, who it went to — and a
 * Details toggle that opens every address in full, each copyable. */
export function ArticleHeader({ m, selves }: { m: InboxMessage; selves: readonly string[] }) {
  const [details, setDetails] = useState(false);
  return (
    <>
      <h1 className="mail__subject tv-heading" data-testid="message-subject">
        {m.subject}
      </h1>
      <p className="mail__meta">
        <span className="mail__from">{m.fromName}</span>
        {/* One quiet line, cut with an ellipsis: a relay address is sixty
            characters of nothing a reader needs three lines of. */}
        <span className="mail__address tv-muted">{m.fromAddress}</span>
      </p>
      <time className="mail__time tv-muted" dateTime={m.receivedAt}>
        {formatFull(m.receivedAt)}
      </time>
      {(m.to || m.cc) && (
        <p className="mail__recipients tv-muted" data-testid="message-recipients">
          {m.to && <span>To {namesOn(m.to, selves)}</span>}
          {m.to && m.cc && <span> · </span>}
          {m.cc && <span>Cc {namesOn(m.cc, selves)}</span>}
        </p>
      )}
      <button
        type="button"
        className="mail__details-toggle tv-hit"
        onClick={() => setDetails((d) => !d)}
        aria-expanded={details}
        data-testid="message-details-toggle"
      >
        {details ? 'Hide details' : 'Details'}
      </button>
      {details && <MessageDetailsList m={m} selves={selves} />}
    </>
  );
}
