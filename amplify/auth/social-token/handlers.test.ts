import { describe, it, expect, vi, beforeEach } from 'vitest';

const verify = vi.hoisted(() => ({ verifiedEmail: vi.fn() }));
vi.mock('./verify', async (orig) => ({
  ...(await orig<typeof import('./verify')>()),
  verifiedEmail: verify.verifiedEmail,
}));

import { handler as define } from '../define-auth-challenge/handler';
import { handler as create } from '../create-auth-challenge/handler';
import { handler as verifyAnswer } from '../verify-auth-challenge/handler';
import { handler as preSignUp } from '../pre-sign-up/handler';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ev = (request: object): any => ({ request, response: {} });
const answer = JSON.stringify({ provider: 'apple', token: 'tok' });

describe('defineAuthChallenge', () => {
  it('asks one custom challenge, issues tokens on a correct answer, fails otherwise', async () => {
    const first = await define(ev({ session: [] }), {} as never, () => {});
    expect(first.response).toMatchObject({
      challengeName: 'CUSTOM_CHALLENGE',
      issueTokens: false,
      failAuthentication: false,
    });
    const ok = await define(
      ev({ session: [{ challengeName: 'CUSTOM_CHALLENGE', challengeResult: true }] }),
      {} as never,
      () => {},
    );
    expect(ok.response).toMatchObject({ issueTokens: true, failAuthentication: false });
    const bad = await define(
      ev({ session: [{ challengeName: 'CUSTOM_CHALLENGE', challengeResult: false }] }),
      {} as never,
      () => {},
    );
    expect(bad.response).toMatchObject({ issueTokens: false, failAuthentication: true });
  });
});

describe('createAuthChallenge', () => {
  it('labels the challenge so the client knows what to send', async () => {
    const out = await create(ev({}), {} as never, () => {});
    expect(out.response.publicChallengeParameters).toEqual({ kind: 'social-token' });
  });
});

describe('verifyAuthChallengeResponse', () => {
  beforeEach(() => verify.verifiedEmail.mockReset());
  it('is correct only when the verified email matches the account', async () => {
    verify.verifiedEmail.mockResolvedValue('me@x.io');
    const ok = await verifyAnswer(
      ev({ challengeAnswer: answer, userAttributes: { email: 'Me@x.io' } }),
      {} as never,
      () => {},
    );
    expect(ok.response.answerCorrect).toBe(true);
    const other = await verifyAnswer(
      ev({ challengeAnswer: answer, userAttributes: { email: 'you@x.io' } }),
      {} as never,
      () => {},
    );
    expect(other.response.answerCorrect).toBe(false);
    const junk = await verifyAnswer(
      ev({ challengeAnswer: 'nope', userAttributes: { email: 'me@x.io' } }),
      {} as never,
      () => {},
    );
    expect(junk.response.answerCorrect).toBe(false);
    expect(verify.verifiedEmail).toHaveBeenCalledTimes(2);
  });
});

describe('preSignUp', () => {
  beforeEach(() => verify.verifiedEmail.mockReset());
  it('auto-confirms a token-backed sign-up for the same email, leaves everything else alone', async () => {
    verify.verifiedEmail.mockResolvedValue('me@x.io');
    const ok = await preSignUp(
      ev({
        clientMetadata: { provider: 'apple', token: 'tok' },
        userAttributes: { email: 'me@x.io' },
      }),
      {} as never,
      () => {},
    );
    expect(ok.response).toMatchObject({ autoConfirmUser: true, autoVerifyEmail: true });
    const mismatch = await preSignUp(
      ev({
        clientMetadata: { provider: 'apple', token: 'tok' },
        userAttributes: { email: 'you@x.io' },
      }),
      {} as never,
      () => {},
    );
    expect(mismatch.response.autoConfirmUser).toBeUndefined();
    const plain = await preSignUp(
      ev({ userAttributes: { email: 'me@x.io' } }),
      {} as never,
      () => {},
    );
    expect(plain.response.autoConfirmUser).toBeUndefined();
    expect(verify.verifiedEmail).toHaveBeenCalledTimes(2);
  });
});
