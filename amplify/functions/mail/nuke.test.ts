import { describe, it, expect, vi } from 'vitest';
import { nukeTargets, runNuke, type NukeClient } from './nuke';

const row = (id: string, receivedAt: string, archivedAt: string | null = null) => ({
  id,
  receivedAt,
  archivedAt,
});

describe('nukeTargets', () => {
  it('takes inbox rows strictly before the cutoff and skips archived ones', () => {
    const rows = [
      row('old', '2026-11-20T10:00:00Z'),
      row('edge', '2026-11-23T00:00:00Z'),
      row('new', '2026-11-29T10:00:00Z'),
      row('gone', '2026-11-01T10:00:00Z', '2026-11-02T00:00:00Z'),
    ];
    expect(nukeTargets(rows, '2026-11-23T00:00:00Z').map((r) => r.id)).toEqual(['old']);
  });

  it('rejects an unparseable cutoff instead of archiving nothing silently', () => {
    expect(() => nukeTargets([], 'yesterday')).toThrow(/Bad cutoff/);
  });
});

describe('runNuke', () => {
  const page = (rows: object[], nextToken: string | null = null) =>
    Promise.resolve({ data: rows, nextToken });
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
              return page(pages[i], i < pages.length - 1 ? `t${i}` : null);
            },
            update,
          },
        },
      } as NukeClient,
    };
  };

  it('walks every page, archives only the inbox rows before the cutoff, and counts them', async () => {
    const c = client('me', [
      [row('a', '2026-11-01T00:00:00Z'), row('b', '2026-11-29T00:00:00Z')],
      [row('c', '2026-11-02T00:00:00Z', '2026-11-03T00:00:00Z'), row('d', '2026-11-03T00:00:00Z')],
    ]);
    expect(await runNuke(c.client, 'me', 'mb', '2026-11-23T00:00:00Z')).toBe(2);
    expect(c.update.mock.calls.map(([input]) => input.id)).toEqual(['a', 'd']);
  });

  it('refuses a mailbox the caller does not own, or one that is missing', async () => {
    await expect(
      runNuke(client('you', [[]]).client, 'me', 'mb', '2026-11-23T00:00:00Z'),
    ).rejects.toThrow(/not found/);
    await expect(
      runNuke(client(null, [[]]).client, 'me', 'mb', '2026-11-23T00:00:00Z'),
    ).rejects.toThrow(/not found/);
  });
});
