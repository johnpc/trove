import { useCallback } from 'react';
import { useAsyncForm } from '../auth/useAsyncForm';
import { showToast } from '../shell/toastBus';
import { connectGmail, useAddMailbox } from './connectApi';
import { startGmailConnect } from './gmailConnect';

/** The "Connect Gmail" action. On the web it leaves for Google's consent page
 * (GmailCallback finishes); in the shells the native sheet returns a code here
 * and the mailbox is connected in place. One action in flight at a time, via
 * the asyncForm machine; failures surface as a toast (there is no form here). */
export function useGmailConnect() {
  const add = useAddMailbox();
  const { busy, error, run } = useAsyncForm('Gmail connect failed.');
  const start = useCallback(
    () =>
      run(async () => {
        const code = await startGmailConnect();
        if (!code) return;
        const mb = await connectGmail(code, '');
        add(mb);
        showToast(`Connected ${mb.address}. Pulling your inbox…`);
      }).then(() => undefined),
    [run, add],
  );
  return { start, busy, error };
}
