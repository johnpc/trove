import { SocialButtons } from './SocialButtons';
import { useSocialSignIn } from './useSocialSignIn';

/** The "Continue with Apple / Google" block the sign-in and sign-up pages share:
 * the configured providers wired to the provider sign-in action. */
export function SocialSignIn({ divider = false }: { divider?: boolean }) {
  const social = useSocialSignIn();
  return (
    <SocialButtons
      providers={social.providers}
      busy={social.busy}
      error={social.error}
      onPick={social.pick}
      divider={divider}
    />
  );
}
