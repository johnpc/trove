import { describe, it, expect, vi } from 'vitest';

vi.mock('aws-amplify/data', () => ({ generateClient: () => ({ models: {} }) }));

import { unwrap } from './dataClient';

describe('unwrap', () => {
  it('returns the data when there are no errors', () => {
    expect(unwrap({ data: [1, 2] })).toEqual([1, 2]);
    expect(unwrap({ data: 'x', errors: [] })).toBe('x');
  });

  it('throws a joined message when the result carries GraphQL errors', () => {
    expect(() => unwrap({ data: [], errors: [{ message: 'a' }, { message: 'b' }] })).toThrow(
      'a; b',
    );
  });
});
