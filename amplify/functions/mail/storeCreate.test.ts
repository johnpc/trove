import { describe, expect, it } from 'vitest';
import type { Client } from './data';
import { createMessageRow, withoutNulls } from './storeCreate';

const incoming = {
  externalId: 'x',
  fromName: 'Mom',
  fromAddress: 'mom@family.demo',
  subject: 's',
  snippet: 'p',
  body: 'b',
  bodyHtml: null,
  receivedAt: '2024-01-01T00:00:00Z',
  read: true,
  to: null,
  cc: null,
  messageId: null,
  threadId: null,
  references: null,
};

function fakeClient() {
  const inputs: Record<string, string | boolean | null | undefined>[] = [];
  const client = {
    models: {
      Message: {
        create: async (input: Record<string, string | boolean | null | undefined>) => {
          inputs.push(input);
          return { data: { id: 'new1' }, errors: undefined };
        },
      },
      MessageBody: { create: async () => ({ data: { id: 'new1' }, errors: undefined }) },
    },
  } as never as Client;
  return { client, inputs };
}

describe('createMessageRow with a place', () => {
  it('a hit the provider has archived starts archived, with nothing to push', async () => {
    const { client, inputs } = fakeClient();
    const id = await createMessageRow(client, { id: 'mb', owner: 'u' }, incoming, false, {
      archived: true,
      folder: null,
    });
    expect(id).toBe('new1');
    expect(inputs[0]).toMatchObject({ remoteArchived: true });
    expect(typeof inputs[0].archivedAt).toBe('string');
    // No folder attribute AT ALL — a null would be stored and hide the row.
    expect('folder' in inputs[0]).toBe(false);
    expect('remoteFolder' in inputs[0]).toBe(false);
  });

  it('a filed hit starts in its folder, already mirrored', async () => {
    const { client, inputs } = fakeClient();
    await createMessageRow(client, { id: 'mb', owner: 'u' }, incoming, true, {
      archived: false,
      folder: 'Receipts',
    });
    expect(inputs[0]).toMatchObject({
      kept: true,
      remoteArchived: false,
      folder: 'Receipts',
      remoteFolder: 'Receipts',
    });
    expect('archivedAt' in inputs[0]).toBe(false);
  });

  it('without a place (the sync) a row is an inbox row, as before', async () => {
    const { client, inputs } = fakeClient();
    await createMessageRow(
      client,
      { id: 'mb', owner: 'u' },
      { ...incoming, folder: 'Sent' },
      false,
    );
    expect(inputs[0]).toMatchObject({
      remoteArchived: false,
      folder: 'Sent',
      remoteFolder: 'Sent',
    });
  });

  it('an inbox row (the sync, no place) carries neither folder nor archivedAt attribute', async () => {
    const { client, inputs } = fakeClient();
    await createMessageRow(client, { id: 'mb', owner: 'u' }, incoming, false);
    expect(inputs[0]).toMatchObject({ remoteArchived: false, remoteRead: true });
    for (const k of ['folder', 'remoteFolder', 'archivedAt']) expect(k in inputs[0]).toBe(false);
    const inPlace = fakeClient();
    await createMessageRow(inPlace.client, { id: 'mb', owner: 'u' }, incoming, false, {
      archived: false,
      folder: null,
    });
    expect('folder' in inPlace.inputs[0]).toBe(false);
  });

  it('never sends a null attribute on create, whatever the message carries', async () => {
    const { client, inputs } = fakeClient();
    await createMessageRow(
      client,
      { id: 'mb', owner: 'u' },
      { ...incoming, to: null, cc: null, messageId: null },
      false,
    );
    expect(Object.values(inputs[0])).not.toContain(null);
    expect(withoutNulls({ a: 1, b: null, c: '', d: false })).toEqual({ a: 1, c: '', d: false });
  });
});
