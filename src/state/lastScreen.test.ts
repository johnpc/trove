import { beforeEach, describe, expect, it } from 'vitest';
import { forgetScreen, recallScreen, rememberScreen } from './lastScreen';

describe('lastScreen', () => {
  beforeEach(() => localStorage.clear());

  it('remembers list screens only, with their query', () => {
    rememberScreen('/inbox?mailbox=b');
    expect(recallScreen()).toBe('/inbox?mailbox=b');
    rememberScreen('/mail/m1');
    expect(recallScreen()).toBe('/inbox?mailbox=b');
    rememberScreen('/compose');
    expect(recallScreen()).toBe('/inbox?mailbox=b');
    rememberScreen('/folder/mb/Receipts');
    expect(recallScreen()).toBe('/folder/mb/Receipts');
    rememberScreen('/mailboxes');
    expect(recallScreen()).toBe('/mailboxes');
  });

  it('forgets on request and ignores junk in storage', () => {
    rememberScreen('/archive');
    forgetScreen();
    expect(recallScreen()).toBeNull();
    localStorage.setItem('trove.lastScreen', 'javascript:alert(1)');
    expect(recallScreen()).toBeNull();
  });
});
