import { describe, it, expect } from 'vitest';
import { listTargets } from './listTargets';

const composing = {
  open: false,
  hrefFor: (id: string) => `/inbox?compose=1&m=${id}`,
  selected: 'q1',
};
const pane = { hrefFor: (id: string) => `/inbox?m=${id}`, selected: 'm5' };

describe('listTargets', () => {
  it('phones open each row on its own page, with nothing marked open', () => {
    const t = listTargets(false, composing, pane);
    expect(t.hrefFor('m9')).toBe('/mail/m9');
    expect(t.selected).toBeNull();
  });

  it('wide screens read in the pane', () => {
    expect(listTargets(true, composing, pane)).toEqual(pane);
  });

  it('wide screens writing keep the draft and mark the quoted row', () => {
    const t = listTargets(true, { ...composing, open: true }, pane);
    expect(t.hrefFor('m9')).toBe('/inbox?compose=1&m=m9');
    expect(t.selected).toBe('q1');
  });
});
