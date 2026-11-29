import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { authTransition, initialAuth } from '../../state/auth';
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
      signUp: authClient.signUp,
      confirmSignUp: authClient.confirmSignUp,
      resetPassword: authClient.resetPassword,
      confirmResetPassword: authClient.confirmResetPassword,
    }),
    [state, signIn, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
