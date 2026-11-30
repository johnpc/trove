import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({ signIn: vi.fn(), signUp: vi.fn(), confirmSignIn: vi.fn() }));
vi.mock('aws-amplify/auth', () => auth);

import { signInWithIdToken, throwawayPassword } from './tokenSignIn';

const id = { provider: 'apple' as const, token: 'tok', email: 'me@x.io' };
const meta = { provider: 'apple', token: 'tok' };
const challenge = { nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE' } };
const done = { nextStep: { signInStep: 'DONE' } };

describe('signInWithIdToken', () => {
  beforeEach(() => {
    auth.signIn.mockReset();
    auth.signUp.mockReset();
    auth.confirmSignIn.mockReset();
  });

  it('registers first (token in clientMetadata), then answers the custom challenge with the token', async () => {
    auth.signUp.mockResolvedValue({});
    auth.signIn.mockResolvedValue(challenge);
    auth.confirmSignIn.mockResolvedValue(done);
    await signInWithIdToken(id);
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'me@x.io',
        options: expect.objectContaining({ clientMetadata: meta }),
      }),
    );
    expect(auth.signIn).toHaveBeenCalledWith({
      username: 'me@x.io',
      options: { authFlowType: 'CUSTOM_WITHOUT_SRP', clientMetadata: meta },
    });
    expect(auth.confirmSignIn).toHaveBeenCalledWith({
      challengeResponse: JSON.stringify(meta),
      options: { clientMetadata: meta },
    });
  });

  it('treats "username exists" as the returning-user path', async () => {
    auth.signUp.mockRejectedValue(
      Object.assign(new Error('exists'), { name: 'UsernameExistsException' }),
    );
    auth.signIn.mockResolvedValue(challenge);
    auth.confirmSignIn.mockResolvedValue(done);
    await signInWithIdToken(id);
    expect(auth.signIn).toHaveBeenCalledTimes(1);
  });

  it('rethrows other sign-up errors and rejects an unaccepted challenge', async () => {
    auth.signUp.mockRejectedValueOnce(new Error('network'));
    await expect(signInWithIdToken(id)).rejects.toThrow('network');
    auth.signUp.mockResolvedValue({});
    auth.signIn.mockResolvedValue(challenge);
    auth.confirmSignIn.mockResolvedValue(challenge);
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
