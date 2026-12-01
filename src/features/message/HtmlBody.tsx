import { useMemo } from 'react';
import { sanitizeHtml } from './mailHtml';

/** A mail body the sender wrote in HTML, sanitized before it renders. Images
 * load as sent — the owner's call, as in Mail. The ZoomPane around it fits a
 * wide layout to the paper and takes the pinch. */
export function HtmlBody({ html }: { html: string }) {
  const safe = useMemo(() => sanitizeHtml(html), [html]);
  return (
    <div className="mail__body mail__body--html" data-testid="message-body">
      {/* Sanitized above: scripts, styles and event handlers are gone. */}
      <div className="mail__html" dangerouslySetInnerHTML={{ __html: safe }} />
    </div>
  );
}
