import { confirmSignIn, signIn, signUp } from 'aws-amplify/auth';
import type { SocialIdentity } from './socialIdentity';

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
const isUsernameTaken = (e: NamedError | null) => e?.name === 'UsernameExistsException';

/** Opens (or creates) the Cognito account for a provider identity. Cognito hides
 * user-existence errors, so the order is register-first: a sign-up that fails
 * with "exists" is the normal path for a returning user; a new user is created
 * with the token in clientMetadata so preSignUp confirms them without an email
 * code. Then one CUSTOM_AUTH round, answered with the token, which the backend
 * verifies against the account's email. */
export async function signInWithIdToken(id: SocialIdentity): Promise<void> {
  const clientMetadata = { provider: id.provider, token: id.token };
  try {
    await signUp({
      username: id.email,
      password: throwawayPassword(),
      options: { userAttributes: { email: id.email }, clientMetadata },
    });
  } catch (e) {
    if (!isUsernameTaken(e as NamedError)) throw e;
  }
  const step = await signIn({ username: id.email, options: { ...CUSTOM, clientMetadata } });
  if (step.nextStep.signInStep !== 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE') {
    throw new Error('Sign-in was not accepted.');
  }
  const done = await confirmSignIn({
    challengeResponse: JSON.stringify(clientMetadata),
    options: { clientMetadata },
  });
  if (done.nextStep.signInStep !== 'DONE') throw new Error('Sign-in was not accepted.');
}
