import { IonRouterOutlet } from '@ionic/react';
import type { JSX } from 'react';
import { Route } from 'react-router-dom';
import { AuthCallback } from './features/auth/AuthCallback';
import { Compose } from './features/compose/Compose';
import { DraftsPage } from './features/compose/DraftsPage';
import { RequireAuth } from './features/auth/RequireAuth';
import { ResetPassword } from './features/auth/ResetPassword';
import { SignIn } from './features/auth/SignIn';
import { SignUp } from './features/auth/SignUp';
import { Inbox } from './features/inbox/Inbox';
import { Home, MailboxesRoute } from './features/shell/Home';
import { ConnectMcp } from './features/connect/ConnectMcp';
import { ConnectImap } from './features/mailboxes/ConnectImap';
import { GmailCallback } from './features/mailboxes/GmailCallback';
import { MailboxPage } from './features/mailboxes/MailboxPage';
import { MessageDetail } from './features/message/MessageDetail';
import { Settings } from './features/settings/Settings';
import { NotFound } from './features/shell/NotFound';
import { Welcome } from './features/welcome/Welcome';

const PRIVATE: [string, JSX.Element][] = [
  ['/', <Home />],
  ['/mailboxes', <MailboxesRoute />],
  ['/inbox', <Inbox />],
  ['/archive', <Inbox mode="archive" />],
  ['/folder/:mailboxId/:folderId', <Inbox mode="folder" />],
  ['/compose', <Compose />],
  ['/drafts', <DraftsPage />],
  ['/mailboxes/:id', <MailboxPage />],
  ['/mail/:id', <MessageDetail />],
  ['/settings', <Settings />],
  ['/connect/imap', <ConnectImap />],
  ['/connect/mcp', <ConnectMcp />],
  ['/auth/gmail/callback', <GmailCallback />],
];

/** App routes. Home is the Mailboxes screen on a phone and the inbox beside a
 * sidebar; everything that reads mail sits behind RequireAuth. */
export function AppRoutes() {
  return (
    <IonRouterOutlet>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/reset" element={<ResetPassword />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      {/* The inbox is home: the root renders it directly (no redirect hop —
          Ionic's outlet drops a navigation that lands mid-redirect). Everything
          that reads mail sits behind RequireAuth. */}
      {PRIVATE.map(([path, element]) => (
        <Route key={path} path={path} element={<RequireAuth>{element}</RequireAuth>} />
      ))}
      <Route path="*" element={<NotFound />} />
    </IonRouterOutlet>
  );
}
