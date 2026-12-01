import { beforeEach, describe, expect, it } from 'vitest';
import { resetResume, resumeTarget } from './resume';

describe('resumeTarget', () => {
  beforeEach(() => {
    localStorage.clear();
    resetResume();
  });

  it('sends a signed-in launch at the root to the remembered screen, once', () => {
    localStorage.setItem('trove.lastScreen', '/inbox?mailbox=b');
    expect(resumeTarget(true, '/')).toBe('/inbox?mailbox=b');
    // Back to "/" later in the same launch: the root itself.
    expect(resumeTarget(true, '/')).toBeNull();
  });

  it('does nothing off the root, signed out, or with nothing remembered', () => {
    localStorage.setItem('trove.lastScreen', '/archive');
    expect(resumeTarget(true, '/inbox')).toBeNull();
    expect(resumeTarget(false, '/')).toBeNull();
    resetResume();
    localStorage.clear();
    expect(resumeTarget(true, '/')).toBeNull();
  });
});
