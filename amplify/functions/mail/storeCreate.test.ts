import { describe, expect, it } from 'vitest';
import type { Client } from './data';
import { createMessageRow } from './storeCreate';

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
    expect(inputs[0]).toMatchObject({ remoteArchived: true, folder: null, remoteFolder: null });
    expect(typeof inputs[0].archivedAt).toBe('string');
  });

  it('a filed hit starts in its folder, already mirrored', async () => {
    const { client, inputs } = fakeClient();
    await createMessageRow(client, { id: 'mb', owner: 'u' }, incoming, true, {
      archived: false,
      folder: 'Receipts',
    });
    expect(inputs[0]).toMatchObject({
      kept: true,
      archivedAt: undefined,
      remoteArchived: false,
      folder: 'Receipts',
      remoteFolder: 'Receipts',
    });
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
});
