import { describe, it, expect } from 'vitest';
import type { ResourcesConfig } from 'aws-amplify';
import { customCognitoEndpoint, withCognitoEndpoint } from './amplifyConfig';

const base: ResourcesConfig = {
  Auth: { Cognito: { userPoolId: 'p', userPoolClientId: 'c' } },
  API: { GraphQL: { endpoint: 'https://x', defaultAuthMode: 'userPool' } },
};

describe('amplifyConfig', () => {
  it('reads the optional override off the outputs', () => {
    expect(customCognitoEndpoint({})).toBeUndefined();
    expect(
      customCognitoEndpoint({ custom: { cognitoEndpoint: 'http://127.0.0.1:8097/cognito' } }),
    ).toBe('http://127.0.0.1:8097/cognito');
  });

  it('applies a Cognito endpoint without touching the rest, and is a no-op otherwise', () => {
    const out = withCognitoEndpoint(base, 'http://127.0.0.1:8097/cognito');
    expect(out.Auth?.Cognito?.userPoolEndpoint).toBe('http://127.0.0.1:8097/cognito');
    expect(out.Auth?.Cognito?.userPoolId).toBe('p');
    expect(out.API).toBe(base.API);
    expect(withCognitoEndpoint(base, undefined)).toBe(base);
    expect(withCognitoEndpoint({}, 'http://x')).toEqual({});
  });
});
