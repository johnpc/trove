import { describe, it, expect } from 'vitest';
import { socialProviders } from './providers';

describe('socialProviders', () => {
  it('maps Cognito provider names to buttons and ignores the rest', () => {
    expect(
      socialProviders({
        auth: { oauth: { identity_providers: ['GOOGLE', 'SIGN_IN_WITH_APPLE', 'FACEBOOK'] } },
      }),
    ).toEqual(['Google', 'Apple']);
  });
  it('is empty when the backend has no OAuth block (fake backend, plain sandbox)', () => {
    expect(socialProviders({})).toEqual([]);
    expect(socialProviders({ auth: {} })).toEqual([]);
  });
});
