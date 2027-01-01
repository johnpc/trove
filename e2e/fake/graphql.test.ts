import { describe, it, expect } from 'vitest';
import { handleGraphql } from './graphql';
import { obj, type JsonValue } from './json';
import { createStore } from './store';
import { MESSAGES } from '../../amplify/seed/fixtures/messages';

/** Every seeded row, the one filed under Sent included. */
const ALL = MESSAGES.length;

const items = (data: JsonValue | null | undefined, field: string): JsonValue[] => {
  const v = obj(obj(data ?? {})[field]).items;
  return Array.isArray(v) ? v : [];
};

describe('fake graphql', () => {
  it('lists the owner rows, honouring the archivedAt attributeExists filter', () => {
    const store = createStore('me');
    const all = handleGraphql(
      'query listMessages($filter: X) { listMessages { items { id } } }',
      {},
      'me',
      store,
    );
    expect(items(all.data, 'listMessages')).toHaveLength(ALL);
    const other = handleGraphql(
      'query listMessages { listMessages { items { id } } }',
      {},
      'someone-else',
      store,
    );
    expect(items(other.data, 'listMessages')).toHaveLength(0);
    const mailboxes = handleGraphql(
      'query listMailboxes { listMailboxes { items { id } } }',
      {},
      'me',
      store,
    );
    expect(items(mailboxes.data, 'listMailboxes')).toHaveLength(2);
  });

  it('updates a row (null removes), then the filter excludes it; get returns it', () => {
    const store = createStore('me');
    const id = store.Message[0].id;
    const archived = handleGraphql(
      'mutation updateMessage($input: X) { updateMessage(input: $input) { id } }',
      { input: { id, archivedAt: '2026-11-29T00:00:00Z' } },
      'me',
      store,
    );
    expect(obj(obj(archived.data ?? {}).updateMessage).archivedAt).toBe('2026-11-29T00:00:00Z');
    const live = handleGraphql(
      'query listMessages { listMessages { items { id } } }',
      { filter: { archivedAt: { attributeExists: false } } },
      'me',
      store,
    );
    expect(items(live.data, 'listMessages')).toHaveLength(ALL - 1);
    handleGraphql(
      'mutation updateMessage { updateMessage }',
      { input: { id, archivedAt: null } },
      'me',
      store,
    );
    const back = handleGraphql(
      'query listMessages { listMessages { items { id } } }',
      { filter: { archivedAt: { attributeExists: false } } },
      'me',
      store,
    );
    expect(items(back.data, 'listMessages')).toHaveLength(ALL);
    const got = handleGraphql(
      'query getMessage($id: ID!) { getMessage(id: $id) { id } }',
      { id },
      'me',
      store,
    );
    expect(obj(obj(got.data ?? {}).getMessage).id).toBe(id);
  });

  it('countNuke says how many the clean-up would take, without taking them', () => {
    const store = createStore('me');
    const mailboxId = String(store.Mailbox[0].id);
    const before = '2099-01-01T00:00:00Z';
    const expected = store.Message.filter(
      (m) =>
        m.owner === 'me' &&
        m.mailboxId === mailboxId &&
        !m.archivedAt &&
        !m.folder &&
        m.kept !== true,
    ).length;
    const reply = handleGraphql('query { countNuke }', { mailboxId, before }, 'me', store);
    expect(obj(reply.data ?? {}).countNuke).toBe(expected);
    expect(store.Message.filter((m) => m.archivedAt)).toHaveLength(0);
  });

  it('nukeMailbox archives the owner rows of one mailbox before the cutoff and counts them', () => {
    const store = createStore('me');
    const mailboxId = String(store.Mailbox[0].id);
    const before = '2026-11-29T00:00:00Z';
    const expected = store.Message.filter(
      (m) => m.mailboxId === mailboxId && m.kept !== true && String(m.receivedAt) < before,
    ).map((m) => m.id);
    const reply = handleGraphql(
      'mutation nukeMailbox($mailboxId: ID!, $before: AWSDateTime!) { nukeMailbox(mailboxId: $mailboxId, before: $before) }',
      { mailboxId, before },
      'me',
      store,
    );
    expect(obj(reply.data ?? {}).nukeMailbox).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
    expect(
      store.Message.filter((m) => m.mailboxId === mailboxId && !m.archivedAt).every(
        (m) => m.kept === true || String(m.receivedAt) >= before,
      ),
    ).toBe(true);
    // Running it again takes nothing; a bad cutoff is an error, not a no-op.
    expect(
      obj(handleGraphql('mutation { nukeMailbox }', { mailboxId, before }, 'me', store).data ?? {})
        .nukeMailbox,
    ).toEqual([]);
    expect(
      handleGraphql('mutation { nukeMailbox }', { mailboxId, before: 'x' }, 'me', store).errors,
    ).toEqual([{ message: 'Bad cutoff' }]);
  });

  it('sendMail notes the recipients as known senders; a bad address or mailbox is an error', () => {
    const store = createStore('me');
    const mailboxId = String(store.Mailbox[0].id);
    const before = store.KnownSender.length;
    const ok = handleGraphql(
      'mutation sendMail { sendMail }',
      { mailboxId, to: 'Ann <ann@c.org>, bob@d.com', subject: 'Hi', body: 'x' },
      'me',
      store,
    );
    expect(obj(ok.data ?? {}).sendMail).toBe(true);
    expect(store.KnownSender.length).toBe(before + 2);
    expect(store.KnownSender.some((k) => k.address === 'ann@c.org' && k.owner === 'me')).toBe(true);
    // Twice is still one row per address.
    handleGraphql(
      'mutation { sendMail }',
      { mailboxId, to: 'ann@c.org', subject: '', body: 'y' },
      'me',
      store,
    );
    expect(store.KnownSender.length).toBe(before + 2);
    expect(
      handleGraphql(
        'mutation { sendMail }',
        { mailboxId, to: 'nobody', subject: '', body: '' },
        'me',
        store,
      ).errors,
    ).toEqual([{ message: 'Add at least one recipient.' }]);
    expect(
      handleGraphql(
        'mutation { sendMail }',
        { mailboxId: 'nope', to: 'a@b.c', subject: '', body: '' },
        'me',
        store,
      ).errors,
    ).toEqual([{ message: 'Mailbox not found' }]);
  });

  it('reports unknown operations and missing rows', () => {
    const store = createStore('me');
    expect(handleGraphql('query nope { nope }', {}, 'me', store).errors?.[0]?.message).toMatch(
      /Unsupported/,
    );
    expect(
      handleGraphql('mutation updateMessage { x }', { input: { id: 'missing' } }, 'me', store)
        .errors?.[0]?.message,
    ).toBe('Not found');
    expect(
      obj(handleGraphql('query getMessage { x }', { id: 'missing' }, 'me', store).data ?? {})
        .getMessage,
    ).toBeNull();
  });

  it('messageHtmlUrl(messageId) links to HTML left at the provider, for the owner only', () => {
    const store = createStore('me', 'http://fake:1');
    const [id] = Object.keys(store.atProvider);
    const q = 'query messageHtmlUrl($messageId: ID!) { messageHtmlUrl(messageId: $messageId) }';
    expect(obj(handleGraphql(q, { messageId: id }, 'me', store).data ?? {}).messageHtmlUrl).toBe(
      `http://fake:1/__html/${id}`,
    );
    const other = String(store.Message.find((m) => m.id !== id)?.id);
    expect(
      obj(handleGraphql(q, { messageId: other }, 'me', store).data ?? {}).messageHtmlUrl,
    ).toBeNull();
    expect(handleGraphql(q, { messageId: id }, 'someone-else', store).errors?.[0].message).toBe(
      'Message not found',
    );
  });

  it('attachmentUrl(messageId, part) links to the fake file, and knows a part it lacks', () => {
    const store = createStore('me', 'http://fake:1');
    const withFiles = store.Message.find((m) => typeof m.attachments === 'string');
    expect(withFiles).toBeDefined();
    const files: { part: string; name: string }[] = JSON.parse(String(withFiles?.attachments));
    const q =
      'query attachmentUrl($messageId: ID!, $part: String!) { attachmentUrl(messageId: $messageId, part: $part) }';
    const ok = handleGraphql(
      q,
      { messageId: String(withFiles?.id), part: files[0].part },
      'me',
      store,
    );
    expect(obj(ok.data ?? {}).attachmentUrl).toBe(
      `http://fake:1/__attachment/${encodeURIComponent(files[0].name)}`,
    );
    const missing = handleGraphql(
      q,
      { messageId: String(withFiles?.id), part: 'nope' },
      'me',
      store,
    );
    expect(missing.errors?.[0].message).toContain('not on this message');
    const stranger = handleGraphql(
      q,
      { messageId: String(withFiles?.id), part: files[0].part },
      'someone-else',
      store,
    );
    expect(stranger.errors).toBeDefined();
  });

  it('syncNow() finds nothing for a demo mailbox, as production does', () => {
    const store = createStore('me');
    const reply = handleGraphql('mutation syncNow { syncNow }', {}, 'me', store);
    expect(obj(reply.data ?? {}).syncNow).toBe(0);
  });

  it('deleteAccount() empties the caller out of every table and nobody else', () => {
    const store = createStore('me');
    const before = store.Message.length;
    const stranger = handleGraphql('mutation deleteAccount { deleteAccount }', {}, 'other', store);
    expect(obj(stranger.data ?? {}).deleteAccount).toBe(true);
    expect(store.Message).toHaveLength(before);
    const mine = handleGraphql('mutation deleteAccount { deleteAccount }', {}, 'me', store);
    expect(obj(mine.data ?? {}).deleteAccount).toBe(true);
    expect(store.Mailbox).toHaveLength(0);
    expect(store.Message).toHaveLength(0);
    expect(store.MessageBody).toHaveLength(0);
    expect(store.Folder).toHaveLength(0);
    expect(store.KnownSender).toHaveLength(0);
  });

  it('a null that was written is a NULL attribute: attributeExists counts it, and an update with null removes it', () => {
    const store = createStore('me');
    const inbox = () =>
      items(
        handleGraphql(
          'query listMessages($filter: X) { listMessages(filter: $filter) { items { id } } }',
          { filter: { folder: { attributeExists: false } } },
          'me',
          store,
        ).data,
        'listMessages',
      ).length;
    const before = inbox();
    const row = store.Message.find((m) => !('folder' in m))!;
    row.folder = null; // what a create sending `folder: null` stores
    expect(inbox()).toBe(before - 1);
    handleGraphql(
      'mutation updateMessage($input: X) { updateMessage(input: $input) { id } }',
      { input: { id: row.id, folder: null } },
      'me',
      store,
    );
    expect('folder' in row).toBe(false);
    expect(inbox()).toBe(before);
  });
});
