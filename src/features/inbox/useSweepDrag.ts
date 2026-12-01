import {
  useCallback,
  useLayoutEffect,
  useReducer,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  dragOffset,
  firesOnRelease,
  frozenCount,
  initialSweep,
  progress,
  sweepTransition,
} from '../../state/sweep';
import { pauseSeen } from './seenSession';

/**
 * Drag state for the sweep handle, driven by the sweep machine: GRAB on pointer
 * down (freezing `count`), MOVE while dragging, RELEASE on lift — firing
 * `onFire()` when the handle is far enough. Enter/Space on the focused handle
 * fires too.
 *
 * While a drag is held, nothing new becomes seen. That hold follows the
 * machine's `dragging` state with a cleanup, so it is released however the
 * drag ends — including the handle unmounting mid-drag (Edit pressed, the list
 * changing), which used to leave the session's seen set held until the app
 * was killed: the sweep silently stopped counting.
 */
export function useSweepDrag(onFire: () => void, disabled: boolean, count = 0) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(sweepTransition, initialSweep);
  const dragging = state.status === 'dragging';
  useLayoutEffect(() => {
    if (!dragging) return;
    pauseSeen(true);
    return () => pauseSeen(false);
  }, [dragging]);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      const trackWidth = trackRef.current?.clientWidth ?? 0;
      dispatch({ type: 'GRAB', x: e.clientX, trackWidth, count });
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [disabled, count],
  );

  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    dispatch({ type: 'MOVE', x: e.clientX });
  }, []);

  const onPointerUp = useCallback(() => {
    if (firesOnRelease(state)) onFire();
    dispatch({ type: 'RELEASE' });
  }, [state, onFire]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (disabled || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      onFire();
    },
    [disabled, onFire],
  );

  return {
    trackRef,
    dx: dragOffset(state),
    /** The count the drag was grabbed with, or null when nothing is held. */
    frozen: frozenCount(state),
    progress: progress(state),
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
    },
  };
}
