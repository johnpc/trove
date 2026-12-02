import { IonApp, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { persistOptions } from './lib/persist';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './features/auth/AuthProvider';
import { AuthRedirects } from './features/auth/AuthRedirects';
import { PushBridge } from './features/notify/PushBridge';
import { ThemeProvider } from './features/theme/ThemeProvider';
import { ErrorBoundary } from './features/shell/ErrorBoundary';
import { Toast } from './features/shell/Toast';
import { AppRoutes } from './AppRoutes';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
/* Ionic dark palette, driven by the `ion-palette-dark` class ThemeProvider sets. */
import '@ionic/react/css/palettes/dark.class.css';

/* Brand font (bundled) + design tokens */
import './theme/fonts';
import './theme/variables.css';

// One look everywhere: iOS mode on phone, tablet and desktop web alike (md mode
// uppercases buttons and swaps transitions, which read as a different app).
setupIonicReact({ mode: 'ios' });

const App: React.FC = () => (
  <IonApp>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <ThemeProvider>
        <AuthProvider>
          <IonReactRouter>
            <AuthRedirects />
            <PushBridge />
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
            <Toast />
          </IonReactRouter>
        </AuthProvider>
      </ThemeProvider>
    </PersistQueryClientProvider>
  </IonApp>
);

export default App;
