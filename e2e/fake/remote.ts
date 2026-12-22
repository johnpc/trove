/** Mail that exists only AT THE PROVIDER: the fake's stand-in for the years of
 * archived mail Trove never pulled, which a search at the server finds and
 * imports. Fake-only by nature — a demo mailbox in production has no provider. */
export interface RemoteFixture {
  mailbox: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  body: string;
  receivedAt: string;
  /** Where the provider has it: archived (null folder) or in one of its folders. */
  folder: string | null;
}

export const REMOTE: RemoteFixture[] = [
  {
    mailbox: 'personal',
    fromName: 'Mom',
    fromAddress: 'mom@family.demo',
    subject: "Grandma's pie recipe",
    body: "Here it is, finally typed up.\n\nTwo sticks of butter, cold. Three cups of flour. Ice water until it just holds.\n\nDon't overwork it.\n\nLove, Mom",
    receivedAt: '2024-11-20T18:30:00Z',
    folder: null,
  },
  {
    mailbox: 'personal',
    fromName: 'Delta Air Lines',
    fromAddress: 'receipts@delta.demo',
    subject: 'Your eTicket receipt — DTW to SEA',
    body: 'Confirmation HK7Q2L. Passenger: John Corser. Total charged: $412.60.',
    receivedAt: '2025-03-02T09:12:00Z',
    folder: 'Travel',
  },
];
