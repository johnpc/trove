import { IonIcon } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';
import { useCallback, useState, type CSSProperties } from 'react';
import { pauseSeen } from './seenSession';
import { releaseLabel, sweepLabel } from './triage';
import { useOwnGesture } from './useOwnGesture';
import { useSweepDrag } from './useSweepDrag';
import './sweepFab.css';

/** The multiswipe control: a pill pinned above the home bar whose round handle
 * you drag across the track to archive every read-and-not-kept email at once. */
/** Handle diameter, px (matches .sweep__handle). */
const HANDLE_WIDTH = 56;
/** Handle width + breathing room, px. */
const HANDLE_GAP = HANDLE_WIDTH + 12;

export function SweepFab({ count, onSweep }: { count: number; onSweep: () => void }) {
  // The count you grab is the count you release: freeze it (and stop rows from
  // becoming seen) for the length of the drag.
  const [frozen, setFrozen] = useState<number | null>(null);
  const grab = useCallback(() => {
    pauseSeen(true);
    setFrozen(count);
  }, [count]);
  const drop = useCallback(() => {
    pauseSeen(false);
    setFrozen(null);
  }, []);
  const shown = frozen ?? count;
  const disabled = shown === 0;
  const { trackRef, dx, progress, handlers } = useSweepDrag(onSweep, disabled, grab, drop);
  const ownGesture = useOwnGesture();
  const style = { '--sweep-progress': progress } as CSSProperties;
  const dragging = progress > 0.05;
  const className = ['sweep', disabled && 'sweep--idle', dragging && 'sweep--dragging']
    .filter(Boolean)
    .join(' ');
  // While dragging the label rides beside the handle: to its right until the
  // handle passes the middle, then to its left in the filled track — one copy,
  // full strength, never under the handle.
  const labelStyle: CSSProperties = !dragging
    ? {}
    : progress < 0.5
      ? { left: dx + HANDLE_GAP, right: 16, textAlign: 'center' }
      : { left: 16, right: `calc(100% - ${dx}px + 8px)`, textAlign: 'center' };

  return (
    <div className={className} style={style} data-testid="sweep-fab">
      <div className="sweep__track" ref={trackRef}>
        <span className="sweep__fill" style={{ width: dx + HANDLE_WIDTH }} aria-hidden="true" />
        {/* A live region: how many the sweep would take changes as you read,
            and the pill is the only place that says so. */}
        <span
          className="sweep__label"
          role="status"
          aria-live="polite"
          data-testid="sweep-label"
          style={labelStyle}
        >
          {dragging ? releaseLabel(shown) : sweepLabel(shown)}
        </span>
        <button
          ref={ownGesture}
          type="button"
          className="sweep__handle"
          style={{ transform: `translateX(${dx}px)` }}
          aria-label={disabled ? 'Nothing to archive yet' : `Archive ${shown} seen emails`}
          aria-disabled={disabled}
          data-testid="sweep-handle"
          {...handlers}
        >
          <IonIcon icon={archiveOutline} aria-hidden="true" />
          {!disabled && (
            <span className="sweep__count" data-testid="sweep-count">
              {shown}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
