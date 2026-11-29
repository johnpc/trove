import { IonRouterOutlet } from '@ionic/react';
import { Navigate, Route } from 'react-router-dom';
import { RequireAuth } from './features/auth/RequireAuth';
import { ResetPassword } from './features/auth/ResetPassword';
import { SignIn } from './features/auth/SignIn';
import { SignUp } from './features/auth/SignUp';
import { Inbox } from './features/inbox/Inbox';
import { MessageDetail } from './features/message/MessageDetail';
import { Settings } from './features/settings/Settings';
import { NotFound } from './features/shell/NotFound';
import { Welcome } from './features/welcome/Welcome';

/** App routes. Inbox is home; everything that reads mail sits behind RequireAuth. */
export function AppRoutes() {
  return (
    <IonRouterOutlet>
      <Route path="/" element={<Navigate to="/inbox" replace />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/reset" element={<ResetPassword />} />
      <Route
        path="/inbox"
        element={
          <RequireAuth>
            <Inbox />
          </RequireAuth>
        }
      />
      <Route
        path="/kept"
        element={
          <RequireAuth>
            <Inbox mode="kept" />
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
      <Route path="*" element={<NotFound />} />
    </IonRouterOutlet>
  );
}
