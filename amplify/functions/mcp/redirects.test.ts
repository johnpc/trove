import { describe, expect, it } from 'vitest';
import { callbackUrl, redirectAllowed } from './redirects';

describe('redirects', () => {
  it("allows Claude's callbacks and loopback, nothing else", () => {
    expect(redirectAllowed('https://claude.ai/api/mcp/auth_callback')).toBe(true);
    expect(redirectAllowed('https://claude.com/api/mcp/auth_callback')).toBe(true);
    expect(redirectAllowed('http://localhost:3000/cb')).toBe(true);
    expect(redirectAllowed('http://127.0.0.1/cb')).toBe(true);
    expect(redirectAllowed('https://claude.ai/other')).toBe(false);
    expect(redirectAllowed('https://evil.example/cb')).toBe(false);
    expect(redirectAllowed('http://localhost.evil.example/cb')).toBe(false);
    expect(redirectAllowed('not a url')).toBe(false);
  });

  it('appends the code and state to the callback', () => {
    expect(callbackUrl('http://localhost:3000/cb?x=1', 'c1', 's1')).toBe(
      'http://localhost:3000/cb?x=1&code=c1&state=s1',
    );
    expect(callbackUrl('http://localhost:3000/cb', 'c1', null)).toBe(
      'http://localhost:3000/cb?code=c1',
    );
  });
});
