import { IonButton } from '@ionic/react';
import { useMemo, useState } from 'react';
import { imagesBlockedLabel, sanitizeHtml } from './mailHtml';

/** A mail body the sender wrote in HTML. Sanitized before it renders, and
 * remote images stay hidden until the reader asks — loading one tells the
 * sender the mail was opened. */
export function HtmlBody({ html }: { html: string }) {
  const [showImages, setShowImages] = useState(false);
  const safe = useMemo(() => sanitizeHtml(html, showImages), [html, showImages]);
  return (
    <div className="mail__body mail__body--html" data-testid="message-body">
      {safe.blocked > 0 && (
        <div className="mail__images" data-testid="message-images-blocked">
          <span className="tv-muted">{imagesBlockedLabel(safe.blocked)}</span>
          <IonButton
            size="small"
            fill="clear"
            color="primary"
            title="Loading images tells the sender you opened this."
            onClick={() => setShowImages(true)}
            data-testid="message-show-images"
          >
            Show images
          </IonButton>
        </div>
      )}
      {/* Sanitized above: scripts, styles and event handlers are gone. */}
      <div className="mail__html" dangerouslySetInnerHTML={{ __html: safe.html }} />
    </div>
  );
}
