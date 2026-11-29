import { describe, it, expect, vi } from 'vitest';
import { onToast, showToast } from './toastBus';

describe('toastBus', () => {
  it('delivers messages to subscribers until they unsubscribe', () => {
    const l = vi.fn();
    const off = onToast(l);
    showToast('hi');
    expect(l).toHaveBeenCalledWith({ message: 'hi', action: undefined, durationMs: 6000 });
    off();
    showToast('again');
    expect(l).toHaveBeenCalledTimes(1);
  });

  it('carries an action and a custom duration', () => {
    const l = vi.fn();
    const off = onToast(l);
    const action = { label: 'Undo', run: vi.fn() };
    showToast('Archived', action, 10_000);
    expect(l).toHaveBeenCalledWith({ message: 'Archived', action, durationMs: 10_000 });
    off();
  });
});
