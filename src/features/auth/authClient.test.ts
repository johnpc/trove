import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  confirmSignUp: vi.fn(),
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  signOut: vi.fn(),
  signInWithRedirect: vi.fn(),
}));
const hub = vi.hoisted(() => ({ listen: vi.fn() }));
vi.mock('aws-amplify/auth', () => mocks);
vi.mock('aws-amplify/utils', () => ({ Hub: hub }));

import * as authClient from './authClient';

describe('authClient', () => {
  beforeEach(() => vi.clearAllMocks());

  it('currentEmail prefers loginId, falls back to username, null when signed out', async () => {
    mocks.getCurrentUser.mockResolvedValue({
      username: 'u1',
      signInDetails: { loginId: 'a@b.com' },
    });
    expect(await authClient.currentEmail()).toBe('a@b.com');
    mocks.getCurrentUser.mockResolvedValue({ username: 'u1' });
    expect(await authClient.currentEmail()).toBe('u1');
    mocks.getCurrentUser.mockRejectedValue(new Error('no user'));
    expect(await authClient.currentEmail()).toBeNull();
  });

  it('signIn / signOut forward to the SDK', async () => {
    await authClient.signIn('a@b.com', 'pw');
    expect(mocks.signIn).toHaveBeenCalledWith({ username: 'a@b.com', password: 'pw' });
    await authClient.signOut();
    expect(mocks.signOut).toHaveBeenCalled();
  });

  it('signUp reports needsConfirmation from the next step', async () => {
    mocks.signUp.mockResolvedValue({ nextStep: { signUpStep: 'CONFIRM_SIGN_UP' } });
    expect(await authClient.signUp('a@b.com', 'pw')).toEqual({ needsConfirmation: true });
    mocks.signUp.mockResolvedValue({ nextStep: { signUpStep: 'DONE' } });
    expect(await authClient.signUp('a@b.com', 'pw')).toEqual({ needsConfirmation: false });
    expect(mocks.signUp).toHaveBeenCalledWith({
      username: 'a@b.com',
      password: 'pw',
      options: { userAttributes: { email: 'a@b.com' } },
    });
  });

  it('confirmSignUp and the reset-password pair forward their fields', async () => {
    await authClient.confirmSignUp('a@b.com', '123456');
    expect(mocks.confirmSignUp).toHaveBeenCalledWith({
      username: 'a@b.com',
      confirmationCode: '123456',
    });
    await authClient.resetPassword('a@b.com');
    expect(mocks.resetPassword).toHaveBeenCalledWith({ username: 'a@b.com' });
    await authClient.confirmResetPassword('a@b.com', '9', 'newpw');
    expect(mocks.confirmResetPassword).toHaveBeenCalledWith({
      username: 'a@b.com',
      confirmationCode: '9',
      newPassword: 'newpw',
    });
  });

  it('signInWithProvider hands the provider to the redirect flow', async () => {
    await authClient.signInWithProvider('Google');
    expect(mocks.signInWithRedirect).toHaveBeenCalledWith({ provider: 'Google' });
  });

  it('onRedirectSignIn routes Hub events to done / fail and returns the unsubscribe', () => {
    const off = vi.fn();
    hub.listen.mockReturnValue(off);
    const done = vi.fn();
    const fail = vi.fn();
    expect(authClient.onRedirectSignIn(done, fail)).toBe(off);
    const handler = hub.listen.mock.calls[0][1];
    handler({ payload: { event: 'signInWithRedirect' } });
    handler({ payload: { event: 'signInWithRedirect_failure' } });
    handler({ payload: { event: 'tokenRefresh' } });
    expect(done).toHaveBeenCalledOnce();
    expect(fail).toHaveBeenCalledOnce();
  });
});
