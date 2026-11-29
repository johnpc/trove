import { IonIcon } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';
import type { CSSProperties } from 'react';
import { sweepLabel } from './triage';
import { useOwnGesture } from './useOwnGesture';
import { useSweepDrag } from './useSweepDrag';
import './sweepFab.css';

/** The multiswipe control: a pill pinned above the home bar whose round handle
 * you drag across the track to archive every read-and-not-kept email at once. */
export function SweepFab({ count, onSweep }: { count: number; onSweep: () => void }) {
  const disabled = count === 0;
  const { trackRef, dx, progress, handlers } = useSweepDrag(onSweep, disabled);
  const ownGesture = useOwnGesture();
  const style = { '--sweep-progress': progress } as CSSProperties;

  return (
    <div className={disabled ? 'sweep sweep--idle' : 'sweep'} style={style} data-testid="sweep-fab">
      <div className="sweep__track" ref={trackRef}>
        <span className="sweep__label" data-testid="sweep-label">
          {sweepLabel(count)}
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
