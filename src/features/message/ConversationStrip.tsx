import { IonIcon } from '@ionic/react';
import { chatbubblesOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { shownSnippet } from '../../../amplify/functions/mail/plainText';
import { useWideLayout } from '../shell/useWideLayout';
import { formatReceived, initialOf, type InboxMessage } from '../inbox/triage';
import { listPathFor } from './listPath';
import { useConversation } from './useConversation';

/** The rest of the conversation, under the header: who said what, when, one
 * line each, oldest first. A tap opens that message where this one is open —
 * its own page on a phone, the pane beside the list on a wide screen. */
export function ConversationStrip({ m }: { m: InboxMessage }) {
  const others = useConversation(m);
  const navigate = useNavigate();
  const wide = useWideLayout();
  if (others.length === 0) return null;
  const go = (o: InboxMessage) => navigate(wide ? `${listPathFor(o)}?m=${o.id}` : `/mail/${o.id}`);
  return (
    <section className="convo" aria-label="Conversation" data-testid="message-conversation">
      <h2 className="convo__title tv-muted">
        <IonIcon icon={chatbubblesOutline} aria-hidden="true" />
        {others.length === 1
          ? '1 more in this conversation'
          : `${others.length} more in this conversation`}
      </h2>
      <ul className="convo__list">
        {others.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              className="convo__row"
              onClick={() => go(o)}
              data-testid="conversation-row"
            >
              <span className="convo__avatar" aria-hidden="true">
                {initialOf(o.fromName)}
              </span>
              <span className="convo__text">
                <span className="convo__top">
                  <span className="convo__from">{o.fromName}</span>
                  <time className="convo__time tv-muted" dateTime={o.receivedAt}>
                    {formatReceived(o.receivedAt)}
                  </time>
                </span>
                <span className="convo__snippet tv-muted">
                  {shownSnippet(o.snippet, o.subject)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
