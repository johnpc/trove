import { describe, expect, it } from 'vitest';
import { byOwner, NEWS_WINDOW_MS, worthTelling, type FreshMail } from './fresh';
import { pushFor } from './pushPlan';

const now = new Date('2026-12-02T12:00:00Z');
const mail = (id: string, over: Partial<FreshMail> = {}): FreshMail => ({
  id,
  owner: 'o',
  fromName: 'Mom',
  subject: 'Dinner Sunday?',
  kept: true,
  read: false,
  receivedAt: new Date(now.getTime() - 60_000).toISOString(),
  ...over,
});
const counts = { all: 9, keeps: 3 };

describe('worthTelling', () => {
  it('keeps unread mail that arrived recently, and nothing else', () => {
    const old = mail('old', { receivedAt: new Date(now.getTime() - NEWS_WINDOW_MS).toISOString() });
    const read = mail('read', { read: true });
    expect(worthTelling([mail('new'), old, read], now).map((m) => m.id)).toEqual(['new']);
  });

  it('groups by the person it belongs to', () => {
    const g = byOwner([mail('a'), mail('b', { owner: 'p' }), mail('c')]);
    expect([...g.keys()]).toEqual(['o', 'p']);
    expect(g.get('o')?.map((m) => m.id)).toEqual(['a', 'c']);
  });
});

describe('pushFor', () => {
  const keeps = { notify: 'KEEPS' as const, badge: 'KEEPS' as const };

  it('banners one keep by its sender and subject, and opens it on tap', () => {
    expect(pushFor(keeps, [mail('m1')], counts)).toEqual({
      alert: { title: 'Mom', body: 'Dinner Sunday?' },
      badge: 3,
      messageId: 'm1',
      collapseId: 'm-m1',
    });
  });

  it('makes one banner of a burst, naming who wrote', () => {
    const burst = [mail('a'), mail('b', { fromName: 'Priya' }), mail('c', { fromName: 'Sam' })];
    expect(pushFor(keeps, burst, counts)).toMatchObject({
      alert: { title: '3 new from people you know', body: 'Mom, Priya and 1 more' },
      messageId: null,
      collapseId: 'new-mail',
    });
    expect(pushFor(keeps, burst.slice(0, 2), counts)?.alert?.body).toBe('Mom and Priya');
  });

  it('keeps only: a newsletter makes no banner and does not move a keeps badge', () => {
    expect(pushFor(keeps, [mail('n', { kept: false, fromName: 'Northwind' })], counts)).toBeNull();
  });

  it('keeps only with an all-unread badge: a newsletter moves the badge silently', () => {
    const p = pushFor({ notify: 'KEEPS', badge: 'ALL' }, [mail('n', { kept: false })], counts);
    expect(p).toEqual({ alert: null, badge: 9, messageId: null, collapseId: 'new-mail' });
  });

  it('all new mail: banners everything, in plain words', () => {
    const p = pushFor(
      { notify: 'ALL', badge: 'ALL' },
      [mail('a', { kept: false }), mail('b')],
      counts,
    );
    expect(p?.alert?.title).toBe('2 new messages');
    expect(p?.badge).toBe(9);
  });

  it('off: no banner, and no badge either when that is off too', () => {
    expect(pushFor({ notify: 'OFF', badge: 'OFF' }, [mail('a')], counts)).toBeNull();
    expect(pushFor({ notify: 'OFF', badge: 'KEEPS' }, [mail('a')], counts)).toEqual({
      alert: null,
      badge: 3,
      messageId: null,
      collapseId: 'new-mail',
    });
  });

  it('a banner with the badge off leaves the badge alone', () => {
    expect(pushFor({ notify: 'KEEPS', badge: 'OFF' }, [mail('a')], counts)?.badge).toBeNull();
  });
});
