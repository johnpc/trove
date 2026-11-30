import { useCallback, useReducer, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import {
  dragOffset,
  firesOnRelease,
  initialSweep,
  progress,
  sweepTransition,
} from '../../state/sweep';

/**
 * Drag state for the sweep handle, driven by the sweep machine: GRAB on pointer
 * down, MOVE while dragging, RELEASE on lift — firing `onFire()` when the handle
 * is far enough. Enter/Space on the focused handle fires too.
 */
export function useSweepDrag(
  onFire: () => void,
  disabled: boolean,
  onGrab?: () => void,
  onDrop?: () => void,
) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(sweepTransition, initialSweep);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      onGrab?.();
      dispatch({ type: 'GRAB', x: e.clientX, trackWidth: trackRef.current?.clientWidth ?? 0 });
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [disabled, onGrab],
  );

  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    dispatch({ type: 'MOVE', x: e.clientX });
  }, []);

  const onPointerUp = useCallback(() => {
    if (firesOnRelease(state)) onFire();
    dispatch({ type: 'RELEASE' });
    onDrop?.();
  }, [state, onFire, onDrop]);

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
