import { defineAuth, secret } from '@aws-amplify/backend';
import { createAuthChallenge } from './create-auth-challenge/resource';
import { defineAuthChallenge } from './define-auth-challenge/resource';
import { preSignUp } from './pre-sign-up/resource';
import { verifyAuthChallenge } from './verify-auth-challenge/resource';

/**
 * Cognito auth: email + password, plus Sign in with Apple and Google two ways:
 * the hosted OAuth endpoint on the web, and on iOS the native sheets, whose
 * identity tokens a custom-auth challenge verifies (see ./social-token). Provider credentials live in Amplify secrets
 * (sandbox: `npx ampx sandbox secret set <NAME>`; hosting: Amplify console →
 * Secrets), never in the repo. A social sign-in lands in the same user pool, so
 * the identity model (owner-scoped Mailboxes/Messages) does not change.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      // The hosted-UI domain is auto-generated per stack and must stay put: the
      // provider consoles list its /oauth2/idpresponse URL (see README).
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile', 'openid'],
        attributeMapping: { email: 'email' },
      },
      signInWithApple: {
        clientId: secret('SIWA_CLIENT_ID'),
        teamId: secret('SIWA_TEAM_ID'),
        keyId: secret('SIWA_KEY_ID'),
        privateKey: secret('SIWA_PRIVATE_KEY'),
        scopes: ['email', 'name'],
        attributeMapping: { email: 'email' },
      },
      // Web (dev + prod) and the Capacitor shells' custom scheme.
      callbackUrls: [
        'http://localhost:5173/',
        'https://trove.jpc.io/',
        'com.johncorser.trove://auth/',
      ],
      logoutUrls: [
        'http://localhost:5173/',
        'https://trove.jpc.io/',
        'com.johncorser.trove://auth/',
      ],
    },
  },
  // Native social sign-in: CUSTOM_AUTH answered with a provider identity token;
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
