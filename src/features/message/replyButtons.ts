import { composeHref } from '../compose/composeDraft';
import type { InboxMessage } from '../inbox/triage';

/** The phone's Reply sheet, Apple Mail's: Reply, Reply All (only when others
 * were on the thread), Forward, Mark as Unread / Read — and Keep where Mail
 * has Flag. Then Cancel. */
export function replyButtons(
  m: InboxMessage,
  canReplyAll: boolean,
  go: (href: string) => void,
  onToggleRead: () => void,
  onKeep: () => void,
) {
  return [
    { text: 'Reply', handler: () => go(composeHref('reply', m)), data: { testId: 'reply-reply' } },
    ...(canReplyAll
      ? [
          {
            text: 'Reply All',
            handler: () => go(composeHref('replyAll', m)),
            data: { testId: 'reply-all' },
          },
        ]
      : []),
    {
      text: 'Forward',
      handler: () => go(composeHref('forward', m)),
      data: { testId: 'reply-forward' },
    },
    {
      text: m.read ? 'Mark as Unread' : 'Mark as Read',
      handler: onToggleRead,
      data: { testId: 'reply-toggle-read' },
    },
    { text: m.kept ? 'Unkeep' : 'Keep', handler: onKeep, data: { testId: 'reply-keep' } },
    { text: 'Cancel', role: 'cancel' },
  ];
}
