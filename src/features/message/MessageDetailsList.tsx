import { formatFull, type InboxMessage } from '../inbox/triage';
import { AddressRows } from './AddressRows';

/** The sender as a header line, so From lists like To and Cc. */
const fromLine = (m: InboxMessage) =>
  m.fromName ? `"${m.fromName.replace(/"/g, '')}" <${m.fromAddress}>` : m.fromAddress;

/** A message's addresses in full, each copyable, and its exact date: what the
 * header's details toggle opens, on the phone page and in the reading pane. */
export function MessageDetailsList({ m, selves }: { m: InboxMessage; selves: readonly string[] }) {
  return (
    <dl className="mp__details" data-testid="message-details">
      <AddressRows label="From" line={fromLine(m)} selves={selves} />
      {m.to && <AddressRows label="To" line={m.to} selves={selves} />}
      {m.cc && <AddressRows label="Cc" line={m.cc} selves={selves} />}
      <dt>Date</dt>
      <dd>{formatFull(m.receivedAt)}</dd>
    </dl>
  );
}
