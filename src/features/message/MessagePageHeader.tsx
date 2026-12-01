import { useState } from 'react';
import { namesOn } from '../compose/addressLine';
import { formatFull, formatReceived, initialOf, type InboxMessage } from '../inbox/triage';

/** Apple Mail's message header: a disc with the initial, the sender's NAME,
 * the time at the right, and a "To: me ›" line that opens the full addresses
 * on a tap. The raw address (a relay's sixty characters, often) waits behind
 * that tap instead of leading the page. */
export function MessagePageHeader({
  m,
  selves = [],
}: {
  m: InboxMessage;
  selves?: readonly string[];
}) {
  const [details, setDetails] = useState(false);
  return (
    <header className="mp" data-testid="message-header">
      <div className="mp__who">
        <span className="mp__avatar" aria-hidden="true">
          {initialOf(m.fromName)}
        </span>
        <div className="mp__names">
          <span className="mp__name">{m.fromName}</span>
          <button
            type="button"
            className="mp__to tv-hit--inline"
            onClick={() => setDetails((d) => !d)}
            aria-expanded={details}
            data-testid="message-details-toggle"
          >
            {m.to ? `To: ${namesOn(m.to, selves)}` : 'To: me'}
            <span className="mp__chev" aria-hidden="true">
              {details ? '⌃' : '›'}
            </span>
          </button>
        </div>
        <time className="mp__time tv-muted" dateTime={m.receivedAt}>
          {formatReceived(m.receivedAt)}
        </time>
      </div>
      {details && (
        <dl className="mp__details" data-testid="message-details">
          <dt>From</dt>
          <dd>{m.fromAddress}</dd>
          <dt>Date</dt>
          <dd>{formatFull(m.receivedAt)}</dd>
          {m.to && (
            <>
              <dt>To</dt>
              <dd>{namesOn(m.to, selves)}</dd>
            </>
          )}
          {m.cc && (
            <>
              <dt>Cc</dt>
              <dd>{namesOn(m.cc, selves)}</dd>
            </>
          )}
        </dl>
      )}
      <h1 className="mp__subject" data-testid="message-subject">
        {m.subject}
      </h1>
    </header>
  );
}
