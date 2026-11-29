import { useCallback, useState } from 'react';
import { useAuth } from './useAuth';
import { useAsyncForm } from './useAsyncForm';

/** Form state + action for email/password sign-in. */
export function useSignInForm() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, run } = useAsyncForm('Sign-in failed.');

  const submit = useCallback(
    () =>
      run(async () => {
        await signIn(email, password);
      }),
    [email, password, signIn, run],
  );

  return { email, setEmail, password, setPassword, error, busy, submit };
}
