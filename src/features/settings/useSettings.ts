import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { useMailboxes } from './mailboxApi';

/** Settings orchestration: who is signed in, their mailboxes, and sign-out. */
export function useSettings() {
  const { email, signOut } = useAuth();
  const navigate = useNavigate();
  const mailboxes = useMailboxes();

  const leave = useCallback(async () => {
    await signOut();
    navigate('/welcome', { replace: true });
  }, [signOut, navigate]);

  return { email, mailboxes, signOut: leave };
}
