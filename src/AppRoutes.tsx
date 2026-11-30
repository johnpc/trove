import { IonRouterOutlet } from '@ionic/react';
import { Route } from 'react-router-dom';
import { AuthCallback } from './features/auth/AuthCallback';
import { Compose } from './features/compose/Compose';
import { RequireAuth } from './features/auth/RequireAuth';
import { ResetPassword } from './features/auth/ResetPassword';
import { SignIn } from './features/auth/SignIn';
import { SignUp } from './features/auth/SignUp';
import { Inbox } from './features/inbox/Inbox';
import { ConnectImap } from './features/mailboxes/ConnectImap';
import { GmailCallback } from './features/mailboxes/GmailCallback';
import { MailboxPage } from './features/mailboxes/MailboxPage';
import { MessageDetail } from './features/message/MessageDetail';
import { Settings } from './features/settings/Settings';
import { NotFound } from './features/shell/NotFound';
import { Welcome } from './features/welcome/Welcome';

/** App routes. Inbox is home; everything that reads mail sits behind RequireAuth. */
export function AppRoutes() {
  return (
    <IonRouterOutlet>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/reset" element={<ResetPassword />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      {/* The inbox is home: the root renders it directly (no redirect hop —
          Ionic's outlet drops a navigation that lands mid-redirect). */}
      {['/', '/inbox'].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            <RequireAuth>
              <Inbox />
            </RequireAuth>
          }
        />
      ))}
      <Route
        path="/archive"
        element={
          <RequireAuth>
            <Inbox mode="archive" />
          </RequireAuth>
        }
      />
      <Route
        path="/compose"
        element={
          <RequireAuth>
            <Compose />
          </RequireAuth>
        }
      />
      <Route
        path="/mailboxes/:id"
        element={
          <RequireAuth>
            <MailboxPage />
          </RequireAuth>
        }
      />
      <Route
        path="/mail/:id"
        element={
          <RequireAuth>
            <MessageDetail />
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <Settings />
          </RequireAuth>
        }
      />
      <Route
        path="/connect/imap"
        element={
          <RequireAuth>
            <ConnectImap />
          </RequireAuth>
        }
      />
      <Route
        path="/auth/gmail/callback"
        element={
          <RequireAuth>
            <GmailCallback />
          </RequireAuth>
        }
      />
      <Route path="*" element={<NotFound />} />
    </IonRouterOutlet>
  );
}
