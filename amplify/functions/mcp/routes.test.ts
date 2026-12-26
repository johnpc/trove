/** The connector end to end, the way Claude uses it: discovery → registration
 * → (the connect page's approval) → token with PKCE → MCP calls as the person,
 * against the e2e fake backend over real HTTP. */
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFakeServer, FAKE_ACCOUNT } from '../../../e2e/fake/server';
import { approveMcp } from './approve';
import { fakeGrants } from './fakeGrants';
import { route, type RouteEnv } from './routes';

const ISSUER = 'https://mcp.example';
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const fake = createFakeServer(FAKE_ACCOUNT, 0);
let env: RouteEnv;
const { client: grants } = fakeGrants();

const call = (path: string, init: RequestInit = {}) =>
  route(new Request(`${ISSUER}${path}`, init), ISSUER, env, grants);
const post = (path: string, body: object | string, headers: Record<string, string> = {}) =>
  call(path, {
    method: 'POST',
    headers: {
      'content-type':
        typeof body === 'string' ? 'application/x-www-form-urlencoded' : 'application/json',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const rpc = (token: string, method: string, params: object = {}, id = 1) =>
  post(
    '/mcp',
    { jsonrpc: '2.0', id, method, params },
    { authorization: `Bearer ${token}`, accept: 'application/json, text/event-stream' },
  );

beforeAll(async () => {
  await new Promise<void>((r) => fake.listen(0, '127.0.0.1', () => r()));
  const origin = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  env = {
    webUrl: 'https://trove.example',
    graphqlUrl: `${origin}/graphql`,
    cognitoUrl: `${origin}/cognito`,
    cognitoClientId: 'fake',
  };
});
afterAll(() => fake.close());

describe('connector routes', () => {
  it('publishes discovery and registers a client without state', async () => {
    const prm = await (await call('/.well-known/oauth-protected-resource')).json();
    expect(prm).toMatchObject({ resource: `${ISSUER}/mcp`, authorization_servers: [ISSUER] });
    const as = await (await call('/.well-known/oauth-authorization-server')).json();
    expect(as).toMatchObject({
      issuer: ISSUER,
      authorization_endpoint: 'https://trove.example/connect/mcp',
      token_endpoint: `${ISSUER}/token`,
      code_challenge_methods_supported: ['S256'],
    });
    const reg = await post('/register', {
      client_name: 'Claude',
      redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
    });
    expect(reg.status).toBe(201);
    expect(await reg.json()).toMatchObject({
      client_name: 'Claude',
      token_endpoint_auth_method: 'none',
    });
    expect((await call('/nope')).status).toBe(404);
  });

  it('refuses /mcp without a token, pointing at the resource metadata', async () => {
    const r = await post('/mcp', { jsonrpc: '2.0', id: 1, method: 'initialize' });
    expect(r.status).toBe(401);
    expect(r.headers.get('www-authenticate')).toBe(
      `Bearer resource_metadata="${ISSUER}/.well-known/oauth-protected-resource"`,
    );
  });

  it('approval → token → MCP calls as the person who approved', async () => {
    // The connect page did this, signed in as the fake account (its "refresh token" is any string).
    const code = await approveMcp(grants, FAKE_ACCOUNT.sub, {
      clientId: 'cl',
      redirectUri: 'https://claude.ai/api/mcp/auth_callback',
      codeChallenge: CHALLENGE,
      refreshToken: 'session-rt',
    });
    const tok = await post(
      '/token',
      `grant_type=authorization_code&code=${code}&code_verifier=${VERIFIER}&redirect_uri=${encodeURIComponent('https://claude.ai/api/mcp/auth_callback')}`,
    );
    expect(tok.status).toBe(200);
    const { access_token } = (await tok.json()) as { access_token: string };
    const init = await rpc(access_token, 'initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 't', version: '0' },
    });
    expect(init.status).toBe(200);
    expect((await init.json()).result.serverInfo.name).toBe('trove');
    const list = await rpc(access_token, 'tools/list', {}, 2);
    const names = (await list.json()).result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain('trove_search');
    const inbox = await rpc(
      access_token,
      'tools/call',
      { name: 'trove_inbox', arguments: { limit: 2 } },
      3,
    );
    const text = (await inbox.json()).result.content[0].text as string;
    expect(text).toMatch(/^\d+ in the inbox\n/);
    expect((await rpc('bogus', 'tools/list')).status).toBe(401);
  });
});
