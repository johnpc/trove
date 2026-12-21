import { RateLimited } from './gmailTypes';
import { plainError } from './plainError';
import type { MailProvider, Store } from './types';

/** The mailbox's provider, built by `open` — or, when its credentials no longer
 * open it, the failure written on the mailbox before it travels on. A refresh
 * token Google had expired failed this way every tick for ten days while the
 * mailbox still said READY: nothing recorded it, because the sync (which
 * records its own failures) never got to run. Written here, the person sees
 * it in the app and the retry back-off reads it. A busy provider is not a
 * broken mailbox and leaves no mark. */
export async function openOrRecord(
  open: () => Promise<MailProvider>,
  store: Store,
  mailboxId: string,
  log: (s: string) => void,
): Promise<MailProvider> {
  try {
    return await open();
  } catch (e) {
    if (!(e instanceof RateLimited)) {
      const message = plainError(e instanceof Error ? e.message : String(e));
      await store
        .updateMailbox(mailboxId, { syncStatus: 'ERROR', syncError: message.slice(0, 500) })
        .catch((also) => log(`could not record the failure: ${String(also)}`));
    }
    throw e;
  }
}
