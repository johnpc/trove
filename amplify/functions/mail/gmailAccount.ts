import type { TokenResponse } from './gmailTypes';

/** The lower-cased email claim of an id token, or '' when it has none. */
function emailClaim(idToken: string | undefined): string {
  const body = (idToken ?? '..').split('.')[1] ?? '';
  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      email?: string;
    };
    return (claims.email ?? '').toLowerCase();
  } catch {
    return '';
  }
}

/** The mailbox a Gmail token exchange describes, or why it cannot be used. */
export function gmailAccountFrom(tokens: TokenResponse): { address: string; refreshToken: string } {
  if (!tokens.refresh_token) {
    throw new Error('Google did not grant offline access; try again and allow all permissions.');
  }
  const address = emailClaim(tokens.id_token);
  if (!address) throw new Error('Google did not return the account email.');
  return { address, refreshToken: tokens.refresh_token };
}
