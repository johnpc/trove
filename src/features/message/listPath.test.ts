import { describe, it, expect } from 'vitest';
import { listNameFor, listPathFor } from './listPath';

describe('listPathFor / listNameFor', () => {
  it('names the list a message belongs to, and the way back to it', () => {
    const inbox = { mailboxId: 'mb', archivedAt: null, folder: null };
    expect(listPathFor(inbox)).toBe('/inbox');
    expect(listNameFor(inbox)).toBe('All Inboxes');
    const gone = { ...inbox, archivedAt: '2026-11-30T00:00:00Z' };
    expect(listPathFor(gone)).toBe('/archive');
    expect(listNameFor(gone)).toBe('Archive');
    const filed = { ...inbox, folder: 'Receipts/2026' };
    expect(listPathFor(filed)).toBe('/folder/mb/Receipts%2F2026');
    expect(listNameFor(filed)).toBe('Folder');
    expect(listPathFor(null)).toBe('/inbox');
    expect(listNameFor(null)).toBe('All Inboxes');
  });
});
