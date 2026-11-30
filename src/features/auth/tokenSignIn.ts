import { confirmSignIn, signIn, signUp } from 'aws-amplify/auth';
import type { NativeIdentity } from './nativeSocial';

const CUSTOM = { authFlowType: 'CUSTOM_WITHOUT_SRP' } as const;

/** A throwaway password: token-backed accounts never use one, but Cognito
 * requires a value at sign-up. 32 random bytes, base64, plus every class. */
export function throwawayPassword(
  random: Uint8Array = crypto.getRandomValues(new Uint8Array(32)),
): string {
  return `Tv1!${btoa(String.fromCharCode(...random))}`;
}

interface NamedError {
  name?: string;
}
const isUserNotFound = (e: NamedError | null) => e?.name === 'UserNotFoundException';

/** Opens (or creates) the Cognito account for a native identity: a CUSTOM_AUTH
 * round answered with the provider token, which the backend verifies against
 * the account's email. First-time users are registered with the token in
 * clientMetadata so preSignUp confirms them without an email code. */
export async function signInWithIdToken(id: NativeIdentity): Promise<void> {
  const clientMetadata = { provider: id.provider, token: id.token };
  const answer = JSON.stringify(clientMetadata);
  let step;
  try {
    step = await signIn({ username: id.email, options: { ...CUSTOM, clientMetadata } });
  } catch (e) {
    if (!isUserNotFound(e as NamedError)) throw e;
    await signUp({
      username: id.email,
      password: throwawayPassword(),
      options: { userAttributes: { email: id.email }, clientMetadata },
    });
    step = await signIn({ username: id.email, options: { ...CUSTOM, clientMetadata } });
  }
  if (step.nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE') {
    const done = await confirmSignIn({ challengeResponse: answer, options: { clientMetadata } });
    if (done.nextStep.signInStep !== 'DONE') throw new Error('Sign-in was not accepted.');
  } else if (step.nextStep.signInStep !== 'DONE') {
    throw new Error('Sign-in was not accepted.');
  }
}
