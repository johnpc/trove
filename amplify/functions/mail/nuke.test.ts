import { describe, it, expect, vi } from 'vitest';
import { nukeTargets, runNuke, type NukeClient } from './nuke';

const row = (
  id: string,
  receivedAt: string,
  archivedAt: string | null = null,
  kept: boolean | null = false,
) => ({ id, receivedAt, archivedAt, kept });

describe('nukeTargets', () => {
  it('takes inbox rows strictly before the cutoff; skips archived and kept ones', () => {
    const rows = [
      row('old', '2026-11-20T10:00:00Z'),
      row('edge', '2026-11-23T00:00:00Z'),
      row('new', '2026-11-29T10:00:00Z'),
      row('gone', '2026-11-01T10:00:00Z', '2026-11-02T00:00:00Z'),
      row('kept', '2026-11-01T10:00:00Z', null, true),
    ];
    expect(nukeTargets(rows, '2026-11-23T00:00:00Z').map((r) => r.id)).toEqual(['old']);
    // Filed mail is out of the inbox already; the clean-up leaves it in its folder.
    const filed = { ...rows[0], id: 'filed', folder: 'Receipts' };
    expect(nukeTargets([...rows, filed], '2026-11-23T00:00:00Z').map((r) => r.id)).toEqual(['old']);
  });

  it('rejects an unparseable cutoff instead of archiving nothing silently', () => {
    expect(() => nukeTargets([], 'yesterday')).toThrow(/Bad cutoff/);
  });
});

describe('runNuke', () => {
  const client = (owner: string | null, pages: object[][]) => {
    const update = vi.fn(async (_input: { id: string; archivedAt: string }) => ({ data: {} }));
    let call = 0;
    return {
      update,
      client: {
        models: {
          Mailbox: { get: async () => ({ data: owner === null ? null : { owner } }) },
          Message: {
            listMessageByMailboxId: async () => {
              const i = call++;
              return { data: pages[i], nextToken: i < pages.length - 1 ? `t${i}` : null };
            },
            update,
          },
        },
      } as NukeClient,
    };
  };

  it('walks every page, archives the inbox rows before the cutoff in chunks, and returns their ids', async () => {
    const many = Array.from({ length: 30 }, (_, i) => row(`r${i}`, '2026-11-01T00:00:00Z'));
    const c = client('me', [
      [row('a', '2026-11-01T00:00:00Z'), row('b', '2026-11-29T00:00:00Z')],
      [row('c', '2026-11-02T00:00:00Z', '2026-11-03T00:00:00Z'), ...many],
    ]);
    const ids = await runNuke(c.client, 'me', 'mb', '2026-11-23T00:00:00Z');
    expect(ids).toEqual(['a', ...many.map((r) => r.id)]);
    expect(c.update).toHaveBeenCalledTimes(31);
    expect(new Set(c.update.mock.calls.map(([input]) => input.archivedAt)).size).toBe(1);
  });

  it('refuses a mailbox the caller does not own, or one that is missing', async () => {
    const before = '2026-11-23T00:00:00Z';
    await expect(runNuke(client('you', [[]]).client, 'me', 'mb', before)).rejects.toThrow(
      /not found/,
    );
    await expect(runNuke(client(null, [[]]).client, 'me', 'mb', before)).rejects.toThrow(
      /not found/,
    );
  });

  it('surfaces a failed update', async () => {
    const c = client('me', [[row('a', '2026-11-01T00:00:00Z')]]);
    c.update.mockResolvedValueOnce({ data: null, errors: [{ message: 'denied' }] } as never);
    await expect(runNuke(c.client, 'me', 'mb', '2026-11-23T00:00:00Z')).rejects.toThrow(/denied/);
  });

  it('counts the rows a failing chunk did archive before it complains', async () => {
    const c = client('me', [[row('a', '2026-11-01T00:00:00Z'), row('b', '2026-11-01T00:00:00Z')]]);
    c.update.mockImplementation(async ({ id }) =>
      id === 'b' ? ({ data: null, errors: [{ message: 'denied' }] } as never) : { data: {} },
    );
    // Both rows sit in one chunk; the error names b, a is archived and must be known.
    await expect(runNuke(c.client, 'me', 'mb', '2026-11-23T00:00:00Z')).rejects.toThrow(/denied/);
    expect(c.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
  });
});
