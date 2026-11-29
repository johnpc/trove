import { describe, it, expect } from 'vitest';
import { authTransition, initialAuth, type AuthState } from './auth';

const every: AuthState[] = [
  initialAuth,
  { status: 'authenticated', email: 'a@b.com' },
  { status: 'unauthenticated', email: null },
];

describe('auth machine', () => {
  it('RESOLVED with an email signs in, without one signs out, from any state', () => {
    for (const s of every) {
      expect(authTransition(s, { type: 'RESOLVED', email: 'x@y.z' })).toEqual({
        status: 'authenticated',
        email: 'x@y.z',
      });
      expect(authTransition(s, { type: 'RESOLVED', email: null }).status).toBe('unauthenticated');
    }
  });

  it('SIGNED_OUT always lands signed out', () => {
    for (const s of every)
      expect(authTransition(s, { type: 'SIGNED_OUT' }).status).toBe('unauthenticated');
  });
});
