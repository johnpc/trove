/** Where an authorization code may be sent back to: Claude's connector
 * callbacks, and loopback (RFC 8252, a client on the person's own machine —
 * Claude Code, an MCP inspector). Anything else is refused at approval. */
const HOSTED = [
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
];

export function redirectAllowed(uri: string): boolean {
  if (HOSTED.includes(uri)) return true;
  try {
    const u = new URL(uri);
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

/** The callback URL with the code (and the client's state) appended. */
export function callbackUrl(redirectUri: string, code: string, state: string | null): string {
  const u = new URL(redirectUri);
  u.searchParams.set('code', code);
  if (state) u.searchParams.set('state', state);
  return u.toString();
}
