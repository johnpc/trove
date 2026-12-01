import { useLocation } from 'react-router-dom';
import { HandoffPage } from '../shell/HandoffPage';
import { reason, useHandoff } from '../shell/useHandoff';
import { connectGmail, useAddMailbox } from './connectApi';
import { consumeGmailCallback, gmailCallbackUrl } from './gmailConnect';

/** Landing page for the Gmail consent redirect: hands the code to the backend,
 * which creates the mailbox and pulls the first messages. */
export function GmailCallback() {
  const { search } = useLocation();
  const add = useAddMailbox();
  useHandoff(async () => {
    const code = consumeGmailCallback(search);
    if (!code) return { to: '/settings', note: 'Gmail connect was cancelled.' };
    try {
      const mb = await connectGmail(code, gmailCallbackUrl(window.location.origin));
      add(mb);
      // Connected, but the first pull failed: its page says why, and offers Remove.
      if (mb.syncStatus === 'ERROR')
        return {
          to: `/mailboxes/${mb.id}`,
          note: `Connected ${mb.address}, but it could not be read yet.`,
        };
      return { to: '/settings', note: `Connected ${mb.address}. Pulling your inbox…` };
    } catch (e) {
      return {
        to: '/settings',
        note: reason(e instanceof Error ? e : null, 'Gmail connect failed.'),
      };
    }
  });
  return <HandoffPage text="Connecting Gmail…" testId="gmail-callback" />;
}
