import { describe, expect, it } from 'vitest';
import type { Query } from '@tanstack/react-query';
import { persistOptions } from './persist';

const q = (key: readonly string[], status = 'success') =>
  ({ queryKey: key, state: { status } }) as Query;

describe('persistOptions', () => {
  it('keeps the lists and small tables, never bodies or non-JSON sets, never failures', () => {
    const keep = persistOptions.dehydrateOptions.shouldDehydrateQuery;
    expect(keep(q(['inbox']))).toBe(true);
    expect(keep(q(['mailboxes']))).toBe(true);
    expect(keep(q(['folder', 'mb', 'Receipts']))).toBe(true);
    expect(keep(q(['message', 'm1']))).toBe(false);
    expect(keep(q(['knownSenders']))).toBe(false);
    expect(keep(q(['inbox'], 'error'))).toBe(false);
  });
});
