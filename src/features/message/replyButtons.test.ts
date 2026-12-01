import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { replyButtons } from './replyButtons';

describe('replyButtons', () => {
  it("is Mail's sheet, with Reply All only for a thread and Keep where Mail has Flag", () => {
    const go = vi.fn();
    const alone = replyButtons(
      makeMessage({ id: 'm1', read: true, kept: false }),
      false,
      go,
      vi.fn(),
      vi.fn(),
    );
    expect(alone.map((b) => b.text)).toEqual([
      'Reply',
      'Forward',
      'Mark as Unread',
      'Keep',
      'Cancel',
    ]);
    alone[0].handler?.();
    expect(go).toHaveBeenCalledWith(expect.stringContaining('reply'));
    alone[1].handler?.();
    expect(go).toHaveBeenLastCalledWith(expect.stringContaining('forward'));

    const thread = replyButtons(
      makeMessage({ id: 'm2', read: false, kept: true }),
      true,
      go,
      vi.fn(),
      vi.fn(),
    );
    expect(thread.map((b) => b.text)).toEqual([
      'Reply',
      'Reply All',
      'Forward',
      'Mark as Read',
      'Unkeep',
      'Cancel',
    ]);
    thread[1].handler?.();
    expect(go).toHaveBeenLastCalledWith(expect.stringContaining('replyAll'));
  });
});
