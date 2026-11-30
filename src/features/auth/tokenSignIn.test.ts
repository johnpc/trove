import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({ signIn: vi.fn(), signUp: vi.fn(), confirmSignIn: vi.fn() }));
vi.mock('aws-amplify/auth', () => auth);

import { signInWithIdToken, throwawayPassword } from './tokenSignIn';

const id = { provider: 'apple' as const, token: 'tok', email: 'me@x.io' };
const challenge = { nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE' } };
const done = { nextStep: { signInStep: 'DONE' } };

describe('signInWithIdToken', () => {
  beforeEach(() => {
    auth.signIn.mockReset();
    auth.signUp.mockReset();
    auth.confirmSignIn.mockReset();
  });

  it('answers the custom challenge with the provider token for an existing account', async () => {
    auth.signIn.mockResolvedValue(challenge);
    auth.confirmSignIn.mockResolvedValue(done);
    await signInWithIdToken(id);
    expect(auth.signUp).not.toHaveBeenCalled();
    expect(auth.signIn).toHaveBeenCalledWith({
      username: 'me@x.io',
      options: {
        authFlowType: 'CUSTOM_WITHOUT_SRP',
        clientMetadata: { provider: 'apple', token: 'tok' },
      },
    });
    expect(auth.confirmSignIn).toHaveBeenCalledWith({
      challengeResponse: JSON.stringify({ provider: 'apple', token: 'tok' }),
      options: { clientMetadata: { provider: 'apple', token: 'tok' } },
    });
  });

  it('registers a first-time user with the token in clientMetadata, then signs in', async () => {
    auth.signIn
      .mockRejectedValueOnce(Object.assign(new Error('nope'), { name: 'UserNotFoundException' }))
      .mockResolvedValueOnce(challenge);
    auth.signUp.mockResolvedValue({});
    auth.confirmSignIn.mockResolvedValue(done);
    await signInWithIdToken(id);
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'me@x.io',
        options: expect.objectContaining({ clientMetadata: { provider: 'apple', token: 'tok' } }),
      }),
    );
    expect(auth.signIn).toHaveBeenCalledTimes(2);
  });

  it('rethrows other sign-in errors and rejects an unaccepted challenge', async () => {
    auth.signIn.mockRejectedValueOnce(new Error('network'));
    await expect(signInWithIdToken(id)).rejects.toThrow('network');
    auth.signIn.mockResolvedValue(challenge);
    auth.confirmSignIn.mockResolvedValue({
      nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE' },
    });
    await expect(signInWithIdToken(id)).rejects.toThrow('not accepted');
    auth.signIn.mockResolvedValue({ nextStep: { signInStep: 'RESET_PASSWORD' } });
    await expect(signInWithIdToken(id)).rejects.toThrow('not accepted');
  });

  it('builds a password with the required classes from random bytes', () => {
    const pw = throwawayPassword(new Uint8Array(32));
    expect(pw.startsWith('Tv1!')).toBe(true);
    expect(pw.length).toBeGreaterThan(40);
  });
});
