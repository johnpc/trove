import { describe, expect, it } from 'vitest';
import { searchScope, worthAsking } from './searchScope';

describe('searchScope', () => {
  it('every mailbox from All Inboxes, the chip’s mailbox under a chip, the folder’s in a folder', () => {
    expect(searchScope('inbox', null, '')).toBeNull();
    expect(searchScope('inbox', 'mb1', '')).toBe('mb1');
    expect(searchScope('archive', 'mb1', '')).toBe('mb1');
    expect(searchScope('folder', null, 'mb2')).toBe('mb2');
    expect(searchScope('folder', null, '')).toBeNull();
  });

  it('asks the server from two characters', () => {
    expect(worthAsking(null)).toBe(false);
    expect(worthAsking(' m ')).toBe(false);
    expect(worthAsking('mo')).toBe(true);
  });
});
