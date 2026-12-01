import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bootPlan, forgetBeneath, resumeAtBoot, takeBeneath } from './resume';

describe('bootPlan', () => {
  it('on a phone opens Mailboxes with the remembered list to push on top', () => {
    // Mailboxes underneath is what the edge swipe goes back to.
    expect(bootPlan('/', '', '/inbox?mailbox=b', true)).toEqual({
      boot: '/mailboxes',
      beneath: '/inbox?mailbox=b',
    });
    expect(bootPlan('/', '', '/folder/mb1/Receipts', true).beneath).toBe('/folder/mb1/Receipts');
  });

  it('on a phone gives a reloaded list Mailboxes beneath it too', () => {
    expect(bootPlan('/archive', '?q=acme', null, true)).toEqual({
      boot: '/mailboxes',
      beneath: '/archive?q=acme',
    });
  });

  it('on a phone leaves Mailboxes, a message and an entry screen as they are', () => {
    expect(bootPlan('/', '', '/mailboxes', true)).toEqual({ boot: '/mailboxes', beneath: null });
    expect(bootPlan('/mail/abc', '', '/inbox', true)).toEqual({ boot: null, beneath: null });
    expect(bootPlan('/signin', '', '/inbox', true)).toEqual({ boot: null, beneath: null });
    expect(bootPlan('/', '', null, true)).toEqual({ boot: null, beneath: null });
  });

  it('beside a sidebar opens the remembered screen directly (there is no stack to swipe)', () => {
    expect(bootPlan('/', '', '/archive', false)).toEqual({ boot: '/archive', beneath: null });
    expect(bootPlan('/inbox', '', '/archive', false)).toEqual({ boot: null, beneath: null });
  });
});

describe('resumeAtBoot', () => {
  beforeEach(() => {
    localStorage.clear();
    forgetBeneath();
  });

  it('rewrites the address before the router reads it, and holds the push for later, once', () => {
    localStorage.setItem('trove.lastScreen', '/inbox');
    const replace = vi.fn();
    resumeAtBoot({ pathname: '/', search: '' }, replace, true);
    expect(replace).toHaveBeenCalledWith('/mailboxes');
    expect(takeBeneath()).toBe('/inbox');
    expect(takeBeneath()).toBeNull();
  });

  it('forgets the push on sign-out', () => {
    localStorage.setItem('trove.lastScreen', '/inbox');
    resumeAtBoot({ pathname: '/', search: '' }, vi.fn(), true);
    forgetBeneath();
    expect(takeBeneath()).toBeNull();
  });

  it('touches nothing when there is nothing to resume', () => {
    const replace = vi.fn();
    resumeAtBoot({ pathname: '/', search: '' }, replace, true);
    expect(replace).not.toHaveBeenCalled();
    expect(takeBeneath()).toBeNull();
  });

  it('reads and rewrites the real address bar by default', () => {
    localStorage.setItem('trove.lastScreen', '/archive');
    window.history.replaceState(null, '', '/');
    resumeAtBoot();
    // jsdom has no sidebar width: a phone, so Mailboxes with the Archive to come.
    expect(window.location.pathname).toBe('/mailboxes');
    expect(takeBeneath()).toBe('/archive');
    window.history.replaceState(null, '', '/');
  });
});
