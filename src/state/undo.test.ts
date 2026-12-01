import { describe, expect, it } from 'vitest';
import { initialUndo, openBatch, UNDO_MS, undoTransition, type UndoState } from './undo';

type Row = { id: string };
const done = Promise.resolve();
const archived = (ids: string[], at: number) =>
  ({ type: 'ARCHIVED', rows: ids.map((id) => ({ id })), at, settled: done }) as const;
const ids = (s: UndoState<Row>) => (s.status === 'open' ? s.rows.map((r) => r.id) : []);

describe('undo', () => {
  it('opens a batch on the first archive', () => {
    const s = undoTransition<Row>(initialUndo, archived(['a'], 1000));
    expect(s.status).toBe('open');
    expect(ids(s)).toEqual(['a']);
  });

  it('joins an archive made inside the window, and starts afresh after it', () => {
    const first = undoTransition<Row>(initialUndo, archived(['a'], 1000));
    const joined = undoTransition(first, archived(['b'], 1000 + UNDO_MS - 1));
    expect(ids(joined)).toEqual(['a', 'b']);
    const late = undoTransition(joined, archived(['c'], 1000 + UNDO_MS - 1 + UNDO_MS));
    expect(ids(late)).toEqual(['c']);
  });

  it('counts a row once when it is archived twice inside one window', () => {
    const first = undoTransition<Row>(initialUndo, archived(['a', 'b'], 1000));
    expect(ids(undoTransition(first, archived(['a'], 2000)))).toEqual(['b', 'a']);
  });

  it('waits for every write in a joined batch before it calls itself settled', async () => {
    let finish = () => {};
    const slow = new Promise<void>((r) => (finish = r));
    const first = undoTransition<Row>(initialUndo, { ...archived(['a'], 1000), settled: slow });
    const joined = undoTransition(first, archived(['b'], 2000));
    let settled = false;
    if (joined.status === 'open') void joined.settled.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    finish();
    await new Promise((r) => setTimeout(r, 0));
    expect(settled).toBe(true);
  });

  it('drops a row brought back another way, and closes when none remain', () => {
    const s = undoTransition<Row>(initialUndo, archived(['a', 'b'], 1000));
    const one = undoTransition(s, { type: 'RESTORED', ids: ['a'] });
    expect(ids(one)).toEqual(['b']);
    expect(undoTransition(one, { type: 'RESTORED', ids: ['b'] })).toBe(initialUndo);
    // Nothing of ours: the same state, so a store does not notify for nothing.
    expect(undoTransition(one, { type: 'RESTORED', ids: ['zz'] })).toBe(one);
    expect(undoTransition<Row>(initialUndo, { type: 'RESTORED', ids: ['a'] })).toBe(initialUndo);
  });

  it('is spent once its Undo runs, so the next archive starts its own', () => {
    const s = undoTransition<Row>(initialUndo, archived(['a'], 1000));
    const spent = undoTransition(s, { type: 'UNDONE' });
    expect(spent).toBe(initialUndo);
    expect(ids(undoTransition(spent, archived(['b'], 1001)))).toEqual(['b']);
  });

  it('says which batch a new archive would join', () => {
    const s = undoTransition<Row>(initialUndo, archived(['a'], 1000));
    expect(openBatch(s, 1000 + UNDO_MS - 1)?.rows).toEqual([{ id: 'a' }]);
    expect(openBatch(s, 1000 + UNDO_MS)).toBeNull();
    expect(openBatch<Row>(initialUndo, 0)).toBeNull();
  });
});
