import { beforeEach, describe, expect, it } from 'vitest';
import { badgeCount, DEFAULT_PREFS, recallPrefs, rememberPrefs } from './notify';

describe('notify prefs', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to keeps only, for banners and the badge', () => {
    expect(recallPrefs()).toEqual({ notify: 'KEEPS', badge: 'KEEPS' });
    expect(DEFAULT_PREFS).toEqual({ notify: 'KEEPS', badge: 'KEEPS' });
  });

  it('remembers a choice, and reads junk as the default', () => {
    rememberPrefs({ notify: 'ALL', badge: 'OFF' });
    expect(recallPrefs()).toEqual({ notify: 'ALL', badge: 'OFF' });
    localStorage.setItem('trove.notify', '{"notify":"LOUD","badge":7}');
    expect(recallPrefs()).toEqual(DEFAULT_PREFS);
    localStorage.setItem('trove.notify', 'not json');
    expect(recallPrefs()).toEqual(DEFAULT_PREFS);
  });
});

describe('badgeCount', () => {
  const inbox = [
    { read: false, kept: true },
    { read: false, kept: false },
    { read: true, kept: true },
    { read: null, kept: null },
  ];
  it('counts unread keeps, all unread, or nothing', () => {
    expect(badgeCount('KEEPS', inbox)).toBe(1);
    expect(badgeCount('ALL', inbox)).toBe(3);
    expect(badgeCount('OFF', inbox)).toBe(0);
  });
});
