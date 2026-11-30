import type { ComposeEvent } from '../../state/compose';
import type { MailboxRecord } from '../../lib/dataClient';
import { showToast } from '../shell/toastBus';
import type { Draft } from './composeDraft';

const DEMO_SENT = 'Sent · demo mailbox, nothing left Trove';
const COULD_NOT_SEND = 'Could not send that message.';

/** Send one draft: tell the machine, toast what happened, and leave on success.
 * A demo mailbox says so plainly — nothing left the device. */
export async function sendDraft(
  draft: Draft,
  deps: {
    send: (d: Draft) => Promise<Draft>;
    mailboxes: Pick<MailboxRecord, 'id' | 'provider'>[];
    dispatch: (e: ComposeEvent) => void;
    leave: () => void;
  },
) {
  deps.dispatch({ type: 'SEND' });
  try {
    await deps.send(draft);
    deps.dispatch({ type: 'SENT' });
    const from = deps.mailboxes.find((m) => m.id === draft.mailboxId);
    showToast(from?.provider === 'DEMO' ? DEMO_SENT : 'Sent', undefined, 4000);
    deps.leave();
  } catch (e) {
    deps.dispatch({ type: 'FAILED', error: e instanceof Error ? e.message : COULD_NOT_SEND });
  }
}
