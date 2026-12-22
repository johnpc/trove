import { describe, expect, it, vi } from 'vitest';
import { collectHits, type CollectClient } from './searchCollect';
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
    });
    expect(capped).toHaveLength(2);
    let t = 0;
    const timed = await collectHits(client({}), 'mb', hits, {
      importOne,
      left: () => (t++ < 1 ? 1 : 0),
      max: 10,
      maxImports: 9,
    });
    expect(timed).toHaveLength(1);
    const few = await collectHits(client({ a: 'ra', b: 'rb', c: 'rc' }), 'mb', hits, {
      importOne,
      left: () => 1,
      max: 2,
      maxImports: 9,
    });
    expect(few.map((r) => r.id)).toEqual(['ra', 'rb']);
  });

  it('an import the table refused is simply not in the answer', async () => {
    const rows = await collectHits(client({}), 'mb', [hit('a')], {
      importOne: async () => null,
      left: () => 1,
      max: 5,
      maxImports: 5,
    });
    expect(rows).toEqual([]);
  });
});
