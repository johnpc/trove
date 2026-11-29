import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { SkeletonRows } from '../shell/SkeletonRows';
import { useAuth } from './useAuth';

/** Gate for signed-in-only screens: skeleton while the session resolves,
 * redirect to the welcome screen when there is none, else the screen. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <IonPage>
        <IonContent className="ion-padding" data-testid="auth-loading">
          <SkeletonRows />
        </IonContent>
      </IonPage>
    );
  }
  if (status === 'unauthenticated') return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}
