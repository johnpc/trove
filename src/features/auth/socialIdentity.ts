/** What a provider hands back after its own sign-in UI: which provider, its
 * identity token, and the email that token asserts. */
export interface SocialIdentity {
  provider: 'apple' | 'google';
  token: string;
  email: string;
}
