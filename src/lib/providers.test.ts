import { describe, it, expect } from 'vitest';
import { socialProviders } from './providers';

describe('socialProviders', () => {
  it('offers Apple and Google against a real backend', () => {
    expect(socialProviders({ auth: {} })).toEqual(['Apple', 'Google']);
  });
  it('offers nothing against the fake backend, which has no auth triggers', () => {
    expect(socialProviders({ custom: { cognitoEndpoint: 'http://127.0.0.1:8097' } })).toEqual([]);
  });
});
