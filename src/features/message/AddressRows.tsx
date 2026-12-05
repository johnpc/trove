import { IonIcon } from '@ionic/react';
import { copyOutline } from 'ionicons/icons';
import { peopleOn } from '../compose/addressLine';
import { copyAddress } from './copyAddress';

/** One row of the header's details: its label, then each person on the line —
 * name, the full address (selectable), and a button that copies the address.
 * A Hide My Email alias is exactly what you come here to copy. */
export function AddressRows({
  label,
  line,
  selves,
}: {
  label: string;
  line: string;
  selves: readonly string[];
}) {
  const people = peopleOn(line, selves);
  if (people.length === 0) return null;
  return (
    <>
      <dt>{label}</dt>
      <dd className="mp__people">
        {people.map((p) => (
          <span className="mp__person" key={p.address} data-testid="details-person">
            <span className="mp__person-text">
              {(p.name || p.me) && (
                <span className="mp__person-name">
                  {p.name ?? 'me'}
                  {p.name && p.me && ' (me)'}
                </span>
              )}
              <span className="mp__addr" data-testid="details-address">
                {p.address}
              </span>
            </span>
            <button
              type="button"
              className="mp__copy tv-hit"
              aria-label={`Copy ${p.address}`}
              data-testid="details-copy"
              onClick={() => void copyAddress(p.address)}
            >
              <IonIcon icon={copyOutline} aria-hidden="true" />
            </button>
          </span>
        ))}
      </dd>
    </>
  );
}
