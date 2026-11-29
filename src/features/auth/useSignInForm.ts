import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useAsyncForm } from './useAsyncForm';

/** Form state + action for email/password sign-in. */
export function useSignInForm() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, run } = useAsyncForm('Sign-in failed.');

  const submit = useCallback(
    () =>
      run(async () => {
        await signIn(email, password);
        navigate('/inbox', { replace: true });
      }),
    [email, password, signIn, navigate, run],
  );

  return { email, setEmail, password, setPassword, error, busy, submit };
}
