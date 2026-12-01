import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  confirmSignUp: vi.fn(),
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  signOut: vi.fn(),
  deleteUser: vi.fn(),
}));
const social = vi.hoisted(() => ({
  isNativeShell: vi.fn(() => false),
  nativeIdentity: vi.fn(),
  webIdentity: vi.fn(),
  signInWithIdToken: vi.fn(),
}));
vi.mock('aws-amplify/auth', () => mocks);
vi.mock('./nativeSocial', () => ({
  isNativeShell: social.isNativeShell,
  nativeIdentity: social.nativeIdentity,
}));
vi.mock('./webSocial', () => ({ webIdentity: social.webIdentity }));
vi.mock('./tokenSignIn', () => ({ signInWithIdToken: social.signInWithIdToken }));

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
    await authClient.deleteAccount();
    expect(mocks.deleteUser).toHaveBeenCalled();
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

  it('signInWithProvider uses the OS sheet in a shell and the web UI otherwise', async () => {
    const id = { provider: 'apple', token: 't', email: 'a@b.c' };
    social.isNativeShell.mockReturnValue(true);
    social.nativeIdentity.mockResolvedValue(id);
    await authClient.signInWithProvider('Apple');
    expect(social.signInWithIdToken).toHaveBeenCalledWith(id);
    social.isNativeShell.mockReturnValue(false);
    social.webIdentity.mockResolvedValue(null); // Google redirect: finishes in AuthCallback
    social.signInWithIdToken.mockClear();
    await authClient.signInWithProvider('Google');
    expect(social.webIdentity).toHaveBeenCalledWith('Google');
    expect(social.signInWithIdToken).not.toHaveBeenCalled();
  });
});
