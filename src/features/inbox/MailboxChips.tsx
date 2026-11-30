import type { MailboxRecord } from '../../lib/dataClient';
import './mailboxChips.css';

interface Props {
  mailboxes: MailboxRecord[];
  selected: string | null;
  onSelect: (mailboxId: string | null) => void;
}

/** One chip per mailbox plus "All"; hidden until there is a choice to make.
 * Selection is a URL search param, so it survives back/forward and sharing.
 * Plain buttons: a 44 px target around a 32 px pill, which Ionic's chip cannot do. */
export function MailboxChips({ mailboxes, selected, onSelect }: Props) {
  if (mailboxes.length < 2) return null;
  const chip = (id: string | null, label: string, testId: string) => {
    const on = selected === id;
    return (
      <button
        key={id ?? 'all'}
        type="button"
        className={on ? 'mbchip mbchip--on' : 'mbchip'}
        onClick={() => onSelect(id)}
        aria-pressed={on ? 'true' : 'false'}
        data-testid={testId}
      >
        <span className="mbchip__pill">{label}</span>
      </button>
    );
  };
  return (
    <div className="mbchips" role="group" aria-label="Mailbox" data-testid="mailbox-chips">
      {chip(null, 'All', 'chip-all')}
      {mailboxes.map((mb) => chip(mb.id, mb.displayName, `chip-${mb.id}`))}
    </div>
  );
}
