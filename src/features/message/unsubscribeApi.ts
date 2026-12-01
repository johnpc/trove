import { useMutation } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';
import { showToast } from '../shell/toastBus';

/** Leave the list a message came from. The backend does it silently when it
 * can (one-click POST, unsubscribe email); when only a web page is offered,
 * it hands the URL back and the page opens here. */
export function useUnsubscribe(m: InboxMessage) {
  return useMutation({
    mutationFn: async () =>
      unwrap(await dataClient.mutations.unsubscribe({ messageId: m.id })) ?? '',
    onSuccess: (url) => {
      if (url) {
        window.open(url, '_blank', 'noopener');
        showToast(`Opened ${m.fromName}'s unsubscribe page.`);
      } else showToast(`Unsubscribed from ${m.fromName}.`);
    },
  });
}
