import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InboxMessage } from './triage';
import { useSelection } from './useSelection';

const archiveMany = vi.fn();
const mutate = vi.fn();
vi.mock('./useTriageActions', () => ({ useTriageActions: () => ({ archiveMany }) }));
vi.mock('./triageApi', () => ({ useTriageMessage: () => ({ mutate }) }));
const unsee = vi.fn();
vi.mock('./seenSession', () => ({ unsee: (ids: string[]) => unsee(ids) }));
const showToast = vi.fn();
vi.mock('../shell/toastBus', () => ({ showToast: (m: string) => showToast(m) }));

const msg = (id: string, over: Partial<InboxMessage> = {}) =>
  ({ id, kept: false, read: false, ...over }) as InboxMessage;
const rows = [msg('a'), msg('b', { kept: true, read: true }), msg('c', { read: true })];
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const mount = () => renderHook(() => useSelection(rows), { wrapper });

describe('useSelection', () => {
  afterEach(() => vi.clearAllMocks());

  it('picks rows, says how many, and All covers the list', () => {
    const { result } = mount();
    expect(result.current.active).toBe(false);
    act(() => result.current.edit());
    expect(result.current.title).toBe('Select messages');
    act(() => result.current.toggle('a'));
    expect([result.current.count, result.current.has('a'), result.current.title]).toEqual([
      1,
      true,
      '1 selected',
    ]);
    act(() => result.current.all());
    expect([result.current.count, result.current.allChosen]).toEqual([3, true]);
    act(() => result.current.done());
    expect([result.current.active, result.current.count]).toEqual([false, 0]);
  });

  it('Archive hands every chosen row to the one undoable archive, then leaves the mode', () => {
    const { result } = mount();
    act(() => result.current.edit());
    act(() => result.current.all());
    act(() => result.current.archive());
    expect(archiveMany).toHaveBeenCalledWith(rows);
    expect(result.current.active).toBe(false);
  });

  it('Keep skips what is kept already; Unread skips what is unread and un-sees the rest', () => {
    const { result } = mount();
    act(() => result.current.edit());
    act(() => result.current.all());
    act(() => result.current.keep());
    expect(mutate.mock.calls.map(([v]) => v.id)).toEqual(['a', 'c']);
    expect(showToast).toHaveBeenCalledWith('Kept 2 messages');
    mutate.mockClear();
    showToast.mockClear();
    act(() => result.current.edit());
    act(() => result.current.all());
    act(() => result.current.unread());
    expect(mutate.mock.calls.map(([v]) => [v.id, v.event.type])).toEqual([
      ['b', 'UNREAD'],
      ['c', 'UNREAD'],
    ]);
    expect(unsee).toHaveBeenCalledWith(['b', 'c']);
    expect(showToast).toHaveBeenCalledWith('Marked 2 unread');
  });
});
