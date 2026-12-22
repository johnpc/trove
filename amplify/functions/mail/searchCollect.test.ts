import { describe, expect, it, vi } from 'vitest';
import { collectHits, newQuota, type CollectClient } from './searchCollect';
import type { Hit } from './searchHits';

const message = (subject: string) => ({
  externalId: subject,
  fromName: 'Mom',
  fromAddress: 'mom@family.demo',
  subject,
  snippet: '',
  body: '',
  bodyHtml: null,
  receivedAt: '2024-01-01T00:00:00Z',
  read: true,
  to: null,
  cc: null,
  messageId: null,
  threadId: null,
  references: null,
});

const hit = (
  id: string,
  load = vi.fn(async () => ({ message: message(id), place: { archived: true, folder: null } })),
): Hit & { load: typeof load } => ({ externalId: id, load });

function client(existing: Record<string, string>) {
  return {
    models: {
      Message: {
        listMessageByExternalId: async ({ externalId }: { externalId: string }) => ({
          data: existing[externalId]
            ? [
                { id: 'other-mailbox', mailboxId: 'mb2', receivedAt: 'x', externalId },
                { id: existing[externalId], mailboxId: 'mb', receivedAt: 'y', externalId },
              ]
            : [],
        }),
        get: async ({ id }: { id: string }) => ({ data: { id, mailboxId: 'mb', receivedAt: 'z' } }),
      },
    },
  } as CollectClient;
}

describe('collectHits', () => {
  it('answers a held hit with its own row (this mailbox) and imports the rest', async () => {
    const importOne = vi.fn(async () => 'new1');
    const a = hit('a');
    const b = hit('b');
    const rows = await collectHits(client({ a: 'row-a' }), 'mb', [a, b], {
      importOne,
      left: () => 1000,
      max: 10,
      maxImports: 5,
      quota: newQuota(),
    });
    expect(rows.map((r) => r.id)).toEqual(['row-a', 'new1']);
    expect(a.load).not.toHaveBeenCalled();
    expect(importOne).toHaveBeenCalledWith(message('b'), { archived: true, folder: null });
  });

  it('stops at the row cap, the import cap, and the time budget', async () => {
    const importOne = vi.fn(async () => 'n');
    const hits = ['a', 'b', 'c', 'd'].map((id) => hit(id));
    const capped = await collectHits(client({}), 'mb', hits, {
      importOne,
      left: () => 1,
      max: 10,
      maxImports: 2,
      quota: newQuota(),
    });
    expect(capped).toHaveLength(2);
    let t = 0;
    const timed = await collectHits(client({}), 'mb', hits, {
      importOne,
      left: () => (t++ < 1 ? 1 : 0),
      max: 10,
      maxImports: 9,
      quota: newQuota(),
    });
    expect(timed).toHaveLength(1);
    const few = await collectHits(client({ a: 'ra', b: 'rb', c: 'rc' }), 'mb', hits, {
      importOne,
      left: () => 1,
      max: 2,
      maxImports: 9,
      quota: newQuota(),
    });
    expect(few.map((r) => r.id)).toEqual(['ra', 'rb']);
  });

  it('an import the table refused is simply not in the answer', async () => {
    const rows = await collectHits(client({}), 'mb', [hit('a')], {
      importOne: async () => null,
      left: () => 1,
      max: 5,
      maxImports: 5,
      quota: newQuota(),
    });
    expect(rows).toEqual([]);
  });

  it('shares one quota across side-by-side collects, and loads several at once when told', async () => {
    const importOne = vi.fn(async () => 'n');
    const quota = newQuota();
    const deps = { importOne, left: () => 1, max: 10, maxImports: 3, quota };
    let inFlight = 0;
    let peak = 0;
    const slow = (id: string) =>
      hit(
        id,
        vi.fn(async () => {
          inFlight += 1;
          peak = Math.max(peak, inFlight);
          await new Promise((r) => setTimeout(r, 5));
          inFlight -= 1;
          return { message: message(id), place: { archived: true, folder: null } };
        }),
      );
    const [a, b] = await Promise.all([
      collectHits(client({}), 'mb', [slow('a1'), slow('a2')], deps, 4),
      collectHits(client({}), 'mb', [slow('b1'), slow('b2')], deps, 4),
    ]);
    // Three imports allowed in all, however many collects run.
    expect(a.length + b.length).toBe(3);
    expect(quota.imports).toBe(3);
    expect(peak).toBeGreaterThan(1);
  });
});
