import { useCallback } from 'react';
import { providers } from '../../lib/amplify';
import type { SocialProvider } from '../../lib/providers';
import { useAsyncForm } from './useAsyncForm';
import { useAuth } from './useAuth';

/** The "Continue with Apple / Google" affordance: which buttons exist (from the
 * backend outputs) and the redirect action behind them. */
export function useSocialSignIn() {
  const { signInWithProvider } = useAuth();
  const { error, busy, run } = useAsyncForm('Sign-in failed.');
  const pick = useCallback(
    (provider: SocialProvider) => run(() => signInWithProvider(provider)),
    [run, signInWithProvider],
  );
  return { providers, pick, busy, error };
}
