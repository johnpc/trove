import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useAsyncForm } from './useAsyncForm';

type Phase = 'collect' | 'confirm';

/** Form state + actions for the two-step Cognito sign-up (details, then code). */
export function useSignUpForm() {
  const { signUp, confirmSignUp, signIn } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('collect');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const { error, busy, run } = useAsyncForm('Sign-up failed.');

  const finish = useCallback(async () => {
    await signIn(email, password);
    navigate('/inbox', { replace: true });
  }, [email, password, signIn, navigate]);

  const submitDetails = useCallback(
    () =>
      run(async () => {
        const { needsConfirmation } = await signUp(email, password);
        if (needsConfirmation) setPhase('confirm');
        else await finish();
      }),
    [email, password, signUp, finish, run],
  );

  const submitCode = useCallback(
    () =>
      run(async () => {
        await confirmSignUp(email, code);
        await finish();
      }),
    [email, code, confirmSignUp, finish, run],
  );

  return {
    phase,
    email,
    setEmail,
    password,
    setPassword,
    code,
    setCode,
    error,
    busy,
    submitDetails,
    submitCode,
  };
}
