import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { neighbour, useInboxKeys } from './useInboxKeys';

const list = [makeMessage(), makeMessage(), makeMessage()];
const press = (key: string, target?: HTMLElement) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  (target ?? window).dispatchEvent(e);
};

describe('neighbour', () => {
  it('walks the list and clamps at both ends', () => {
    expect(neighbour([], null, 1)).toBeNull();
    expect(neighbour(list, null, 1)).toBe(list[0].id);
    expect(neighbour(list, list[0].id, 1)).toBe(list[1].id);
    expect(neighbour(list, list[2].id, 1)).toBe(list[2].id);
    expect(neighbour(list, list[0].id, -1)).toBe(list[0].id);
  });
});

describe('useInboxKeys', () => {
  const setup = (selected: string | null, enabled = true) => {
    const fns = { select: vi.fn(), archive: vi.fn(), keep: vi.fn() };
    const hook = renderHook(() => useInboxKeys({ enabled, messages: list, selected, ...fns }));
    return { ...fns, ...hook };
  };

  it('arrows move, e archives and advances, k keeps, Esc closes', () => {
    const h = setup(list[0].id);
    act(() => press('ArrowDown'));
    expect(h.select).toHaveBeenLastCalledWith(list[1].id);
    act(() => press('ArrowUp'));
    expect(h.select).toHaveBeenLastCalledWith(list[0].id);
    act(() => press('e'));
    expect(h.archive).toHaveBeenCalledWith(list[0].id);
    expect(h.select).toHaveBeenLastCalledWith(list[1].id);
    act(() => press('k'));
    expect(h.keep).toHaveBeenCalledWith(list[0].id);
    act(() => press('Escape'));
    expect(h.select).toHaveBeenLastCalledWith(null);
  });

  it('ignores keys in fields, with modifiers, when disabled, or with nothing open', () => {
    const h = setup(list[0].id);
    const input = document.createElement('input');
    document.body.appendChild(input);
    act(() => press('e', input));
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', metaKey: true })));
    expect(h.archive).not.toHaveBeenCalled();
    const off = setup(list[0].id, false);
    act(() => press('ArrowDown'));
    expect(off.select).not.toHaveBeenCalled();
    const none = setup(null);
    act(() => press('e'));
    expect(none.archive).not.toHaveBeenCalled();
    act(() => none.result.current.advance());
    expect(none.select).not.toHaveBeenCalled();
  });

  it('advance from the last row opens the previous one; from a lone row, nothing', () => {
    const h = setup(list[2].id);
    act(() => h.result.current.advance());
    expect(h.select).toHaveBeenLastCalledWith(list[1].id);
    const lone = renderHook(() =>
      useInboxKeys({
        enabled: true,
        messages: [list[0]],
        selected: list[0].id,
        select: h.select,
        archive: vi.fn(),
        keep: vi.fn(),
      }),
    );
    act(() => lone.result.current.advance());
    expect(h.select).toHaveBeenLastCalledWith(null);
  });
});
