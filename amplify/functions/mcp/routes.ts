/** The connector's HTTP surface: OAuth discovery, registration and tokens in
 * the open (as the protocol requires; nothing they say is secret), and /mcp
 * behind a bearer token the connector itself issued. Each MCP request runs
 * as the person who approved the grant: their Trove session, their rows. */
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { tokenSource } from '../../../mcp/auth';
import { gqlClient } from '../../../mcp/gql';
import { buildServer } from '../../../mcp/server';
import { grantOf, unauthorized } from './bearer';
import type { GrantClient } from './grants';
import { formOf, json } from './httpEvent';
import { authorizationServer, protectedResource, registerClient } from './oauthMeta';
import { tokenEndpoint } from './token';

export interface RouteEnv {
  /** Where the connect page lives (the authorization endpoint). */
  webUrl: string;
  /** Trove's API and the Cognito client the person's session belongs to. */
  graphqlUrl: string;
  cognitoUrl: string;
  cognitoClientId: string;
}

async function serveMcp(req: Request, env: RouteEnv, refreshToken: string): Promise<Response> {
  const ep = {
    graphqlUrl: env.graphqlUrl,
    cognitoUrl: env.cognitoUrl,
    clientId: env.cognitoClientId,
  };
  const gql = gqlClient(ep.graphqlUrl, tokenSource(ep, { refreshToken }));
  // Stateless: one server per request, JSON replies (no event stream to hold open).
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  const server = buildServer({ gql });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    await server.close().catch(() => undefined);
  }
}

export async function route(
  req: Request,
  issuer: string,
  env: RouteEnv,
  grants: GrantClient,
): Promise<Response> {
  const { pathname } = new URL(req.url);
  const method = req.method.toUpperCase();
  if (
    pathname === '/.well-known/oauth-protected-resource' ||
    pathname === '/.well-known/oauth-protected-resource/mcp'
  )
    return json(200, protectedResource(issuer));
  if (pathname === '/.well-known/oauth-authorization-server')
    return json(200, authorizationServer(issuer, env.webUrl));
  if (pathname === '/register' && method === 'POST')
    return json(
      201,
      registerClient((await req.json().catch(() => ({}))) as { client_name?: string }),
    );
  if (pathname === '/token' && method === 'POST') {
    const reply = await tokenEndpoint(grants, await formOf(req));
    return json(reply.status, reply.body);
  }
  if (pathname === '/mcp') {
    const grant = await grantOf(grants, req);
    if (!grant?.cognitoRefreshToken) return unauthorized(issuer);
    return serveMcp(req, env, grant.cognitoRefreshToken);
  }
  if (pathname === '/' || pathname === '/health')
    return json(200, { ok: true, mcp: `${issuer}/mcp` });
  return json(404, { error: 'not_found' });
}
