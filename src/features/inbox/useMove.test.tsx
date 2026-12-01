import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';

const move = vi.hoisted(() => ({ mutate: vi.fn(), mutateAsync: vi.fn(async () => {}) }));
vi.mock('./moveApi', () => ({ useMoveMessages: () => move }));
const showToast = vi.hoisted(() => vi.fn());
vi.mock('../shell/toastBus', () => ({ showToast }));

import { movedLabel, useMove } from './useMove';

const receipts = {
  id: 'f1',
  mailboxId: 'mb',
  externalId: 'Receipts',
  name: 'Receipts',
  createdAt: 't',
  updatedAt: 't',
};

describe('useMove', () => {
  beforeEach(() => vi.clearAllMocks());

  it('moves, toasts where it went, and Undo moves it back where it came from', () => {
    const m = makeMessage({ mailboxId: 'mb' });
    const { result } = renderHook(() => useMove());
    act(() => result.current([m], receipts));
    expect(move.mutateAsync).toHaveBeenCalledWith({ rows: [m], to: 'Receipts' });
    expect(showToast).toHaveBeenCalledWith(
      'Moved 1 message to Receipts',
      expect.objectContaining({ label: 'Undo' }),
      10_000,
    );
    const undo = showToast.mock.calls[0][1] as { run: () => void };
    act(() => undo.run());
    expect(move.mutate).toHaveBeenLastCalledWith({
      rows: [{ ...m, folder: 'Receipts', archivedAt: null }],
      to: null,
      // The move back waits for the move it reverses, whichever way it ended.
      after: expect.any(Promise),
    });
  });

  it('back to the inbox reads as such; nothing happens for no rows', () => {
    expect(movedLabel(2, null)).toBe('Moved 2 messages to Inbox');
    const { result } = renderHook(() => useMove());
    act(() => result.current([], receipts));
    expect(move.mutateAsync).not.toHaveBeenCalled();
  });
});
