import { describe, expect, it } from 'vitest';
import { cancelMode, searchPlaceholder } from './searchField';

describe('listSearch', () => {
  it('names what is being searched', () => {
    expect(searchPlaceholder('inbox')).toBe('Search mail');
    expect(searchPlaceholder('archive')).toBe('Search the archive');
    expect(searchPlaceholder('folder')).toBe('Search this folder');
  });

  it('offers Cancel only where the field costs the list its rows', () => {
    expect(cancelMode(false)).toBe('always');
    expect(cancelMode(true)).toBe('never');
  });
});
