import type { DwellState } from '../../state/dwell';

/** Per-row bookkeeping: where it is in the dwell machine, and its pending timer. */
export interface Tracked {
  state: DwellState;
  timer?: ReturnType<typeof setTimeout>;
}

export interface Ledger {
  rows: Map<Element, Tracked>;
  onScreen: Set<Element>;
  dwellMs: number;
  /** Report a dwell; false means "not now" (held, or suppressed after an Undo). */
  onSeen: (id: string) => boolean;
  /** The row left the screen (the end of an Undo's suppression). */
  onLeft: (id: string) => void;
}
