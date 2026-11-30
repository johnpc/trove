import { IonIcon } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';
import type { CSSProperties } from 'react';
import { releaseLabel, sweepLabel } from './triage';
import { useFinePointer } from './useFinePointer';
import { useOwnGesture } from './useOwnGesture';
import { useSweepDrag } from './useSweepDrag';
import './sweepFab.css';

/** The multiswipe control: a pill pinned above the home bar whose round handle
 * you drag across the track to archive every read-and-not-kept email at once. */
/** Handle diameter, px (matches .sweep__handle). */
const HANDLE_WIDTH = 56;
/** Handle width + breathing room, px. */
const HANDLE_GAP = HANDLE_WIDTH + 12;
/** 0→1 over a tenth of the track starting at `from`: the two labels never overlap. */
const ramp = (progress: number, from: number): number =>
  Math.min(1, Math.max(0, (progress - from) * 10));

export function SweepFab({ count, onSweep }: { count: number; onSweep: () => void }) {
  const disabled = count === 0;
  const { trackRef, dx, progress, handlers } = useSweepDrag(onSweep, disabled);
  const ownGesture = useOwnGesture();
  const fine = useFinePointer();
  const style = { '--sweep-progress': progress } as CSSProperties;
  const dragging = progress > 0.05;
  const className = ['sweep', disabled && 'sweep--idle', dragging && 'sweep--dragging']
    .filter(Boolean)
    .join(' ');
  // While dragging the label rides beside the handle: to its right at first,
  // crossfading to a mirror on its left as the handle passes the middle, so the
  // copy never jumps sides and never sits under the handle.
  const labelStyle: CSSProperties = !dragging
    ? {}
    : { left: dx + HANDLE_GAP, right: 16, textAlign: 'left', opacity: 1 - ramp(progress, 0.35) };
  const mirrorStyle: CSSProperties = {
    left: 16,
    right: `calc(100% - ${dx}px + 8px)`,
    textAlign: 'right',
    opacity: ramp(progress, 0.5),
  };

  return (
    <div className={className} style={style} data-testid="sweep-fab">
      <div className="sweep__track" ref={trackRef}>
        <span className="sweep__fill" style={{ width: dx + HANDLE_WIDTH }} aria-hidden="true" />
        <span className="sweep__label" data-testid="sweep-label" style={labelStyle}>
          {dragging ? releaseLabel(count) : sweepLabel(count, fine ? 'Drag' : 'Swipe')}
        </span>
        <span className="sweep__label sweep__label--mirror" style={mirrorStyle} aria-hidden="true">
          {releaseLabel(count)}
        </span>
        <button
          ref={ownGesture}
          type="button"
          className="sweep__handle"
          style={{ transform: `translateX(${dx}px)` }}
          aria-label={disabled ? 'Nothing to archive yet' : `Archive ${count} read emails`}
          aria-disabled={disabled}
          data-testid="sweep-handle"
          {...handlers}
        >
          <IonIcon icon={archiveOutline} aria-hidden="true" />
          {!disabled && (
            <span className="sweep__count" data-testid="sweep-count">
              {count}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
