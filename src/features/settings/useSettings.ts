import { useAuth } from '../auth/useAuth';
import { useMailboxes } from './mailboxApi';

/** Settings orchestration: who is signed in, their mailboxes, and sign-out
 * (AuthRedirects takes a signed-out user to the welcome screen). */
export function useSettings() {
  const { email, signOut } = useAuth();
  const mailboxes = useMailboxes();
  return { email, mailboxes, signOut };
}
