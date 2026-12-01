import { chipLabel, chipTitle } from './addressChips';

/** One person on a To / Cc line: their name (else address) as a soft chip,
 * the address as its title, and a way to take them off. */
export function AddressChip({ entry, onRemove }: { entry: string; onRemove: () => void }) {
  const label = chipLabel(entry);
  return (
    <span className="compose__chip" title={chipTitle(entry)} data-testid="compose-chip">
      <span className="compose__chip-label">{label}</span>
      <button
        type="button"
        className="compose__chip-x tv-hit"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
      >
        ×
      </button>
    </span>
  );
}
