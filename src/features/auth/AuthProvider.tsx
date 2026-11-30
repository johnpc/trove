import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { authTransition, initialAuth } from '../../state/auth';
import type { SocialProvider } from '../../lib/providers';
import { showToast } from '../shell/toastBus';
import { AuthContext } from './AuthContext';
import * as authClient from './authClient';

/** Provides Cognito session state + auth actions to the tree via AuthContext.
 * State moves only through the auth machine (`src/state/auth.ts`). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authTransition, initialAuth);

  const refresh = useCallback(async () => {
    const email = await authClient.currentEmail();
    dispatch({ type: 'RESOLVED', email });
  }, []);

  useEffect(() => {
    let active = true;
    authClient.currentEmail().then((email) => {
      if (active) dispatch({ type: 'RESOLVED', email });
    });
    return () => {
      active = false;
    };
  }, []);

  // Coming back from Apple/Google: the SDK finishes the exchange after load
  // and tells us on the Hub; re-read the session then.
  useEffect(
    () =>
      authClient.onRedirectSignIn(refresh, () => showToast('Sign-in with that provider failed.')),
    [refresh],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      await authClient.signIn(email, password);
      await refresh();
    },
    [refresh],
  );

  // Native sheets resolve signed in; the web redirect resolves by leaving the page.
  const signInWithProvider = useCallback(
    async (provider: SocialProvider) => {
      await authClient.signInWithProvider(provider);
      await refresh();
    },
    [refresh],
  );

  const signOut = useCallback(async () => {
    await authClient.signOut();
    dispatch({ type: 'SIGNED_OUT' });
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signOut,
      refresh,
      signInWithProvider,
      signUp: authClient.signUp,
      confirmSignUp: authClient.confirmSignUp,
      resetPassword: authClient.resetPassword,
      confirmResetPassword: authClient.confirmResetPassword,
    }),
    [state, signIn, signInWithProvider, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
