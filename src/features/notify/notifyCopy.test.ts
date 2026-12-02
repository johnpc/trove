import { describe, expect, it } from 'vitest';
import { BADGE_CHOICES, BANNER_CHOICES, bannerHint, pickedMode } from './notifyCopy';

describe('notifyCopy', () => {
  it('offers keeps first, then all mail, then off', () => {
    expect(BANNER_CHOICES.map(([m]) => m)).toEqual(['KEEPS', 'ALL', 'OFF']);
    expect(BADGE_CHOICES.map(([, w]) => w)).toEqual(['Unread keeps', 'All unread', 'Off']);
  });

  it('reads a segment value as a mode, anything unknown as keeps', () => {
    expect(pickedMode('ALL')).toBe('ALL');
    expect(pickedMode('OFF')).toBe('OFF');
    expect(pickedMode('KEEPS')).toBe('KEEPS');
    expect(pickedMode('nonsense')).toBe('KEEPS');
    expect(pickedMode(undefined)).toBe('KEEPS');
  });

  it('says what each banner choice does', () => {
    expect(bannerHint('KEEPS')).toMatch(/someone you’ve written to/);
    expect(bannerHint('ALL')).toMatch(/every new message/);
    expect(bannerHint('OFF')).toMatch(/No banners/);
  });
});
