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
  signInWithRedirect,
} from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import type { SocialProvider } from '../../lib/providers';
import { isNativeShell, nativeIdentity } from './nativeSocial';
import { signInWithIdToken } from './tokenSignIn';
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

/** Sign in with Apple / Google. In the iOS/Android shells the OS sheet signs the
 * user in natively and the token opens the Cognito account right here (the
 * promise resolves signed in). On the web the browser leaves for Cognito's
 * hosted OAuth endpoint and comes back to a callback URL; the SDK finishes the
 * exchange on load and announces it on the Hub (see below). */
export async function signInWithProvider(provider: SocialProvider): Promise<void> {
  if (isNativeShell()) {
    await signInWithIdToken(await nativeIdentity(provider));
    return;
  }
  await signInWithRedirect({ provider });
}

/** Calls `onDone` when a redirect sign-in completes, `onFail` when it does not.
 * Returns the unsubscribe function. */
export function onRedirectSignIn(onDone: () => void, onFail: () => void): () => void {
  return Hub.listen('auth', ({ payload }) => {
    if (payload.event === 'signInWithRedirect') onDone();
    if (payload.event === 'signInWithRedirect_failure') onFail();
  });
}

export async function signOut(): Promise<void> {
  await amplifySignOut();
}
