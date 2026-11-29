/** Demo mailboxes for the seeded test account. `key` links messages to them. */
export interface MailboxFixture {
  key: string;
  address: string;
  displayName: string;
  color: string;
}

export const MAILBOXES: MailboxFixture[] = [
  { key: 'personal', address: 'john@trove.demo', displayName: 'Personal', color: '#2b3a8f' },
  { key: 'work', address: 'john@acme-widgets.demo', displayName: 'Work', color: '#2e9e6b' },
];
