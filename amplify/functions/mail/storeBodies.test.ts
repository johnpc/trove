import { describe, expect, it } from 'vitest';
import type { Client } from './data';
import { deleteBodies, putBody, splitBodies } from './storeBodies';

function fakeClient(bodies: Record<string, object> = {}, refuseLarge = false) {
  const calls: string[] = [];
  const client = {
    models: {
      MessageBody: {
        create: async (input: { id: string; body: string; bodyHtml: string | null }) => {
          if (refuseLarge && (input.bodyHtml || input.body.length > 60_000))
            return { errors: [{ message: 'too big' }] };
          calls.push(
            `body.create ${input.id} ${input.body.length} ${input.bodyHtml ? 'html' : '-'}`,
          );
          return { errors: undefined };
        },
        get: async ({ id }: { id: string }) => ({ data: bodies[id] ?? null }),
        delete: async ({ id }: { id: string }) => void calls.push(`body.delete ${id}`),
      },
      Message: {
        update: async (input: { id: string }) => {
          calls.push(`message.update ${JSON.stringify(input)}`);
          return { errors: undefined };
        },
      },
    },
  };
  return { client: client as never as Client, calls };
}

describe('storeBodies', () => {
  it('writes a body, and trims one the table refuses', async () => {
    const ok = fakeClient();
    await putBody(ok.client, 'm1', 'u', 'hello', '<p>hi</p>');
    expect(ok.calls).toEqual(['body.create m1 5 html']);
    const strict = fakeClient({}, true);
    await putBody(strict.client, 'm2', 'u', 'x'.repeat(70_000), '<p>big</p>');
    expect(strict.calls).toEqual(['body.create m2 50000 -']);
  });

  it('moves bodies off Message rows, a few at a time, skipping ones already moved', async () => {
    const { client, calls } = fakeClient({ m2: { id: 'm2' } });
    const rows = [
      { id: 'm1', owner: 'u', body: 'text', bodyHtml: null },
      { id: 'm2', owner: 'u', body: 'again', bodyHtml: '<b>x</b>' },
      { id: 'm3', owner: 'u', body: '', bodyHtml: null },
      { id: 'm4', owner: 'u', body: 'later', bodyHtml: null },
    ];
    expect(await splitBodies(client, rows, 2)).toBe(2);
    expect(calls).toEqual([
      'body.create m1 4 -',
      'message.update {"id":"m1","body":"","bodyHtml":null}',
      'message.update {"id":"m2","body":"","bodyHtml":null}',
    ]);
    await deleteBodies(client, ['m1']);
    expect(calls.at(-1)).toBe('body.delete m1');
  });
});
