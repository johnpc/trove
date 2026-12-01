/**
 * Thin wrapper over Amplify Auth. Isolates the SDK so the provider stays
 * declarative and tests can mock a single module.
 */
import {
  getCurrentUser,
  signIn as amplifySignIn,
  signUp as amplifySignUp,
  confirmSignUp as amplifyConfirmSignUp,
  resetPassword as amplifyResetPassword,
  confirmResetPassword as amplifyConfirmResetPassword,
  signOut as amplifySignOut,
  deleteUser as amplifyDeleteUser,
} from 'aws-amplify/auth';
import type { SocialProvider } from '../../lib/providers';
import { isNativeShell, nativeIdentity } from './nativeSocial';
import { signInWithIdToken } from './tokenSignIn';
import { webIdentity } from './webSocial';
import type { SignUpResult } from './types';

/** Returns the signed-in user's email, or null if there is no session. */
export async function currentEmail(): Promise<string | null> {
  try {
    const user = await getCurrentUser();
    return user.signInDetails?.loginId ?? user.username;
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  await amplifySignIn({ username: email, password });
}

export async function signUp(email: string, password: string): Promise<SignUpResult> {
  const { nextStep } = await amplifySignUp({
    username: email,
    password,
    options: { userAttributes: { email } },
  });
  return { needsConfirmation: nextStep.signUpStep === 'CONFIRM_SIGN_UP' };
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  await amplifyConfirmSignUp({ username: email, confirmationCode: code });
}

/** Starts the forgot-password flow: Cognito emails a reset code. */
export async function resetPassword(email: string): Promise<void> {
  await amplifyResetPassword({ username: email });
}

/** Completes the forgot-password flow with the emailed code + new password. */
export async function confirmResetPassword(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  await amplifyConfirmResetPassword({ username: email, confirmationCode: code, newPassword });
}

/** Sign in with Apple / Google. The provider's own UI (OS sheet in the shells,
 * Apple's popup or Google's redirect on the web) yields an identity token and
 * the backend's custom-auth challenge turns it into a Cognito session. Google on
 * the web resolves after the page comes back to /auth/callback, so this returns
 * without a session in that one case. */
export async function signInWithProvider(provider: SocialProvider): Promise<void> {
  const identity = isNativeShell() ? await nativeIdentity(provider) : await webIdentity(provider);
  if (identity) await signInWithIdToken(identity);
}

export async function signOut(): Promise<void> {
  await amplifySignOut();
}

/** Removes the signed-in user from Cognito. The data went first (the
 * `deleteAccount` mutation); this takes the sign-in itself. */
export async function deleteAccount(): Promise<void> {
  await amplifyDeleteUser();
}
