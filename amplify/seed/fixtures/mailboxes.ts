/** Demo mailboxes for the seeded test account. `key` links messages to them. */
export interface MailboxFixture {
  key: string;
  address: string;
  displayName: string;
  color: string;
  /** Folders the demo account files mail under (a real mailbox syncs its own). */
  folders: string[];
}

/** The folder every mailbox has by nature: what you sent, addressed to who got it. */
export const SENT_FOLDER = { externalId: 'Sent', name: 'Sent', role: 'sent' } as const;

export const MAILBOXES: MailboxFixture[] = [
  {
    key: 'personal',
    address: 'john@trove.demo',
    displayName: 'Personal',
    color: '#2b3a8f',
    folders: ['Receipts', 'Travel'],
  },
  {
    key: 'work',
    address: 'john@acme-widgets.demo',
    displayName: 'Work',
    color: '#2e9e6b',
    folders: ['Projects'],
  },
];
