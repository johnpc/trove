import { describe, it, expect } from 'vitest';
import { sidebarItems, unreadCounts } from './sidebarItems';

const boxes = [
  { id: 'a', displayName: 'Personal', color: '#123' },
  { id: 'b', displayName: 'Work', color: null },
];

describe('sidebarItems', () => {
  it('lights exactly one item for each route', () => {
    const on = (p: string, s = '') => {
      const g = sidebarItems(boxes, p, s);
      return [...g.main, ...g.mailboxes, ...g.end].filter((i) => i.active).map((i) => i.testId);
    };
    expect(on('/')).toEqual(['side-inbox']);
    expect(on('/inbox')).toEqual(['side-inbox']);
    expect(on('/inbox', '?mailbox=b&m=x')).toEqual(['side-mailbox-b']);
    expect(on('/archive')).toEqual(['side-archive']);
    expect(on('/archive', '?mailbox=a')).toEqual(['side-mailbox-a']);
    expect(on('/settings')).toEqual(['side-you']);
    expect(on('/mailboxes/a')).toEqual(['side-you']);
    expect(on('/mail/m1')).toEqual(['side-inbox']);
    expect(on('/compose')).toEqual(['side-inbox']);
  });

  it('links mailboxes to the narrowed list with their colour; the Archive stays the Archive', () => {
    const g = sidebarItems(boxes, '/inbox', '');
    expect(g.mailboxes.map((i) => [i.to, i.color])).toEqual([
      ['/inbox?mailbox=a', '#123'],
      ['/inbox?mailbox=b', undefined],
    ]);
    expect(sidebarItems(boxes, '/archive', '').mailboxes[0].to).toBe('/archive?mailbox=a');
    expect(sidebarItems(boxes, '/settings', '').mailboxes[0].to).toBe('/inbox?mailbox=a');
  });

  it('counts unread per mailbox and shows them on Inbox and each mailbox', () => {
    const counts = unreadCounts([
      { mailboxId: 'a', read: false },
      { mailboxId: 'a', read: true },
      { mailboxId: 'b', read: null },
    ]);
    expect(counts).toEqual({ total: 2, byMailbox: { a: 1, b: 1 } });
    const g = sidebarItems(boxes, '/inbox', '', counts);
    expect(g.main[0].count).toBe(2);
    expect(g.mailboxes.map((i) => i.count)).toEqual([1, 1]);
    expect(sidebarItems(boxes, '/inbox', '').main[0].count).toBe(0);
  });
});
