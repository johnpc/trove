/** Social identity providers the app can sign in with. */
export type SocialProvider = 'Apple' | 'Google';

interface OutputsWithCustom {
  custom?: { cognitoEndpoint?: string };
}

/** Which "Continue with…" buttons to show. Social sign-in is a provider token
 * verified by the backend's custom-auth triggers, which every real backend has;
 * only the fake backend (CI) lacks them, and it marks itself with a custom
 * Cognito endpoint. Pure over its input. */
export function socialProviders(outputs: object): SocialProvider[] {
  return (outputs as OutputsWithCustom).custom?.cognitoEndpoint ? [] : ['Apple', 'Google'];
}
