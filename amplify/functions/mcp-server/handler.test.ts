import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeGrants } from '../mcp/fakeGrants';

const grants = vi.hoisted(() => ({ current: null as null | object }));
vi.mock('../mail/data', () => ({ dataClient: async () => grants.current }));

import { approveArgsOf, handler, routeEnvOf } from './handler';

const C = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

describe('mcp-server handler', () => {
  beforeEach(() => {
    grants.current = fakeGrants().client;
    process.env.AMPLIFY_DATA_GRAPHQL_ENDPOINT = 'https://api.example/graphql';
    process.env.AWS_REGION = 'us-west-2';
    process.env.COGNITO_CLIENT_ID = 'cid';
  });

  it('serves a Function URL event through the routes', async () => {
    const out = await handler({
      requestContext: { http: { method: 'GET', path: '/health' }, domainName: 'abc.on.aws' },
      rawPath: '/health',
      headers: {},
    });
    expect(out).toMatchObject({ statusCode: 200 });
    expect(JSON.parse((out as { body: string }).body)).toEqual({
      ok: true,
      mcp: 'https://abc.on.aws/mcp',
    });
  });

  it('serves approveMcp for the signed-in caller', async () => {
    const code = await handler({
      arguments: {
        clientId: 'cl',
        redirectUri: 'https://claude.ai/api/mcp/auth_callback',
        codeChallenge: C,
        refreshToken: 'rt',
      },
      identity: { sub: 's', username: 'u' },
      fieldName: 'approveMcp',
    });
    expect(typeof code).toBe('string');
    expect((code as string).length).toBeGreaterThan(20);
  });

  it('shapes the environment and the arguments with defaults', () => {
    expect(routeEnvOf({ AMPLIFY_DATA_GRAPHQL_ENDPOINT: 'g', AWS_REGION: 'r' } as never)).toEqual({
      webUrl: 'https://trove.jpc.io',
      graphqlUrl: 'g',
      cognitoUrl: 'https://cognito-idp.r.amazonaws.com/',
      cognitoClientId: '',
    });
    expect(approveArgsOf({ clientId: 'c' })).toEqual({
      clientId: 'c',
      redirectUri: '',
      codeChallenge: '',
      refreshToken: '',
      label: undefined,
    });
  });
});
