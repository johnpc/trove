/** The whole thing against the e2e fake backend: real HTTP, real Cognito
 * sign-in flow, real GraphQL, and the MCP wire protocol over an in-memory
 * transport — the same calls Claude makes. */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFakeServer, FAKE_ACCOUNT } from '../e2e/fake/server';
import { credentialsFrom, tokenSource } from './auth';
import { endpointsFrom } from './config';
import { gqlClient } from './gql';
import { buildServer } from './server';

const fake = createFakeServer(FAKE_ACCOUNT, 0);
let client: Client;
type Reply = Awaited<ReturnType<Client['callTool']>>;
const text = (r: Reply) => (r.content as { text: string }[])[0].text;

beforeAll(async () => {
  await new Promise<void>((r) => fake.listen(0, '127.0.0.1', () => r()));
  const origin = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  const env = {
    TROVE_GRAPHQL_URL: `${origin}/graphql`,
    TROVE_COGNITO_URL: `${origin}/cognito`,
    TROVE_COGNITO_CLIENT_ID: 'fake',
    TROVE_USERNAME: FAKE_ACCOUNT.email,
    TROVE_PASSWORD: FAKE_ACCOUNT.password,
  };
  const ep = endpointsFrom(env);
  const server = buildServer({
    gql: gqlClient(ep.graphqlUrl, tokenSource(ep, credentialsFrom(env))),
  });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(b);
});
afterAll(async () => {
  await client.close();
  fake.close();
});

describe('trove MCP server', () => {
  it('lists its tools', async () => {
    const names = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(names).toEqual([
      'trove_archive_list',
      'trove_inbox',
      'trove_mailboxes',
      'trove_read',
      'trove_search',
      'trove_send',
      'trove_triage',
    ]);
  });

  it('reads mailboxes and the inbox', async () => {
    const mb = text(await client.callTool({ name: 'trove_mailboxes', arguments: {} }));
    expect(mb).toContain('john@trove.demo');
    const inbox = text(
      await client.callTool({ name: 'trove_inbox', arguments: { kind: 'unread', limit: 3 } }),
    );
    expect(inbox).toMatch(/^\d+ in the inbox \(unread\)\n/);
    expect(inbox).toContain('[unread');
  });

  it('searches at the server and opens a hit it imported', async () => {
    const found = text(
      await client.callTool({ name: 'trove_search', arguments: { query: 'grandma' } }),
    );
    expect(found).toContain("Grandma's pie recipe");
    expect(found).toContain('| Archive |');
    const id = found.split('\n')[1].split(' | ')[0];
    const read = text(await client.callTool({ name: 'trove_read', arguments: { id } }));
    expect(read).toContain("Subject: Grandma's pie recipe");
    expect(read).toContain('Two sticks of butter');
    expect(read).toContain('Where: Archive');
  });

  it('keeps a message and sends mail', async () => {
    const inbox = text(await client.callTool({ name: 'trove_inbox', arguments: { limit: 1 } }));
    const id = inbox.split('\n')[1].split(' | ')[0];
    expect(
      text(await client.callTool({ name: 'trove_triage', arguments: { ids: [id], verb: 'keep' } })),
    ).toBe('keep: 1 message.');
    const again = text(
      await client.callTool({ name: 'trove_inbox', arguments: { kind: 'kept', limit: 50 } }),
    );
    expect(again).toContain(id);
    const mb = text(await client.callTool({ name: 'trove_mailboxes', arguments: {} }))
      .split('\n')[0]
      .split(' | ')[0];
    const sent = text(
      await client.callTool({
        name: 'trove_send',
        arguments: { mailboxId: mb, to: 'mom@family.demo', subject: 'Re: pie', body: 'Thank you!' },
      }),
    );
    expect(sent).toBe('Sent to mom@family.demo: Re: pie');
  });

  it('a bad recipient comes back as an error, not a crash', async () => {
    const mb = text(await client.callTool({ name: 'trove_mailboxes', arguments: {} })).split(
      ' | ',
    )[0];
    const r = await client.callTool({
      name: 'trove_send',
      arguments: { mailboxId: mb, to: 'nobody', subject: 's', body: 'b' },
    });
    expect(r.isError).toBe(true);
    expect(text(r)).toContain('recipient');
  });

  it('a bad call says what was wrong, in words', async () => {
    const r = await client.callTool({ name: 'trove_read', arguments: {} });
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/^Bad arguments for trove_read: id /);
    const none = await client.callTool({ name: 'trove_nothing', arguments: {} });
    expect(none.isError).toBe(true);
  });
});
