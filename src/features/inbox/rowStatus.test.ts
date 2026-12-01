import { describe, expect, it } from 'vitest';
import { rowClassName, rowFlags } from './rowStatus';

describe('rowFlags', () => {
  it('reads the row’s own rendering out of its status', () => {
    expect(rowFlags('fresh', false)).toEqual({
      seen: false,
      archived: false,
      kept: false,
      restoreLabel: 'Restore',
    });
    expect(rowFlags('seen', false).seen).toBe(true);
    expect(rowFlags('kept', false).kept).toBe(true);
    // Out of the inbox: one action brings it back, and its Keep flag still shows.
    expect(rowFlags('archived', true)).toEqual({
      seen: false,
      archived: true,
      kept: true,
      restoreLabel: 'Restore',
    });
    expect(rowFlags('filed', null)).toEqual({
      seen: false,
      archived: true,
      kept: false,
      restoreLabel: 'To inbox',
    });
  });
});

describe('rowClassName', () => {
  it('names the status and only the states that apply', () => {
    expect(rowClassName('fresh', { read: true })).toBe('row row--fresh');
    expect(rowClassName('seen', { read: false, selected: true, selecting: true })).toBe(
      'row row--seen row--unread row--selected row--selecting',
    );
    expect(rowClassName('kept', {})).toBe('row row--kept row--unread');
  });
});
