import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useAsyncForm } from './useAsyncForm';

type Phase = 'request' | 'confirm';

/** Forgot-password: request an emailed code, then set a new password and land
 * the user signed in. */
export function useResetPasswordForm() {
  const { resetPassword, confirmResetPassword, signIn } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, run } = useAsyncForm('Password reset failed.');

  const submitEmail = useCallback(
    () =>
      run(async () => {
        await resetPassword(email);
        setPhase('confirm');
      }),
    [email, resetPassword, run],
  );

  const submitNewPassword = useCallback(
    () =>
      run(async () => {
        await confirmResetPassword(email, code, password);
        await signIn(email, password);
        navigate('/inbox', { replace: true });
      }),
    [email, code, password, confirmResetPassword, signIn, navigate, run],
  );

  return {
    phase,
    email,
    setEmail,
    code,
    setCode,
    password,
    setPassword,
    error,
    busy,
    submitEmail,
    submitNewPassword,
  };
}
