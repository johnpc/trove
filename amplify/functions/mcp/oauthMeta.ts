/** What an MCP client discovers before it asks anyone to sign in: where the
 * protected resource is, which authorization server speaks for it, and that
 * server's endpoints. The authorization endpoint is Trove's own connect page,
 * so the person signs in the way they always do (email, Apple, Google). */
export function protectedResource(issuer: string) {
  return {
    resource: `${issuer}/mcp`,
    authorization_servers: [issuer],
    bearer_methods_supported: ['header'],
    scopes_supported: ['mail'],
  };
}

export function authorizationServer(issuer: string, webUrl: string) {
  return {
    issuer,
    authorization_endpoint: `${webUrl}/connect/mcp`,
    token_endpoint: `${issuer}/token`,
    registration_endpoint: `${issuer}/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mail'],
  };
}

/** Dynamic client registration, stateless: a client is a name and its
 * redirect addresses; the addresses are checked when a person approves. */
export function registerClient(body: { client_name?: string; redirect_uris?: string[] }) {
  return {
    client_id: `trove-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    client_name: body.client_name ?? 'MCP client',
    redirect_uris: body.redirect_uris ?? [],
    token_endpoint_auth_method: 'none',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
  };
}
