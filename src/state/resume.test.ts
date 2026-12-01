import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bootPath, resumeAtBoot } from './resume';

describe('bootPath', () => {
  it('opens the remembered screen when the app starts at its root', () => {
    expect(bootPath('/', '/inbox?mailbox=b')).toBe('/inbox?mailbox=b');
  });

  it('leaves a launch alone off the root, or with nothing remembered', () => {
    // A deep link (a notification, a shared URL) is where the person asked to go.
    expect(bootPath('/mail/abc', '/archive')).toBeNull();
    expect(bootPath('/', null)).toBeNull();
  });
});

describe('resumeAtBoot', () => {
  beforeEach(() => localStorage.clear());

  it('rewrites the address before the router reads it, so no navigation can be dropped', () => {
    localStorage.setItem('trove.lastScreen', '/inbox');
    const replace = vi.fn();
    resumeAtBoot('/', replace);
    expect(replace).toHaveBeenCalledWith('/inbox');
  });

  it('touches nothing when there is nothing to resume', () => {
    const replace = vi.fn();
    resumeAtBoot('/', replace);
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('resumeAtBoot defaults', () => {
  it('reads and rewrites the real address bar', () => {
    localStorage.setItem('trove.lastScreen', '/archive');
    window.history.replaceState(null, '', '/');
    resumeAtBoot();
    expect(window.location.pathname).toBe('/archive');
    window.history.replaceState(null, '', '/');
  });
});
