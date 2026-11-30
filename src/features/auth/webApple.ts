import { APPLE_SERVICES_ID } from '../../lib/socialConfig';
import { emailFromIdToken } from './idToken';
import type { SocialIdentity } from './socialIdentity';
import { callbackUrl } from './webSocial';

const randomId = () => crypto.getRandomValues(new Uint32Array(4)).join('-');

interface AppleAuth {
  init: (cfg: {
    clientId: string;
    scope: string;
    redirectURI: string;
    usePopup: boolean;
    nonce: string;
  }) => void;
  signIn: () => Promise<{ authorization: { id_token: string } }>;
}
declare global {
  interface Window {
    AppleID?: { auth: AppleAuth };
  }
}

/** Loads Apple's JS SDK once (no bundle weight for everyone else). */
async function appleSdk(): Promise<AppleAuth> {
  if (!window.AppleID) {
    await new Promise<void>((ok, fail) => {
      const s = document.createElement('script');
      s.src =
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
      s.onload = () => ok();
      s.onerror = () => fail(new Error('Could not load Sign in with Apple.'));
      document.head.appendChild(s);
    });
  }
  if (!window.AppleID) throw new Error('Could not load Sign in with Apple.');
  return window.AppleID.auth;
}

/** Apple on the web: the popup flow returns the identity token in place. */
export async function webAppleIdentity(): Promise<SocialIdentity> {
  const auth = await appleSdk();
  auth.init({
    clientId: APPLE_SERVICES_ID,
    scope: 'name email',
    redirectURI: callbackUrl(window.location.origin),
    usePopup: true,
    nonce: randomId(),
  });
  const res = await auth.signIn();
  const token = res.authorization.id_token;
  const email = emailFromIdToken(token);
  if (!email) throw new Error('Apple did not return a usable identity token.');
  return { provider: 'apple', token, email };
}
