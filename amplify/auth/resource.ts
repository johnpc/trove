import { defineAuth } from '@aws-amplify/backend';
import { createAuthChallenge } from './create-auth-challenge/resource';
import { defineAuthChallenge } from './define-auth-challenge/resource';
import { preSignUp } from './pre-sign-up/resource';
import { verifyAuthChallenge } from './verify-auth-challenge/resource';

/**
 * Cognito auth: email + password, plus Sign in with Apple and Google through ONE
 * mechanism everywhere: the provider hands the client an identity token (the OS
 * sheet on iOS/Android, Apple's popup or Google's redirect on the web) and a
 * custom-auth challenge verifies it (see ./social-token). No hosted UI, so a
 * person is the same Cognito user on every platform. Provider credentials live in Amplify secrets
 * (sandbox: `npx ampx sandbox secret set <NAME>`; hosting: Amplify console →
 * Secrets), never in the repo. A social sign-in lands in the same user pool, so
 * the identity model (owner-scoped Mailboxes/Messages) does not change.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  // Social sign-in: CUSTOM_AUTH answered with a provider identity token;
  // preSignUp confirms token-backed sign-ups without an email code.
  triggers: {
    defineAuthChallenge,
    createAuthChallenge,
    verifyAuthChallengeResponse: verifyAuthChallenge,
    preSignUp,
  },
  // Operator group: the seed/e2e account lives here. Gates nothing in the UI
  // yet; it is the hook for admin tooling (provider connections, diagnostics).
  groups: ['editors'],
});
