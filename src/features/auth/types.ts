/** Auth domain types shared across the auth feature. */
import type { SocialProvider } from '../../lib/providers';
import type { AuthState } from '../../state/auth';

export interface SignUpResult {
  /** True when Cognito requires an emailed confirmation code next. */
  needsConfirmation: boolean;
}

interface AuthActions {
  signIn: (email: string, password: string) => Promise<void>;
  signInWithProvider: (provider: SocialProvider) => Promise<void>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  confirmSignUp: (email: string, code: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  confirmResetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Deletes the sign-in itself (the data is the server's to purge first). */
  deleteAccount: () => Promise<void>;
  refresh: () => Promise<void>;
}

/** Session state (a union — see src/state/auth.ts) plus the actions. */
export type AuthContextValue = AuthState & AuthActions;
