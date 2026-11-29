/** People the demo user has written to — mail from them defaults to KEPT. */
export interface KnownSenderFixture {
  address: string;
  name: string;
  lastSentAt: string;
}

export const KNOWN_SENDERS: KnownSenderFixture[] = [
  {
    address: 'priya@acme-widgets.demo',
    name: 'Priya Natarajan',
    lastSentAt: '2026-11-25T17:02:00Z',
  },
  { address: 'mom@family.demo', name: 'Mom', lastSentAt: '2026-11-22T01:14:00Z' },
  { address: 'sam.okafor@gmail.demo', name: 'Sam Okafor', lastSentAt: '2026-11-18T22:40:00Z' },
];
