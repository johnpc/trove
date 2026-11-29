import { useEffect, useRef } from 'react';

const SIGNALS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const;

/** Fires `onPresent` ONCE, the first time the person interacts after this
 * screen mounts (scroll, touch, pointer, wheel or key). Rows only start to
 * count as seen from then on, so an untouched screen never reads itself. */
export function usePresence(onPresent: () => void): void {
  const cb = useRef(onPresent);
  useEffect(() => {
    cb.current = onPresent;
  }, [onPresent]);
  useEffect(() => {
    let fired = false;
    const mark = () => {
      if (fired) return;
      fired = true;
      cb.current();
    };
    for (const s of SIGNALS) window.addEventListener(s, mark, { passive: true, capture: true });
    return () => {
      for (const s of SIGNALS) window.removeEventListener(s, mark, { capture: true });
    };
  }, []);
}
