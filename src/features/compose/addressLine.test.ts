import { describe, expect, it } from 'vitest';
import { peopleOn } from './addressLine';

describe('peopleOn', () => {
  it('gives each person a name (or none), the bare address, and whether it is ours', () => {
    expect(peopleOn('"Doe, Jane" <Jane@D.com>, bob@y.io, Bob <bob2@y.io>', ['BOB@y.io'])).toEqual([
      { name: 'Doe, Jane', address: 'jane@d.com', me: false },
      { name: null, address: 'bob@y.io', me: true },
      { name: 'Bob', address: 'bob2@y.io', me: false },
    ]);
    expect(peopleOn('jo@x.io <jo@x.io>')).toEqual([{ name: null, address: 'jo@x.io', me: false }]);
    expect(peopleOn('')).toEqual([]);
  });
});
