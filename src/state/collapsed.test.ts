import { beforeEach, describe, expect, it } from 'vitest';
import { isCollapsed, recallCollapsed, rememberCollapsed, toggleCollapsed } from './collapsed';

describe('collapsed mailboxes', () => {
  beforeEach(() => localStorage.clear());

  it('shows folders until a mailbox is folded, and opens again on a second toggle', () => {
    const none = new Set<string>();
    expect(isCollapsed(none, 'mb1')).toBe(false);
    const folded = toggleCollapsed(none, 'mb1');
    expect(isCollapsed(folded, 'mb1')).toBe(true);
    expect(isCollapsed(folded, 'mb2')).toBe(false);
    expect(isCollapsed(toggleCollapsed(folded, 'mb1'), 'mb1')).toBe(false);
    // The original set is left alone.
    expect(none.size).toBe(0);
  });

  it('remembers the arrangement on this device and shrugs at junk', () => {
    expect(recallCollapsed()).toEqual(new Set());
    rememberCollapsed(new Set(['mb1', 'mb2']));
    expect(recallCollapsed()).toEqual(new Set(['mb1', 'mb2']));
    rememberCollapsed(new Set());
    expect(recallCollapsed()).toEqual(new Set());
    localStorage.setItem('trove.collapsedMailboxes', 'not json');
    expect(recallCollapsed()).toEqual(new Set());
    localStorage.setItem('trove.collapsedMailboxes', '{"a":1}');
    expect(recallCollapsed()).toEqual(new Set());
    localStorage.setItem('trove.collapsedMailboxes', '["mb1",7]');
    expect(recallCollapsed()).toEqual(new Set(['mb1']));
  });
});
