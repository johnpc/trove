import { IonContent, IonPage, IonSpinner } from '@ionic/react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { showToast } from '../shell/toastBus';
import { connectGmail, useAddMailbox } from './connectApi';
import { consumeGmailCallback, gmailCallbackUrl } from './gmailConnect';

/** Landing page for the Gmail consent redirect: hands the code to the backend,
 * which creates the mailbox and pulls the first messages. */
export function GmailCallback() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const add = useAddMailbox();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const back = () => navigate('/settings', { replace: true });
    const code = consumeGmailCallback(search);
    if (!code) {
      showToast('Gmail connect was cancelled.');
      back();
      return;
    }
    connectGmail(code, gmailCallbackUrl(window.location.origin))
      .then((mb) => {
        add(mb);
        if (mb.syncStatus === 'ERROR') {
          // Connected, but the first pull failed: its page says why, and offers Remove.
          showToast(`Connected ${mb.address}, but it could not be read yet.`);
          navigate(`/mailboxes/${mb.id}`, { replace: true });
          return;
        }
        showToast(`Connected ${mb.address}. Pulling your inbox…`);
        back();
      })
      .catch((e: Error) => {
        showToast(e.message || 'Gmail connect failed.');
        back();
      });
  }, [search, navigate, add]);

  return (
    <IonPage>
      <IonContent fullscreen className="auth">
        <div className="auth__body auth__body--center" data-testid="gmail-callback">
          <IonSpinner name="crescent" />
          <p className="tv-muted">Connecting Gmail…</p>
        </div>
      </IonContent>
    </IonPage>
  );
}
