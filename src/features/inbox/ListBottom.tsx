import { ListFooter } from './ListFooter';
import { SelectBar } from './SelectBar';
import type { Kind } from './kinds';
import type { Selection } from './useSelection';

/** What sits under the list: while editing, the chosen rows' verbs — at every
 * width, since that is where Mail puts them on a phone and on a tablet. Beside
 * a sidebar there is otherwise no bar at all (the rail holds those actions). */
export function ListBottom({
  selection,
  rail,
  kind,
  onKind,
  onSearch,
}: {
  selection: Selection;
  rail: boolean;
  kind: Kind;
  onKind: (kind: Kind) => void;
  onSearch: () => void;
}) {
  if (selection.active) return <SelectBar selection={selection} />;
  if (rail) return null;
  return <ListFooter kind={kind} onKind={onKind} onSearch={onSearch} />;
}
