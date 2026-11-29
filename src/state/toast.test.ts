import { describe, it, expect } from 'vitest';
import { initialToast, toastTransition } from './toast';

describe('toast machine', () => {
  const toast = { message: 'hi', durationMs: 1000 };

  it('SHOW makes it visible (replacing any current toast)', () => {
    const shown = toastTransition(initialToast, { type: 'SHOW', toast });
    expect(shown).toEqual({ status: 'visible', toast });
    const other = { message: 'again', durationMs: 5 };
    expect(toastTransition(shown, { type: 'SHOW', toast: other })).toEqual({
      status: 'visible',
      toast: other,
    });
  });

  it('DISMISS and EXPIRE hide it', () => {
    const shown = toastTransition(initialToast, { type: 'SHOW', toast });
    expect(toastTransition(shown, { type: 'DISMISS' })).toEqual(initialToast);
    expect(toastTransition(shown, { type: 'EXPIRE' })).toEqual(initialToast);
    expect(toastTransition(initialToast, { type: 'DISMISS' })).toEqual(initialToast);
  });
});
