import { describe, it, expect } from 'vitest';
import { dropDuplicates, type DedupeStore, mergedPatch, pickKeeper } from './dedupe';
import type { MailboxRow, MessageRow } from './types';

const mailbox: MailboxRow = {
  id: 'mb',
  owner: 'u::u',
  provider: 'GMAIL',
  syncCursor: null,
  knownSendersAt: null,
};

const row = (
  id: string,
  externalId: string | null,
  extra: Partial<MessageRow> = {},
): MessageRow => ({
  id,
  externalId,
  archivedAt: null,
  remoteArchived: null,
  createdAt: `2026-01-0${id}T00:00:00Z`,
  ...extra,
});

function fakeStore(rows: MessageRow[]): DedupeStore & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    listMessages: async () => rows,
    mergeInto: async (id, patch) => void calls.push(`merge ${id} ${JSON.stringify(patch)}`),
    deleteMessages: async (ids) => void calls.push(`delete ${ids.join(',')}`),
  };
}

describe('dropDuplicates', () => {
  it('keeps one row per external id and deletes the rest', async () => {
    const store = fakeStore([
      row('1', 'a'),
      row('2', 'a'),
      row('3', null),
      row('4', 'b'),
      row('5', 'a'),
    ]);
    await dropDuplicates(mailbox, store);
    expect(store.calls).toEqual(['delete 2,5']);
  });

  it('leaves a clean mailbox alone', async () => {
    const store = fakeStore([row('1', 'a'), row('4', 'b')]);
    await dropDuplicates(mailbox, store);
    expect(store.calls).toEqual([]);
  });

  it('keeps the copy the user acted on, and folds the others onto it', async () => {
    const store = fakeStore([
      row('1', 'a'),
      row('2', 'a', { kept: true }),
      row('3', 'a', { read: true, folder: 'Receipts' }),
    ]);
    await dropDuplicates(mailbox, store);
    // Two decisions beat one: the read-and-filed copy survives and takes the Keep.
    expect(store.calls).toEqual(['merge 3 {"kept":true}', 'delete 1,2']);
  });

  it('carries an archive made on a doomed copy over to the keeper', async () => {
    const store = fakeStore([
      row('1', 'a', { kept: true }),
      row('2', 'a', { archivedAt: '2026-02-02T00:00:00Z' }),
    ]);
    await dropDuplicates(mailbox, store);
    expect(store.calls).toEqual(['merge 1 {"archivedAt":"2026-02-02T00:00:00Z"}', 'delete 2']);
  });
});

describe('pickKeeper and mergedPatch', () => {
  it('prefers decisions, then the oldest row', () => {
    expect(pickKeeper([row('2', 'a'), row('1', 'a')]).id).toBe('1');
    expect(pickKeeper([row('1', 'a'), row('2', 'a', { kept: true })]).id).toBe('2');
  });

  it('asks for nothing when the keeper already holds every decision', () => {
    const keeper = row('1', 'a', { kept: true, read: true, folder: 'F', archivedAt: 't' });
    expect(mergedPatch(keeper, [keeper, row('2', 'a')])).toEqual({});
  });
});
