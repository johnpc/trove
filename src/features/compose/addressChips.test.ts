import { describe, expect, it } from 'vitest';
import { chipLabel, chipTitle, chipsOf, keyAction, lineOf, splitTyped } from './addressChips';

describe('addressChips', () => {
  it('every entry but the one being typed is a chip; the line joins them back', () => {
    expect(chipsOf('Ann <ann@c.org>, bob@y.io', '')).toEqual(['Ann <ann@c.org>', 'bob@y.io']);
    expect(chipsOf('Ann <ann@c.org>, bob@y.io, da', 'da')).toEqual(['Ann <ann@c.org>', 'bob@y.io']);
    expect(chipsOf('', '')).toEqual([]);
    expect(lineOf(['Ann <ann@c.org>'], 'da')).toBe('Ann <ann@c.org>, da');
    expect(lineOf(['Ann <ann@c.org>'], '')).toBe('Ann <ann@c.org>');
  });

  it('a comma in the typed text commits what came before it', () => {
    expect(splitTyped('ann@c.org, b')).toEqual({ committed: 'ann@c.org', typing: 'b' });
    expect(splitTyped('ann')).toEqual({ committed: null, typing: 'ann' });
    expect(splitTyped(', x')).toEqual({ committed: null, typing: 'x' });
  });

  it('labels a chip by name, else address; its title is the bare address', () => {
    expect(chipLabel('Ann <ann@c.org>')).toBe('Ann');
    expect(chipLabel('bob@y.io')).toBe('bob@y.io');
    expect(chipTitle('Ann <ann@c.org>')).toBe('ann@c.org');
  });

  it('Enter lets go of a typed address, Backspace on an empty field takes a chip back', () => {
    expect(keyAction('Enter', 'ann@c.org', [])).toEqual({ typing: '' });
    expect(keyAction('Enter', 'ann', [])).toBeNull();
    expect(keyAction('Backspace', '', ['a@b.co', 'c@d.co'])).toEqual({ typing: 'c@d.co' });
    expect(keyAction('Backspace', 'x', ['a@b.co'])).toBeNull();
    expect(keyAction('Backspace', '', [])).toBeNull();
    expect(keyAction('a', '', ['a@b.co'])).toBeNull();
  });
});
