import { useEffect, useRef } from 'react';

const SIGNALS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const;

/** Whether the Ionic page holding `el` is the one on screen. Ionic keeps the
 * pages you left mounted (hidden), and they hear every window event too. */
export const onScreenPage = (el: Element | null): boolean => {
  const page = el?.closest('.ion-page');
  return (
    !page ||
    !(page.classList.contains('ion-page-hidden') || page.classList.contains('ion-page-invisible'))
  );
};

/** Fires `onPresent` ONCE, the first time the person interacts with THIS
 * screen after it mounts (scroll, touch, pointer, wheel or key) — only while
 * `shown()` says it is the screen in front. Rows only start to count as seen
 * from then on, so an untouched screen never reads itself. Without that guard
 * a scroll on the Archive armed the hidden inbox behind it, and on return the
 * inbox's first screen marked itself seen with no touch on it. */
export function usePresence(onPresent: () => void, shown: () => boolean = () => true): void {
  const cb = useRef(onPresent);
  const isShown = useRef(shown);
  useEffect(() => {
    cb.current = onPresent;
    isShown.current = shown;
  }, [onPresent, shown]);
  useEffect(() => {
    let fired = false;
    const mark = () => {
      if (fired || !isShown.current()) return;
      fired = true;
      cb.current();
    };
    for (const s of SIGNALS) window.addEventListener(s, mark, { passive: true, capture: true });
    return () => {
      for (const s of SIGNALS) window.removeEventListener(s, mark, { capture: true });
    };
  }, []);
}
