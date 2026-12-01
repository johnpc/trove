/** The Undo batch: every archive made inside one Undo window, joined, so the
 * one toast on screen speaks for all of them and its Undo brings all of them
 * back. It was a module-level `let` compared by object identity; now it is a
 * state with three events.
 *
 * A FAILED archive deliberately stays in the batch. Its rows were rolled back
 * in the cache, but a partial failure can leave some of them archived on the
 * server — and Undo's restore is idempotent — so keeping them is the only safe
 * way back. A row brought back another way (Restore in the Archive) leaves the
 * batch, so Undo neither counts it nor restores it twice. */

/** How long the Undo toast stays up after an archive, and how long a new
 * archive may join the last one. */
export const UNDO_MS = 10_000;

export interface Batch<R> {
  rows: readonly R[];
  /** When the newest archive in the batch was made (epoch ms). */
  at: number;
  /** Resolves once every archive write in the batch has settled, either way. */
  settled: Promise<void>;
}

export type UndoState<R> = { status: 'none' } | ({ status: 'open' } & Batch<R>);

export type UndoEvent<R> =
  | { type: 'ARCHIVED'; rows: readonly R[]; at: number; settled: Promise<void> }
  /** These came back by another path; Undo is no longer theirs. */
  | { type: 'RESTORED'; ids: readonly string[] }
  /** The batch's Undo ran: it is spent. */
  | { type: 'UNDONE' };

export const initialUndo = { status: 'none' } as const;

/** The batch a new archive at `now` would join, or null when the window closed. */
export function openBatch<R>(state: UndoState<R>, now: number): Batch<R> | null {
  return state.status === 'open' && now - state.at < UNDO_MS ? state : null;
}

const without = <R extends { id: string }>(rows: readonly R[], ids: readonly string[]) =>
  rows.filter((r) => !ids.includes(r.id));

export function undoTransition<R extends { id: string }>(
  state: UndoState<R>,
  event: UndoEvent<R>,
): UndoState<R> {
  switch (event.type) {
    case 'ARCHIVED': {
      const join = openBatch(state, event.at);
      if (!join) return { status: 'open', rows: event.rows, at: event.at, settled: event.settled };
      const ids = event.rows.map((r) => r.id);
      return {
        status: 'open',
        // An id already in the batch is counted once (archived, restored, archived again).
        rows: [...without(join.rows, ids), ...event.rows],
        at: event.at,
        settled: Promise.all([join.settled, event.settled]).then(() => undefined),
      };
    }
    case 'RESTORED': {
      if (state.status === 'none') return state;
      const rows = without(state.rows, event.ids);
      if (rows.length === state.rows.length) return state;
      return rows.length ? { ...state, rows } : initialUndo;
    }
    case 'UNDONE':
      return initialUndo;
  }
}
