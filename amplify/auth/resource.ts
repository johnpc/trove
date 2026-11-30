import { defineAuth, secret } from '@aws-amplify/backend';

/**
 * Cognito auth: email + password, plus Sign in with Apple and Google through
 * Cognito's hosted OAuth endpoint. Provider credentials live in Amplify secrets
 * (sandbox: `npx ampx sandbox secret set <NAME>`; hosting: Amplify console →
 * Secrets), never in the repo. A social sign-in lands in the same user pool, so
 * the identity model (owner-scoped Mailboxes/Messages) does not change.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      // Fixed hosted-UI domain in production so provider consoles can list the
      // redirect URI up front; sandboxes get an auto-generated one.
      ...(process.env.AWS_BRANCH === 'main' ? { domainPrefix: 'trove-auth' } : {}),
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
  // Operator group: the seed/e2e account lives here. Gates nothing in the UI
  // yet; it is the hook for admin tooling (provider connections, diagnostics).
  groups: ['editors'],
});
