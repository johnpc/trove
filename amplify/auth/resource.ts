import { defineAuth } from '@aws-amplify/backend';

/**
 * Cognito auth: email + password today. Social sign-in (Apple / Google) is a
 * later slice — it needs provider client ids/secrets and lands via
 * `loginWith.externalProviders` here, so the identity model does not change.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  // Operator group: the seed/e2e account lives here. Gates nothing in the UI
  // yet; it is the hook for admin tooling (provider connections, diagnostics).
  groups: ['editors'],
});
