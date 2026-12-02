import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { stopNotifications } from '../notify/notifyStore';
import { authTransition, initialAuth } from '../../state/auth';
import type { SocialProvider } from '../../lib/providers';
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

  const signIn = useCallback(
    async (email: string, password: string) => {
      await authClient.signIn(email, password);
      await refresh();
    },
    [refresh],
  );

  // Resolves signed in, except Google on the web, which finishes in AuthCallback.
  const signInWithProvider = useCallback(
    async (provider: SocialProvider) => {
      await authClient.signInWithProvider(provider);
      await refresh();
    },
    [refresh],
  );

  const signOut = useCallback(async () => {
    // While the session can still say whose row it is: this phone stops
    // being told about this person's mail.
    await stopNotifications();
    await authClient.signOut();
    dispatch({ type: 'SIGNED_OUT' });
  }, []);

  // Cognito's self-service delete; the session is over the moment it returns.
  const deleteAccount = useCallback(async () => {
    await authClient.deleteAccount();
    dispatch({ type: 'SIGNED_OUT' });
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signOut,
      deleteAccount,
      refresh,
      signInWithProvider,
      signUp: authClient.signUp,
      confirmSignUp: authClient.confirmSignUp,
      resetPassword: authClient.resetPassword,
      confirmResetPassword: authClient.confirmResetPassword,
    }),
    [state, signIn, signInWithProvider, signOut, deleteAccount, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
