/** The OAuth authorization request as the connect page receives it in its
 * URL, checked before anything is shown: a bad request is said, not approved. */
export interface ConnectRequest {
  clientId: string;
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  /** Who is asking, for the words on screen (Claude's callback → "Claude"). */
  clientName: string;
}

const KNOWN: [RegExp, string][] = [
  [/^https:\/\/claude\.(ai|com)\//, 'Claude'],
  [/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//, 'an app on this computer'],
];

export function parseConnectRequest(search: string): ConnectRequest | { error: string } {
  const q = new URLSearchParams(search);
  const redirectUri = q.get('redirect_uri') ?? '';
  const codeChallenge = q.get('code_challenge') ?? '';
  if (!q.get('client_id') || !redirectUri)
    return { error: 'This link is missing the client or where to send you back.' };
  if ((q.get('response_type') ?? 'code') !== 'code')
    return { error: 'Only the authorization code flow is supported.' };
  if (
    (q.get('code_challenge_method') ?? 'S256') !== 'S256' ||
    !/^[A-Za-z0-9._~-]{43,128}$/.test(codeChallenge)
  )
    return { error: 'This request has no PKCE challenge, so it cannot be approved.' };
  const known = KNOWN.find(([re]) => re.test(redirectUri));
  if (!known) return { error: `Trove does not send codes to ${redirectUri}.` };
  return {
    clientId: q.get('client_id') ?? '',
    redirectUri,
    state: q.get('state'),
    codeChallenge,
    clientName: known[1],
  };
}

/** Where to send the person back with the code (and the client's state). */
export function callbackUrl(req: ConnectRequest, code: string): string {
  const u = new URL(req.redirectUri);
  u.searchParams.set('code', code);
  if (req.state) u.searchParams.set('state', req.state);
  return u.toString();
}
