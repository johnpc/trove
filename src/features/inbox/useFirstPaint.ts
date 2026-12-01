import { useIonViewDidEnter } from '@ionic/react';
import { useEffect, useState } from 'react';
import { rowsToPaint, type PaintPhase } from '../../state/firstPaint';

/** A page that never reports its arrival (no transition ran, or a test with
 * no outlet) still paints everything — just after its first frame. */
const ARRIVAL_FALLBACK_MS = 700;

/** How many of `total` rows to paint now: a screenful while the page slides
 * in, all of them once Ionic says it has entered (state/firstPaint.ts). */
export function useFirstPaint(total: number): number {
  const [phase, setPhase] = useState<PaintPhase>('entering');
  useIonViewDidEnter(() => setPhase('arrived'));
  useEffect(() => {
    if (phase === 'arrived') return;
    const t = setTimeout(() => setPhase('arrived'), ARRIVAL_FALLBACK_MS);
    return () => clearTimeout(t);
  }, [phase]);
  return rowsToPaint(total, phase);
}
