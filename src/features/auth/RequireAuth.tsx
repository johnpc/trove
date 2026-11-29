import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';
import { SkeletonRows } from '../shell/SkeletonRows';
import { Welcome } from '../welcome/Welcome';
import { useAuth } from './useAuth';

/** Gate for signed-in-only screens: a skeleton while the session resolves, the
 * welcome screen IN PLACE while signed out (no redirect, so the URL you came
 * for is where you land after signing in), the screen itself once signed in. */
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
  if (status === 'unauthenticated') return <Welcome />;
  return <>{children}</>;
}
