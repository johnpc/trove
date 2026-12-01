import { namesOn } from '../compose/addressLine';
import { formatFull } from '../inbox/triage';
import type { InboxMessage } from '../inbox/triage';
import { Attachments } from './Attachments';
import { ConversationStrip } from './ConversationStrip';
import { HtmlBody } from './HtmlBody';
import { UnsubscribeBanner } from './UnsubscribeBanner';
import { ZoomPane } from './ZoomPane';

/** The message itself: subject, sender, time, body. */
export function MessageArticle({
  m,
  selves = [],
  hideHeader = false,
}: {
  m: InboxMessage;
  selves?: readonly string[];
  /** The phone page draws its own (Apple Mail's) header above this. */
  hideHeader?: boolean;
}) {
  return (
    <article className="mail" data-testid="message-detail">
      {!hideHeader && (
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
        </>
      )}
      <UnsubscribeBanner m={m} />
      <ConversationStrip m={m} />
      <Attachments m={m} />
      {/* One paper for every body, HTML or text: two reading surfaces read as two apps. */}
      <div className={m.bodyHtml ? 'mail__paper' : 'mail__paper mail__paper--text'}>
        {/* Keyed: the fit and the zoom belong to ONE message, never the next. */}
        <ZoomPane key={m.id}>
          {m.bodyHtml ? (
            <HtmlBody html={m.bodyHtml} />
          ) : (
            <pre className="mail__body" data-testid="message-body">
              {m.body}
            </pre>
          )}
        </ZoomPane>
      </div>
    </article>
  );
}
