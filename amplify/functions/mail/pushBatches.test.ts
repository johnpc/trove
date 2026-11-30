import { describe, it, expect } from 'vitest';
import { pushBatches } from './pushBatches';
import type { MessageRow } from './types';

const rows = (n: number): MessageRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `m${i}`,
    externalId: `x${i}`,
    archivedAt: null,
    remoteArchived: null,
  }));

describe('pushBatches', () => {
  it('sends in batches of a hundred and records each one as it lands', async () => {
    const sent: number[] = [];
    const recorded: number[] = [];
    await pushBatches(
      rows(250),
      async (ids) => void sent.push(ids.length),
      async (ids) => void recorded.push(ids.length),
    );
    expect(sent).toEqual([100, 100, 50]);
    expect(recorded).toEqual([100, 100, 50]);
  });

  it('keeps what already landed when a later batch fails', async () => {
    const recorded: string[] = [];
    let call = 0;
    await expect(
      pushBatches(
        rows(150),
        async () => {
          call += 1;
          if (call === 2) throw new Error('quota');
        },
        async (ids) => void recorded.push(ids[0]),
      ),
    ).rejects.toThrow('quota');
    expect(recorded).toEqual(['m0']);
  });

  it('does nothing for no rows', async () => {
    let calls = 0;
    await pushBatches(
      [],
      async () => void (calls += 1),
      async () => void (calls += 1),
    );
    expect(calls).toBe(0);
  });
});
