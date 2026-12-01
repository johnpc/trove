import { describe, expect, it } from 'vitest';
import {
  chosenCount,
  initialSelect,
  selectTitle,
  selectTransition,
  type SelectState,
} from './select';

const on = (...ids: string[]): SelectState => ({ active: true, ids: new Set(ids) });

describe('select', () => {
  it('is off until asked for, and a tap outside it picks nothing', () => {
    expect(selectTransition(initialSelect, { type: 'TOGGLE', id: 'a' })).toBe(initialSelect);
    expect(selectTransition(initialSelect, { type: 'ALL', ids: ['a'] })).toBe(initialSelect);
    const entered = selectTransition(initialSelect, { type: 'ENTER' });
    expect(entered).toEqual({ active: true, ids: new Set() });
    // Entering again keeps what is already picked.
    const some = on('a');
    expect(selectTransition(some, { type: 'ENTER' })).toBe(some);
  });

  it('a tap picks a row, a second tap lets it go, and leaving forgets them all', () => {
    const one = selectTransition(on(), { type: 'TOGGLE', id: 'a' });
    expect([...one.ids]).toEqual(['a']);
    const two = selectTransition(one, { type: 'TOGGLE', id: 'b' });
    expect(chosenCount(two)).toBe(2);
    expect([...selectTransition(two, { type: 'TOGGLE', id: 'a' }).ids]).toEqual(['b']);
    expect(selectTransition(two, { type: 'EXIT' })).toEqual(initialSelect);
  });

  it('All picks everything on screen, and picks nothing when they are all already picked', () => {
    const all = selectTransition(on('a'), { type: 'ALL', ids: ['a', 'b'] });
    expect([...all.ids].sort()).toEqual(['a', 'b']);
    expect(chosenCount(selectTransition(all, { type: 'ALL', ids: ['a', 'b'] }))).toBe(0);
    // An empty list has nothing to pick, so All is not a clear.
    expect(chosenCount(selectTransition(on('a'), { type: 'ALL', ids: [] }))).toBe(1);
  });

  it('says how many are picked', () => {
    expect(selectTitle(0)).toBe('Select messages');
    expect(selectTitle(1)).toBe('1 selected');
    expect(selectTitle(4)).toBe('4 selected');
  });
});
