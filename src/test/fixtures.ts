import type { InboxMessage } from '../features/inbox/triage';

let seq = 0;

/** A fully-formed inbox message with sensible defaults; override what matters. */
export function makeMessage(overrides: Partial<InboxMessage> = {}): InboxMessage {
  seq += 1;
  return {
    id: `m${seq}`,
    mailboxId: 'mb1',
    fromName: 'Priya Natarajan',
    fromAddress: 'priya@acme-widgets.demo',
    subject: `Subject ${seq}`,
    snippet: 'A short preview of the message.',
    body: 'The whole message.',
    receivedAt: `2026-11-2${(seq % 9) + 1}T10:00:00.000Z`,
    read: false,
    kept: false,
    archivedAt: null,
    owner: 'owner',
    createdAt: '2026-11-29T00:00:00.000Z',
    updatedAt: '2026-11-29T00:00:00.000Z',
    ...overrides,
  } as InboxMessage;
}
