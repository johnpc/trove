import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ionic = vi.hoisted(() => ({ push: vi.fn(), enter: () => {} }));
vi.mock('@ionic/react', () => ({
  useIonRouter: () => ({ push: ionic.push }),
  useIonViewDidEnter: (cb: () => void) => {
    ionic.enter = cb;
  },
}));
import { forgetBeneath, resumeAtBoot } from '../../state/resume';
import { useOpenBeneath } from './useOpenBeneath';

describe('useOpenBeneath', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    ionic.push.mockClear();
    localStorage.clear();
    forgetBeneath();
  });
  afterEach(() => vi.useRealTimers());

  it('pushes the planned list over Mailboxes once it has entered, without animation, once', () => {
    localStorage.setItem('trove.lastScreen', '/inbox');
    resumeAtBoot({ pathname: '/', search: '' }, vi.fn(), true);
    renderHook(() => useOpenBeneath());
    act(() => ionic.enter());
    // A real push (Mailboxes stays beneath for the swipe), with no slide.
    expect(ionic.push).toHaveBeenCalledWith('/inbox', 'none', 'push');
    act(() => vi.advanceTimersByTime(200));
    expect(ionic.push).toHaveBeenCalledTimes(1);
  });

  it('still pushes when Ionic reported the arrival before Mailboxes mounted', () => {
    localStorage.setItem('trove.lastScreen', '/archive');
    resumeAtBoot({ pathname: '/', search: '' }, vi.fn(), true);
    renderHook(() => useOpenBeneath());
    act(() => vi.advanceTimersByTime(200));
    expect(ionic.push).toHaveBeenCalledWith('/archive', 'none', 'push');
  });

  it('does nothing when no list was planned', () => {
    renderHook(() => useOpenBeneath());
    act(() => ionic.enter());
    act(() => vi.advanceTimersByTime(200));
    expect(ionic.push).not.toHaveBeenCalled();
  });
});
