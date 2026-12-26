import { beforeEach, describe, expect, it, vi } from 'vitest';

const mutations = vi.hoisted(() => ({ approveMcp: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));

import { approve, storedRefreshToken } from './connectApi';

const req = {
  clientId: 'c',
  redirectUri: 'https://claude.ai/api/mcp/auth_callback',
  state: null,
  codeChallenge: 'x'.repeat(43),
  clientName: 'Claude',
};

describe('connectApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it("finds the session's refresh token among Amplify's keys", () => {
    const store = new Map([
      ['other', '1'],
      ['CognitoIdentityServiceProvider.cid.LastAuthUser', 'me'],
      ['CognitoIdentityServiceProvider.cid.me.refreshToken', 'rt-1'],
    ]);
    const keys = [...store.keys()];
    const storage = {
      length: keys.length,
      key: (i: number) => keys[i] ?? null,
      getItem: (k: string) => store.get(k) ?? null,
    };
    expect(storedRefreshToken(storage)).toBe('rt-1');
    expect(storedRefreshToken({ length: 0, key: () => null, getItem: () => null })).toBeNull();
  });

  it('approve sends the request and the session, and hands back the code', async () => {
    mutations.approveMcp.mockResolvedValue({ data: 'code-9' });
    expect(await approve(req, 'rt-1')).toBe('code-9');
    expect(mutations.approveMcp).toHaveBeenCalledWith({
      clientId: 'c',
      redirectUri: req.redirectUri,
      codeChallenge: req.codeChallenge,
      refreshToken: 'rt-1',
      label: 'Claude',
    });
    mutations.approveMcp.mockResolvedValue({ data: null, errors: [{ message: 'not allowed' }] });
    await expect(approve(req, 'rt-1')).rejects.toThrow('not allowed');
    mutations.approveMcp.mockResolvedValue({ data: null });
    await expect(approve(req, 'rt-1')).rejects.toThrow('did not hand back a code');
  });
});
