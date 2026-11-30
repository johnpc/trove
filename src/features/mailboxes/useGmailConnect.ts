import { useCallback, useState } from 'react';
import { showToast } from '../shell/toastBus';
import { connectGmail, useAddMailbox } from './connectApi';
import { startGmailConnect } from './gmailConnect';

/** The "Connect Gmail" action. On the web it leaves for Google's consent page
 * (GmailCallback finishes); in the shells the native sheet returns a code here
 * and the mailbox is connected in place. */
export function useGmailConnect() {
  const add = useAddMailbox();
  const [busy, setBusy] = useState(false);
  const start = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const code = await startGmailConnect();
      if (code) {
        const mb = await connectGmail(code, '');
        add(mb);
        showToast(`Connected ${mb.address}. Pulling your inbox…`);
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gmail connect failed.');
    } finally {
      setBusy(false);
    }
  }, [busy, add]);
  return { start, busy };
}
