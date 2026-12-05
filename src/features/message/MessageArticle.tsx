import type { InboxMessage } from '../inbox/triage';
import { ArticleHeader } from './ArticleHeader';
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
      {!hideHeader && <ArticleHeader m={m} selves={selves} />}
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
