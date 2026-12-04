import type { DwellState } from '../../state/dwell';

/** Where a row sits on screen, 0 at the top to 1 at the bottom (0 when unknown). */
export function screenFraction(top: number, rootTop: number, rootHeight: number): number {
  if (!(rootHeight > 0) || !Number.isFinite(top)) return 0;
  return Math.min(1, Math.max(0, (top - rootTop) / rootHeight));
}

/** Per-row bookkeeping: where it is in the dwell machine, and its pending timer. */
export interface Tracked {
  state: DwellState;
  timer?: ReturnType<typeof setTimeout>;
}

export interface Ledger {
  rows: Map<Element, Tracked>;
  onScreen: Set<Element>;
  dwellMs: number;
  /** Added in proportion to how far down the screen the row sits. */
  waveMs: number;
  /** Report a dwell; false means "not now" (held, or suppressed after an Undo). */
  onSeen: (id: string) => boolean;
  /** The row left the screen (the end of an Undo's suppression). */
  onLeft: (id: string) => void;
}
