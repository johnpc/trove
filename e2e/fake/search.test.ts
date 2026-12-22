import { describe, expect, it } from 'vitest';
import { handleGraphql } from './graphql';
import { obj, type JsonValue } from './json';
import { createStore } from './store';

const Q =
  'query searchMail($query: String!, $mailboxId: ID) { searchMail(query: $query, mailboxId: $mailboxId) { id } }';
const rows = (
  data: JsonValue | null,
): { id: string; subject: string; archivedAt: string | null; folder: string | null }[] => {
  const v = obj(data ?? {}).searchMail;
  return Array.isArray(v) ? (v as never[]) : [];
};

describe('fake searchMail', () => {
  it('finds words only a body holds, which the client cannot', () => {
    const store = createStore('me');
    const found = rows(handleGraphql(Q, { query: 'slides optional' }, 'me', store).data);
    expect(found.map((r) => r.subject)).toEqual([
      'Q1 roadmap review — can you take the first 20 minutes?',
    ]);
  });

  it('imports mail only the provider held, placed as the provider has it, once', () => {
    const store = createStore('me');
    const before = store.Message.length;
    const pie = rows(handleGraphql(Q, { query: 'grandma' }, 'me', store).data);
    expect(pie).toHaveLength(1);
    expect(pie[0].subject).toBe("Grandma's pie recipe");
    expect(pie[0].archivedAt).toBeTruthy();
    expect('folder' in pie[0]).toBe(false);
    expect(store.Message).toHaveLength(before + 1);
    expect(store.MessageBody.find((b) => b.id === pie[0].id)?.body).toContain('Two sticks');
    // The same hit again is the same row, not a second import.
    expect(rows(handleGraphql(Q, { query: 'grandma' }, 'me', store).data)[0].id).toBe(pie[0].id);
    expect(store.Message).toHaveLength(before + 1);
    const flight = rows(handleGraphql(Q, { query: 'eticket' }, 'me', store).data);
    expect(flight[0].folder).toBe('Travel');
    // Not archived: the attribute is absent, never a stored null.
    expect('archivedAt' in flight[0]).toBe(false);
  });

  it('one mailbox only when asked; nothing for another owner or blank words', () => {
    const store = createStore('me');
    const work = store.Mailbox.find((m) => m.displayName === 'Work')!.id;
    const personal = store.Mailbox.find((m) => m.displayName === 'Personal')!.id;
    expect(rows(handleGraphql(Q, { query: 'grandma', mailboxId: work }, 'me', store).data)).toEqual(
      [],
    );
    expect(
      rows(handleGraphql(Q, { query: 'grandma', mailboxId: personal }, 'me', store).data),
    ).toHaveLength(1);
    expect(rows(handleGraphql(Q, { query: 'grandma' }, 'else', store).data)).toEqual([]);
    expect(rows(handleGraphql(Q, { query: '  ' }, 'me', store).data)).toEqual([]);
  });
});
