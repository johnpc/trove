import { describe, it, expect } from 'vitest';
import { initialToast, toastTransition, NAVIGATE_GRACE_MS } from './toast';

describe('toast machine', () => {
  const toast = { message: 'hi', durationMs: 1000 };
  const shown = toastTransition(initialToast, { type: 'SHOW', toast, at: 100 });

  it('SHOW makes it visible (replacing any current toast)', () => {
    expect(shown).toEqual({ status: 'visible', toast, shownAt: 100 });
    const other = { message: 'again', durationMs: 5 };
    expect(toastTransition(shown, { type: 'SHOW', toast: other, at: 200 })).toEqual({
      status: 'visible',
      toast: other,
      shownAt: 200,
    });
  });

  it('DISMISS and EXPIRE hide it', () => {
    expect(toastTransition(shown, { type: 'DISMISS' })).toEqual(initialToast);
    expect(toastTransition(shown, { type: 'EXPIRE' })).toEqual(initialToast);
    expect(toastTransition(initialToast, { type: 'DISMISS' })).toEqual(initialToast);
  });

  it('NAVIGATE keeps a toast inside the grace window and drops an older one', () => {
    expect(toastTransition(shown, { type: 'NAVIGATE', at: 100 + NAVIGATE_GRACE_MS - 1 })).toBe(
      shown,
    );
    expect(toastTransition(shown, { type: 'NAVIGATE', at: 100 + NAVIGATE_GRACE_MS })).toEqual(
      initialToast,
    );
    expect(toastTransition(initialToast, { type: 'NAVIGATE', at: 5 })).toEqual(initialToast);
  });
});
