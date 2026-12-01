import { describe, expect, it } from 'vitest';
import { labelsOnce } from './gmailLabels';
import { foldersOnce } from './imapFolders';
import type { ImapSession } from './imapSession';

describe('Sent is a folder of every mailbox', () => {
  it('IMAP: the \\Sent (or conventionally named) folder leads, system folders stay out', async () => {
    const session = {
      list: async () => [
        { path: 'INBOX', specialUse: '\\Inbox' },
        { path: 'Sent Messages', specialUse: '\\Sent' },
        { path: 'Receipts' },
        { path: 'Trash' },
      ],
    } as never as ImapSession;
    expect(await foldersOnce(session)).toEqual([
      { id: 'Sent Messages', name: 'Sent', role: 'sent' },
      { id: 'Receipts', name: 'Receipts' },
    ]);
    const bare = {
      list: async () => [{ path: 'INBOX' }, { path: 'Work' }],
    } as never as ImapSession;
    expect(await bare.list().then(() => foldersOnce(bare))).toEqual([{ id: 'Work', name: 'Work' }]);
  });

  it('Gmail: SENT leads the user labels', async () => {
    const call = (async () => ({
      labels: [
        { id: 'INBOX', name: 'INBOX', type: 'system' },
        { id: 'Label_7', name: 'Receipts', type: 'user' },
      ],
    })) as never as Parameters<typeof labelsOnce>[0];
    expect(await labelsOnce(call)).toEqual([
      { id: 'SENT', name: 'Sent', role: 'sent' },
      { id: 'Label_7', name: 'Receipts' },
    ]);
  });
});
