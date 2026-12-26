import { describe, expect, it } from 'vitest';
import type { Row } from './api';
import { attachmentNames, bodyText, placeOf, rowLine, rowLines } from './text';

const names = {
  mailboxes: [
    {
      id: 'mb1',
      address: 'me@x.io',
      displayName: 'Me',
      provider: 'IMAP',
      syncStatus: 'READY',
      syncError: null,
      lastSyncedAt: null,
    },
  ],
  folders: [{ mailboxId: 'mb1', externalId: 'Label_3', name: 'Receipts' }],
};
const row = (over: Partial<Row> = {}): Row => ({
  id: 'm1',
  mailboxId: 'mb1',
  fromName: 'Mom',
  fromAddress: 'mom@x.io',
  to: 'me@x.io',
  subject: 'Pie',
  snippet: '',
  receivedAt: '2026-12-20T10:00:00.000Z',
  read: false,
  kept: true,
  archivedAt: null,
  folder: null,
  attachments: null,
  messageId: null,
  threadId: null,
  references: null,
  ...over,
});

describe('text', () => {
  it('names where a row lives', () => {
    expect(placeOf(row(), names)).toBe('Inbox');
    expect(placeOf(row({ archivedAt: 'x' }), names)).toBe('Archive');
    expect(placeOf(row({ folder: 'Label_3' }), names)).toBe('Receipts');
    expect(placeOf(row({ folder: 'Label_9' }), names)).toBe('Label_9');
  });

  it('one line per row with its marks; none says so', () => {
    expect(rowLine(row(), names)).toBe(
      'm1 | 2026-12-20T10:00 | me@x.io | Inbox | Mom <mom@x.io> | Pie [unread, kept]',
    );
    expect(rowLine(row({ read: true, kept: false, fromName: 'mom@x.io' }), names)).toBe(
      'm1 | 2026-12-20T10:00 | me@x.io | Inbox | mom@x.io | Pie',
    );
    expect(rowLines([], names)).toBe('(none)');
  });

  it('body text falls back to the HTML flattened, and lists the links once', () => {
    const html = '<p>Hi <a href="https://a.io/x">there</a> https://a.io/x</p>';
    expect(bodyText('plain', html)).toEqual({ text: 'plain', links: ['https://a.io/x'] });
    expect(bodyText('', html).text).toContain('Hi');
    expect(bodyText(null, null)).toEqual({ text: '', links: [] });
  });

  it('attachment names with sizes; bad JSON is no attachments', () => {
    expect(
      attachmentNames(JSON.stringify([{ name: 'a.pdf', size: 2048 }, { name: 'b.txt' }])),
    ).toEqual(['a.pdf (2 KB)', 'b.txt']);
    expect(attachmentNames('nope')).toEqual([]);
    expect(attachmentNames(null)).toEqual([]);
  });
});
