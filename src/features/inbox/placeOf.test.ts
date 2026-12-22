import { describe, expect, it } from 'vitest';
import type { FolderRecord } from '../../lib/dataClient';
import { makeMessage } from '../../test/fixtures';
import { placeOf } from './placeOf';

const folders = [
  { mailboxId: 'mb1', externalId: 'Label_3', name: 'Receipts' },
  { mailboxId: 'mb1', externalId: 'SENT', name: 'Sent' },
] as FolderRecord[];

describe('placeOf', () => {
  it("names where a row lives when that is not the list it's shown in", () => {
    const archived = makeMessage({ archivedAt: '2026-01-01T00:00:00Z' });
    expect(placeOf(archived, { mode: 'inbox' }, folders)).toBe('Archive');
    expect(placeOf(archived, { mode: 'archive' }, folders)).toBeNull();
    const filed = makeMessage({ mailboxId: 'mb1', folder: 'Label_3' });
    expect(placeOf(filed, { mode: 'inbox' }, folders)).toBe('Receipts');
    expect(placeOf(filed, { mode: 'folder', folderId: 'Label_3' }, folders)).toBeNull();
    expect(placeOf(filed, { mode: 'folder', folderId: 'SENT' }, folders)).toBe('Receipts');
    expect(placeOf(makeMessage({ folder: 'gone' }), { mode: 'inbox' }, undefined)).toBe('Folder');
  });

  it("an inbox row is the inbox's own; elsewhere it says Inbox", () => {
    expect(placeOf(makeMessage(), { mode: 'inbox' }, folders)).toBeNull();
    expect(placeOf(makeMessage(), { mode: 'archive' }, folders)).toBe('Inbox');
    expect(placeOf(makeMessage(), { mode: 'folder', folderId: 'SENT' }, folders)).toBe('Inbox');
  });
});
