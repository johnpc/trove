/** Social identity providers the deployed backend actually has configured. */
export type SocialProvider = 'Apple' | 'Google';

interface OutputsWithOAuth {
  auth?: { oauth?: { identity_providers?: string[] } };
}

const BY_OUTPUT_NAME: Record<string, SocialProvider> = {
  SIGN_IN_WITH_APPLE: 'Apple',
  GOOGLE: 'Google',
};

/** Which "Continue with…" buttons to show: read off the outputs, so a backend
 * without a provider (the fake, a sandbox missing secrets) hides the button
 * instead of offering a redirect that cannot succeed. Pure over its input. */
export function socialProviders(outputs: object): SocialProvider[] {
  const names = (outputs as OutputsWithOAuth).auth?.oauth?.identity_providers ?? [];
  return names.map((n) => BY_OUTPUT_NAME[n]).filter((p): p is SocialProvider => Boolean(p));
}
